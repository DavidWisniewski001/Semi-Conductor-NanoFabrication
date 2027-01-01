// Pure models. Inputs in SI unless a comment says otherwise, every output out. No drawing code here.
export const G = 9.81, EPS0 = 8.854187817e-12, MU0 = 4 * Math.PI * 1e-7, PATM = 101325;
const bisect = (f, lo, hi, n = 80) => { const up = f(hi) > 0; for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0 === up) hi = m; else lo = m; } return (lo + hi) / 2; };

// 1. A bubble stuck to a wall. a = radius, c = contact width divided by radius.
// Surface tensions from Table 3.1 (p. 77). Densities are added.
export const LIQUIDS = { water: [0.073, 999], ethanol: [0.023, 793], glycerine: [0.063, 1264], mercury: [0.485, 13560] };
export function bubble({ a, c, liquid }) {
  const [sigma, rho] = LIQUIDS[liquid];
  const hold = Math.PI * c * a * sigma, lift = 4 / 3 * Math.PI * a ** 3 * rho * G, extra = 2 * sigma / a;
  return { sigma, rho, hold, lift, ratio: hold / lift, critical: Math.sqrt(3 * c * sigma / (4 * rho * G)), extra, inside: (PATM + extra) / PATM, leaves: lift > hold };
}

// 2. A resistor whose conductivity grows with temperature. u = (T - TA) / TA in kelvin.
// drive is the book's P times delta, delta = k a / (h L^2). See README for why delta is kept.
export const TA = 293, KTH = 50, WRITE = 350 + 273.15;
export const UW = (WRITE - TA) / TA, FOLD = 2 / Math.E;
export function heatTime(drive, uw = UW) {
  if (drive <= FOLD) return Infinity;
  const n = 4000; let s = 0;
  // Simpson's rule on du / (drive e^u - 2u), with points crowded round u = 1 where the denominator is smallest
  const w = Math.sqrt(2 * (drive * Math.E - 2) / (drive * Math.E)), t0 = Math.asinh(-1 / w), t1 = Math.asinh((uw - 1) / w), dt = (t1 - t0) / n;
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt, u = 1 + w * Math.sinh(t); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * w * Math.cosh(t) / (drive * Math.exp(u) - 2 * u); }
  return s * dt / 3;
}
export function heater({ v, s0, delta }) {
  const power = s0 * v * v / (TA * KTH), drive = power * delta, runaway = drive > FOLD;
  const f = (u) => 2 * u - drive * Math.exp(u);
  const u = runaway ? UW : drive === 0 ? 0 : bisect(f, 0, 1), tip = runaway ? null : drive < 1e-6 ? Infinity : bisect((x) => -f(x), 1, 40);
  return { power, drive, runaway, u, temp: TA * (1 + u), tip: tip === null ? null : TA * (1 + tip), vRun: Math.sqrt(FOLD * TA * KTH / (s0 * delta)), time: heatTime(drive), carry: Math.exp(u), share: drive / FOLD };
}

// 3. A heated beam held between two walls. h = thickness in the bending direction.
export const EY = 150e9; // Pa, Exercise 5.9
export function vbeam({ t, l, h, a, t0 = 300 }) {
  const dtc = Math.PI ** 2 * h * h / (12 * a * l * l), tc = t0 + dtc, over = Math.max(0, t - tc);
  const bow = 2 * l / Math.PI * Math.sqrt(a * over), free = a * l * (t - t0);
  return { tc, bow, free, gain: free > 0 ? bow / free : 0, stress: EY * a * Math.min(t - t0, dtc), buckled: t > tc };
}

// 4. A cantilever, hot on top and cool below. dt = Th - Tc.
export function bimorph({ dt, l, h, a }) {
  const curve = a * dt / h, tip = curve * l * l / 2, slope = curve * l;
  const exact = slope < 1e-6 ? tip : (1 - Math.cos(slope)) / curve;
  return { curve, tip, slope, exact, radius: curve ? 1 / curve : Infinity, perMicron: 2 * h * 1e-6 / (a * l * l), grow: a * l * dt / 2, steep: slope > 0.3 };
}

