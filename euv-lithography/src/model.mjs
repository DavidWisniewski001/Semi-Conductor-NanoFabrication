// The physics. Inputs in, every output out. No drawing code here.
// Page numbers are the printed pages of EUV Lithography, 2nd ed. (SPIE Press, 2018).

export const HC = 1239.842;          // eV nm
export const EV = 1.602177e-19;      // J
export const RAD = Math.PI / 180;

/* 1. Making the light: eq. (3A.1), p. 120 */
export function source({ laser, ce, overhead, share, rate }) {
  const plasma = laser * 1000 * ce / 100;            // W of 13.5 nm light at the plasma
  const usable = plasma * (1 - overhead / 100);      // after the dose-control reserve
  const atIF = usable * share / 100;                 // W at the intermediate focus
  return {
    plasma, usable, atIF,
    pulse: laser * 1000 / (rate * 1000),             // J of laser energy per droplet
    euvPulse: atIF / (rate * 1000) * 1000,           // mJ of delivered light per droplet
    notEUV: laser * (1 - ce / 100),                  // kW that never becomes 13.5 nm light
    gap: 80 / (rate * 1000) * 1000,                  // mm between droplets at 80 m/s
  };
}

/* 2. One Mo/Si mirror: optical constants and stack from Fig. 5.59, p. 299 */
export const MO = [0.921, 6.4e-3], SI = [0.999, 1.7e-3];
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; },
  sqrt: a => { const r = Math.hypot(a[0], a[1]), s = Math.sqrt((r + a[0]) / 2), t = Math.sqrt((r - a[0]) / 2); return [s, a[1] < 0 ? -t : t]; },
  exp: a => { const e = Math.exp(a[0]); return [e * Math.cos(a[1]), e * Math.sin(a[1])]; },
};
// Reflectance built from the bottom layer upward (Parratt recursion), averaged over both polarizations.
export function reflect(wave, aoi, pairs, period, gamma) {
  const s2 = Math.sin(aoi * RAD) ** 2, k0 = 2 * Math.PI / wave;
  const layer = n => { const e = cx.mul(n, n); return { e, q: cx.sqrt(cx.sub(e, [s2, 0])) }; };
  const V = { e: [1, 0], q: [Math.cos(aoi * RAD), 0] }, M = layer(MO), S = layer(SI);
  const phase = (L, d) => cx.exp(cx.mul([0, 2 * k0 * d], L.q));
  const pM = phase(M, period * gamma), pS = phase(S, period * (1 - gamma));
  let sum = 0;
  for (const pol of ['s', 'p']) {
    const y = L => pol === 's' ? L.q : cx.div(L.q, L.e);
    const r = (a, b) => cx.div(cx.sub(y(a), y(b)), cx.add(y(a), y(b)));
    const join = (f, below) => cx.div(cx.add(f, below), cx.add([1, 0], cx.mul(f, below)));
    const rVS = r(V, S), rSM = r(S, M), rMS = r(M, S);
    let x = [0, 0];                                  // silicon substrate, nothing returns from below
    for (let i = 0; i < pairs; i++) {
      x = cx.mul(join(rMS, x), pM);                  // molybdenum layer
      x = cx.mul(join(rSM, x), pS);                  // silicon layer above it
    }
    const top = join(rVS, x);
    sum += top[0] ** 2 + top[1] ** 2;
  }
  return sum / 2;
}
export const GAMMA = 0.4;                            // added: the book gives no number for the Mo share
// Light scattered out of the beam by roughness: eq. (5.54), p. 303
export const scatter = (rms, wave) => 1 - Math.exp(-((4 * Math.PI * rms / wave) ** 2));
export function mirror({ wave, aoi, pairs, period, rough }) {
  const ideal = reflect(wave, aoi, pairs, period, GAMMA), lost = scatter(rough, wave);
  let best = 0, at = 13;                             // where this stack reflects best
  for (let w = 11.5; w <= 15.5; w += 0.02) { const r = reflect(w, aoi, pairs, period, GAMMA); if (r > best) { best = r; at = w; } }
  return { ideal: ideal * 100, real: ideal * (1 - lost) * 100, lost: lost * 100, peakAt: at, peak: best * (1 - lost) * 100, depth: pairs * period };
}

