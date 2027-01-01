// Physics only: inputs in, all outputs out. No drawing code.
// Eq. numbers refer to Magrab, Vibrations of Elastic Systems (Springer, 2012).

const PI = Math.PI;

// ---------- small numerical tools ----------

function cholesky(K, n) {
  const L = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = K[i][j];
    for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    if (i === j) { if (s <= 0) return null; L[i][i] = Math.sqrt(s); }
    else L[i][j] = s / L[j][j];
  }
  return L;
}
function cholSolve(L, n, b) {
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * y[k]; y[i] = s / L[i][i]; }
  return y;
}
export function bisect(f, a, b, it = 80) {
  let fa = f(a);
  for (let i = 0; i < it; i++) {
    const c = (a + b) / 2, fc = f(c);
    if ((fc > 0) === (fa > 0)) { a = c; fa = fc; } else b = c;
  }
  return (a + b) / 2;
}

// ---------- beam: lowest modes, dimensionless ----------
// Thin beam y'''' - S y'' = Omega^4 y with springs and masses at points, solved with cubic beam elements.
// ends: 'cc' clamped both ends, 'cf' cantilever, 'hh' hinged both ends, 'ch' clamped and hinged.
// spring {K, at}, mass {m, at}: K in units EI/L^3, m in units of the beam's own mass.
export function beamModes({ ends = 'cf', S = 0, spring = null, mass = null, count = 1, perSeg = 12 }) {
  const cuts = [0, 1];
  for (const a of [spring?.at, mass?.at]) if (a > 1e-6 && a < 1 - 1e-6 && !cuts.some(c => Math.abs(c - a) < 1e-6)) cuts.push(a);
  cuts.sort((a, b) => a - b);
  const x = [0];
  for (let i = 1; i < cuts.length; i++) for (let j = 1; j <= perSeg; j++) x.push(cuts[i - 1] + (cuts[i] - cuts[i - 1]) * j / perSeg);
  const N = x.length, nd = 2 * N;
  const K = Array.from({ length: nd }, () => new Float64Array(nd));
  const M = Array.from({ length: nd }, () => new Float64Array(nd));
  for (let e = 0; e < N - 1; e++) {
    const h = x[e + 1] - x[e], h2 = h * h, h3 = h2 * h;
    const kb = [[12, 6 * h, -12, 6 * h], [6 * h, 4 * h2, -6 * h, 2 * h2], [-12, -6 * h, 12, -6 * h], [6 * h, 2 * h2, -6 * h, 4 * h2]];
    const kg = [[36, 3 * h, -36, 3 * h], [3 * h, 4 * h2, -3 * h, -h2], [-36, -3 * h, 36, -3 * h], [3 * h, -h2, -3 * h, 4 * h2]];
    const mm = [[156, 22 * h, 54, -13 * h], [22 * h, 4 * h2, 13 * h, -3 * h2], [54, 13 * h, 156, -22 * h], [-13 * h, -3 * h2, -22 * h, 4 * h2]];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      K[2 * e + i][2 * e + j] += kb[i][j] / h3 + S * kg[i][j] / (30 * h);
      M[2 * e + i][2 * e + j] += mm[i][j] * h / 420;
    }
  }
  const nodeAt = a => x.reduce((b, v, i) => Math.abs(v - a) < Math.abs(x[b] - a) ? i : b, 0);
  if (spring) { const i = 2 * nodeAt(spring.at); K[i][i] += spring.K; }
  if (mass) { const i = 2 * nodeAt(mass.at); M[i][i] += mass.m; }
  const fixed = new Set();
  const fix = (node, kind) => { if (kind !== 'f') fixed.add(2 * node); if (kind === 'c') fixed.add(2 * node + 1); };
  fix(0, ends[0]); fix(N - 1, ends[1]);
  const free = []; for (let i = 0; i < nd; i++) if (!fixed.has(i)) free.push(i);
  const n = free.length;
  const k = free.map(i => Float64Array.from(free, j => K[i][j]));
  const m = free.map(i => Float64Array.from(free, j => M[i][j]));
  const L = cholesky(k, n);
  if (!L) return null; // stiffness lost: the beam has buckled
  const mul = v => m.map(r => { let s = 0; for (let j = 0; j < n; j++) s += r[j] * v[j]; return s; });
  const dot = (a, b) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s; };
  const found = [], out = [];
  for (let q = 0; q < count; q++) {
    let v = Float64Array.from({ length: n }, (_, i) => Math.sin(1.7 * i + q + 1) + 0.3), lam = 0;
    for (let it = 0; it < 300; it++) {
      for (const f of found) { const c = dot(f.mv, v); for (let i = 0; i < n; i++) v[i] -= c * f.v[i]; }
      const w = cholSolve(L, n, mul(v)), mw = mul(w), nn = Math.sqrt(dot(w, mw));
      const l2 = Math.sqrt(dot(v, mul(v))) / nn;
      v = w.map(a => a / nn);
      if (Math.abs(l2 - lam) < 1e-12 * l2) { lam = l2; break; }
      lam = l2;
    }
    const mv = mul(v); found.push({ v, mv });
    const full = new Float64Array(nd); free.forEach((d, i) => { full[d] = v[i]; });
    out.push({ Omega: lam ** 0.25, x: x.slice(), full, y: shape(x, full) });
  }
  return out;
}
// Cubic interpolation of a mode on 81 points, scaled so the largest movement is 1.
function shape(x, d) {
  const pts = [];
  let e = 0;
  for (let i = 0; i <= 80; i++) {
    const z = i / 80;
    while (e < x.length - 2 && z > x[e + 1]) e++;
    const h = x[e + 1] - x[e], t = (z - x[e]) / h, t2 = t * t, t3 = t2 * t;
    pts.push([z, (1 - 3 * t2 + 2 * t3) * d[2 * e] + h * (t - 2 * t2 + t3) * d[2 * e + 1] + (3 * t2 - 2 * t3) * d[2 * e + 2] + h * (t3 - t2) * d[2 * e + 3]]);
  }
  const big = pts.reduce((a, p) => Math.abs(p[1]) > Math.abs(a) ? p[1] : a, 0) || 1;
  return pts.map(p => [p[0], p[1] / big]);
}

