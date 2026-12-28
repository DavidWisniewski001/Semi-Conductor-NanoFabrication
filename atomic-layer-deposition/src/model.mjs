// Pure models. Units are in the names. No drawing code here.
const KB = 1.380649e-23, AMU = 1.66054e-27;
export const R = 8.314;
const TORR = 133.322;

// 1. Dose: kinetic theory + Langmuir kinetics (book pp. 8-9, Fig 1.2)
export const SITES = 1e15; // per cm2, book p. 9
export const GAS = { N2: 28, H2O: 18, O2: 32, TMA: 72 };
export function dose({ P, t, T, s, gas }) {
  const m = GAS[gas] * AMU;
  const n = (P * TORR) / (KB * T) / 1e6;                     // /cm3
  const speed = Math.sqrt((8 * KB * T) / (Math.PI * m)) * 100; // cm/s
  const flux = (n * speed) / 4;                              // /cm2 s
  const layers = flux / SITES;                               // monolayers per s
  const exposure = (P * t) / 1e-6;                           // langmuir
  const arrived = layers * t;
  const cover = 1 - Math.exp(-s * arrived);
  return { n, speed, flux, layers, exposure, arrived, cover, wasted: arrived > 0 ? 1 - cover / arrived : 0 };
}

// 2. Growth per cycle by packing (book p. 69). 1.67e-24 g per mass unit as in the book.
export const FILM = { M: 102, rho: 3.97, metal: 2 };
export function growth({ M, rho, N, tc }) {
  const g = 1.67e-24;
  const mol = Math.pow(rho / (M * g), 2 / 3);                // molecules /cm2 in one layer
  const unit = FILM.rho / (FILM.M * g);
  const need = FILM.metal * Math.pow(unit, 2 / 3);           // Al atoms /cm2 in one oxide layer
  const layerA = Math.pow(unit, -1 / 3) * 1e8;               // angstrom
  const frac = mol / need;
  const gpc = frac * layerA;
  return { mol, need, frac, layerA, gpc, width: Math.pow(mol, -0.5) * 1e8, nm: (gpc * N) / 10, time: N * tc };
}

// 3. Temperature window: illustrative Arrhenius model shaped like Figs 1.4 and 1.5
const HOT_E = 157;
export const NU = 1e13;
const rate = (E, T) => NU * Math.exp((-E * 1000) / (R * (T + 273.15)));
export function partsAt(T, { Ea, Eb, cold, hot }) {
  const kept = (1 - Math.exp(-rate(Ea, T))) * (hot === "desorb" ? Math.exp(-rate(Eb, T)) : 1);
  const hotGain = hot === "decompose" ? Math.min(1.2, rate(HOT_E, T)) : 0;
  const coldGain = cold === "condense" ? 1.2 * (1 - Math.exp(-Math.pow(Math.max(0, 60 - T) / 40, 2))) : 0;
  return { kept, extra: hotGain + coldGain, ok: kept >= 0.95 && hotGain + coldGain <= 0.05 };
}
export const growthAt = (T, v) => { const p = partsAt(T, v); return p.kept + p.extra; };
const PURGE_E = Math.log(180) / (1 / 306.15 - 1 / 473.15);   // K; 180 s at 33 C (book), 1 s at 200 C (upper bound)
export const purgeAt = (T) => Math.exp(PURGE_E * (1 / (T + 273.15) - 1 / 473.15));
export function windowT(v) {
  const g = growthAt(v.T, v);
  let best = null, run = null;
  for (let T = 0; T <= 500; T += 1) {
    const { ok } = partsAt(T, v);
    if (ok) run = run ? [run[0], T] : [T, T];
    if ((!ok || T === 500) && run) { if (!best || run[1] - run[0] > best[1] - best[0]) best = run; run = null; }
  }
  return { g, lo: best ? best[0] : null, hi: best ? best[1] : null, span: best ? best[1] - best[0] : 0, inside: partsAt(v.T, v).ok, purge: purgeAt(v.T) };
}

// 4. Trench. ALD reach: Gordon et al. (2003) exposure law. Line of sight: exact view factors of a long slot.
export const doseFor = (AR) => 1 + (19 / 4) * (AR / 2) + (3 / 2) * (AR / 2) ** 2;
export function reachOf(D) { // aspect ratio whose floor is just saturated by D flat-surface doses
  if (D <= 1) return 0;
  const b = 19 / 4, a = 1.5;
  return 2 * ((-b + Math.sqrt(b * b + 4 * a * (D - 1))) / (2 * a));
}
export const wallView = (z) => (1 - z / Math.sqrt(z * z + 1)) / 2;        // z in widths
export const floorView = (AR) => 0.5 / Math.sqrt(AR * AR + 0.25);
export function trench({ AR, D, t, w }) {
  const need = doseFor(AR), reach = reachOf(D), full = D >= need * 0.99999;
  const inside = Math.min(t, w / 2);
  return { need, reach, coated: full ? 1 : Math.min(1, reach / AR), floor: full ? inside : 0, pvd: Math.min(t * floorView(AR), w / 2), open: Math.max(0, w - 2 * t), depth: AR * w, full, inside };
}

// 5. Spatial ALD
export const BATCH = 1.5; // s per cycle, book p. 73
export function spatial({ v, L, ts, gpc, nm, gap }) {
  const cycle = L / 1000 / v;                 // s
  const dwell = cycle / 4;                    // s in each precursor zone (four equal zones)
  const fill = 1 - Math.exp((-3 * dwell) / (ts / 1000)); // 95% at t = ts
  const eff = gpc * fill;
  const cycles = (nm * 10) / eff;
  const time = cycles * cycle;
  return { cycle, dwell, fill, eff, cycles, time, batch: ((nm * 10) / gpc) * BATCH, gain: (((nm * 10) / gpc) * BATCH) / time, wafers: 3600 / time, mixing: gap > 100 };
}

