/* ---------- MODELS, chapters 7 to 14 ---------- */
/* 9. d orbitals as traceless tensors; point charges act through sigma, pi and delta overlaps (l = 2 and l = 4 terms) */
const DORB = (() => { const h = Math.SQRT1_2, s = 1 / Math.sqrt(6); return [["z^2", [[-s, 0, 0], [0, -s, 0], [0, 0, 2 * s]]], ["x^2-y^2", [[h, 0, 0], [0, -h, 0], [0, 0, 0]]], ["xy", [[0, h, 0], [h, 0, 0], [0, 0, 0]]], ["xz", [[0, 0, h], [0, 0, 0], [h, 0, 0]]], ["yz", [[0, 0, 0], [0, 0, h], [0, h, 0]]]].map(([id, Q]) => ({ id, Q })); })();
const CAGES = { oct: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], cube: [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => [x, y, z].map((q) => q / Math.sqrt(3))))), tet: [[1, -1, 1], [-1, 1, 1], [-1, -1, -1], [1, 1, -1]].map((v) => v.map((q) => q / Math.sqrt(3))) };
function fieldModel({ cage, R, c }) {
  const lig = CAGES[cage].map(([x, y, z]) => [x * R, y * R, z * R * c]);
  const E = DORB.map(({ id, Q }) => { let e = 0; for (const v of lig) { const r = Math.hypot(...v), n = v.map((q) => q / r), a4 = 6 / r ** 5, a2 = 18 / r ** 3, Qn = matVec(Q, n), nn = n.reduce((t, q, i) => t + q * Qn[i], 0), sg = 1.5 * nn * nn, pi = 2 * (Qn.reduce((t, q) => t + q * q, 0) - nn * nn), de = 1 - sg - pi;
    e += sg * (2 / 7 * a2 + 6 / 21 * a4) + pi * (1 / 7 * a2 - 4 / 21 * a4) + de * (-2 / 7 * a2 + 1 / 21 * a4); } return { id, e }; });
  const mean = E.reduce((t, x) => t + x.e, 0) / 5; E.forEach((x) => (x.e -= mean));
  const cub = Math.abs(c - 1) < 1e-9, g = cage === "tet" ? "" : "g";
  const lb = cub ? { "z^2": "E" + g, "x^2-y^2": "E" + g, xy: "T2" + g, xz: "T2" + g, yz: "T2" + g } : cage === "tet" ? { "z^2": "A1", "x^2-y^2": "B1", xy: "B2", xz: "E", yz: "E" } : { "z^2": "A1g", "x^2-y^2": "B1g", xy: "B2g", xz: "Eg", yz: "Eg" };
  E.forEach((x) => (x.ir = lb[x.id]));
  const levels = []; for (const x of [...E].sort((a, b) => a.e - b.e)) { const L = levels.find((l) => l.ir === x.ir); L ? L.n++ : levels.push({ ir: x.ir, e: x.e, n: 1 }); }
  return { lig, E, levels, split: levels[levels.length - 1].e - levels[0].e, group: cage === "tet" ? (cub ? "Td" : "D2d") : cub ? "Oh" : "D4h" };
}

/* 10. double group of Td: classes with size, spin character and ordinary characters */
const TD2 = { size: [1, 1, 8, 8, 6, 6, 6, 12], name: ["E", "−E", "C3", "−C3", "C2", "S4", "−S4", "mirrors"], half: [2, -2, 1, -1, 0, Math.SQRT2, -Math.SQRT2, 0],
  ord: { A1: [1, 1, 1, 1, 1, 1, 1, 1], A2: [1, 1, 1, 1, 1, -1, -1, -1], E: [2, 2, -1, -1, 2, 0, 0, 0], T1: [3, 3, 0, 0, -1, 1, 1, -1], T2: [3, 3, 0, 0, -1, -1, -1, 1] },
  extra: { G3: [2, -2, 1, -1, 0, Math.SQRT2, -Math.SQRT2, 0], G4: [2, -2, 1, -1, 0, -Math.SQRT2, Math.SQRT2, 0], G8: [4, -4, -1, 1, 0, 0, 0, 0] } };