// 5. A round membrane over a sealed vacuum gap. film = tension stress in Pa.
export const FILM = 1e-6; // m, membrane thickness (added)
export function sensor({ p, r, gap, film }) {
  const pull = film * FILM, load = p * r * r / (pull * gap), sag = Math.min(1, load / 4), touching = load >= 4;
  const c0 = EPS0 * Math.PI * r * r / gap, x = Math.min(load, 4 - 1e-9), gain = x < 1e-6 ? 1 + x / 8 : -4 / x * Math.log(1 - x / 4);
  // derivative of gain with respect to load
  const dg = x < 1e-3 ? 1 / 8 + x / 24 : 4 / (x * x) * Math.log(1 - x / 4) + 1 / (x * (1 - x / 4));
  return { load, sag, touching, c0, gain, c: c0 * gain, pTouch: 4 * pull * gap / (r * r), sens: c0 * dg * r * r / (pull * gap) };
}

// 6. A plate on a spring above a fixed plate. g = resting gap, r = plate radius.
export const LSNAP = 4 / 27;
export const platePos = (lam) => lam >= LSNAP ? 1 : lam <= 0 ? 0 : bisect((v) => v * (1 - v) ** 2 - lam, 0, 1 / 3);
export function pullin({ v, k, g, r }) {
  const area = Math.PI * r * r, lam = EPS0 * area * v * v / (2 * k * g ** 3), vSnap = Math.sqrt(8 * k * g ** 3 / (27 * EPS0 * area));
  const snapped = v > vSnap, x = snapped ? 1 : platePos(lam);
  const tip = snapped || lam <= 0 ? null : bisect((q) => lam - q * (1 - q) ** 2, 1 / 3, 1);
  return { area, lam, vSnap, snapped, x, move: x * g, left: (1 - x) * g, tip, force: snapped ? null : k * x * g, start: EPS0 * area * v * v / (2 * g * g), c: snapped ? null : EPS0 * area / (g * (1 - x)) };
}

// 7. The same actuator with a fixed capacitor in series. x = source voltage over the pull-in voltage without one.
// q = device capacitance at rest over the series capacitance.
// The round membrane: y'' + y'/s = 1/y^2, y(0) = 1, y'(0) = 0, then w(r) = y(g r)/y(g) (Section 7.5.3).
export const DRUM = (() => {
  const h = 0.01, n = 3000, y = [1], jj = [0], acc = (s, a, b) => 1 / (a * a) - (s > 0 ? b / s : 0);
  let a = 1, b = 0, j = 0;
  for (let i = 0; i < n; i++) {
    const s = i * h;
    if (i === 0) { a = 1 + h * h / 4; b = h / 2; } // series start: y = 1 + s^2/4
    else {
      const k1 = b, l1 = acc(s, a, b), k2 = b + h * l1 / 2, l2 = acc(s + h / 2, a + h * k1 / 2, k2), k3 = b + h * l2 / 2, l3 = acc(s + h / 2, a + h * k2 / 2, k3), k4 = b + h * l3, l4 = acc(s + h, a + h * k3, k4);
      a += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); b += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4);
    }
    j += h / 2 * (s / y[i] + (s + h) / a); y.push(a); jj.push(j);
  }
  return { h, n, y, jj };
})();
const lerpAt = (arr, s) => { const i = Math.min(DRUM.n - 1, Math.floor(s / DRUM.h)), f = s / DRUM.h - i; return arr[i] + (arr[i + 1] - arr[i]) * f; };
export function drumAt(s, q) { // lambda, centre travel, and mean of 1/w at shooting parameter s
  if (s <= 0) return { lam: 0, x: 0, mean: 1 };
  const y = lerpAt(DRUM.y, s), mean = 2 * y * lerpAt(DRUM.jj, s) / (s * s);
  return { lam: s * s / y ** 3 * (1 + q * mean) ** 2, x: 1 - 1 / y, mean };
}
export function drumFold(q) {
  let i = 1; while (i < DRUM.n - 1 && drumAt((i + 1) * DRUM.h, q).lam > drumAt(i * DRUM.h, q).lam) i++;
  return { s: i * DRUM.h, ...drumAt(i * DRUM.h, q) };
}
export const LDRUM = drumFold(0).lam;
export const drumShape = (s, r) => s <= 0 ? 0 : 1 - lerpAt(DRUM.y, s * r) / lerpAt(DRUM.y, s); // travel at radius r
export function series({ x, q, drum }) {
  if (drum) {
    const f = drumFold(q), lam = x * x * LDRUM, snapped = lam > f.lam;
    const s = snapped ? f.s : lam <= 0 ? 0 : bisect((z) => drumAt(z, q).lam - lam, 0, f.s, 50), o = drumAt(s, q);
    return { lam, snapped, landed: false, s, pos: snapped ? 1 : o.x, limit: f.x, xSnap: Math.sqrt(f.lam / LDRUM), device: snapped ? null : x / (1 + q * o.mean), always: false };
  }
  const limit = Math.min(1, (1 + q) / 3), top = limit * (1 + q - limit) ** 2, lam = x * x * LSNAP, over = lam > top, landed = over && q >= 2;
  const pos = over ? 1 : lam <= 0 ? 0 : bisect((v) => v * (1 + q - v) ** 2 - lam, 0, limit);
  return { lam, snapped: over && !landed, landed, s: 0, pos, limit, xSnap: Math.sqrt(top / LSNAP), device: over || pos >= 1 ? null : x / (1 + q / (1 - pos)), always: q >= 2 };
}