// Material values are added, not from the book: typical handbook numbers along <110>/<film> directions.
export const MATERIALS = {
  si: { E: 169e9, rho: 2330 },
  sin: { E: 250e9, rho: 3100 },
  al: { E: 70e9, rho: 2700 },
};

// Bare-beam coefficients never change, so work them out once.
const bare = {};
export function bareOmega(ends) { return bare[ends] ??= beamModes({ ends, perSeg: 24 })[0].Omega; }

// f = Omega^2/(2 pi) * r/L^2 * sqrt(E/rho), r = h/sqrt(12) (Eq. 3.131 for a rectangular section)
export function beamHz(Omega, L, h, mat) {
  const { E, rho } = MATERIALS[mat];
  return Omega ** 2 / (2 * PI) * h / (Math.sqrt(12) * L * L) * Math.sqrt(E / rho);
}

// ---------- 1. Size sets the pitch ----------
export function scaling({ L, slender, ends, mat }) { // L in m, slender = L/h
  const h = L / slender, Om = bareOmega(ends), f = beamHz(Om, L, h, mat);
  return { Om: Om / PI, h, f, T: 1 / f, big: beamHz(Om, 0.5, 0.5 / slender, mat), ratio: 0.5 / L };
}

// ---------- 2. A support in the middle ----------
export function support({ ends, K, at }) {
  const r = beamModes({ ends, spring: { K, at }, count: 1 })[0];
  const b = beamModes({ ends, count: 2, perSeg: 16 });
  const O = r.Omega, near = r.y.reduce((a, p) => Math.abs(p[0] - at) < Math.abs(a[0] - at) ? p : a);
  return { Om: O / PI, bare: b[0].Omega / PI, second: b[1].Omega / PI, gain: (O / b[0].Omega) ** 2,
    move: Math.abs(near[1]), shape: r.y, shape2: b[1].y, shape1: b[0].y };
}