function spinModel({ level, lam, th }) {
  const chi = TD2.ord[level], prod = chi.map((x, i) => x * TD2.half[i]);
  const parts = Object.entries(TD2.extra).map(([id, e]) => ({ id, dim: e[0], n: Math.round(e.reduce((t, x, i) => t + TD2.size[i] * x * prod[i], 0) / 48 * 1e6) / 1e6 })).filter((p) => p.n);
  const three = level === "T1" || level === "T2";
  parts.forEach((p) => (p.e = three ? (p.dim === 4 ? -0.5 * lam : lam) : 0));
  const half = th / 2, sgn = Math.cos((half * Math.PI) / 180);
  return { chi, prod, parts, before: 2 * chi[0], sgn, spinor: mod(half, 360), home: mod(th, 360) === 0, same: mod(half, 360) === 0, levels: three && lam > 0 ? 2 : 1 };
}

/* 11. graphene pi bands along K' - Gamma - M - K */
const GP = { K1: [-4 * Math.PI / 3, 0], G: [0, 0], M: [Math.PI, -Math.PI / Math.sqrt(3)], K: [4 * Math.PI / 3, 0] };
const GSEG = [["K1", "G"], ["G", "M"], ["M", "K"]].map(([a, b]) => ({ a, b, l: Math.hypot(GP[b][0] - GP[a][0], GP[b][1] - GP[a][1]) })), GLEN = GSEG.reduce((t, s) => t + s.l, 0);
const GSTOP = [0, GSEG[0].l / GLEN, (GSEG[0].l + GSEG[1].l) / GLEN, 1];
function pathK(u) { let i = u >= GSTOP[2] ? 2 : u >= GSTOP[1] ? 1 : 0; const f = (u - GSTOP[i]) / (GSTOP[i + 1] - GSTOP[i]), a = GP[GSEG[i].a], b = GP[GSEG[i].b]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
const fk = ([x, y]) => { const p = x / 2 + y * Math.sqrt(3) / 2, q = -x / 2 + y * Math.sqrt(3) / 2; return Math.hypot(1 + Math.cos(p) + Math.cos(q), Math.sin(p) + Math.sin(q)); };
const gStop = (s) => ({ 0: 0, 1: GSTOP[1], 2: GSTOP[2], 3: 1 }[s]);
function bandModel({ s, t, d }) { const u = s / 100, k = pathK(u), f = fk(k), E = Math.sqrt(d * d + t * t * f * f); return { u, k, f: f < 1e-9 ? 0 : f, E, gapHere: 2 * E, gap: 2 * d, width: 2 * Math.sqrt(d * d + 9 * t * t) }; }

/* 12. Fourier series of 1/eps for a slab of filling g */
const j0s = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x);
function kappa(n, g, eps, sig) { const G = 2 * Math.PI * n; return n === 0 ? g / eps + (1 - g) : (1 / eps - 1) * g * j0s(G * g / 2) * Math.exp(-(G * G * sig * sig) / 2); }
function seriesAt(x, N, g, eps, sig, c) { let v = c ? c[0] : kappa(0, g, eps, sig); for (let n = 1; n <= N; n++) v += 2 * (c ? c[n] : kappa(n, g, eps, sig)) * Math.cos(2 * Math.PI * n * x); return v; }
const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
const trueAt = (x, g, eps, sig) => { const y = Math.abs(x - Math.round(x)); const A = sig < 1e-6 ? (y < g / 2 ? 1 : y === g / 2 ? 0.5 : 0) : 0.5 * (erf((g / 2 + y) / (Math.SQRT2 * sig)) + erf((g / 2 - y) / (Math.SQRT2 * sig))) + 0.5 * (1 - erf((1 - y - g / 2) / (Math.SQRT2 * sig))) * 1; return 1 + (1 / eps - 1) * Math.min(1, A); };
function fourierModel({ g, eps, N, sig }) {
  const c = Array.from({ length: N + 1 }, (_, n) => kappa(n, g, eps, sig)); let hi = -9, lo = 9, err = 0; const M = 1600;
  for (let i = 0; i <= M; i++) { const x = (i / M) * 0.5, v = seriesAt(x, N, g, eps, sig, c), t = trueAt(x, g, eps, sig); hi = Math.max(hi, v); lo = Math.min(lo, v); err += (v - t) ** 2; }
  return { c, hi, lo, rms: Math.sqrt(err / (M + 1)), over: Math.max(0, (hi - 1) / (1 - 1 / eps)), waves: 2 * N + 1, epsMax: lo > 0 ? 1 / lo : Infinity };
}

