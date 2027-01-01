// Pure models: inputs in, all outputs out. No drawing code. Units are in the names or comments.
// Page numbers are the printed ones in Campbell, "Fabrication Engineering at the Micro- and Nanoscale".
export const KEV = 8.617e-5;       // eV/K, Appendix III
const KB = 1.3806e-23, AMU = 1.6605e-27, TORR = 133.322;
export const N_SI = 5e22;          // silicon atoms per cm3, as rounded in Example 2.4
const K = (C) => C + 273.15;
const arr = (D0, Ea, C) => D0 * Math.exp(-Ea / (KEV * K(C)));

// 1. Czochralski boule. Eq 2.13 and 2.14, Table 2.1 (pp. 27-28)
export const SEG = { B: 0.8, P: 0.35, As: 0.3, Sb: 0.023, Al: 0.002 };
export function boule({ dopant, C0, X, film }) {      // C0 ppm in melt, X fraction frozen, film = Vb/D
  const k = SEG[dopant];
  const ke = k / (k + (1 - k) * Math.exp(-film));
  const at = (x) => ke * C0 * Math.pow(1 - x, ke - 1); // ppm in solid
  const top = at(0), here = at(X);
  const melt = here / ke;
  const xMelt = 1 - Math.pow(ke, 1 / (1 - ke));        // where the solid reaches C0
  return { k, ke, top, here, hereCm3: here * 1e-6 * N_SI, topCm3: top * 1e-6 * N_SI, melt, ratio: here / top, xMelt, at };
}

// 2. Predeposition then drive-in of arsenic. Eq 3.15-3.21, Table 3.2 (pp. 47-52)
export const dAs = (C) => arr(0.066, 3.44, C) + arr(12, 4.05, C); // cm2/s, intrinsic (n = ni)
export function drive({ Cs, T1, t1, T2, t2, CB }) {   // cm-3, C, min, C, h, cm-3
  const D1 = dAs(T1), D2 = dAs(T2);
  const L1 = Math.sqrt(D1 * t1 * 60), L2 = Math.sqrt(D2 * t2 * 3600);   // cm
  const Q = (2 / Math.sqrt(Math.PI)) * Cs * L1;
  const surf = Q / (Math.sqrt(Math.PI) * L2);
  const xj = surf > CB ? 2 * L2 * Math.sqrt(Math.log(surf / CB)) : null;
  return { D1, D2, L1um: L1 * 1e4, L2um: L2 * 1e4, Q, surf, xjUm: xj === null ? null : xj * 1e4,
    ok: L2 >= 4 * L1, at: (um) => surf * Math.exp(-Math.pow(um / (2 * L2 * 1e4), 2)) };
}

// 3. Deal-Grove steam oxidation. Eq 4.11-4.12, Table 4.1 (pp. 76-81)
const WET = [[920, 0.5, 0.203], [1000, 0.226, 0.287], [1100, 0.11, 0.51], [1200, 0.05, 0.72]];
export function wetAB(C) {                             // straight line in log value against 1/T between table rows
  let i = 0; while (i < WET.length - 2 && C > WET[i + 1][0]) i++;
  const [a, b] = [WET[i], WET[i + 1]];
  const f = (1 / K(C) - 1 / K(a[0])) / (1 / K(b[0]) - 1 / K(a[0]));
  const mix = (p, q) => Math.exp(Math.log(p) + f * (Math.log(q) - Math.log(p)));
  return { A: mix(a[1], b[1]), B: mix(a[2], b[2]) };   // um, um2/h
}
export function oxide({ T, t, t0 }) {                  // C, min, um already there
  const { A, B } = wetAB(T);
  const tau = (t0 * t0 + A * t0) / B;                  // h
  const at = (min) => (-A + Math.sqrt(A * A + 4 * B * (min / 60 + tau))) / 2;
  const tox = at(t), rate = B / (2 * tox + A);         // um/h now
  const bare = (-A + Math.sqrt(A * A + (4 * B * t) / 60)) / 2;
  return { A, B, tau, tox, rate, grown: tox - t0, wrongSum: t0 + bare, start: B / (2 * t0 + A), at };
}

// 4. Implant. Eq 5.14 (p. 115), ranges read off Figure 5.9 (p. 118) by eye, good to about 5%
const RANGE = { // keV: [projected range, straggle] in angstrom
  B: { 25: [870, 338], 50: [1710, 494], 75: [2555, 614], 100: [3230, 717], 150: [4520, 868], 200: [5555, 990] },
  P: { 25: [310, 103], 50: [625, 194], 100: [1250, 353], 150: [1875, 486], 200: [2490, 600] },
  As: { 25: [190, 41], 50: [325, 69], 100: [580, 120], 150: [833, 169], 200: [1090, 217] } };
