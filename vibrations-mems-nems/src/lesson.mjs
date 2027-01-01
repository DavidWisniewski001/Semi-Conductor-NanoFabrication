// Controls, results and plots for each problem. No physics and no words: those are in model.mjs and text.en.mjs.
import * as M from './model.mjs';
import { sig, eng, pct } from './fmt.mjs';
import { T } from './text.en.mjs';
import { FIGS } from './figs.mjs';

const range = (a, b, n, f, log) => Array.from({ length: n + 1 }, (_, i) => { const x = log ? a * (b / a) ** (i / n) : a + (b - a) * i / n; return [x, f(x)]; });
const memo = new Map();
const cached = (key, fn) => { if (!memo.has(key)) { if (memo.size > 80) memo.clear(); memo.set(key, fn()); } return memo.get(key); };
const u = T.ui, t = T.p;

export const PROBLEMS = [
  {
    id: 'scaling', group: 0,
    controls: [
      { k: 'L', min: 1e-5, max: 0.5, def: 5e-4, log: true, show: v => eng(v, 'm') },
      { k: 'slender', min: 20, max: 200, step: 5, def: 100, show: v => sig(v) },
      { k: 'ends', options: ['cf', 'cc', 'hh'], def: 'cf' }, { k: 'mat', options: ['si', 'sin', 'al'], def: 'si' }],
    calc: s => M.scaling(s), extra: s => M.MATERIALS[s.mat],
    outputs: [{ k: 'f', show: o => eng(o.f, 'Hz'), main: true }, { k: 'T', show: o => eng(o.T, 's') }, { k: 'h', show: o => eng(o.h, 'm') }, { k: 'Om', show: o => sig(o.Om, 4) }, { k: 'big', show: o => eng(o.big, 'Hz') }],
    plots: [{ k: 'a', data: (s, o) => ({ x: { min: 1e-5, max: 0.5, log: true, show: v => eng(v, 'm', 2) }, y: { min: 1, max: 1e8, log: true, show: v => eng(v, 'Hz', 2) },
      series: [{ k: 'now', c: 1, pts: range(1e-5, 0.5, 40, L => M.scaling({ ...s, L }).f, true) }], dot: [s.L, o.f] }) }],
  },
  {
    id: 'support', group: 0,
    controls: [{ k: 'K', min: 1, max: 1e5, def: 100, log: true, show: v => sig(v) }, { k: 'at', min: 0.1, max: 0.95, step: 0.01, def: 0.5, show: v => v.toFixed(2) }, { k: 'ends', options: ['cc', 'cf', 'hh'], def: 'cc' }],
    calc: s => M.support(s),
    outputs: [{ k: 'Om', show: o => sig(o.Om, 5), main: true }, { k: 'gain', show: o => `${sig(o.gain)} ×` }, { k: 'move', show: o => o.move < 5e-4 ? '0%' : pct(o.move, 2) }, { k: 'bare', show: o => sig(o.bare, 5) }, { k: 'second', show: o => sig(o.second, 5) }],
    plots: [
      { k: 'a', data: (s, o) => ({ x: { min: 0, max: 1 }, y: { min: -1, max: 1 }, series: [{ k: 'bare', c: 0, name: t.support.plots.a.bare, pts: flip(o.shape1) }, { k: 'now', c: 1, name: u.nowSeries, pts: flip(o.shape) }], vline: { x: s.at } }) },
      { k: 'b', data: (s, o) => ({ x: { min: 0, max: 1 }, y: { min: 0, max: 2.75 }, series: [{ k: 'second', c: 0, name: t.support.plots.b.second, pts: [[0, o.second], [1, o.second]] }, { k: 'now', c: 1, name: u.nowSeries, pts: cached(`sup${s.K}${s.ends}`, () => range(0.02, 0.98, 32, at => M.beamModes({ ends: s.ends, spring: { K: s.K, at }, perSeg: 6 })[0].Omega / Math.PI)) }], dot: [s.at, o.Om] }) }],
  },
  {
    id: 'weigh', group: 0,
    controls: [{ k: 'r', min: 0.001, max: 1, def: 0.1, log: true, show: v => pct(v) }, { k: 'at', min: 0.2, max: 1, step: 0.01, def: 1, show: v => v.toFixed(2) }, { k: 'L', min: 5e-5, max: 3e-4, step: 1e-5, def: 1e-4, show: v => eng(v, 'm') }],
    calc: s => { const g = { L: s.L, h: 1e-6, b: 20e-6 }, mb = 2330 * s.L * 2e-11, o = M.weigh({ ...g, dm: s.r * mb, at: s.at }); return { ...o, dm: s.r * mb, drop: o.df / o.f0 }; },
    outputs: [{ k: 'f', show: o => eng(o.f, 'Hz', 4), main: true }, { k: 'f0', show: o => eng(o.f0, 'Hz', 4) }, { k: 'drop', show: o => pct(o.drop) }, { k: 'dm', show: o => eng(o.dm * 1e3, 'g') }, { k: 'perPg', show: o => eng(o.perPg, 'Hz') }, { k: 'err', show: (o, s) => s.at > 0.999 ? pct(o.err, 2) : t.weigh.onlyTip }],
    plots: [
      { k: 'a', data: (s, o) => { const pts = cached(`wa${s.r}`, () => range(0.05, 1, 24, at => dropPct(s.r, at))); return { x: { min: 0, max: 1 }, y: { min: 0, max: top(pts) }, series: [{ k: 'now', c: 1, pts }], dot: [s.at, 100 * o.drop] }; } },
      { k: 'b', data: (s, o) => { const pts = cached(`wb${s.at}`, () => range(0.001, 1, 24, r => dropPct(r, s.at), true)); return { x: { min: 0.001, max: 1, log: true, show: v => pct(v, 1) }, y: { min: 0, max: top(pts) }, series: [{ k: 'now', c: 1, pts }], dot: [s.r, 100 * o.drop] }; } }],
  },
  {
    id: 'stress', group: 0,
    controls: [{ k: 'e', min: -0.05, max: 0.3, step: 0.002, def: 0.1, show: v => `${v.toFixed(3).replace('-', '−')}%` }, { k: 'slender', min: 50, max: 300, step: 10, def: 100, show: v => sig(v) }],
    calc: s => { const o = M.stress({ strain: s.e / 100, L: 1e-4, slender: s.slender }); return { ...o, rel: o.f / o.f0 }; },
    outputs: [{ k: 'f', show: o => o.buckled ? t.stress.buckled : eng(o.f, 'Hz'), main: true }, { k: 'rel', show: o => o.buckled ? t.stress.buckled : `${sig(o.rel)} ×` }, { k: 'S', show: o => sig(o.S) }, { k: 'sigma', show: o => eng(o.sigma, 'Pa') }, { k: 'crit', show: o => pct(o.crit) }],
    warn: o => o.buckled && t.stress.limits,
    plots: [{ k: 'a', data: (s, o) => { const lo = Math.max(-0.05, 100 * o.crit * 0.9999);
      const pts = cached(`st${s.slender}`, () => range(0, 1, 34, x => x).map(([x]) => { const e = lo + (0.3 - lo) * x * x, q = M.stress({ strain: e / 100, L: 1e-4, slender: s.slender }); return [e, q.f / q.f0]; }));
      return { x: { min: -0.05, max: 0.3 }, y: { min: 0, max: top(pts) }, series: [{ k: 'now', c: 1, pts }], dot: [s.e, o.rel], vline: 100 * o.crit > -0.05 ? { x: 100 * o.crit, name: t.stress.plots.a.crit } : null }; } }],
  },
  {
    id: 'plate', group: 0,
    controls: [{ k: 'a', min: 1e-5, max: 5e-4, def: 1e-4, log: true, show: v => eng(v, 'm') }, { k: 'h', min: 2e-7, max: 1e-5, def: 2e-6, log: true, show: v => eng(v, 'm') }, { k: 'edge', options: ['clamped', 'hinged'], def: 'clamped' }, { k: 'mode', options: ['01', '11', '21', '02', '12'], def: '01' }],
    calc: s => ({ ...M.plate({ a: s.a, h: s.h, edge: s.edge, n: +s.mode[0], m: +s.mode[1] }), thin: s.h / s.a }),
    outputs: [{ k: 'f', show: o => eng(o.f, 'Hz'), main: true }, { k: 'O2', show: o => sig(o.O2, 5) }, { k: 'ratio', show: o => `${sig(o.ratio)} ×` }, { k: 'lines', show: o => o.lines || t.plate.none, val: o => o.lines }, { k: 'nodes', show: o => o.nodes.length ? `${o.nodes.length}, ${t.plate.at} ${o.nodes.map(r => r.toFixed(3)).join(', ')}` : t.plate.none, val: o => o.nodes.length }, { k: 'thin', show: o => sig(o.thin, 2) }],
    warn: o => o.thin > 0.1 && t.plate.thick,
    plots: [{ k: 'a', data: (s, o) => ({ x: { min: 0, max: 1 }, y: { min: -1, max: 1 }, series: [{ k: 'now', c: 1, pts: o.prof }] }) }],
  },
  {
    id: 'quality', group: 1,
    controls: [{ k: 'zeta', min: 0.01, max: 0.5, def: 0.05, log: true, show: v => sig(v) }, { k: 'Om', min: 0, max: 2, step: 0.01, def: 1, show: v => v.toFixed(2) }],
    calc: s => { const o = M.resonance(s); return { ...o, region: Math.abs(1 - s.Om ** 2) < 2 * s.zeta * s.Om ? 'c' : s.Om < 1 ? 'k' : 'm' }; },
    outputs: [{ k: 'H', show: o => sig(o.H), main: true }, { k: 'phase', show: o => `${sig(o.phase)}°` }, { k: 'Q', show: o => Number.isFinite(o.Q) ? sig(o.Q) : t.quality.noBand }, { k: 'Bw', show: o => Number.isFinite(o.Bw) ? sig(o.Bw) : t.quality.noBand }, { k: 'Qa', show: o => sig(o.Qa) }, { k: 'region', show: o => t.quality.regions[o.region], val: o => o.region }],
    plots: [
      { k: 'a', data: (s, o) => ({ x: { min: 0, max: 2 }, y: { min: 0, max: Math.max(12, o.Hmax * 1.05) }, series: [{ k: 'book', c: 0, name: u.bookSeries, pts: range(0, 2, 400, x => M.H(x, 0.05)) }, { k: 'now', c: 1, name: u.nowSeries, pts: range(0, 2, 400, x => M.H(x, s.zeta)) }], dot: [s.Om, o.H] }) },
      { k: 'b', data: (s, o) => ({ x: { min: 0, max: 2 }, y: { min: 0, max: 180 }, series: [{ k: 'book', c: 0, name: u.bookSeries, pts: range(0, 2, 200, x => M.theta(x, 0.05)) }, { k: 'now', c: 1, name: u.nowSeries, pts: range(0, 2, 200, x => M.theta(x, s.zeta)) }], dot: [s.Om, o.phase] }) }],
  },
  {
    id: 'squeeze', group: 1,
    controls: [{ k: 'gap', min: 2e-6, max: 1.5e-5, step: 1e-7, def: 5e-6, show: v => eng(v, 'm') }, { k: 'P', min: 1e3, max: 1e5, def: 1e5, log: true, show: v => eng(v, 'Pa') }, { k: 'side', min: 5e-4, max: 1.5e-3, step: 5e-5, def: 1e-3, show: v => eng(v, 'm') }],
    calc: s => { const o = M.squeeze(s), q = o.Sk / o.Sd; return { ...o, regime: q > 0.9 && q < 1.1 ? 'both' : o.regime }; },
    outputs: [{ k: 'Q', show: o => sig(o.Q), main: true }, { k: 'f', show: o => eng(o.f, 'Hz', 4) }, { k: 'sn', show: o => sig(o.sn) }, { k: 'rk', show: o => sig(o.rk) }, { k: 'Kn', show: o => sig(o.Kn) }, { k: 'regime', show: o => t.squeeze.regimes[o.regime], val: o => o.regime }],
    plots: [
      { k: 'a', data: (s, o) => { const book = cached('sqb', () => { const f = M.squeezeH(21.63, 0.1); return range(0.9, 1.15, 160, f); }), f = M.squeezeH(o.sn, o.rk);
        const pts = [...range(0.9, 1.15, 120, f), ...range(o.Opk * (1 - 4 / o.Q), o.Opk * (1 + 4 / o.Q), 60, f)].filter(p => p[0] >= 0.9 && p[0] <= 1.15).sort((a, b) => a[0] - b[0]);
        return { x: { min: 0.9, max: 1.15 }, y: { min: 1, max: Math.max(100, top(pts)), log: true, show: v => sig(v, 1) }, series: [{ k: 'book', c: 0, name: u.bookSeries, pts: book }, { k: 'now', c: 1, name: u.nowSeries, pts }] }; } },
      { k: 'b', data: (s, o) => { const c = cached('sqs', () => range(0.1, 1000, 60, x => M.squeezeS(x), true)); return { x: { min: 0.1, max: 1000, log: true, show: v => sig(v, 1) }, y: { min: 0, max: 1 },
        series: [{ k: 'k', c: 1, name: t.squeeze.plots.b.k, pts: c.map(p => [p[0], p[1].k]) }, { k: 'd', c: 2, name: t.squeeze.plots.b.d, pts: c.map(p => [p[0], p[1].d]) }], vline: { x: o.sn * o.Opk, name: u.nowSeries } }; } }],
  },
  {
    id: 'electro', group: 2,
    controls: [{ k: 'V', min: 0, max: 8, step: 0.01, def: 5.59, show: v => `${v.toFixed(2)} V` }, { k: 'gap', min: 1e-6, max: 4e-6, step: 1e-7, def: 2e-6, show: v => eng(v, 'm') }, { k: 'zeta', min: 0.02, max: 1, def: 0.15, log: true, show: v => sig(v) }],
    calc: s => M.electro(s),
    outputs: [{ k: 'On', show: o => o.stuck ? t.electro.stuck : sig(o.On), main: true }, { k: 'w', show: o => o.stuck ? t.electro.stuck : pct(o.w) }, { k: 'wmax', show: o => o.hit ? t.electro.hit : pct(o.wmax) }, { k: 'Vs', show: o => `${sig(o.Vs)} V` }, { k: 'Vd', show: o => `${sig(o.Vd)} V` }, { k: 'g', show: o => sig(o.g, 4) }],
    plots: [
      { k: 'a', data: (s, o) => ({ x: { min: 0, max: 40 }, y: { min: 0, max: 1 }, series: [...(o.stuck ? [] : [{ k: 'rest', c: 0, name: t.electro.plots.a.rest, pts: [[0, o.w], [40, o.w]] }]), { k: 'now', c: 1, name: u.nowSeries, pts: o.run.pts }] }) },
      { k: 'b', data: (s, o) => { const top = Math.min(o.Vs, 8), pts = range(0, 1, 60, x => x).map(([x]) => { const V = top * (1 - (1 - x) ** 2) * 0.99999, g = M.PULL * (V / o.Vs) ** 2, w = M.restPoint(g); return [V, Math.sqrt(Math.max(0, 1 - 2 * g / (1 - w) ** 3))]; });
        return { x: { min: 0, max: 8 }, y: { min: 0, max: 1 }, series: [{ k: 'now', c: 1, pts }], dot: o.stuck ? null : [s.V, o.On] }; } }],
  },
  {
    id: 'filter', group: 2,
    controls: [{ k: 'k21', min: 0.001, max: 0.02, step: 0.0005, def: 0.006, show: v => pct(v) }, { k: 'zeta', min: 0.0005, max: 0.005, step: 0.0001, def: 0.0015, show: v => v.toFixed(4) }],
    calc: s => M.filter({ ...s, fn: 1e6 }),
    outputs: [{ k: 'ripple', show: o => o.humps === 2 ? `${sig(o.ripple, 4)} dB` : t.filter.merged, main: true }, { k: 'Bw', show: o => o.split ? t.filter.split : eng(o.BwHz, 'Hz'), val: o => o.split ? 'split' : o.Bw }, { k: 'f1', show: o => `${(o.f1 / 1e6).toFixed(4)} MHz` }, { k: 'f2', show: o => `${(o.f2 / 1e6).toFixed(4)} MHz` }, { k: 'Hm', show: o => sig(o.Hm) }],
    plots: [{ k: 'a', data: (s, o) => { const db = (k, z, m) => x => 20 * Math.log10(M.filterH(x, k, z) / m), b = cached('fb', () => { const q = M.filter({ k21: 0.006, zeta: 0.0015, fn: 1 }); return range(0.97, 1.04, 500, db(0.006, 0.0015, q.max)); });
      return { x: { min: 0.97, max: 1.04 }, y: { min: -45, max: 0 }, series: [{ k: 'book', c: 0, name: u.bookSeries, pts: b }, { k: 'now', c: 1, name: u.nowSeries, pts: range(0.97, 1.04, 700, db(s.k21, s.zeta, o.max)) }] }; } }],
  },
  {
    id: 'harvest', group: 2,
    controls: [{ k: 'Om', min: 0.5, max: 2.5, step: 0.01, def: 1, show: v => v.toFixed(2) }, { k: 'R', min: 1e3, max: 3e6, def: 3700, log: true, show: v => eng(v, 'Ω') }, { k: 'zeta', min: 0.01, max: 0.1, step: 0.005, def: 0.03, show: v => v.toFixed(3) }, { k: 'k33', min: 0.3, max: 0.8, step: 0.01, def: 0.75, show: v => v.toFixed(2) }],
    calc: s => M.harvest(s),
    outputs: [{ k: 'W', show: o => eng(o.W, 'W'), main: true }, { k: 'p', show: o => sig(o.p) }, { k: 'match', show: o => pct(o.match) }, { k: 'Rb', show: o => eng(o.Rb, 'Ω') }, { k: 'V', show: o => eng(o.V, 'V') }, { k: 'Oc', show: o => sig(o.Oc) }],
    plots: [{ k: 'a', data: (s, o) => { const ke2 = M.kE2(s.k33), best = range(0.5, 2.5, 300, x => M.harvestP(x, M.ropt(x, s.zeta, ke2), s.zeta, ke2));
      return { x: { min: 0.5, max: 2.5 }, y: { min: 0, max: Math.max(2.5, top(best)) }, series: [{ k: 'best', c: 0, name: t.harvest.plots.a.best, pts: best }, { k: 'now', c: 1, name: t.harvest.plots.a.now, pts: range(0.5, 2.5, 300, x => M.harvestP(x, o.r, s.zeta, ke2)) }], dot: [s.Om, o.p] }; } }],
  },
];

function top(pts) { return Math.max(...pts.map(p => p[1])) * 1.05; }
function dropPct(r, at) { return 100 * (1 - (M.beamModes({ ends: 'cf', mass: { m: r, at }, perSeg: 6 })[0].Omega / M.bareOmega('cf')) ** 2); }
function flip(p) { const m = p.reduce((a, q) => Math.abs(q[1]) > Math.abs(a) ? q[1] : a, 0); return m < 0 ? p.map(q => [q[0], -q[1]]) : p; }
export { FIGS };