/* 13. TM bands of round rods on a square lattice, plane waves with the matrix eps(G - G') */
const BJ1 = (x) => { const a = Math.abs(x); if (a < 8) { const y = x * x; return x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 - y * 30.16036606))))) / (144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))); } const z = 8 / a, y = z * z, q = a - 2.356194491; const r = Math.sqrt(0.636619772 / a) * (Math.cos(q) * (1 + y * (0.00183105 + y * (-3.516396496e-5 + y * (2.457520174e-6 - y * 2.40337019e-7)))) - z * Math.sin(q) * (0.04687499995 + y * (-2.002690873e-4 + y * (8.449199096e-6 + y * (-8.8228987e-7 + y * 1.05787412e-7))))); return x < 0 ? -r : r; };
function eigvals(A) { /* Householder reduction, then QL with shifts; eigenvalues only */
  const n = A.length, a = A.map((r) => Float64Array.from(r)), d = new Float64Array(n), e = new Float64Array(n);
  for (let i = n - 1; i > 0; i--) { const l = i - 1; let h = 0, sc = 0; if (l > 0) { for (let k = 0; k <= l; k++) sc += Math.abs(a[i][k]); if (sc === 0) e[i] = a[i][l]; else { for (let k = 0; k <= l; k++) { a[i][k] /= sc; h += a[i][k] ** 2; } let f = a[i][l]; const g = f >= 0 ? -Math.sqrt(h) : Math.sqrt(h); e[i] = sc * g; h -= f * g; a[i][l] = f - g; f = 0; for (let j = 0; j <= l; j++) { let s = 0; for (let k = 0; k <= j; k++) s += a[j][k] * a[i][k]; for (let k = j + 1; k <= l; k++) s += a[k][j] * a[i][k]; e[j] = s / h; f += e[j] * a[i][j]; } const hh = f / (2 * h); for (let j = 0; j <= l; j++) { const q = a[i][j], s = (e[j] -= hh * q); for (let k = 0; k <= j; k++) a[j][k] -= q * e[k] + s * a[i][k]; } } } else e[i] = a[i][l]; d[i] = h; }
  for (let i = 0; i < n; i++) d[i] = a[i][i]; for (let i = 1; i < n; i++) e[i - 1] = e[i]; e[n - 1] = 0;
  for (let l = 0; l < n; l++) { for (let it = 0; it < 60; it++) { let m = l; for (; m < n - 1; m++) { const dd = Math.abs(d[m]) + Math.abs(d[m + 1]); if (Math.abs(e[m]) <= 1e-13 * dd + 1e-300) break; } if (m === l) break; let g = (d[l + 1] - d[l]) / (2 * e[l]), r = Math.hypot(g, 1); g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r)); let s = 1, c = 1, p = 0, i = m - 1; for (; i >= l; i--) { let f = s * e[i]; const b = c * e[i]; r = Math.hypot(f, g); e[i + 1] = r; if (r === 0) { d[i + 1] -= p; e[m] = 0; break; } s = f / r; c = g / r; g = d[i + 1] - p; r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b; } if (r === 0 && i >= l) continue; d[l] -= p; e[l] = g; e[m] = 0; } }
  return [...d].sort((x, y) => x - y);
}
const PGV = (() => { const o = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 16) o.push([i, j]); return o; })();
const PSTEP = 7, PPATH = (() => { const o = [], P = [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0]], L = [0.5, 0.5, Math.SQRT1_2], T = 1 + Math.SQRT1_2; let b = 0; for (let s = 0; s < 3; s++) { for (let i = s ? 1 : 0; i <= PSTEP; i++) { const f = i / PSTEP; o.push({ k: [P[s][0] + (P[s + 1][0] - P[s][0]) * f, P[s][1] + (P[s + 1][1] - P[s][1]) * f], u: (b + L[s] * f) / T }); } b += L[s]; } return o; })();
const PCACHE = new Map();
function photonBands(eps, R) {
  const key = eps + "|" + R; if (PCACHE.has(key)) return PCACHE.get(key);
  const n = PGV.length, fill = Math.PI * R * R, ft = (i, j) => { const g = 2 * Math.PI * Math.hypot(i, j) * R; return (eps - 1) * fill * (g < 1e-9 ? 1 : 2 * BJ1(g) / g) + (i || j ? 0 : 1); };
  const L = Array.from({ length: n }, () => new Float64Array(n)), I = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = ft(PGV[i][0] - PGV[j][0], PGV[i][1] - PGV[j][1]); for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
  for (let j = 0; j < n; j++) { I[j][j] = 1 / L[j][j]; for (let i = j + 1; i < n; i++) { let s = 0; for (let k = j; k < i; k++) s -= L[i][k] * I[k][j]; I[i][j] = s / L[i][i]; } }
  const rows = PPATH.map(({ k }) => { const D = PGV.map((G) => (k[0] + G[0]) ** 2 + (k[1] + G[1]) ** 2), A = Array.from({ length: n }, () => new Float64Array(n)); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = 0; for (let m = 0; m <= j; m++) s += I[i][m] * D[m] * I[j][m]; A[i][j] = A[j][i] = s; } return eigvals(A).slice(0, 6).map((x) => Math.sqrt(Math.max(0, x))); });
  if (PCACHE.size > 60) PCACHE.clear(); PCACHE.set(key, rows); return rows;
}
function rodModel({ eps, R, w }) {
  const rows = photonBands(eps, R), top = Math.max(...rows.map((r) => r[0])), bot = Math.min(...rows.map((r) => r[1])), gap = bot - top > 0.002, atG = rows[0].slice(1, 5);
  const groups = []; for (const x of atG) { const g = groups.find((q) => Math.abs(q.w - x) < 0.0015); g ? g.n++ : groups.push({ w: x, n: 1 }); }
  const bands = rows[0].map((_, b) => [Math.min(...rows.map((r) => r[b])), Math.max(...rows.map((r) => r[b]))]);
  return { rows, top, bot, gap, groups, fill: Math.PI * R * R, passes: bands.some(([a, b]) => w >= a - 1e-9 && w <= b + 1e-9), X: rows[PSTEP][0] };
}