/* ===== Chapters 2 to 8 ===== */
const KBEV = 8.617e-5;
// Ch 4a. High-k gate stack in series with an SiO2 interface layer (pp. 73, 75, 148). Lengths in angstrom.
export function stack({ t, k, ti, V }) {
  const film = (t * 3.9) / k, eot = film + ti;
  const cap = (3.9 * 8.854e-14) / (eot * 1e-8) * 1e6;     // uF/cm2
  const Ek = V / (t + (ti * k) / 3.9) * 100;              // MV/cm (1 V per angstrom = 100 MV/cm)
  return { film, eot, cap, Ek, Eox: ti > 0 ? (Ek * k) / 3.9 : null, thick: t + ti, gain: (t + ti) / eot, leftV: (Ek * t) / 100 };
}
// Ch 4b. Supercycles for a mixed oxide (p. 126)
export function mix({ a, b, m, r, N }) {
  const g = 1.05, ratio = (r * a) / b, cyc = a / b, block = m * (a + b);
  return { cyc, ratio, share: (100 * ratio) / (1 + ratio), pair: (block * g) / 10, supers: N / block, nm: (N * g) / 10, off: (ratio - 1) * 100 };
}
// Ch 5. Slow second reactant (p. 173, Table 5.1). X in langmuir.
export function slow({ p, X, o, d, g, B }) {
  const wait = (X * 1e-6) / p, cycle = wait + o, n = d / g, total = n * cycle;
  return { wait, cycle, share: wait / cycle, rate: (g / cycle) * 60, n, total, each: total / B };
}
// Ch 6. Islands growing from nuclei: hemispheres, random sites (Avrami in two dimensions)
export function island({ Nd, g, N, delay }) {
  const r = Math.max(0, g * (N - delay));                 // angstrom
  const c = Math.PI * Nd * 1e-16, cover = 1 - Math.exp(-c * r * r);
  let mean = 0; const n = 200; for (let i = 0; i < n; i++) { const z = (r * (i + 0.5)) / n; mean += ((1 - Math.exp(-c * (r * r - z * z))) * r) / n; }
  const rc = Math.sqrt(Math.log(100) / c);
  return { r: r / 10, cover, mean: mean / 10, close: delay + rc / g, closeNm: rc / 10, wired: cover >= 0.676 ? 1 : 0 };
}
// Ch 2. Temperature swing (p. 45, Fig 2.10). Hydrogen leaves with a 2.1 eV barrier.
export const SWING = { tri: { top: 1.2, T0: 440 }, di: { top: 0.5, T0: 540 } };
export function swing({ TL, TH, hold, gas }) {
  const s = SWING[gas], k = NU * Math.exp(-2.1 / (KBEV * (TH + 273.15)));
  const left = Math.exp(-k * hold), cvd = Math.min(5, 1.1 * Math.exp((TL - s.T0) / 25)), ald = s.top * (1 - left), gpc = ald + cvd;
  const cycle = 115 + hold, n = 100 / gpc;
  return { k, left, ald, cvd, gpc, ml: gpc / 1.4, cycle, n, time: n * cycle, clean: cvd <= 0.1 * gpc && left < 0.05 };
}
// Ch 3. Ligand blocking of a gallium surface (pp. 59-60). Lifetimes: 50 s at 485 C, 0.1 s at 470 C, 3 s at 470 C.
export const LIG = { TMGa: [50, 485], TEGa: [0.1, 470], amine: [3, 470] };
export function gallium({ gas, T, F, tp }) {
  const [t0, T0] = LIG[gas], E = KBEV * (T0 + 273.15) * Math.log(NU * t0), tau = Math.exp(E / (KBEV * (T + 273.15))) / NU;
  const u = 1 / tau, lam = F + u, xi = u / lam, x = xi + (1 - xi) * Math.exp(-lam * tp);
  const ml = F * (xi * tp + ((1 - xi) * (1 - Math.exp(-lam * tp))) / lam);
  return { tau, ml, A: ml * 2.83, blocked: 1 - x, sent: F * tp, extra: Math.max(0, ml - 1) };
}
// Ch 7. Chain growth with lost ends (idea from p. 211; numbers added)
export function mld({ q, len, N, ends }) {
  const p = ends === "same" ? q / 100 : 0, alive = Math.pow(1 - p, N), links = p > 0 ? (1 - alive) / p : N;
  return { p, alive, links, nm: (links * len) / 10, ideal: (N * len) / 10, first: len, last: len * Math.pow(1 - p, N - 1), kept: links / N };
}
// Ch 8. Two-layer coating at normal incidence: characteristic matrices. Lengths in nm.
export const GLASS = 1.46;
export function reflect(layers, lam, ns = GLASS) {
  let A = 1, B = 0, C = 0, D = 1; // B and C are the imaginary parts
  for (const [n, d] of layers) { const f = (2 * Math.PI * n * d) / lam, c = Math.cos(f), s = Math.sin(f);
    [A, B, C, D] = [A * c - B * n * s, (A * s) / n + B * c, C * c + D * n * s, (-C * s) / n + D * c]; }
  const re = A - ns * D, im = ns * B - C, pe = A + ns * D, pi = ns * B + C;
  return (re * re + im * im) / (pe * pe + pi * pi);
}
export function optic({ d1, d2, lam, n1, n2 }) {
  const R = reflect([[n2, d2], [n1, d1]], lam), R0 = reflect([], lam), both = (q) => (1 - q) / (1 + q);
  return { R, R0, T: both(R), T0: both(R0), f1: (n1 * d1) / lam, f2: (n2 * d2) / lam, cyc: (d2 * 10) / 0.9 };
}
