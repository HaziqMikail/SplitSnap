import { useEffect, useState } from 'react';
import ClaimView from './components/ClaimView';
import Header from './components/Header';
import HomeView from './components/HomeView';
import ResultsView from './components/ResultsView';
import ReviewView from './components/ReviewView';
import ShareView from './components/ShareView';
import {
  createSplit,
  getSplit,
  joinSplit,
  SAMPLE_RECEIPT,
  scanReceipt,
  toggleClaimOnServer,
} from './lib/api';

const VIEW_ORDER = ['home', 'review', 'share', 'claim', 'results'];
const NAME_STORAGE_KEY = 'splitsnap_user_name';

function getSavedName() {
  return localStorage.getItem(NAME_STORAGE_KEY) || 'Aisha';
}

export default function App() {
  const [view, setView] = useState('home');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [linkError, setLinkError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  // Draft receipt state (Screen 2: Review)
  const [currency, setCurrency] = useState('RM');
  const [items, setItems] = useState([]);
  const [serviceChargeSen, setServiceChargeSen] = useState(0);
  const [taxSen, setTaxSen] = useState(0);
  const [totalSen, setTotalSen] = useState(0);
  const [paymentQrRaw, setPaymentQrRaw] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [paymentLink, setPaymentLink] = useState('');

  // Active split state (Screens 3, 4, 5)
  const [split, setSplit] = useState(null);
  const [activeParticipantId, setActiveParticipantId] = useState('me');

  // If opened via shared link (?split=ID), fetch split and join or restore identity
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const splitId = params.get('split');
    if (!splitId) return;

    (async () => {
      const loaded = await getSplit(splitId);
      if (!loaded) {
        setLinkError('This split link is invalid or has expired.');
        return;
      }

      const savedPid = localStorage.getItem(`splitsnap_pid_${splitId}`);
      if (savedPid && loaded.participants.some((p) => p.id === savedPid)) {
        setSplit(loaded);
        setActiveParticipantId(savedPid);
        setView('claim');
        return;
      }

      // Auto-join with saved name (user can edit it right away on ClaimView)
      const joined = await joinSplit(splitId, getSavedName());
      if (joined) {
        localStorage.setItem(`splitsnap_pid_${splitId}`, joined.participant.id);
        setSplit(joined.split);
        setActiveParticipantId(joined.participant.id);
      } else {
        setSplit(loaded);
        setActiveParticipantId(loaded.participants[0]?.id || 'me');
      }
      setView('claim');
    })();
  }, []);

  const navigate = (nextView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const goBack = () => {
    const idx = VIEW_ORDER.indexOf(view);
    if (idx > 0) navigate(VIEW_ORDER[idx - 1]);
  };

  const handleFileSelected = async (file) => {
    const reader = new FileReader();
    reader.onload = (e) => setPreviewUrl(String(e.target?.result || ''));
    reader.readAsDataURL(file);

    setScanError('');
    setScanning(true);
    navigate('review');

    const result = await scanReceipt(file);
    if (result.ok) {
      const scanned = result.data;
      setCurrency(scanned.currency || 'RM');
      setItems(scanned.items || []);
      setServiceChargeSen(scanned.service_charge_sen || 0);
      setTaxSen(scanned.tax_sen || 0);
      setTotalSen(scanned.total_sen || 0);
    } else {
      setScanError(result.error);
      if (items.length === 0) {
        setItems([{ id: `item_${Date.now()}`, name: 'Item 1', price_sen: 0, claimed_by: [] }]);
      }
    }
    setScanning(false);
  };

  const handleManual = () => {
    setScanError('');
    setLinkError('');
    setPreviewUrl('');
    setCurrency('RM');
    setItems([{ id: `item_${Date.now()}`, name: 'Item 1', price_sen: 0, claimed_by: [] }]);
    setServiceChargeSen(0);
    setTaxSen(0);
    setTotalSen(0);
    setScanning(false);
    navigate('review');
  };

  const handleSample = () => {
    setScanError('');
    setLinkError('');
    setPreviewUrl('');
    setCurrency(SAMPLE_RECEIPT.currency);
    setItems(SAMPLE_RECEIPT.items.map((it) => ({ ...it, claimed_by: [] })));
    setServiceChargeSen(SAMPLE_RECEIPT.service_charge_sen);
    setTaxSen(SAMPLE_RECEIPT.tax_sen);
    setTotalSen(SAMPLE_RECEIPT.total_sen);
    setScanning(false);
    navigate('review');
  };

  const handleCreateSplit = async () => {
    const myName = getSavedName();
    const payload = {
      currency,
      items: items.map((it) => ({
        id: it.id,
        name: it.name.trim() || 'Unnamed item',
        price_sen: it.price_sen,
        claimed_by: it.claimed_by || [],
      })),
      service_charge_sen: serviceChargeSen,
      tax_sen: taxSen,
      total_sen: totalSen,
      participants: [{ id: 'me', name: myName }],
      payment_qr_raw: paymentQrRaw,
      payee_name: payeeName,
      payment_link: paymentLink,
    };

    const created = await createSplit(payload);
    localStorage.setItem(`splitsnap_pid_${created.id}`, created.participants[0].id);
    window.history.replaceState({}, '', `/?split=${created.id}`);
    setSplit(created);
    setActiveParticipantId(created.participants[0].id);
    navigate('share');
  };

  const handleNameChange = (newName) => {
    if (!split) return;
    if (newName.trim()) {
      localStorage.setItem(NAME_STORAGE_KEY, newName.trim());
    }
    setSplit({
      ...split,
      participants: split.participants.map((p) =>
        p.id === activeParticipantId ? { ...p, name: newName } : p
      ),
    });
  };

  const handleAddParticipant = async () => {
    if (!split) return;
    const nextNum = split.participants.length + 1;
    const friendName = `Friend ${nextNum}`;
    const joined = await joinSplit(split.id, friendName);
    if (joined) {
      setSplit(joined.split);
      setActiveParticipantId(joined.participant.id);
      return;
    }
    const newId = `p_${Date.now()}`;
    setSplit({
      ...split,
      participants: [...split.participants, { id: newId, name: friendName }],
    });
    setActiveParticipantId(newId);
  };

  const handleToggleClaim = async (itemId) => {
    if (!split) return;
    const target = split.items.find((it) => it.id === itemId);
    if (!target) return;

    const currentlyClaimed = (target.claimed_by || []).includes(activeParticipantId);
    const nextClaimed = !currentlyClaimed;

    const updatedItems = split.items.map((it) => {
      if (it.id !== itemId) return it;
      const list = it.claimed_by || [];
      return {
        ...it,
        claimed_by: nextClaimed
          ? [...list, activeParticipantId]
          : list.filter((pid) => pid !== activeParticipantId),
      };
    });
    setSplit({ ...split, items: updatedItems });

    const serverSplit = await toggleClaimOnServer(split.id, activeParticipantId, itemId, nextClaimed);
    if (serverSplit) {
      setSplit(serverSplit);
    }
  };

  const handleReset = () => {
    setSplit(null);
    setItems([]);
    setPreviewUrl('');
    setScanError('');
    setLinkError('');
    setServiceChargeSen(0);
    setTaxSen(0);
    setTotalSen(0);
    setPaymentQrRaw('');
    setPayeeName('');
    setPaymentLink('');
    window.history.replaceState({}, '', '/');
    navigate('home');
  };

  const shareUrl = split ? `${window.location.origin}/?split=${split.id}` : window.location.origin;

  return (
    <div className="min-h-screen max-w-[390px] mx-auto bg-light-surface flex flex-col relative">
      <Header showBack={view !== 'home'} onBack={goBack} onHome={() => navigate('home')} />

      {linkError && view === 'home' && (
        <div className="px-page-margin mb-gutter-sm">
          <div
            role="alert"
            className="w-full rounded-lg bg-light-warning-container border border-warm-orange/40 p-gutter-md flex items-center gap-gutter-sm text-light-on-warning-container"
          >
            <span className="material-symbols-outlined text-[20px] text-warm-orange shrink-0" aria-hidden="true">
              warning
            </span>
            <span className="font-label text-label-md flex-1">{linkError}</span>
          </div>
        </div>
      )}

      {view === 'home' && (
        <HomeView
          onFileSelected={handleFileSelected}
          onManual={handleManual}
          onSample={handleSample}
        />
      )}

      {view === 'review' && (
        <ReviewView
          scanning={scanning}
          scanError={scanError}
          previewUrl={previewUrl}
          currency={currency}
          items={items}
          serviceChargeSen={serviceChargeSen}
          taxSen={taxSen}
          totalSen={totalSen}
          paymentQrRaw={paymentQrRaw}
          payeeName={payeeName}
          paymentLink={paymentLink}
          onSetScanning={setScanning}
          onChangeCurrency={setCurrency}
          onChangeItems={setItems}
          onChangeCharges={(patch) => {
            if (patch.service_charge_sen !== undefined) setServiceChargeSen(patch.service_charge_sen);
            if (patch.tax_sen !== undefined) setTaxSen(patch.tax_sen);
            if (patch.total_sen !== undefined) setTotalSen(patch.total_sen);
          }}
          onChangePayment={(patch) => {
            if (patch.payment_qr_raw !== undefined) setPaymentQrRaw(patch.payment_qr_raw);
            if (patch.payee_name !== undefined) setPayeeName(patch.payee_name);
            if (patch.payment_link !== undefined) setPaymentLink(patch.payment_link);
          }}
          onCreateSplit={handleCreateSplit}
        />
      )}

      {view === 'share' && split && (
        <ShareView shareUrl={shareUrl} onPickDishes={() => navigate('claim')} />
      )}

      {view === 'claim' && split && (
        <ClaimView
          split={split}
          activeParticipantId={activeParticipantId}
          onNameChange={handleNameChange}
          onSwitchParticipant={setActiveParticipantId}
          onAddParticipant={handleAddParticipant}
          onToggleClaim={handleToggleClaim}
          onSeeResults={() => navigate('results')}
        />
      )}

      {view === 'results' && split && (
        <ResultsView
          split={split}
          activeParticipantId={activeParticipantId}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
