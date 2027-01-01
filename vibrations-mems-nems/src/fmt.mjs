// Number formatting shared by the page and the worked steps.
export const sig = (x, n = 3) => {
  if (!Number.isFinite(x)) return 'none';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-4) { const [m, e] = x.toExponential(n - 1).split('e'); return `${m.replace('-', '−')} × 10<sup>${e.replace('+', '').replace('-', '−')}</sup>`; }
  const d = Math.max(0, n - 1 - Math.floor(Math.log10(a)));
  return Number(x.toFixed(d)).toLocaleString('en-US', { minimumFractionDigits: a >= 1000 ? 0 : d, maximumFractionDigits: d }).replace('-', '−');
};
const PRE = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
export const eng = (x, unit, n = 3) => {
  if (!Number.isFinite(x)) return 'none';
  if (x === 0) return `0\u00a0${unit}`;
  const a = Math.abs(x) * (1 + 10 ** -n / 2), [s, p] = PRE.find(q => a >= q[0]) || PRE.at(-1);
  return `${sig(x / s, n)}\u00a0${p}${unit}`;
};
export const pct = (x, n = 3) => `${sig(100 * x, n)}%`;