export function range(ion, E) {
  const t = Object.entries(RANGE[ion]).map(([e, v]) => [+e, ...v]);
  let i = 0; while (i < t.length - 2 && E > t[i + 1][0]) i++;
  const f = (E - t[i][0]) / (t[i + 1][0] - t[i][0]);
  return { Rp: t[i][1] + f * (t[i + 1][1] - t[i][1]), dRp: t[i][2] + f * (t[i + 1][2] - t[i][2]) };
}
export function implant({ ion, E, dose, CB }) {        // keV, cm-2, cm-3
  const { Rp, dRp } = range(ion, E);
  const peak = dose / (Math.sqrt(2 * Math.PI) * dRp * 1e-8);
  const at = (A) => peak * Math.exp(-Math.pow((A - Rp) / dRp, 2) / 2);
  const half = peak > CB ? dRp * Math.sqrt(2 * Math.log(peak / CB)) : null;
  const deep = half === null ? null : Rp + half;
  const shallow = half === null || Rp - half <= 0 ? null : Rp - half;
  return { Rp, dRp, peak, deep, shallow, surface: at(0), at };
}

// 5. Annealing a very shallow boron layer. Eq 3.18-3.21, Table 3.2 (pp. 47, 51), Problem 3.7 (p. 70)
export const dB = (C) => arr(0.037, 3.46, C) + arr(0.41, 3.46, C);
export function anneal({ T, t, dose, CB }) {           // C, s, cm-2, cm-3
  const D = dB(T), L = Math.sqrt(D * t);
  const surf = dose / (Math.sqrt(Math.PI) * L);
  const xj = surf > CB ? 2 * L * Math.sqrt(Math.log(surf / CB)) : null;
  return { D, Lnm: L * 1e7, surf, xjNm: xj === null ? null : xj * 1e7, crowded: surf > 1e20,
    at: (nm) => surf * Math.exp(-Math.pow(nm / (2 * L * 1e7), 2)) };
}

// 6. Rapid thermal processing. Eq 6.4 (p. 142), Example 6.1, Problem 6.5 (p. 158), Appendix II
export const SIGMA = 5.6697e-12, CP = 0.7, RHO = 2.33;  // W/cm2K4, J/gK, g/cm3
export function rtp({ T, eps, D, h, ramp, faces }) {    // C, -, mm, um, C/s, 1 or 2
  const area = Math.PI * Math.pow(D / 20, 2);           // cm2, one face
  const lossPer = eps * SIGMA * Math.pow(K(T), 4);      // W/cm2
  const hold = lossPer * area * faces;
  const heatCap = CP * RHO * h * 1e-4 * area;           // J/C
  const extra = heatCap * ramp;
  return { area, lossPer, hold, heatCap, extra, total: hold + extra, cool: hold / heatCap };
}
export const convect = ({ hc, Tg, Tw, cp, mm }) => (hc * (Tg - Tw)) / (cp * RHO * mm / 10); // C/s, Example 6.1

// 7. Plasma etch loading. Eq 11.8 (p. 298)
export function etch({ R0, kA, n, film }) {             // A/min, per wafer, wafers, A
  const at = (m) => R0 / (1 + m * kA);
  const rate = at(n), clear = film / rate, planned = film / at(1);
  return { rate, clear, planned, left: Math.max(0, film - rate * planned), removed: n * rate, at };
}
export const fitLoading = (R1, R2) => { const r = R1 / R2, kA = (r - 1) / (2 - r); return { kA, R0: R1 * (1 + kA) }; };

// 8. Evaporating aluminium. Eq 12.2, 12.8 (pp. 325-328). Vapour pressure: line in log P against 1/T
// through the two values printed in the text: 1e-3 torr at 1100 C (p. 328), 1e-2 torr at 1250 C (p. 325).
const VB = Math.LN10 / (1 / K(1100) - 1 / K(1250));
export const pAl = (C) => 1e-3 * Math.exp(-VB * (1 / K(C) - 1 / K(1100)));
export const hit = (Ptorr, TK, M) => (Ptorr * TORR) / Math.sqrt(2 * Math.PI * KB * TK * M * AMU); // per m2 s
export function evap({ T, r, d, pw }) {                 // C, cm, cm, torr of water
  const P = pAl(T), rho = 2700, M = 27;
  const A = Math.PI * Math.pow(d / 200, 2);             // m2
  const leave = hit(P, K(T), M);
  const al = (leave * A) / (4 * Math.PI * Math.pow(r / 100, 2));
  const rate = (al * M * AMU) / rho;                    // m/s
  const water = hit(pw, 300, 18);
  return { P, leave, al, water, ratio: al / water, rateA: rate * 1e10 * 60, share: water / (al + water) };
}

// 9. CVD: reaction and gas supply in series. Problem 13.5 (p. 385), section 13.4 (p. 366)
export function cvd({ T, Ea, supply }) {                // C, eV, A/min ceiling set by the gas flow
  const reactAt = (C) => 1000 * Math.exp((-Ea / KEV) * (1 / K(C) - 1 / K(700)));
  const at = (C) => { const a = reactAt(C); return (a * supply) / (a + supply); };
  const react = reactAt(T), rate = at(T);
  const sens = (100 * (at(T + 1) - rate)) / rate;       // % per degree
  return { react, rate, sens, limit: react < supply / 3 ? "reaction" : react > supply * 3 ? "supply" : "both", reactAt, at };
}
