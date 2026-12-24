// Adds in the smallest unit to avoid floating point errors.
// 3 decimals suits KWD; it also works for 2-decimal currencies.
const SCALE = 1000;
const toUnits = (n) => Math.round(n * SCALE);

function calculateInvoice(records) {
  const sum = (key) => records.reduce((total, r) => total + toUnits(r[key]), 0);
  const parts = sum('partsCost');
  const labour = sum('labourCost');
  return {
    partsTotal: parts / SCALE,
    labourTotal: labour / SCALE,
    totalAmount: (parts + labour) / SCALE,
  };
}

module.exports = { calculateInvoice };
