/**
 * Integer-sen split math with largest-remainder rounding.
 * Matches backend split_math.py contract from plan.md §6 & §8.
 */

export function toSen(val) {
  const n = typeof val === 'number' ? val : parseFloat(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

export function fmtMoney(sen, currency = 'RM') {
  const safeSen = Number.isFinite(sen) ? sen : 0;
  return `${currency} ${(safeSen / 100).toFixed(2)}`;
}

export function allocateProportionally(totalToDistribute, weights) {
  const n = weights.length;
  if (n === 0 || totalToDistribute === 0) return new Array(n).fill(0);

  const sumWeights = weights.reduce((a, b) => a + b, 0);
  if (sumWeights === 0) return new Array(n).fill(0);

  const exact = weights.map((w) => (totalToDistribute * w) / sumWeights);
  const floors = exact.map((x) => Math.floor(x));
  const remainder = totalToDistribute - floors.reduce((a, b) => a + b, 0);

  const order = exact
    .map((x, idx) => ({ idx, frac: x - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i += 1) {
    floors[order[i].idx] += 1;
  }
  return floors;
}

export function computeSplitSummary(split) {
  const participants = split.participants || [];
  const items = split.items || [];
  const taxSen = split.tax_sen || 0;
  const serviceChargeSen = split.service_charge_sen || 0;

  const pMap = {};
  participants.forEach((p) => {
    pMap[p.id] = {
      id: p.id,
      name: p.name || 'Guest',
      item_sen: 0,
      service_sen: 0,
      tax_sen: 0,
      total_sen: 0,
    };
  });

  let unclaimedCount = 0;
  let unclaimedSen = 0;

  items.forEach((item) => {
    const claimers = (item.claimed_by || []).filter((pid) => Boolean(pMap[pid]));
    if (claimers.length === 0) {
      unclaimedCount += 1;
      unclaimedSen += item.price_sen;
      return;
    }
    const shares = allocateProportionally(
      item.price_sen,
      claimers.map(() => 1)
    );
    claimers.forEach((pid, idx) => {
      pMap[pid].item_sen += shares[idx];
    });
  });

  const people = participants.map((p) => pMap[p.id]);
  const weights = people.map((p) => p.item_sen);
  const serviceShares = allocateProportionally(serviceChargeSen, weights);
  const taxShares = allocateProportionally(taxSen, weights);

  people.forEach((p, idx) => {
    p.service_sen = serviceShares[idx];
    p.tax_sen = taxShares[idx];
    p.total_sen = p.item_sen + p.service_sen + p.tax_sen;
  });

  return {
    people,
    unclaimed_count: unclaimedCount,
    unclaimed_sen: unclaimedSen,
    claimed_subtotal_sen: weights.reduce((a, b) => a + b, 0),
  };
}
