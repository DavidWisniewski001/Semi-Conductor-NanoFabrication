// Controls, results, worked numbers and plots for each problem. All words are in text.en.js.
import * as M from './model.js';

const R = (k, sym, unit, min, max, step, val) => ({ k, sym, unit, min, max, step, val });
const S = (k, options, val) => ({ k, options, val });
const O = (k, sym, unit) => ({ k, sym, unit });
const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const f = (x, s = 3) => fmt(x, s);

export function fmt(x, sig = 3) {
  if (x === Infinity) return '∞';
  if (!Number.isFinite(x)) return '–';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a < 1e-3 || a >= 1e5) {
    const e = Math.floor(Math.log10(a) + 1e-9), m = x / 10 ** e;
    return `${m.toFixed(1).replace('-', '−')} × 10<sup>${String(e).replace('-', '−')}</sup>`;
  }
  return x.toFixed(Math.max(0, sig - 1 - Math.floor(Math.log10(a) + 1e-9))).replace('-', '−');
}

export const problems = [
  {
    id: 'evanescent',
    controls: [R('theta', 'θ₁', '°', 0, 85, 0.5, 45), R('n', 'n', '', 1.3, 2.5, 0.01, 1.5), R('lambda', 'λ', 'nm', 400, 800, 1, 532)],
    outs: [O('thetaC', 'θ<sub>c</sub>', '°'), O('fieldDepth', '1/γ', 'nm'), O('intDepth', '1/2γ', 'nm'), O('waveAlong', 'λ<sub>x</sub>', 'nm'), O('ts', '|t<sub>s</sub>|²', ''), O('tp', '|t<sub>p</sub>|²', '')],
    model: (s) => M.evanescent(s),
    limit: (s, o) => (o.total ? null : 'below'),
    vars: (s, o) => ({ theta: f(s.theta), n: f(s.n), lambda: s.lambda, q: f(o.q, 4), thetaC: f(o.thetaC), gl: f(o.gammaLambda), depth: f(o.fieldDepth), half: f(o.intDepth), dl: f(o.fieldDepth / s.lambda) }),
    plots: [(s, o) => ({
      x: [0, 800], y: [0, 1.05], xk: 'height', yk: 'relIntensity',
      lines: [{ k: 'now', pts: span(0, 800, 80, (z) => Math.exp(-2 * o.gamma * z)) }],
    })],
  },
  {
    id: 'ftir',
    controls: [R('d', 'd', 'nm', 0, 800, 5, 100), R('theta', 'θ₁', '°', 0, 85, 0.5, 45), R('n', 'n', '', 1.4, 2, 0.01, 1.5), S('pol', ['s', 'p'], 's')],
    outs: [O('T', 'T', '%'), O('R', 'R', '%'), O('norm', 'T/T<sub>0</sub>', ''), O('alone', 'e<sup>−2γd</sup>', ''), O('thetaC', 'θ<sub>c</sub>', '°')],
    model: (s) => { const o = M.ftir({ ...s, n1: s.n, n3: s.n, lambda: 532 }); return { ...o, T: o.T * 100, R: o.R * 100 }; },
    limit: (s, o) => (o.total ? null : 'below'),
    vars: (s, o) => ({ d: s.d, theta: f(s.theta), n: f(s.n), thetaC: f(o.thetaC), half: f(o.intDepth), alone: f(o.alone), T: f(o.T), R: f(o.R), norm: f(o.norm), times: f(o.T / 100 / o.alone) }),
    plots: [
      (s, o) => ({ x: [0, 800], y: [0, 1.05], xk: 'gap', yk: 'fraction', at: s.d,
        lines: [{ k: 'through', pts: span(0, 800, 100, (d) => M.ftir({ ...s, d, n1: s.n, n3: s.n, lambda: 532 }).T) }, { k: 'aloneLine', dash: true, pts: span(0, 800, 100, (d) => M.ftir({ ...s, d, n1: s.n, n3: s.n, lambda: 532 }).alone) }] }),
      (s, o) => ({ x: [0, 85], y: [0, 1.05], xk: 'angle', yk: 'fraction', at: s.theta, rule: o.thetaC, ruleK: 'critical',
        lines: ['s', 'p'].map((pol) => ({ k: pol === 's' ? 'polS' : 'polP', dash: pol !== s.pol, pts: span(0, 85, 170, (theta) => M.ftir({ ...s, theta, pol, n1: s.n, n3: s.n, lambda: 532 }).T) })) }),
    ],
  },
  {
    id: 'psf',
    controls: [S('medium', ['air', 'oil', 'gap'], 'oil'), R('half', 'θ<sub>max</sub>', '°', 10, 75, 0.1, 67.3), R('lambda', 'λ', 'nm', 400, 800, 1, 500), R('sep', 's', 'nm', 50, 1000, 5, 250)],
    outs: [O('NA', 'NA', ''), O('radius', 'r<sub>A</sub>', 'nm'), O('ratio', 's/r<sub>A</sub>', ''), O('dip', '', '%'), O('imageRadius', 'Δx', 'µm'), O('depthImage', 'Δz', 'mm')],
    model: (s) => { const o = M.psf({ ...s, n: { air: 1, oil: 1.518, gap: 3.4 }[s.medium], M: 60 }); return { ...o, dip: o.dip * 100 }; },
    limit: (s, o) => (o.resolved ? null : 'merged'),
    vars: (s, o) => ({ n: { air: '1.00', oil: '1.518', gap: '3.40' }[s.medium], half: f(s.half), lambda: s.lambda, sep: s.sep, NA: f(o.NA), r: f(o.radius), ratio: f(o.ratio), img: f(o.imageRadius), dz: f(o.depthImage) }),
    plots: [(s, o) => ({ x: [-1000, 1000], y: [0, 1.6], xk: 'position', yk: 'brightness',
      lines: [
        { k: 'sum', pts: span(-1000, 1000, 200, (x) => M.airy((x - s.sep / 2) * o.NA / s.lambda) + M.airy((x + s.sep / 2) * o.NA / s.lambda)) },
        { k: 'one', dash: true, pts: span(-1000, 1000, 200, (x) => M.airy((x - s.sep / 2) * o.NA / s.lambda)) }] })],
  },
  {
    id: 'probe',
    controls: [R('D', 'D<sub>a</sub>', 'nm', 20, 150, 5, 100), R('delta', 'δ', '°', 5, 50, 1, 10)],
    outs: [O('PAl', 'P<sub>Al</sub>', ''), O('PId', 'P<sub>ideal</sub>', ''), O('ratio', 'P<sub>Al</sub>/P<sub>ideal</sub>', ''), O('lenAl', 'L<sub>Al</sub>', 'nm'), O('lenIdeal', 'L<sub>ideal</sub>', 'nm')],
    model: (s) => M.probe(s),
    limit: () => null,
    vars: (s, o) => ({ D: s.D, delta: s.delta, cut: f(o.cutIdeal), lenAl: f(o.lenAl), lenId: f(o.lenIdeal), xAl: f(o.xAl), xId: f(o.xId), PAl: f(o.PAl), PId: f(o.PId), ratio: f(o.ratio) }),
    plots: [(s) => ({ x: [20, 160], y: [-16, 0], xk: 'aperture', yk: 'logPower', at: s.D, log: true,
      lines: [{ k: 'al', pts: span(20, 160, 70, (D) => -M.probe({ D, delta: s.delta }).xAl / Math.LN10) }, { k: 'ideal', dash: true, pts: span(20, 160, 70, (D) => -M.probe({ D, delta: s.delta }).xId / Math.LN10) }],
      dots: s.delta === 10 ? { k: 'bookFull', pts: [[100, -3], [50, -6], [20, Math.log10(2e-12)]] } : null })],
  },
  {
    id: 'dipole',
    controls: [S('surface', ['glass', 'al'], 'al'), S('orient', ['h', 'v'], 'h'), R('z', 'z<sub>0</sub>', 'nm', 2, 500, 1, 20)],
    outs: [O('total', 'P/P<sub>0</sub>', ''), O('life', 'τ/τ<sub>0</sub>', ''), O('up', 'P↑/P<sub>0</sub>', ''), O('allowed', 'P<sub>a</sub>/P<sub>0</sub>', ''), O('forbidden', 'P<sub>f</sub>/P<sub>0</sub>', ''), O('heat', 'P<sub>m</sub>/P<sub>0</sub>', ''), O('qa', 'q<sub>a</sub>', '%')],
    model: (s) => { const o = M.dipole({ ...s, lambda: 488 }); return { ...o, qa: o.qa * 100 }; },
    limit: (s) => (s.z < 5 && s.surface === 'al' ? 'close' : null),
    vars: (s, o) => ({ z: s.z, zl: f(o.zl), total: f(o.total), life: f(o.life), up: f(o.up), a: f(o.allowed), fo: f(o.forbidden), heat: f(o.heat), qa: f(o.qa), down: f(o.down), ud: f(o.down > 0 ? o.up / o.down : 0) }),
    stepKey: (s) => (s.surface === 'al' ? 'metal' : 'glass'),
    plots: [(s) => { const pts = Array.from({ length: 61 }, (_, i) => 2 + 498 * (i / 60) ** 1.8).map((z) => [z, M.dipole({ ...s, z, lambda: 488 })]);
      return { x: [0, 500], y: [0, 3], xk: 'dipoleHeight', yk: 'relPower', at: s.z,
        lines: [{ k: 'total', pts: pts.map(([z, o]) => [z, o.total]) }, { k: 'up', pts: pts.map(([z, o]) => [z, o.up]) }, s.surface === 'al' ? { k: 'heat', dash: true, pts: pts.map(([z, o]) => [z, o.heat]) } : { k: 'forbidden', dash: true, pts: pts.map(([z, o]) => [z, o.forbidden]) }] }; }],
    plotKey: (s) => s.surface + s.orient,
  },
  {
    id: 'spp',
    controls: [S('metal', ['au', 'ag'], 'au'), R('loss', '×', '', 0.25, 2, 0.05, 1), R('n', 'n', '', 1, 1.6, 0.01, 1)],
    outs: [O('wavelength', 'λ<sub>SPP</sub>', 'nm'), O('length', 'L', 'µm'), O('airDepth', '1/k<sub>2z</sub>', 'nm'), O('metalDepth', '1/k<sub>1z</sub>', 'nm'), O('hops', 'L/λ<sub>SPP</sub>', '')],
    model: (s) => { const e = M.METAL[s.metal]; return M.spp({ e1: e.re, e2i: e.im * s.loss, n: s.n, lambda: 633 }); },
    limit: () => null,
    vars: (s, o) => { const e = M.METAL[s.metal]; return { a: f(-e.re), b: f(e.im * s.loss), ed: f(s.n * s.n), n: f(s.n), wl: f(o.wavelength), med: f(o.inMedium), L: f(o.length), air: f(o.airDepth), met: f(o.metalDepth), hops: f(o.hops) }; },
    plots: [(s, o) => ({ x: [0, 100], y: [0, 1.05], xk: 'along', yk: 'relIntensity',
      lines: [{ k: 'now', pts: span(0, 100, 100, (x) => Math.exp(-x / o.length)) }] }),
    (s, o) => ({ x: [-200, 800], y: [0, 1.05], xk: 'across', yk: 'relField', rule: 0, ruleK: 'surface',
      lines: [{ k: 'now', pts: span(-200, 800, 200, (z) => Math.exp(z < 0 ? z / o.metalDepth : -z / o.airDepth)) }] })],
  },
  {
    id: 'kretschmann',
    controls: [R('theta', 'θ', '°', 30, 85, 0.1, 44), R('d', 'd', 'nm', 10, 100, 1, 50), R('nTop', 'n', '', 1, 1.4, 0.01, 1), S('metal', ['au', 'ag'], 'au')],
    outs: [O('R', 'R', '%'), O('absorbed', 'A', '%'), O('enhance', '|t|²', ''), O('dipAngle', 'θ<sub>dip</sub>', '°'), O('dipR', 'R<sub>min</sub>', '%'), O('match', 'θ<sub>match</sub>', '°')],
    model: (s) => { const o = M.kretschmann(s); return { ...o, R: o.R * 100, absorbed: o.absorbed * 100, dipR: o.dipR * 100 }; },
    limit: (s, o) => (o.match >= 90 ? 'noMatch' : o.dipAngle > 88.5 ? 'noDip' : null),
    vars: (s, o) => ({ theta: f(s.theta), d: s.d, n: f(s.nTop), c: f(o.thetaC), m: f(o.match), dip: f(o.dipAngle), R: f(o.R), rmin: f(o.dipR), A: f(o.absorbed), E: f(o.enhance), kx: f(1.5 * Math.sin(s.theta * M.RAD), 4) }),
    plots: [(s, o) => ({ x: [30, 85], y: [0, 1.05], xk: 'angle', yk: 'reflect', at: s.theta, rule: o.thetaC, ruleK: 'critical',
      lines: [{ k: 'now', pts: span(30, 85, 440, (theta) => M.film('p', [M.cx(2.25), M.METAL[s.metal], M.cx(s.nTop ** 2)], s.d, theta, 632.8).R) }] })],
  },
  {
    id: 'sphere',
    controls: [R('lambda', 'λ', 'nm', 500, 700, 1, 530), R('a', 'a', 'nm', 2, 50, 1, 10), R('n', 'n', '', 1, 1.6, 0.01, 1)],
    outs: [O('abs', 'σ<sub>abs</sub>', 'nm²'), O('scat', 'σ<sub>scatt</sub>', 'nm²'), O('share', '', '%'), O('Qext', 'σ<sub>ext</sub>/πa²', ''), O('pole', '|E|/E<sub>0</sub>', ''), O('peak', 'λ<sub>peak</sub>', 'nm')],
    model: (s) => { const o = M.sphere(s); return { ...o, share: o.share * 100, peak: M.spherePeak(s.n) }; },
    limit: (s, o) => (o.size > 0.1 ? 'large' : null),
    vars: (s, o) => ({ lambda: s.lambda, a: s.a, n: f(s.n), er: f(o.e1.re), ei: f(o.e1.im), e2: f(s.n ** 2), miss: f(o.miss), abs: f(o.abs), scat: f(o.scat), share: f(o.share), pole: f(o.pole), peak: o.peak, cross: f(o.cross) }),
    plots: [(s, o) => { const pts = span(500, 700, 100, (l) => M.sphere({ ...s, lambda: l })); const A = Math.PI * s.a ** 2; const top = Math.max(...pts.map(([, q]) => Math.max(q.abs, q.scat) / A)) * 1.12;
      return { x: [500, 700], y: [0, top], xk: 'wavelength', yk: 'perArea', at: s.lambda, lines: [{ k: 'absorbed', pts: pts.map(([l, q]) => [l, q.abs / A]) }, { k: 'scattered', dash: true, pts: pts.map(([l, q]) => [l, q.scat / A]) }] }; }],
  },
  {
    id: 'trap',
    controls: [R('P', 'P<sub>0</sub>', 'mW', 1, 100, 0.5, 5), R('NA', 'NA', '', 0.4, 1.3, 0.01, 1.2), R('d', 'd<sub>0</sub>', 'nm', 20, 200, 1, 100), R('eps', 'ε', '', 1.3, 6, 0.01, 2.25), R('x', 'x', 'nm', 0, 400, 5, 100)],
    outs: [O('UkT', 'V/k<sub>B</sub>T', ''), O('need', 'P<sub>10</sub>', 'mW'), O('w0', 'w<sub>0</sub>', 'nm'), O('stiff', 'k', 'pN/µm'), O('force', 'F', 'pN'), O('linear', 'kx', 'pN')],
    model: (s) => M.trap(s),
    limit: (s, o) => (Math.abs(s.eps - 1.76) < 1e-9 ? 'same' : !o.attracts ? 'repel' : !o.axialOk ? 'axial' : !o.held ? 'shallow' : null),
    vars: (s, o) => ({ P: f(s.P), NA: f(s.NA), d: s.d, eps: f(s.eps), x: s.x, w0: f(o.w0), U: f(o.UkT), need: f(o.need), printed: f(o.needPrinted), k: f(o.stiff), F: f(o.force), lin: f(o.linear), cm: f((s.eps - 1.76) / (s.eps + 3.52)) }),
    plots: [(s, o) => { const lo = Math.min(-12, -o.UkT * 1.1), hi = Math.max(2, -o.UkT * 1.1); return { x: [-500, 500], y: [lo, hi], xk: 'offset', yk: 'energy', at: s.x, ruleY: -10, ruleK: 'ten',
      lines: [{ k: 'now', pts: span(-500, 500, 120, (x) => -o.UkT * Math.exp(-2 * x * x / o.w0 ** 2)) }] }; }],
  },
];
export const bookState = (p) => Object.fromEntries(p.controls.map((c) => [c.k, c.val]));
