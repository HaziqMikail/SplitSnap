/**
 * Backend-ready API client for SplitSnap.
 * Calls FastAPI endpoints (/api/...) when available and falls back cleanly
 * to local session state while backend routes are still being built.
 */

export const SAMPLE_RECEIPT = {
  currency: 'RM',
  items: [
    { id: 'item_1', name: 'Nasi Lemak Ayam', price_sen: 1400, claimed_by: [] },
    { id: 'item_2', name: 'Garlic Naan Basket', price_sen: 1860, claimed_by: [] },
    { id: 'item_3', name: 'Butter Chicken', price_sen: 2400, claimed_by: [] },
    { id: 'item_4', name: 'Char Kway Teow', price_sen: 1000, claimed_by: [] },
    { id: 'item_5', name: 'Iced Milo', price_sen: 800, claimed_by: [] },
    { id: 'item_6', name: 'Keropok Lekor', price_sen: 1000, claimed_by: [] },
  ],
  service_charge_sen: 846,
  tax_sen: 508,
  total_sen: 9814,
};

export async function scanReceipt(file) {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/scan', { method: 'POST', body: form });
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {
    // Fallback to sample data until POST /api/scan is implemented
  }
  await new Promise((r) => setTimeout(r, 900));
  return { ...SAMPLE_RECEIPT, items: SAMPLE_RECEIPT.items.map((it) => ({ ...it })) };
}

export async function createSplit(payload) {
  try {
    const res = await fetch('/api/splits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {}
  const id = Math.random().toString(36).slice(2, 10);
  return { id, ...payload };
}

export async function getSplit(splitId) {
  try {
    const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}`);
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {}
  return null;
}

export async function joinSplit(splitId, name) {
  try {
    const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {}
  return { id: `p_${Date.now()}`, name };
}

export async function toggleClaimOnServer(splitId, participantId, itemId, claimed) {
  try {
    const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participant_id: participantId, item_id: itemId, claimed }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {}
  return null;
}
