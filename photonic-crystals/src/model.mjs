// The physics, with no drawing code. Lengths in units of the period a unless a name says nm. Frequencies in c/a.
import { D } from "./data.mjs";
export const LASER = 1550; // nm, telecom light
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const spot = (xs, x) => { x = clamp(x, xs[0], xs.at(-1)); let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++; return [i, (x - xs[i]) / (xs[i + 1] - xs[i])]; };
export const interp = (xs, ys, x) => { const [i, t] = spot(xs, x); return ys[i] + (ys[i + 1] - ys[i]) * t; };
// the same, but a smooth curve through the four nearest points (evenly spaced tables only)
const smooth = (xs, ys, x) => { const [i, t] = spot(xs, x), g = (j) => (j < 0 ? 3 * ys[0] - 3 * ys[1] + ys[2] : j >= ys.length ? 3 * ys.at(-1) - 3 * ys.at(-2) + ys.at(-3) : ys[j]), [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
const gapOf = (lo, hi) => (hi > lo ? (200 * (hi - lo)) / (hi + lo) : 0);

// 1. Holes etched through a tall block. Band edges from a plane-wave calculation, table over n and r.
export function holes({ r, n, a }) {
  const [i, t] = spot(D.holes.n, n);
  const at = (j) => { const f = (q) => interp(D.holes.r, D.holes.edges[q].map((e) => e[j]), r) * D.holes.n[q]; return (f(i) * (1 - t) + f(i + 1) * t) / n; };
  const [lo, hi, tmLo, tmHi] = [0, 1, 2, 3].map(at), gap = gapOf(lo, hi), tmGap = gapOf(tmLo, tmHi), f = a / LASER;
  return { lo, hi, gap, tmLo, tmHi, tmGap, f, long: gap ? a / lo : 0, short: gap ? a / hi : 0, blocked: gap > 0 && f > lo && f < hi, vein: (1 - 2 * r) * a, solid: 1 - (2 * Math.PI * r * r) / Math.sqrt(3) };
}

// 2. The light line. For holes that run on through the glass the line is the lowest band of that glass, tabulated.
export const lightLine = (k, back) => (back === "air" ? k : back === "glass" ? k / Math.SQRT2 : (interp(D.cone.k, D.cone.f, k) / interp(D.cone.k, D.cone.k, k)) * k);
export function cone({ k, f, back }) {
  const line = lightLine(k, back), index = k / line, s = k / (index * f), guided = f < line;
  const decay = guided ? 1 / (2 * Math.PI * Math.sqrt(k * k - (index * f) ** 2)) : Infinity;
  return { line, index, guided, sin: s, angle: guided ? 90 : (Math.asin(Math.min(1, s)) * 180) / Math.PI, decay, a: f * LASER, decayNm: decay * f * LASER, room: line - D.cone.gap[0], gapLo: D.cone.gap[0], gapHi: D.cone.gap[1] };
}

// 3. Slab thickness. Edges of the gap in the guided modes from a 3D calculation.
export function slab({ kind, h }) {
  const T = D.slab[kind], hs = T.map((x) => x[0]), lo = interp(hs, T.map((x) => x[1]), h), hi = interp(hs, T.map((x) => x[2]), h), gap = gapOf(lo, hi), mid = (lo + hi) / 2, a = mid * LASER;
  const rule = 1 / (2 * D.rule[kind].f * Math.sqrt(D.rule[kind].eps));
  return { lo, hi, gap, a, nm: h * a, rule, f2: D.rule[kind].f, eps: D.rule[kind].eps };
}

// 4. A row of rods with a different radius. Modes at wavevector k (units of 2π/a).
export function guide({ r, k }) {
  const G = D.guide, lo = interp(G.k, G.lo, k), top = interp(G.k, G.hi, k), line = interp(G.k, G.line, k), hi = Math.min(top, line), modes = [];
  for (const [name, m] of Object.entries(G.modes)) {
    if (r < m.r[0] - 1e-9 || r > m.r.at(-1) + 1e-9) continue;
    const f = interp(m.r, m.f.map((row) => interp(G.k, row, k)), r), fd = interp(m.r, m.fd.map((row) => interp(G.k, row, k)), r);
    if (f > lo && f < hi && r - 0.2 !== 0) modes.push({ name, f, fd });
  }
  modes.sort((a, b) => a.f - b.f);
  return { lo, top, line, hi, modes, count: modes.length, f: modes[0]?.f ?? 0, fd: modes[0]?.fd ?? 0, a: (modes[0]?.f ?? G.mid) * LASER, below: modes.length ? (modes[0].f - lo) / (hi - lo) : 0 };
}
// Smallest share of field energy in the rods that eq. 5.8 allows, for h·k_B worked out with or without the 2π.
export const floor58 = ({ h, k, eps, ft = 1, twoPi = true }) => { const q = (h * k * (twoPi ? 2 * Math.PI : 1)) ** 2; return (1 - q / (1 + q) / ft) / (1 - 1 / eps); };

// 5. Three ways out of a cavity.
export const Q_SIDE5 = 1 / (1 / 11000 - 1 / 13000); // from the book's Q and Q⊥ for the 11 × 11 crystal, which has 5 rings of rods
export function budget({ up, rings, dev }) {
  const side = Q_SIDE5 * 10 ** (rings - 5), Q = 1 / (1 / up + 1 / side + 1 / dev);
  return { side, Q, upShare: Q / up, sideShare: Q / side, devShare: Q / dev, width: LASER / Q, life: (Q * LASER * 1e-9) / (2 * Math.PI * 2.99792458e8) * 1e12, squared: (Q / up) ** 2 };
}

// 6. One fat rod in a row of 29. Exact multiple scattering, table over the radius of the fat rod.
export function cancel({ rd }) {
  const C = D.cavity, [i, t] = spot(C.rd, rd), mix = (y) => y[i] + (y[i + 1] - y[i]) * t, f = mix(C.f), Q = Math.exp(mix(C.Q.map(Math.log)));
  const pattern = C.pattern[i].map((p, j) => p + (C.pattern[i + 1][j] - p) * t), top = Math.max(...pattern);
  return { f, Q, first: mix(C.first), pattern: pattern.map((p) => p / top), a: f * LASER, radius: rd * f * LASER, width: LASER / Q };
}

// 7. The same cavity with random errors. The added loss grows as the square of the error.
export function disorder({ cav, sr, sp }) {
  const c = D.disorder[cav], a = c.f * LASER, lr = c.radius * (sr / a) ** 2, lp = c.position * (sp / a) ** 2, Q = 1 / (1 / c.Q + lr + lp);
  return { Q0: c.Q, Q, a, lr, lp, l0: 1 / c.Q, share: (lr + lp) * Q, limit: lr + lp ? 1 / (lr + lp) : Infinity, spread: LASER * Math.hypot(c.shiftR * sr / a, c.shiftP * sp / a) / c.f };
}

// Share of a layered crystal that is solid: at each height either one or two sets of holes are open. z stretches the lattice as in section 7.3.
export function solidShare({ r, h, z = 0 }) {
  const x = (1 - z) * Math.SQRT1_2, d = (1 + z / 2) / Math.sqrt(3), s = x / Math.sqrt(3), cell = (x * x * Math.sqrt(3)) / 2, one = Math.PI * r * r, both = clamp(h - d, 0, d) / d;
  const lens = 2 * r <= s ? 0 : 2 * r * r * Math.acos(s / (2 * r)) - (s / 2) * Math.sqrt(4 * r * r - s * s);
  return 1 - ((1 - both) * one + both * (2 * one - 3 * lens)) / cell;
}

// 8. The layered 3D crystal, a = side of the cubic cell.
export function stack({ r, h, eps }) {
  const S = D.stack, [e, t] = spot(S.eps, eps);
  const at = (j) => { const g = (q) => smooth(S.r, S.edges[q].map((row) => smooth(S.h, row.map((c) => c[j]), h)), r) * Math.sqrt(S.eps[q]); return (g(e) * (1 - t) + g(e + 1) * t) / Math.sqrt(eps); };
  const lo = at(0), hi = at(1), gap = gapOf(lo, hi), mid = (lo + hi) / 2, a = mid * LASER, d = 1 / Math.sqrt(3), x = Math.SQRT1_2;
  const s1 = x / Math.sqrt(3), solid = solidShare({ r, h });
  return { lo, hi, gap, mid, a, layer: d * a, etch: h * a, pitch: x * a, offset: s1 * a, holeSlab: (2 * d - h) * a, rodSlab: (h - d) * a, solid, radius: r * a };
}
