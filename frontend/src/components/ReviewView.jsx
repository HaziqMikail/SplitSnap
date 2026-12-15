import { useRef, useState } from 'react';
import jsQR from 'jsqr';
import { extractPayeeName, isValidEmvcoQr } from '../lib/emvcoQr';
import { fmtMoney, toSen } from '../lib/splitMath';

export function computeChargeSen(charge, itemsSumSen) {
  if (charge.mode === 'percent') {
    const pct = Number(charge.percent) || 0;
    return Math.max(0, Math.round((itemsSumSen * pct) / 100));
  }
  return Math.max(0, Number(charge.amount_sen) || 0);
}

export default function ReviewView({
  scanning,
  scanError,
  previewUrl,
  currency,
  items,
  charges,
  totalSen,
  paymentQrRaw,
  payeeName,
  paymentLink,
  onSetScanning,
  onChangeCurrency,
  onChangeItems,
  onChangeChargesList,
  onChangeTotalSen,
  onChangePayment,
  onCreateSplit,
}) {
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [qrError, setQrError] = useState('');
  const qrInputRef = useRef(null);

  const itemsSumSen = items.reduce((sum, it) => sum + it.price_sen, 0);
  const chargesSumSen = charges.reduce((sum, c) => sum + computeChargeSen(c, itemsSumSen), 0);
  const computedTotalSen = itemsSumSen + chargesSumSen;
  const mismatch = totalSen > 0 && Math.abs(computedTotalSen - totalSen) > 1;

  const handleQrFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQrError('');

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 1000;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded?.data) {
          setQrError('Could not detect a QR code in that image. Try cropping closer to the QR.');
          return;
        }
        if (!isValidEmvcoQr(decoded.data)) {
          setQrError('That QR is not a valid EMVCo / DuitNow QR. You can paste a PayPal.me link instead.');
          return;
        }
        onChangePayment({
          payment_qr_raw: decoded.data,
          payee_name: extractPayeeName(decoded.data),
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setQrError('Could not load that image.');
    };
    img.src = url;
  };

  const addItem = () => {
    const newId = `item_${Date.now()}`;
    onChangeItems([...items, { id: newId, name: '', price_sen: 0, claimed_by: [] }]);
    setEditingId(newId);
  };

  const updateItem = (id, patch) => {
    onChangeItems(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const deleteItem = (id) => {
    onChangeItems(items.filter((it) => it.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const addCharge = () => {
    onChangeChargesList([
      ...charges,
      { id: `tax_${Date.now()}`, label: 'Other tax', mode: 'percent', percent: 0, amount_sen: 0 },
    ]);
  };

  const updateCharge = (id, patch) => {
    onChangeChargesList(charges.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const deleteCharge = (id) => {
    onChangeChargesList(charges.filter((c) => c.id !== id));
  };

  const handleCreate = async () => {
    if (items.length === 0 || submitting) return;
    setSubmitting(true);
    setEditingId(null);
    await onCreateSplit();
    setSubmitting(false);
  };

  if (scanning) {
    return (
      <main className="flex-1 px-page-margin pb-section flex flex-col items-center justify-center">
        <div className="w-full max-w-md bg-light-surface-container-lowest rounded-lg p-gutter-xl border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col items-center text-center gap-gutter-lg">
          {previewUrl && (
            <div className="w-full max-h-48 overflow-hidden rounded-md border border-light-outline-variant">
              <img src={previewUrl} alt="Receipt preview" className="w-full h-48 object-cover" />
            </div>
          )}
          <div className="w-16 h-16 rounded-full bg-light-primary-container text-fresh-green inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              document_scanner
            </span>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Reading your receipt...
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Detecting dishes, service charge, and taxes
            </p>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-fresh-green animate-scan-bar" />
          </div>
          <button
            type="button"
            onClick={() => onSetScanning(false)}
            className="min-h-[40px] px-gutter-lg rounded-full text-light-on-surface-variant font-label text-label-md hover:text-light-on-surface underline underline-offset-4"
          >
            Skip to manual edit
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 px-page-margin pb-32 flex flex-col gap-gutter-lg">
      <section className="flex flex-col gap-gutter-lg">
        <div className="flex items-baseline justify-between">
          <h1 className="font-headline text-headline-md text-light-on-surface">Check your items</h1>
          <span className="font-label text-label-md text-light-on-surface-variant">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {scanError && (
          <div
            role="alert"
            className="w-full rounded-lg bg-light-error-container border border-light-error/30 p-gutter-lg flex items-center gap-gutter-md text-light-on-error-container"
          >
            <span className="material-symbols-outlined text-[22px] text-light-error shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md flex-1">{scanError}</span>
          </div>
        )}

        {mismatch && (
          <div
            role="alert"
            className="w-full rounded-lg bg-light-warning-container border border-warm-orange/40 p-gutter-lg flex items-center justify-between gap-gutter-md text-light-on-warning-container"
          >
            <div className="flex items-center gap-gutter-md min-w-0">
              <span
                className="material-symbols-outlined text-[22px] text-warm-orange shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                warning
              </span>
              <span className="font-label text-label-md">
                Items + taxes = {fmtMoney(computedTotalSen, currency)}, but Receipt total is{' '}
                {fmtMoney(totalSen, currency)}.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChangeTotalSen(computedTotalSen)}
              className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest border border-warm-orange/40 font-label text-label-sm shrink-0 hover:opacity-90"
            >
              Use {fmtMoney(computedTotalSen, currency)}
            </button>
          </div>
        )}

        {/* Editable Items Card */}
        <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] overflow-hidden flex flex-col">
          <div className="divide-y divide-light-outline-variant">
            {items.length === 0 && (
              <p className="p-gutter-lg text-center font-body text-body-md text-light-on-surface-variant">
                No items yet. Tap &ldquo;Add item&rdquo; below to start.
              </p>
            )}
            {items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm min-h-[60px]"
                >
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        placeholder="Item name"
                        value={item.name}
                        onChange={(e) => updateItem(item.id, { name: e.target.value })}
                        className="flex-1 min-w-0 min-h-[44px] rounded-md border border-light-outline px-gutter-sm text-body-md text-light-on-surface focus:border-fresh-green focus:outline-none"
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={(item.price_sen / 100).toFixed(2)}
                        onChange={(e) => updateItem(item.id, { price_sen: toSen(e.target.value) })}
                        className="w-24 min-h-[44px] rounded-md border border-light-outline px-gutter-sm text-right text-body-md text-light-on-surface tabular-nums focus:border-fresh-green focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Save item"
                        className="w-[48px] h-[48px] rounded-full text-fresh-green hover:bg-light-primary-container/50 inline-flex items-center justify-center shrink-0"
                      >
                        <span className="material-symbols-outlined text-[20px]">check</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="font-title text-title-md text-light-on-surface truncate">
                          {item.name || 'Unnamed item'}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                          {fmtMoney(item.price_sen, currency)}
                        </span>
                      </div>
                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingId(item.id)}
                          aria-label={`Edit ${item.name}`}
                          className="w-[48px] h-[48px] rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface inline-flex items-center justify-center transition-colors"
                        >
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="w-[48px] h-[48px] rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error inline-flex items-center justify-center transition-colors"
                        >
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-gutter-md border-t border-light-outline-variant bg-light-surface-container-low/50">
            <button
              type="button"
              onClick={addItem}
              className="w-full min-h-[48px] px-gutter-lg rounded-full text-light-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm hover:bg-light-primary-container/50 active:scale-[0.98] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add
              </span>
              <span>Add item</span>
            </button>
          </div>
        </div>

        {/* Taxes, Charges, and Total Card */}
        <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <label htmlFor="currency-input" className="font-body text-body-md text-light-on-surface-variant">
              Currency
            </label>
            <input
              id="currency-input"
              type="text"
              maxLength={5}
              value={currency}
              onChange={(e) => onChangeCurrency(e.target.value.toUpperCase() || 'RM')}
              className="min-h-[40px] w-24 rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md text-center font-title text-title-md text-light-on-surface focus:border-fresh-green focus:ring-2 focus:ring-fresh-green/20 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-body-md text-light-on-surface-variant">
            <span>Items subtotal</span>
            <span className="font-title text-title-md text-light-on-surface tabular-nums">
              {fmtMoney(itemsSumSen, currency)}
            </span>
          </div>

          <div className="h-px bg-light-outline-variant" />

          {/* Dynamic Tax & Charge Rows (% or exact amount) */}
          <div className="flex flex-col gap-gutter-md">
            {charges.map((c) => {
              const effectiveSen = computeChargeSen(c, itemsSumSen);
              const isPct = c.mode === 'percent';
              return (
                <div key={c.id} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">
                    <input
                      type="text"
                      value={c.label}
                      placeholder="Tax or charge name"
                      onChange={(e) => updateCharge(c.id, { label: e.target.value })}
                      className="flex-1 min-w-0 min-h-[40px] rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-sm text-body-md text-light-on-surface focus:border-fresh-green focus:outline-none"
                    />

                    {/* % vs Currency Toggle */}
                    <div className="inline-flex rounded-md bg-light-surface-container-low p-0.5 border border-light-outline-variant shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCharge(c.id, { mode: 'percent' })}
                        className={`px-2.5 min-h-[34px] rounded text-label-sm font-label transition-colors ${
                          isPct
                            ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                            : 'text-light-on-surface-variant'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCharge(c.id, { mode: 'amount', amount_sen: effectiveSen })
                        }
                        className={`px-2.5 min-h-[34px] rounded text-label-sm font-label transition-colors ${
                          !isPct
                            ? 'bg-light-surface-container-lowest text-light-primary shadow-sm'
                            : 'text-light-on-surface-variant'
                        }`}
                      >
                        {currency}
                      </button>
                    </div>

                    {/* Value Input */}
                    <div className="relative w-24 shrink-0">
                      {isPct ? (
                        <>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={c.percent}
                            onChange={(e) =>
                              updateCharge(c.id, { percent: Math.max(0, parseFloat(e.target.value) || 0) })
                            }
                            className="min-h-[40px] w-full rounded-md bg-light-surface-container-low border border-light-outline-variant pl-2 pr-6 text-right font-title text-title-md text-light-on-surface tabular-nums focus:border-fresh-green focus:outline-none"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 font-label text-label-sm text-light-on-surface-variant">
                            %
                          </span>
                        </>
                      ) : (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={(c.amount_sen / 100).toFixed(2)}
                          onChange={(e) => updateCharge(c.id, { amount_sen: toSen(e.target.value) })}
                          className="min-h-[40px] w-full rounded-md bg-light-surface-container-low border border-light-outline-variant px-2 text-right font-title text-title-md text-light-on-surface tabular-nums focus:border-fresh-green focus:outline-none"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteCharge(c.id)}
                      aria-label={`Remove ${c.label}`}
                      className="w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error inline-flex items-center justify-center shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  {isPct && (
                    <div className="flex justify-end pr-10">
                      <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                        = {fmtMoney(effectiveSen, currency)}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addCharge}
            className="w-full min-h-[42px] rounded-full border border-dashed border-light-outline text-light-primary font-label text-label-md inline-flex items-center justify-center gap-gutter-xs hover:bg-light-primary-container/30 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Add tax or charge</span>
          </button>

          <div className="h-px bg-light-outline-variant" />

          <div className="flex items-center justify-between gap-gutter-md">
            <div>
              <label htmlFor="receipt-total-input" className="font-title text-title-lg text-light-on-surface block">
                Total
              </label>
              <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                Calculated: {fmtMoney(computedTotalSen, currency)}
              </span>
            </div>
            <div className="relative w-36">
              <span className="absolute left-gutter-md top-1/2 -translate-y-1/2 font-label text-label-md text-light-on-surface-variant">
                {currency}
              </span>
              <input
                id="receipt-total-input"
                type="number"
                step="0.01"
                min="0"
                placeholder={(computedTotalSen / 100).toFixed(2)}
                value={totalSen > 0 ? (totalSen / 100).toFixed(2) : ''}
                onChange={(e) => onChangeTotalSen(toSen(e.target.value))}
                className="min-h-[48px] w-full rounded-md bg-light-surface-container-lowest border border-light-outline pl-12 pr-gutter-md text-right font-headline text-headline-md text-light-on-surface tabular-nums focus:border-fresh-green focus:ring-2 focus:ring-fresh-green/20 focus:outline-none"
              />
            </div>
          </div>
        </article>

        {/* Optional Payment QR / PayPal.me Card */}
        <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-title text-title-md text-light-on-surface">
              Receive payment <span className="font-body text-body-md text-light-on-surface-variant">(optional)</span>
            </h2>
            <p className="font-body text-label-sm text-light-on-surface-variant mt-gutter-xs">
              Give each friend a QR pre-filled with their exact share.
            </p>
          </div>

          <input
            ref={qrInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleQrFile}
          />

          {paymentQrRaw ? (
            <div className="rounded-md bg-light-primary-container/50 border border-fresh-green/30 p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span
                  className="material-symbols-outlined text-[20px] text-fresh-green shrink-0"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  qr_code_2
                </span>
                <div className="min-w-0">
                  <p className="font-label text-label-md text-light-on-primary-container truncate">
                    DuitNow QR ready
                  </p>
                  {payeeName && (
                    <p className="font-body text-label-sm text-light-on-primary-container/80 truncate">
                      Pay to: {payeeName}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChangePayment({ payment_qr_raw: '', payee_name: '' })}
                className="px-gutter-sm py-gutter-xs rounded-full text-label-sm font-label text-light-error hover:bg-light-error-container shrink-0"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => qrInputRef.current?.click()}
              className="w-full min-h-[48px] px-gutter-lg rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md inline-flex items-center justify-center gap-gutter-sm hover:bg-light-surface-container active:scale-[0.99] transition-colors"
            >
              <span className="material-symbols-outlined text-[20px] text-fresh-green" aria-hidden="true">
                qr_code_scanner
              </span>
              <span>Upload DuitNow QR (Malaysia)</span>
            </button>
          )}

          {qrError && (
            <p role="alert" className="font-body text-label-sm text-light-error">
              {qrError}
            </p>
          )}

          <label className="w-full flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Or PayPal.me link (global fallback)
            </span>
            <input
              type="text"
              placeholder="paypal.me/yourname"
              value={paymentLink}
              onChange={(e) => onChangePayment({ payment_link: e.target.value })}
              className="min-h-[44px] w-full rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-fresh-green focus:ring-2 focus:ring-fresh-green/20 focus:outline-none"
            />
          </label>

          <p className="font-body text-label-sm text-light-on-surface-variant">
            Only people with this split link can see your payment details. Expires in 24h.
          </p>
        </article>
      </section>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-xl lg:max-w-2xl bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-lg shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)] z-20">
        <button
          type="button"
          disabled={items.length === 0 || submitting}
          onClick={handleCreate}
          className="w-full min-h-[52px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-sm hover:opacity-95 active:scale-[0.98] disabled:opacity-50 transition-[transform,opacity] duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-green focus-visible:ring-offset-2"
        >
          <span>{submitting ? 'Creating...' : 'Create split link'}</span>
        </button>
      </div>
    </main>
  );
}