// ---------- 3. Weighing with a cantilever ----------
// L, b, h in m; dm in kg; at = position of the added mass along the beam
export function weigh({ L, h, b, dm, at, mat = 'si' }) {
  const mb = MATERIALS[mat].rho * L * h * b, mi = dm / mb;
  const O0 = bareOmega('cf'), O = beamModes({ ends: 'cf', mass: { m: mi, at } })[0].Omega;
  const f0 = beamHz(O0, L, h, mat), f = beamHz(O, L, h, mat), k = MATERIALS[mat].E * b * h ** 3 / (4 * L ** 3);
  // Lumped estimate: k_eq = 3EI/L^3 at the tip, M_eq = M_i + 0.237 m_b (Eqs. 3.140, 3.144; Table 3.9)
  const fl = Math.sqrt(k / (dm + 0.237 * mb)) / (2 * PI);
  return { mb, mi, Om: O / PI, f0, f, df: f0 - f, k, fl, err: fl / f - 1, perPg: (f0 - f) / (dm * 1e15) };
}

// ---------- 4. Film stress ----------
export const S_BUCKLE = -4 * PI * PI; // clamped at both ends (footnote p. 242)
export function stress({ strain, L, slender, mat = 'sin' }) { // strain as a fraction, + is tension
  const S = 12 * strain * slender * slender; // p. 240
  const h = L / slender, crit = S_BUCKLE / (12 * slender * slender);
  const m = S > S_BUCKLE * 0.9999 ? beamModes({ ends: 'cc', S, perSeg: 28 }) : null;
  const O0 = bareOmega('cc');
  return { S, crit, sigma: strain * MATERIALS[mat].E, buckled: !m, Om: m ? m[0].Omega / PI : 0,
    f: m ? beamHz(m[0].Omega, L, h, mat) : 0, f0: beamHz(O0, L, h, mat), shape: m ? m[0].y : null, margin: strain / crit };
}

// ---------- 5. Round plate ----------
// Bessel functions by power series; arguments stay below about 13 here, where double precision is ample.
function bes(n, x, sign) {
  let t = 1; for (let i = 1; i <= n; i++) t *= x / 2 / i;
  let s = t; const q = sign * x * x / 4;
  for (let k = 1; k < 80; k++) { t *= q / (k * (k + n)); s += t; if (Math.abs(t) < 1e-17 * Math.abs(s)) break; }
  return s;
}
const J = (n, x) => n < 0 ? (n % 2 ? -1 : 1) * bes(-n, x, -1) : bes(n, x, -1);
const I = (n, x) => bes(Math.abs(n), x, 1);
const dJ = (n, x) => (J(n - 1, x) - J(n + 1, x)) / 2;
const dI = (n, x) => (I(n - 1, x) + I(n + 1, x)) / 2;
const NU = 0.3;
function plateD(edge, n, x) {
  if (edge === 'clamped') return (J(n, x) * dI(n, x) - I(n, x) * dJ(n, x)) / I(n, x);
  // hinged: W = 0 and radial moment W'' + nu W' = 0 at r = 1 (the n^2 term drops because W = 0)
  const d2J = -dJ(n, x) / x - (1 - n * n / (x * x)) * J(n, x), d2I = -dI(n, x) / x + (1 + n * n / (x * x)) * I(n, x);
  return (J(n, x) * (x * x * d2I + NU * x * dI(n, x)) - I(n, x) * (x * x * d2J + NU * x * dJ(n, x))) / (I(n, x) * x * x);
}
const plateCache = {};
export function plateMode(edge, n, m) {
  const key = edge + n + m;
  if (plateCache[key]) return plateCache[key];
  let a = 0.5 + n * 0.5, c = 0, O = 0;
  for (let x = a; x < 16; x += 0.05) if (plateD(edge, n, x) * plateD(edge, n, x + 0.05) < 0 && ++c === m) { O = bisect(z => plateD(edge, n, z), x, x + 0.05); break; }
  const w = r => J(n, O * r) - J(n, O) / I(n, O) * I(n, O * r);
  let prof = []; for (let i = 0; i <= 80; i++) prof.push([i / 80, w(i / 80)]);
  const big = prof.reduce((q, p) => Math.abs(p[1]) > Math.abs(q) ? p[1] : q, 0); prof = prof.map(p => [p[0], p[1] / big]);
  const nodes = [];
  for (let r = 0.05; r < 0.985; r += 0.01) if (w(r) * w(r + 0.01) < 0) nodes.push(bisect(w, r, r + 0.01));
  return plateCache[key] = { O2: O * O, prof, nodes };
}
export function plate({ a, h, edge, n, m, mat = 'si' }) {
  const { E, rho } = MATERIALS[mat], p = plateMode(edge, n, m), p0 = plateMode(edge, 0, 1);
  const c = h / (a * a) * Math.sqrt(E / (12 * (1 - NU * NU) * rho)) / (2 * PI);
  return { ...p, f: p.O2 * c, f1: p0.O2 * c, ratio: p.O2 / p0.O2, lines: n, circles: p.nodes.length, vsClamped: p.O2 / plateMode('clamped', n, m).O2 };
}