/* 14. empty lattice in 3D: shells of k + G, with light (two polarisations) or a scalar wave */
const OHM = OH.map(([p, s]) => { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) M[i][p[i]] = s[i]; return M; });
const KPT = { G: [0, 0, 0], X: [0, 0, 0.5], M: [0.5, 0.5, 0], R: [0.5, 0.5, 0.5] };
function irrepChars(M, kpt) {
  const det = Math.round(det3(M)), R = M.map((r) => r.map((x) => x * det)), tr = R[0][0] + R[1][1] + R[2][2];
  let c; if (kpt === "G" || kpt === "R") { const fix = [0, 1, 2].filter((i) => R[i][i] !== 0).length, par = fix === 1 ? -1 : 1; c = { A1: 1, A2: par, E: fix - 1, T1: tr, T2: par * tr }; }
  else { const a2 = R[2][2], b1 = R[0][0] === 0 ? -1 : 1; c = { A1: 1, A2: a2, B1: b1, B2: b1 * a2, E: R[0][0] + R[1][1] }; }
  const o = {}; for (const id in c) { o[id + "g"] = c[id]; o[id + "u"] = c[id] * det; } return o;
}
function shellModel({ k, shell, wave }) {
  const K0 = KPT[k], all = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let l = -4; l <= 4; l++) all.push([K0[0] + i, K0[1] + j, K0[2] + l]);
  const r2 = (q) => Math.round((q[0] ** 2 + q[1] ** 2 + q[2] ** 2) * 1000) / 1000, radii = [...new Set(all.map(r2))].sort((a, b) => a - b), rr = radii[shell - 1], mine = all.filter((q) => r2(q) === rr);
  const grp = OHM.filter((M) => matVec(M, K0).every((x, i) => Math.abs((x - K0[i]) - Math.round(x - K0[i])) < 1e-9));
  const sum = {}; let g = grp.length;
  for (const M of grp) { const tr = M[0][0] + M[1][1] + M[2][2]; let chi = 0; if (rr === 0) chi = wave === "light" ? tr : 1; else { const stay = mine.filter((q) => matVec(M, q).every((x, i) => Math.abs(x - q[i]) < 1e-9)).length; chi = stay * (wave === "light" ? tr - 1 : 1); } const c = irrepChars(M, k); for (const id in c) sum[id] = (sum[id] || 0) + c[id] * chi; }
  const parts = Object.entries(sum).map(([id, x]) => ({ id, n: Math.round(x / g * 1e6) / 1e6 })).filter((p) => p.n);
  return { q: mine, w: Math.sqrt(rr), rr, group: g, pg: g === 48 ? "O<sub>h</sub>" : "D<sub>4h</sub>", modes: rr === 0 ? (wave === "light" ? 3 : 1) : mine.length * (wave === "light" ? 2 : 1), parts, points: all.filter((q) => q.every((x) => Math.abs(x) <= 1.51)) };
}

