/**
 * Backend API client for SplitSnap.
 * Calls FastAPI endpoints (/api/...) backed by Upstash Redis.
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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/scan', {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.detail || 'Could not read receipt. Please enter items manually.' };
    }
    return { ok: true, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, error: 'Scan timed out after 30s. Please enter items manually.' };
    }
    return { ok: false, error: 'Could not reach scanner. Please enter items manually.' };
  } finally {
    clearTimeout(timeout);
  }
}

export async function createSplit(payload) {
  const res = await fetch('/api/splits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Failed to create split');
  }
  return res.json();
}

export async function getSplit(splitId) {
  const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}`);
  if (!res.ok) return null;
  return res.json();
}

export async function joinSplit(splitId, name) {
  const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function toggleClaimOnServer(splitId, participantId, itemId, claimed) {
  const res = await fetch(`/api/splits/${encodeURIComponent(splitId)}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ participant_id: participantId, item_id: itemId, claimed }),
  });
  if (!res.ok) return null;
  return res.json();
}