// ---------- 6. Damping and Q ----------
export const H = (O, z) => 1 / Math.hypot(1 - O * O, 2 * z * O);             // Eq. 2.20
export const theta = (O, z) => Math.atan2(2 * z * O, 1 - O * O) * 180 / PI;
export function resonance({ zeta, Om }) {
  const root = 2 * zeta * Math.sqrt(1 - zeta * zeta), c = 1 - 2 * zeta * zeta;
  const Hmax = 1 / root, Omax = Math.sqrt(Math.max(c, 0));                    // Eqs. 2.25, 2.26
  const lowOk = c > root, up = Math.sqrt(c + root), lo = lowOk ? Math.sqrt(c - root) : NaN; // Eq. 2.27
  const Bw = up - lo, Q = Math.sqrt(up * lo) / Bw;
  return { H: H(Om, zeta), phase: theta(Om, zeta), Hmax, Omax, up, lo, Bw, Q, Qa: 1 / (2 * zeta), err: 1 / (2 * zeta) / Q - 1, ring: 1 / (2 * PI * zeta) };
}

// ---------- 7. Squeezed air ----------
// Square plate vented on all four sides, Eqs. 2.51, 2.58, 2.59, 2.66, 2.70.
export function squeezeS(sig, beta = 1, terms = 41) {
  let k = 0, d = 0;
  for (let n = 1; n < 2 * terms; n += 2) for (let m = 1; m < 2 * terms; m += 2) {
    const q = m * m + (n / beta) ** 2, D = m * m * n * n * (q * q + sig * sig / PI ** 4);
    k += 1 / D; d += q / D;
  }
  return { k: 64 * sig * sig / PI ** 8 * k, d: 64 * sig / PI ** 6 * d };
}
export const SIGMA_C = 21.6349; // Fig. 2.4, square plate; checked in test.mjs
// Peak and half-power width of any one-hump response, by sampling then refining.
export function peakOf(fn, lo, hi, n = 240) {
  let best = lo, bv = 0; const st = (hi - lo) / n;
  for (let i = 0; i <= n; i++) { const v = fn(lo + i * st); if (v > bv) { bv = v; best = lo + i * st; } }
  let a = Math.max(lo, best - st), b = best + st;
  for (let i = 0; i < 40; i++) { const c = a + (b - a) / 3, d = b - (b - a) / 3; if (fn(c) < fn(d)) a = c; else b = d; }
  const O = (a + b) / 2, Hm = fn(O), tgt = Hm / Math.SQRT2;
  let l = O, step = O / 400; while (l > 0 && fn(l) > tgt) l -= step *= 1.1;
  let u = O; step = O / 400; while (u < 60 && fn(u) > tgt) u += step *= 1.1;
  const cl = l > 0 ? bisect(x => fn(x) - tgt, l, O, 40) : NaN, cu = bisect(x => fn(x) - tgt, O, u, 40);
  return { O, H: Hm, cl, cu, Q: Math.sqrt(cl * cu) / (cu - cl) };
}
export function squeezeH(sn, rk, zeta = 0) {
  return O => { const s = squeezeS(sn * O, 1, 13); return 1 / Math.hypot(1 + rk * s.k - O * O, 2 * zeta * O + rk * s.d); };
}
// Example device (added): 1 mm square plate, 42 kHz, stiffness picked so that a 5 um gap in air gives the book's
// sigma_n = 21.63 and r_k = 0.1 (Fig. 2.6).
export const SQ = { side: 1e-3, k: 2e5, mu: 1.83e-5, lam0: 8e-8, P0: 1e5 };
export const knudsenMu = Kn => 1 / (1 + 9.638 * Kn ** 1.159);
SQ.wn = 21.63 * SQ.P0 * (5e-6) ** 2 / (12 * SQ.mu * knudsenMu(0.016) * SQ.side ** 2);
export function squeeze({ gap, P, side }) { // m, Pa, m
  const Kn = SQ.lam0 * SQ.P0 / P / gap, mu = SQ.mu * knudsenMu(Kn);
  const sn = 12 * mu * SQ.wn * side * side / (P * gap * gap), rk = P * side * side / (SQ.k * gap);
  const fn = squeezeH(sn, rk), pk = peakOf(fn, 0.5, 1.2 * Math.sqrt(1 + rk) + 0.1);
  const s = squeezeS(sn * pk.O);
  return { Kn, muRatio: mu / SQ.mu, sn, rk, Q: pk.Q, Opk: pk.O, f: pk.O * SQ.wn / (2 * PI), f0: SQ.wn / (2 * PI), Sk: s.k, Sd: s.d, valid: Kn <= 10,
    regime: sn * pk.O < SIGMA_C ? 'damper' : 'spring' };
}