/* 15. XeF4: atoms Xe, F(+x), F(+y), F(-x), F(-y) */
const XEP = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]];
/* Xe moves by the F momentum times 18.998/131.29, so the centre of mass stays put */
const MU = 18.998 / 131.29, XEM = {
  A1g: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]], B1g: [[0, 0, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0], [0, 1, 0]], B2g: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [0, -1, 0], [-1, 0, 0]],
  A2u: [[0, 0, 4 * MU], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]], B2u: [[0, 0, 0], [0, 0, 1], [0, 0, -1], [0, 0, 1], [0, 0, -1]],
  Eu1: [[2 * MU, 0, 0], [-1, 0, 0], [0, 0, 0], [-1, 0, 0], [0, 0, 0]], Eu2: [[MU, 0, 0], [0.5, 0, 0], [-1, 0, 0], [0.5, 0, 0], [-1, 0, 0]] };
const D4HM = OHM.filter((M) => M[2][0] === 0 && M[2][1] === 0);
const XEOP = { E: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], C4: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], C2: [[-1, 0, 0], [0, -1, 0], [0, 0, 1]], C2x: [[1, 0, 0], [0, -1, 0], [0, 0, -1]], C2a: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], I: [[-1, 0, 0], [0, -1, 0], [0, 0, -1]], S4: [[0, -1, 0], [1, 0, 0], [0, 0, -1]], mz: [[1, 0, 0], [0, 1, 0], [0, 0, -1]], my: [[1, 0, 0], [0, -1, 0], [0, 0, 1]], ma: [[0, -1, 0], [-1, 0, 0], [0, 0, 1]] };
const trace3 = (M) => M[0][0] + M[1][1] + M[2][2], stayXe = (M) => XEP.filter((p) => matVec(M, p).every((x, i) => Math.abs(x - p[i]) < 1e-9)).length;
function reduceD4h(chi) { const sum = {}; for (const M of D4HM) { const c = irrepChars(M, "X"), x = chi(M); for (const id in c) sum[id] = (sum[id] || 0) + c[id] * x / 16; } return Object.entries(sum).map(([id, n]) => ({ id, n: Math.round(n * 1e6) / 1e6 })).filter((p) => p.n); }
function vibModel({ mode, op }) {
  const disp = reduceD4h((M) => stayXe(M) * trace3(M)), tr = reduceD4h(trace3), rot = reduceD4h((M) => trace3(M) * Math.round(det3(M)));
  const n = (l, id) => l.find((p) => p.id === id)?.n || 0, vib = disp.map((p) => ({ id: p.id, n: p.n - n(tr, p.id) - n(rot, p.id) })).filter((p) => p.n);
  const ir = mode.startsWith("Eu") ? "Eu" : mode, M = XEOP[op], v = XEM[mode], st = stayXe(M);
  const dip = [0, 1, 2].map((i) => v[0][i] * 4 - (v[1][i] + v[2][i] + v[3][i] + v[4][i]));
  return { disp, tr, rot, vib, ir, partners: ir === "Eu" ? 2 : 1, infra: !!n(tr, ir), raman: ["A1g", "B1g", "B2g", "Eg"].includes(ir), stay: st, tr3: trace3(M), chi: st * trace3(M), dip };
}

/* 16. Landau: G = a tau p^2/2 - c p^3/3 + b p^4/4, with tau = (T - T0)/T0 and a = 1 */
const SHIFTS = { z: { v: [0, 0, 1], hi: "D4h" }, x: { v: [1, 0, 0], hi: "D4h" }, d: { v: [1, 1, 0], hi: "D4h" }, tri: { v: [1, 0, 0], hi: "C3v" } };
function landauModel({ dir, tau, b, c }) {
  const cc = dir === "tri" ? c : 0, G = (p) => tau * p * p / 2 - cc * p ** 3 / 3 + b * p ** 4 / 4, ts = (2 * cc * cc) / (9 * b);
  let p0 = 0; if (tau < ts - 1e-12) p0 = (cc + Math.sqrt(Math.max(0, cc * cc - 4 * tau * b))) / (2 * b); if (p0 < 1e-9) p0 = 0;
  const keep = dir === "tri" ? 2 : D4HM.filter((M) => matVec(M, SHIFTS[dir].v).every((x, i) => x === SHIFTS[dir].v[i])).length, full = dir === "tri" ? 6 : 16;
  const lo = { z: "C<sub>4v</sub>", x: "C<sub>2v</sub>", d: "C<sub>2v</sub>", tri: "C<sub>s</sub>" }[dir], hi = dir === "tri" ? "C<sub>3v</sub>" : "D<sub>4h</sub>";
  return { G, p0, ts, cc, jump: (2 * cc) / (3 * b), group: p0 ? lo : hi, order: p0 ? keep : full, full, domains: p0 ? full / keep : 1, first: cc > 0 };
}
