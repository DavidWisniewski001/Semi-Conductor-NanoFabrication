// Physics only: inputs in, all outputs out. No drawing, no text. Units are in the comments.
const RAD = Math.PI / 180;
export const ETCH = { KOH: { rate: 60, aniso: 50 }, EDP: { rate: 35, aniso: 100 }, TMAH: { rate: 40, aniso: 50 } }; // um/h, Table 1 p.261
export const WALL = 54.74; // degrees, p.262

// w opening (um), t time (h), etchant
export function pit({ w, t, etchant }) {
  const { rate, aniso } = ETCH[etchant], tan = Math.tan(WALL * RAD);
  const under = (rate / aniso) * t / Math.sin(WALL * RAD); // sideways growth of each edge, um
  const top = w + 2 * under, free = rate * t, vDepth = (top / 2) * tan;
  const depth = Math.min(free, vDepth);
  return { depth, free, under, top, floor: Math.max(0, top - (2 * depth) / tan), closed: free >= vDepth };
}

// H wafer (um), dH spread (+/- um), d target (um), method
export function membrane({ H, dH, d, method }) {
  const stop = method === "stop", rate = ETCH.KOH.rate;
  const time = (H - d + (stop ? dH : 0)) / rate;
  const thin = stop ? d : Math.max(0, d - dH), thick = stop ? d : d + dH, broken = thin <= 0;
  return { time, thin, thick, broken, spread: broken ? null : (thick / thin) ** 2, sens: (20 / d) ** 2 };
}

export const RHO_SI = 2.33; // g/cm3 (added)
// a mg lost while pores form, b mg lost when the porous layer is dissolved, A area cm2
export function porous({ a, b, A }) {
  const vol = (a + b) / 1000 / RHO_SI; // cm3
  return { P: (100 * a) / (a + b), layer: (vol / A) * 1e4, voids: (a / RHO_SI), innerLo: vol * 250, innerHi: vol * 400 };
}

export const AL = { E: 70, al: 25, c: 2.43, rho: 2.7 }, SIN = { E: 385, al: 2.1, g: 19, c: 2.2, rho: 2.4 }, SIO2 = { g: 1.1 }; // Table 1 p.404
// t1 aluminium nm, t2 nitride nm, l um, dT K. Timoshenko's strip.
export function bend({ t1, t2, l, dT }) {
  const m = t1 / t2, n = AL.E / SIN.E, h = (t1 + t2) * 1e-9;
  const g = (1 + m) ** 2 / (3 * (1 + m) ** 2 + (1 + m * n) * (m * m + 1 / (m * n)));
  const per = ((3 * (l * 1e-6) ** 2) / h) * g * (AL.al - SIN.al) * 1e-6 * 1e9; // nm/K
  const z = per * dT;
  return { per, z, total: t1 + t2, R: ((l * 1e-6) ** 2 / (2 * z * 1e-9)) * 1000 }; // R in mm
}

export const DET = { Ad: 2.706e-9, wLeg: 1.5e-6, bi: 2 * 101e-6 * 3e-6, eta: 0.6, T: 300, kAir: 0.024, gap: 2.5e-6 }; // gap added
export const heatC = (DET.Ad + DET.bi) * (550e-9 * SIN.c + 100e-9 * AL.c) * 1e6; // J/K
// li leg length um, tl leg thickness nm, leg material, pack vacuum|air, P incident nW
export function heat({ li, tl, leg, pack, P }) {
  const k = leg === "oxide" ? SIO2.g : SIN.g;
  const gLeg = (2 * k * DET.wLeg * tl * 1e-9) / (li * 1e-6), gRad = 4 * 5.67e-8 * DET.Ad * DET.T ** 3;
  const gAir = pack === "air" ? (DET.kAir * DET.Ad) / DET.gap : 0, G = gLeg + gRad + gAir;
  const tau = heatC / G, dT = (DET.eta * P * 1e-9) / G, z = 42.5 * dT;
  const at = (f) => z / Math.sqrt(1 + (2 * Math.PI * f * tau) ** 2);
  return { G: G * 1e6, gLeg, gRad, gAir, tau: tau * 1000, dT: dT * 1000, z, z30: at(30), at };
}

export const BEAM_W = (4 * 0.06 * (180e-6) ** 3) / (385e9 * (0.6e-6) ** 3); // m, the width that gives the book's 0.06 N/m
// l um, t um, dm pg at the tip, dk percent stiffer
export function beam({ l, t, dm, dk }) {
  const L = l * 1e-6, th = t * 1e-6;
  const k0 = (385e9 * BEAM_W * th ** 3) / (4 * L ** 3), m0 = 0.24 * 2400 * L * BEAM_W * th;
  const k = k0 * (1 + dk / 100), m = m0 + dm * 1e-15, f = (a, b) => Math.sqrt(a / b) / (2 * Math.PI);
  const f0 = f(k0, m0), f1 = f(k, m);
  return { k, m: m * 1e12, f0: f0 / 1000, f1: f1 / 1000, shift: f1 - f0 };
}

export const QZ = { rho: 2650, v: 3334 }; // quartz, AT cut (added)
// h film um, F crystal MHz, rho g/cm3, G shear modulus GPa
export function quartz({ h, F, rho, G }) {
  const Fq = F * 1e6, tq = QZ.v / (2 * Fq), v = Math.sqrt((G * 1e9) / (rho * 1000)), hm = h * 1e-6;
  const ratio = (rho * 1000 * hm) / (QZ.rho * tq), simple = Fq * ratio, phase = (2 * Math.PI * Fq * hm) / v; // rad
  const z = (rho * 1000 * v) / (QZ.rho * QZ.v), past = phase >= Math.PI / 2;
  let full = null;
  if (!past) { // Lu and Lewis: tan(pi x/Fq) = z tan(2 pi (Fq-x) h/v), one root between 0 and Fq/2
    let lo = 0, hi = Fq / 2;
    for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if (Math.tan((Math.PI * x) / Fq) < z * Math.tan((2 * Math.PI * (Fq - x) * hm) / v)) lo = x; else hi = x; }
    full = (lo + hi) / 2;
  }
  return { tq: tq * 1e6, v, ratio: ratio * 100, simple: simple / 1000, full: full === null ? null : full / 1000, phase: (phase * 100) / (Math.PI / 2), past };
}

export const HALL = { Si: { Es: 30, vs: 1e5 }, GaAs: { Es: 3, vs: 2e5 } }; // kV/cm p.236; m/s (added)
// L = plate length = width, um; V volts; B mT
export function hall({ L, V, B, mat }) {
  const { Es, vs } = HALL[mat], E = V / (L * 1e-4) / 1000; // kV/cm
  const sat = E >= Es, v = vs * Math.min(1, E / Es), S = v * L * 1e-6; // V/T
  return { E, v: v / 1000, S, VH: S * B, need: Math.min(V, (Es * 1000 * L) * 1e-4), noise: 10 / L, sat, edge: V / (Es * 1000) * 1e4 };
}

// fx Hz, T0 s, f0 Hz. Errors in percent for one lost or extra count.
export function count({ fx, T0, f0 }) {
  return { direct: 100 / (T0 * fx), period: (100 * fx) / f0, ratio: 100 / (f0 * T0), cross: Math.sqrt(f0 / T0), pulses: fx * T0, tPeriod: 1 / fx, none: fx * T0 < 1 };
}
export const MODEL = { pit, membrane, porous, bend, heat, beam, quartz, hall, count };
