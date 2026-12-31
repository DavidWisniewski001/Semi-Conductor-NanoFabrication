/* Models: plain functions, inputs in, every output out. Book = Gatzen, Saile, Leuthold (2015). */
export const NA = 6.02214129e23, R = 8.3144621, KB = 1.3804e-23;
export const M_AIR = 28.89, N_MONO = 1e19;

export function vacuum({ p, d0, T, L }) {
  const n = p / (KB * T);                                   // Eq. 2.9
  const d = d0 * 1e-9;
  const mfp = 1 / (Math.SQRT2 * Math.PI * d * d * n);       // Eq. 2.12
  const flux = (NA * p) / Math.sqrt(2 * Math.PI * (M_AIR / 1000) * R * T); // Eq. 2.27
  const tc = N_MONO / flux;                                 // Eq. 2.28
  const hit = -Math.expm1(-L / mfp);                        // free-path statistics
  return { n, mfp, flux, tc, hit, cover: Math.min(1, 1 / tc) };
}

/* Free energies of formation, kJ/mol, straight lines read off Fig. 3.43. HCl and SiCl4 are pinned to the values printed at 1500 K. */
export const G_LINE = { HCl: [-87.45, -0.0115], SiCl2: [-161.4, -0.0344], SiCl4: [-631.5, 0.125] };
export const gOf = (s, T) => G_LINE[s][0] + G_LINE[s][1] * T;
export function gibbs({ T, src, pS, pH, pC }) {
  const four = src === "SiCl4", nH = four ? 2 : 1, nC = four ? 4 : 2;
  const gS = gOf(src, T), gC = gOf("HCl", T);
  const dG0 = nC * gC - gS;                                 // Eq. 3.118, elements count as zero
  const RT = (R * T) / 1000;
  const Q = pC ** nC / (pS * pH ** nH);
  const dG = dG0 + RT * Math.log(Q);                        // Eq. 3.117
  return { gS, gC, dG0, RT, Q, mix: RT * Math.log(Q), dG, K: Math.exp(-dG0 / RT), nH, nC };
}

export const BOND = (Math.acos(-1 / 3) * 180) / Math.PI;    // angle between neighbouring <111> bonds
export const WALL = BOND / 2;                               // {111} wall to (100) surface
export function etch({ W, H, rate, t }) {
  const vStop = W / Math.SQRT2;                             // (W/2)·tan 54.74°
  const free = rate * t;
  const depth = Math.min(free, vStop, H);
  const floor = Math.max(0, W - Math.SQRT2 * depth);
  const state = depth >= H && floor > 0 ? "through" : depth >= vStop ? "stopped" : "open";
  return { vStop, free, depth, floor, state, tEnd: Math.min(vStop, H) / rate, need: Math.SQRT2 * H };
}

/* Deal-Grove constants for (100) silicon at 1 atm: standard published fits, not from the book. */
const KEV = 8.617333e-5;
export function oxide({ X, C, wet }) {
  const kT = KEV * (C + 273.15);
  const B = wet ? 386 * Math.exp(-0.78 / kT) : 772 * Math.exp(-1.23 / kT);   // µm²/h
  const BA = wet ? 9.7e7 * Math.exp(-2.05 / kT) : 3.71e6 * Math.exp(-2.0 / kT); // µm/h
  const A = B / BA;
  const Xi = wet ? 0 : 0.025;
  const tau = (Xi * Xi + A * Xi) / B;
  const t = Math.max(0, (X * X + A * X) / B - tau);         // Eq. 5.33
  return { used: 0.46 * X, up: 0.54 * X, A, B, BA, tau, t };
}

export function shadow({ s, lam, z }) {
  const reach = s + z / 2;
  const period = 3 * Math.sqrt((lam / 1000) * reach);       // Eq. 6.1, µm
  return { reach, period, b: period / 2, aspect: z / (period / 2) };
}

export function projection({ nap, nac, lam, demag }) {
  const sigma = nac / nap;                                  // Eq. 6.27
  const s = Math.min(1, sigma);
  const um = lam / 1000;
  const nu = ((1 + s) * nap) / um;                          // Eq. 6.29 at the rim of both cones, lines per µm
  const b = 1 / (2 * nu);
  return { sigma, s, nu, nuCoh: nap / um, nuInc: (2 * nap) / um, b, maskB: b * demag, dof: um / (2 * nap * nap),
    phi: (Math.asin(nac) * 180) / Math.PI, psi: (Math.asin(nap) * 180) / Math.PI };
}