// ---------- 8. Voltage tuning ----------
export const PULL = 4 / 27, EPS0 = 8.854e-12;
export function restPoint(g) { // smaller root of w(1-w)^2 = g, Eq. 2.94
  return g >= PULL ? NaN : bisect(w => w * (1 - w) ** 2 - g, 0, 1 / 3);
}
// Voltage switched on at once: Eq. 2.92 from rest by RK4. Stops at contact.
export function stepRun(g, zeta, tEnd = 40, dt = 0.02) {
  let w = 0, v = 0, max = 0, hit = false; const pts = [[0, 0]];
  const acc = (w, v) => g / (1 - Math.min(w, 0.999)) ** 2 - w - 2 * zeta * v;
  for (let i = 1; i <= tEnd / dt; i++) {
    const a1 = acc(w, v), v2 = v + a1 * dt / 2, a2 = acc(w + v * dt / 2, v2), v3 = v + a2 * dt / 2, a3 = acc(w + v2 * dt / 2, v3), v4 = v + a3 * dt, a4 = acc(w + v3 * dt, v4);
    w += dt * (v + 2 * v2 + 2 * v3 + v4) / 6; v += dt * (a1 + 2 * a2 + 2 * a3 + a4) / 6;
    if (w >= 0.98) { pts.push([i * dt, 1]); max = 1; hit = true; break; }
    max = Math.max(max, w); if (i % 5 === 0) pts.push([i * dt, w]);
  }
  return { pts, max, hit };
}
const dynCache = {};
export function stepLimit(zeta) { // largest e1^2 V^2 that survives being switched on at once
  const key = zeta.toFixed(3);
  return dynCache[key] ??= bisect(g => stepRun(g, zeta, 60, 0.04).hit ? 1 : -1, 0.12, PULL, 22);
}
export const ES = { A: (200e-6) ** 2, k: 5 }; // example device, added
export function electro({ V, gap, zeta }) {
  const g = EPS0 * ES.A * V * V / (2 * ES.k * gap ** 3); // Eq. 2.93
  const Vs = Math.sqrt(PULL * 2 * ES.k * gap ** 3 / (EPS0 * ES.A)), Vd = Vs * Math.sqrt(stepLimit(zeta) / PULL);
  const w = restPoint(g), stuck = !(g < PULL);
  const run = stepRun(g, zeta);
  return { g, Vs, Vd, w, stuck, On: stuck ? 0 : Math.sqrt(Math.max(0, 1 - 2 * g / (1 - w) ** 3)), keff: stuck ? 0 : 1 - 2 * g / (1 - w) ** 3, run, hit: run.hit, wmax: run.max };
}