/* 3. The mirror train: pp. 114-117 and 628 */
export const WAFER_J = 16;                           // J to expose one wafer at 20 mJ/cm2, p. 116
export function train({ power, count, refl, pellicle }) {
  const optics = (refl / 100) ** count, film = pellicle ? 0.85 : 1;
  const wafer = power * optics * film;
  return { optics: optics * 100, total: optics * film * 100, wafer, lost: power - wafer, seconds: WAFER_J / wafer, first: power * (1 - refl / 100) };
}
export const powerNeeded = (wph, duty) => WAFER_J * wph / 3600 / duty;   // W at the wafer

/* 4. Light cones at the mask: eqs. (5.3) and (9.6), pp. 241 and 610 */
export function cones({ na, magx, magy, chief }) {
  const s = na / magy, half = Math.asin(s) / RAD;
  return {
    naMask: s, half, low: chief - half, high: chief + half,
    gap: 2 * (chief - half),
    touch: half >= chief,
    fieldX: 104 / magx, fieldY: 132 / magy, fields: magx * magy / 16,
    maxNA: Math.min(1, magy * Math.sin(chief * RAD)),
  };
}

/* 5. Absorber shadow: eqs. (7.7) and (7.8), p. 459 */
export function shadow({ height, angle, cd, mag }) {
  const atMask = 2 * height * Math.tan(angle * RAD), bias = atMask / mag;
  const raw = cd - bias;
  return { atMask, bias, line: cd + bias, space: Math.max(0, raw), closed: raw <= 0, share: bias / cd * 100, maskCD: cd * mag };
}

/* 6. Resolution and depth of focus: eqs. (9.1) and (9.4), pp. 597 and 600 */
export function image({ wave, na, k1, wobble }) {
  const cd = k1 * wave / na, dof = wave / (na * na);
  return { cd, dof, spare: dof - wobble, pitch: 2 * cd, formed: k1 >= 0.25, fits: dof >= wobble };
}

/* 7. Light absorbed in the resist: eqs. (8.2)-(8.4), p. 501 */
export const photonsPerNm2 = (dose, wave = 13.5) => dose * 1e-3 / 1e14 / (HC / wave * EV);
export function resist({ alpha, thick, dose }) {
  const at = alpha * thick / 1000, bottom = Math.exp(-at), inc = photonsPerNm2(dose);
  return { at, bottom: bottom * 100, absorbed: (1 - bottom) * 100, inc, used: inc * (1 - bottom) };
}

/* 8. Shot noise in one contact hole: pp. 598-599 */
export function noise({ dia, dose, absorb, nils, wave }) {
  const area = Math.PI * dia * dia / 4;
  const arrive = photonsPerNm2(dose, wave) * area, taken = arrive * absorb / 100, edge = taken / 2;
  const sigma = 100 / Math.sqrt(edge);
  return { arrive, taken, edge, sigma, energy: HC / wave, size: sigma * 2 / nils };
}
// Eq. (5.5), p. 264: relative size error = (2 / NILS) x relative intensity error

/* 9. Wafers per hour: eq. (9.7), p. 628, with constants read from Fig. 3A.7, p. 115 */
export const FIELD_CM2 = 2.6 * 3.3;
export const FIELDS = WAFER_J / 0.020 / FIELD_CM2;   // about 93 full fields per wafer
export const TOOLS = {
  full: { trans: 0.00381, vmax: 237, len: 33, fields: FIELDS },
  half: { trans: 0.00526, vmax: 386, len: 16.5, fields: FIELDS * 2 },
};
export function scanner({ power, dose, over, tool, pellicle }) {
  const t = TOOLS[tool], trans = t.trans * (pellicle ? 0.85 : 1);
  const want = trans * power / (2.6 * dose * 1e-3) * 10;     // mm/s the light allows
  const speed = Math.min(want, t.vmax);
  const scan = t.fields * t.len / speed, total = scan + over;
  return { want, speed, scan, total, wph: 3600 / total, capped: want >= t.vmax, scanShare: scan / total * 100, ratio: power / dose, atWafer: trans * power };
}
