// Pure models. Inputs in, every output out. No drawing code here.
export const NA = 6.02214076e23, QE = 1.602176634e-19, YEAR = 3.15576e7, HC = 1239.84198; // eV nm
export const G0R = 12906.4037; // ohm, h / 2e^2

// 1. Cut a gold cube. a0 in m, n = rounds of halving.
export const ATOM = 0.257; // nm, side of the box each gold atom fills in the solid
export const maxCuts = (a0) => Math.floor(Math.log2(a0 * 1e9 / 1) + 1e-9);
export function cube({ n, a0 }) {
  const edge = a0 / 2 ** n, nm = edge * 1e9, m = nm / ATOM;
  const inner = Math.max(0, m - 2);
  return { edge, nm, pieces: 8 ** n, area: 6 * a0 * a0 * 2 ** n, gain: 2 ** n, surface: 1 - (inner / m) ** 3, across: m, nano: nm <= 100 };
}

// 2. Moore's two laws. t in years, p = months for the area per transistor to halve.
export const F0 = 350, C0 = 2;
export function moore({ t, p }) {
  const gens = 12 * t / p;
  return { gens, count: 2 ** gens, feature: F0 * 2 ** (-gens / 2), cost: C0 * 2 ** (gens / 2), costTimes: 2 ** (gens / 2), year: 1995 + t };
}

// 3. A square gold wire. v in V, d and l in nm.
export const RHO = 24.4, KF = 12.0; // ohm nm, 1/nm (gold)
export function wire({ v, d, l }) {
  const area = d * d, lanes = Math.max(1, Math.round(KF * KF * area / (4 * Math.PI)));
  const bulk = RHO * l / area, contact = G0R / lanes, r = bulk + contact, i = v / r;
  return { area, lanes, bulk, contact, r, i, ohmOnly: v / bulk, perSecond: i / QE, share: contact / r };
}

// 4. CdSe dots: measured sizing curve (Yu and co-workers, 2003), D in nm from wavelength in nm.
export const sizing = (w) => 1.6122e-9 * w ** 4 - 2.6575e-6 * w ** 3 + 1.6242e-3 * w ** 2 - 0.4277 * w + 41.57;
export const BULK = 1.74;
export function dot({ d, lamp }) {
  let lo = 420, hi = 660;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (sizing(mid) < d) lo = mid; else hi = mid; }
  const wave = (lo + hi) / 2, energy = HC / wave, lampE = HC / lamp;
  return { wave, energy, extra: energy - BULK, lampE, glows: lampE > energy, spare: lampE - energy };
}

// 5. Build atom by atom. moles of atoms, rate per machine per second, machines.
export function build({ moles, rate, machines }) {
  const atoms = moles * NA, seconds = atoms / (rate * machines);
  return { atoms, seconds, years: seconds / YEAR, forADay: atoms / (rate * 86400) };
}

// 6. DNA probe. n bases, wrong = bases that do not pair, tested = random strands.
export const TARGET = "CGCGTTCATGGACTA"; // first seven are the book's example
const PAIR = { A: "T", T: "A", C: "G", G: "C" }, WRONG = { A: "G", C: "T", G: "T" };
export const complement = (s) => [...s].map((c) => PAIR[c]).join("");
export const BASE_PAIR_G = 650 / NA;
export function probe({ n, wrong, tested }) {
  const combos = 4 ** n, expected = tested / combos;
  const strand = [...TARGET.slice(0, n)];
  // Wrong bases are placed only where the target has A, C or G, spread from the middle out.
  const open = strand.map((c, i) => [c, i]).filter(([c]) => c !== "T").map(([, i]) => i).sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2));
  const bad = [0, 2, 4].map((i) => open[Math.min(i, open.length - 1)]).filter((v, i, all) => all.indexOf(v) === i).slice(0, wrong);
  bad.forEach((i) => { strand[i] = WRONG[strand[i]]; });
  return { combos, expected, any: -Math.expm1(-expected), strand: strand.join(""), probe: complement(TARGET.slice(0, n)), bad, binds: bad.length === 0, mass: n * BASE_PAIR_G };
}

// Screen colour for a wavelength in nm (approximate).
export function rgbOf(w) {
  let r = 0, g = 0, b = 0;
  if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; }
  else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const c = (v) => Math.round(255 * Math.max(0, Math.min(1, v)) ** 0.8);
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