// ---------- 9. Filter from two resonators ----------
export function filterH(O, k21, z) { // Eqs. 2.240, 2.241
  const re = O ** 4 - 2 * (1 + k21 + 2 * z * z) * O * O + 1 + 2 * k21, im = -4 * z * O ** 3 + 4 * z * (1 + k21) * O;
  return k21 / Math.hypot(re, im);
}
export function filter({ k21, zeta, fn }) {
  const O2 = Math.sqrt(1 + 2 * k21), mid = Math.sqrt(1 + k21), fnH = O => filterH(O, k21, zeta);
  const span = Math.max(O2 - 1, 6 * zeta), a = 1 - 3 * span, b = O2 + 3 * span;
  let max = 0; for (let i = 0; i <= 1500; i++) max = Math.max(max, fnH(a + (b - a) * i / 1500));
  let dip = Infinity; for (let i = 0; i <= 300; i++) dip = Math.min(dip, fnH(1 + (O2 - 1) * i / 300));
  // two humps only when the split beats the damping
  const n = 1500; let humps = 0, first = 0, last = 0;
  for (let i = 1; i < n; i++) { const o = a + (b - a) * i / n, v = fnH(o); if (v > fnH(o - (b - a) / n) && v >= fnH(o + (b - a) / n)) { humps++; first ||= o; last = o; } }
  if (humps === 2) { dip = Infinity; for (let i = 0; i <= 400; i++) dip = Math.min(dip, fnH(first + (last - first) * i / 400)); }
  const ripple = humps === 2 ? 20 * Math.log10(max / dip) : 0;
  const tgt = max / Math.SQRT2;
  let l = first, u = last; const st = span / 400;
  while (fnH(l) > tgt) l -= st; while (fnH(u) > tgt) u += st;
  const split = humps === 2 && dip < tgt;
  return { O1: 1, O2, mid, max, ripple, humps, split, Bw: u - l, f1: fn, f2: fn * O2, BwHz: (u - l) * fn, lo: l, up: u, Hm: max };
}

// ---------- 10. Harvester ----------
export const kE2 = k33 => k33 * k33 / (1 - k33 * k33);                       // Eq. 2.147
export function harvestP(O, r, z, ke2) {                                     // Eqs. 2.151, 2.154
  const A = 1 - O * O * (1 + 2 * z * r), B = O * (2 * z + r * (1 + ke2 - O * O));
  return O * O * r * ke2 / (2 * (A * A + B * B));
}
export function ropt(O, z, ke2) {                                            // Eq. 2.157
  const q = 1 + ke2;
  return Math.sqrt((O ** 4 + (4 * z * z - 2) * O * O + 1) / (O ** 4 + (4 * z * z - 2 * q) * O * O + q * q)) / O;
}
export const HV = { m: 1e-3, f: 200, C: 10e-9, g: 9.81 };                    // example device, added
export function harvest({ Om, R, zeta, k33 }) { // R in ohm
  const wn = 2 * PI * HV.f, r = wn * HV.C * R, ke2 = kE2(k33), Pref = HV.g ** 2 * HV.m / wn; // Eq. 2.155 with K = m wn^2
  const P = harvestP(Om, r, zeta, ke2), rb = ropt(Om, zeta, ke2), Pb = harvestP(Om, rb, zeta, ke2);
  return { r, ke: Math.sqrt(ke2), Oc: Math.sqrt(1 + ke2), p: P, W: P * Pref, f: Om * HV.f, rb, Rb: rb / (wn * HV.C), pb: Pb, Wb: Pb * Pref, lim: 1 / (16 * zeta), match: P / Pb,
    V: Math.sqrt(2 * P * Pref * R), Pref };
}