// 8. Two wires, or two current sheets, one of them on a spring. i in A, negative when the currents oppose.
export const LMAG = 1e-3; // m, length (added)
export function magnet({ i, k, d, sheets }) {
  const e = d / LMAG, sign = Math.sign(i);
  const beta = sign * MU0 * i * i / (sheets ? 2 * k * d : 2 * Math.PI * e * e * k * LMAG);
  const iClose = sheets ? Math.sqrt(2 * k * d / MU0) : e * Math.sqrt(Math.PI * k * LMAG / (2 * MU0));
  const closed = i > iClose, y = closed ? 0 : sheets ? 1 - beta : (1 + Math.sqrt(Math.max(0, 1 - 4 * beta))) / 2;
  return { beta, iClose, closed, y, gap: y * d, force: closed ? null : k * d * (1 - y), field: closed ? null : sheets ? MU0 * Math.abs(i) / (2 * LMAG) : MU0 * Math.abs(i) / (2 * Math.PI * y * d), last: sheets ? 0 : 0.5 };
}

// 9. A plate on a spring with gas under it. side and gap in m, k in N/m.
export const MU = 1.8e-5, RHO = 2300, THICK = 1e-8, FREEPATH = 1e-7; // air viscosity (added), then Exercise 9.4, then p. 304
// alpha * [1 - tanh(z)/z] with z = sqrt(i w / gamma) / 2 is the gas reaction in the linear theory, equation (9.42)
function gas(w, al, ga) {
  const m = Math.sqrt(w / ga) / 2 * Math.SQRT1_2; // z = m (1 + i)
  if (m < 1e-2) { const p = 2 * m * m; return [al * 2 * p * p / 15, al * p / 3]; } // z^2 = i p; 1 - tanh z / z = z^2/3 - 2 z^4/15
  const c = Math.cos(2 * m), sh = m > 300 ? 1 : Math.sinh(2 * m) / (Math.cosh(2 * m) + c), sn = m > 300 ? 0 : Math.sin(2 * m) / (Math.cosh(2 * m) + c);
  const re = (sh + sn) / (2 * m), im = (sn - sh) / (2 * m);
  return [al * (1 - re), -al * im];
}
export function film({ gap, side, k }) {
  const area = side * side, m = RHO * area * THICK, a = area * side * side * MU / gap ** 3, w0 = Math.sqrt(k / m);
  const al = PATM * area / (k * gap), ga = PATM * gap * gap / (12 * MU * area) / w0;
  const w = bisect((x) => x * x - 1 - gas(x, al, ga)[0], 1, Math.sqrt(1 + al) + 1e-9), [spring, drag] = gas(w, al, ga);
  return { m, a, f0: w0 / (2 * Math.PI), al, ga, qSimple: Math.sqrt(m * k) / a, qFull: w * w / drag, f: w * w0 / (2 * Math.PI), spring, escape: Math.PI ** 2 * ga / w, kn: FREEPATH / gap };
}
