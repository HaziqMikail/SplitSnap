/**
 * EMVCo / DuitNow QR parser, amount injector, CRC-16/CCITT-FALSE calculator,
 * and PayPal.me URL builder.
 */

export function crc16CcittFalse(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i += 1) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function parseEmvcoTlv(payload) {
  if (typeof payload !== 'string' || payload.length < 12) return null;
  const fields = [];
  let idx = 0;
  while (idx + 4 <= payload.length) {
    const tag = payload.slice(idx, idx + 2);
    const lenStr = payload.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(lenStr)) return null;
    const len = parseInt(lenStr, 10);
    const valStart = idx + 4;
    const valEnd = valStart + len;
    if (valEnd > payload.length) return null;
    const value = payload.slice(valStart, valEnd);
    fields.push({ tag, value });
    idx = valEnd;
  }
  if (idx !== payload.length) return null;
  // Must have Payload Format Indicator (00) and CRC (63)
  const has00 = fields.some((f) => f.tag === '00');
  const has63 = fields.some((f) => f.tag === '63');
  if (!has00 || !has63) return null;
  return fields;
}

export function serializeEmvcoTlv(fields) {
  return fields
    .map(({ tag, value }) => `${tag}${String(value.length).padStart(2, '0')}${value}`)
    .join('');
}

export function extractPayeeName(rawQr) {
  const fields = parseEmvcoTlv(rawQr);
  if (!fields) return '';
  const tag59 = fields.find((f) => f.tag === '59');
  return tag59 ? tag59.value.trim() : '';
}

export function isValidEmvcoQr(rawQr) {
  return parseEmvcoTlv(rawQr) !== null;
}

/**
 * Return a new EMVCo QR string with Tag 54 (Transaction Amount) set to amountSen,
 * Tag 01 set to "12" (dynamic), and Tag 63 CRC-16 recalculated.
 */
export function buildDuitNowQrWithAmount(rawQr, amountSen) {
  const fields = parseEmvcoTlv(rawQr);
  if (!fields) return null;

  const amountStr = (Math.max(0, amountSen) / 100).toFixed(2);
  const filtered = fields.filter((f) => f.tag !== '54' && f.tag !== '63');

  // Update Tag 01 (Point of Initiation Method) to 12 when amount > 0
  const updated = filtered.map((f) =>
    f.tag === '01' && amountSen > 0 ? { tag: '01', value: '12' } : f
  );

  if (amountSen > 0) {
    // Insert Tag 54 in standard tag order (before Tag 58 or at end before 63)
    const insertIdx = updated.findIndex((f) => parseInt(f.tag, 10) > 54);
    const tag54 = { tag: '54', value: amountStr };
    if (insertIdx === -1) {
      updated.push(tag54);
    } else {
      updated.splice(insertIdx, 0, tag54);
    }
  }

  const bodyWithoutCrc = `${serializeEmvcoTlv(updated)}6304`;
  const crc = crc16CcittFalse(bodyWithoutCrc);
  return `${bodyWithoutCrc}${crc}`;
}

/**
 * Normalize a PayPal.me link and append the exact amount.
 * Accepts "paypal.me/name", "https://www.paypal.me/name/", or "@name".
 */
export function buildPayPalMeUrl(rawLink, amountSen, currency = 'MYR') {
  const trimmed = (rawLink || '').trim();
  if (!trimmed) return '';

  let handle = trimmed
    .replace(/^https?:\/\/(www\.)?paypal\.me\//i, '')
    .replace(/^paypal\.me\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0]
    .trim();

  if (!handle) return '';
  if (amountSen <= 0) return `https://paypal.me/${handle}`;

  const amountStr = (amountSen / 100).toFixed(2);
  const currCode = currency === 'RM' ? 'MYR' : currency;
  return `https://paypal.me/${handle}/${amountStr}${currCode}`;
}
