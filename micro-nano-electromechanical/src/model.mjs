// The physics. No drawing code and no text. Lengths are in the unit named in each argument.
export const EPS0 = 8.854e-12;

// 1. Deep etch through a masked wafer (Ch. 5, sections 1.1.2, 2.2 and 3.1)
export const OXIDE_RATE = 5 / 13; // um/min, from 5 um in 13 min
export const DRIE_RATE = 3.66; // um/min
export function etch({ wafer, time, gap, ratio }) {
  const depth = Math.min(wafer, DRIE_RATE * time);
  const left = wafer - depth;
  const reach = gap * ratio; // deepest slot this gap allows
  const through = left <= reach && left > 0;
  return { depth, left, reach, through, gone: left <= 0, front: left / DRIE_RATE, minGap: left / ratio, clearTime: wafer / DRIE_RATE, oxide: 5 / OXIDE_RATE };
}

// 2. Releasing a beam by sideways etching (Ch. 5, sections 2.1 and 2.2.2). Vertical : lateral = 3 : 5
export const V_PER_L = 3 / 5;
export function release({ width, straight, side, margin }) {
  const down = V_PER_L * side;
  const clearance = straight + down;
  const ridge = Math.max(0, width - 2 * side);
  return { down, clearance, ridge, free: ridge === 0, need: width / 2, spare: margin - side, safe: side <= margin };
}

// 3. Laser spot and trench (Ch. 6, eq. 1 and Fig. 2b)
export const TRENCH = { // read from Fig. 2b, um
  45: [[1, 219], [2, 273], [3, 297], [4, 322], [5, 336], [6, 356], [7, 373], [8, 377], [9, 382], [10, 384]],
  60: [[2, 259], [5, 308], [10, 332]],
};
// depth(n) = limit - span * keep^(n-1). Least squares on the 45 degree points; see fitTrench.
export function fitTrench(pts) {
  let best = null;
  for (let k = 0.5; k <= 0.9; k += 0.001) {
    const x = pts.map(([n]) => k ** (n - 1)), y = pts.map((p) => p[1]), m = pts.length;
    const mx = x.reduce((a, b) => a + b) / m, my = y.reduce((a, b) => a + b) / m;
    const s = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0);
    const c = my - s * mx, err = Math.sqrt(x.reduce((a, v, i) => a + (c + s * v - y[i]) ** 2, 0) / m);
    if (!best || err < best.err) best = { limit: c, span: -s, keep: k, err };
  }
  return best;
}
export const FIT = fitTrench(TRENCH[45]);
export const trenchDepth = (n) => n < 1 ? 0 : FIT.limit - FIT.span * FIT.keep ** (n - 1);
export function laser({ focal, beam, quality, passes, wave = 349, wafer = 420 }) {
  const spot = 4 * wave * 1e-3 * quality * focal / (Math.PI * beam); // um, since focal/beam is mm/mm
  const depth = trenchDepth(passes), step = depth - trenchDepth(passes - 1); // measured along the 45 degree cut
  const down = depth * Math.SQRT1_2;
  return { spot, depth, step, down, left: wafer - down, need: wafer * Math.SQRT2 };
}

// 4. Light trapped in an LED chip (Ch. 6, section 4.1). Two-dimensional ray trace.
const RAD = Math.PI / 180;
export const N_GAN = 2.585;
export const LED_BOOK = [[40, 34.4], [50, 33.9], [60, 31.1], [70, 26.4], [80, 21.2], [90, 18.3]]; // Fig. 4b
export const critical = (outside, inside = N_GAN) => outside >= inside ? 90 : Math.asin(outside / inside) / RAD;
export const CHIP = { top: 300, height: 100, source: 60 }; // um, chosen for the drawing; source = height of light layer
// wall: angle between sidewall and the horizontal. 90 = upright, smaller = chip wider at the top.
export function trace({ ray, wall, outside, hits = 5 }) {
  const { top, height, source } = CHIP, th = critical(outside), t = Math.tan(wall * RAD);
  const half = (y) => top / 2 - (height - y) / t;
  const s = Math.sin(wall * RAD), c = Math.cos(wall * RAD);
  const faces = [
    { name: "top", n: [0, 1], at: [0, height] }, { name: "bottom", n: [0, -1], at: [0, 0] },
    { name: "right", n: [s, -c], at: [half(0), 0] }, { name: "left", n: [-s, -c], at: [-half(0), 0] },
  ];
  let p = [0, source], d = [Math.cos(ray * RAD), Math.sin(ray * RAD)];
  const path = [{ x: p[0], y: p[1] }];
  for (let i = 0; i < hits; i++) {
    let best = null;
    for (const f of faces) {
      const v = d[0] * f.n[0] + d[1] * f.n[1];
      if (v <= 1e-9) continue;
      const u = ((f.at[0] - p[0]) * f.n[0] + (f.at[1] - p[1]) * f.n[1]) / v;
      if (u > 1e-7 && (!best || u < best.u)) best = { u, f, v };
    }
    if (!best) break;
    p = [p[0] + best.u * d[0], p[1] + best.u * d[1]];
    const angle = Math.acos(Math.min(1, best.v)) / RAD, out = angle < th;
    path.push({ x: p[0], y: p[1], face: best.f.name, angle, out });
    if (out) return { path, out: true, face: best.f.name, hits: i + 1, th };
    d = [d[0] - 2 * best.v * best.f.n[0], d[1] - 2 * best.v * best.f.n[1]];
  }
  return { path, out: false, face: null, hits, th };
}
export function led({ ray, wall, outside }) {
  const one = trace({ ray, wall, outside });
  let n = 0, out = 0;
  for (let a = -89.75; a < 90; a += 0.5) { n++; if (trace({ ray: a, wall, outside }).out) out++; }
  return { ...one, first: one.path[1].angle, last: one.path.at(-1).angle, fan: out / n, coneShare: (1 - Math.cos(one.th * RAD)) / 2 };
}

// 5. Squeezing a liquid-filled capacitor (Ch. 2, section 5.3). Pad 1 mm x 1 mm. gap and air in um.
export const PAD = 1e-6; // m2
const cap = (gap, air, eps) => EPS0 * PAD / ((air + (gap - air) / eps) * 1e-6);
export function sensor({ eps, gap, press, air }) {
  const a = Math.min(air, gap - press); // an air film cannot be thicker than the gap
  const rest = cap(gap, a, eps), now = cap(gap - press, a, eps);
  return { rest, now, gain: now - rest, rel: now / rest - 1, plain: cap(gap - press, 0, 1) - cap(gap, 0, 1), moved: PAD * press * 1e-6 };
}

// 6. Pull-in of a nanocantilever (Ch. 7, section 3). Closed form added, checked against Fig. 10.
export const PULL_BOOK = { // [length um, volts] read from Fig. 10
  340: [[20, 24.8], [25, 17.7], [30, 13.5], [35, 10.6], [40, 8.7], [50, 6.0], [60, 4.4]],
  1019: [[69, 16.2], [72, 14.9], [96, 8.9], [106, 7.5], [115, 6.5], [120, 6.0], [125, 5.9]],
};
export function pullIn({ E, L, t, g, w = 8 }) { // GPa, um, nm, nm, um
  const e = E * 1e9, l = L * 1e-6, h = t * 1e-9, d = g * 1e-9;
  return Math.sqrt(0.28 * e * h ** 3 * d ** 3 / (EPS0 * l ** 4 * (1 + 0.42 * d / (w * 1e-6))));
}
// Tip rest point for a one-spring model whose collapse is placed at the pull-in voltage: u(1-u)^2 = (4/27)(V/Vpi)^2
export function tipShare(r) {
  if (r >= 1) return 1;
  const k = 4 / 27 * r * r; let a = 0, b = 1 / 3;
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (m * (1 - m) ** 2 < k) a = m; else b = m; }
  return (a + b) / 2;
}
export function cantilever({ E, L, extra, t, g, V }) {
  const vpi = pullIn({ E, L: L + extra, t, g }), u = tipShare(V / vpi);
  return { vpi, snapped: V >= vpi, sag: u * g, left: g * (1 - u), ratio: V / vpi };
}
// Stiffness you would report if you ignored the hidden length (same volts, shorter beam)
export const readE = (E, L, extra) => E * (L / (L + extra)) ** 4;

// 7. Oxide skins and holes on thin silicon (Ch. 7, eqs. 3, 5 and 6)
export const E_SI = 169, EATEN = 0.44;
export const STIFF_BOOK = [[40, 85], [57, 100], [93, 139.5], [340, 170], [1019, 170.5]]; // Fig. 14, GPa
export function skins({ t, ox, Eox, hole = 0, S = -1 }) { // nm, nm, GPa, fraction, N/m
  const si = Math.max(0, t - 2 * EATEN * ox), total = si + 2 * ox;
  if (si <= 0) return { si: 0, total, core: 0, stiff: Eox, final: Eox * holes(hole), grow: total / t };
  const surf = 1 + 3 * S / (E_SI * si); // S in N/m over nm gives GPa
  const stiff = (E_SI * surf * si ** 3 + Eox * (total ** 3 - si ** 3)) / total ** 3;
  return { si, total, core: (si / total) ** 3, stiff, final: stiff * holes(hole), surfaceOnly: E_SI * (1 + 3 * S / (E_SI * t)), grow: total / t };
}
export const holes = (x) => (1 - x) / (1 + 2 * x);

// 8. Many nanowires as one feed-through (Ch. 9). Resistivity in nOhm m.
export const RHO = { Pt: 105, Ir: 47.1 };
export function feed({ iridium, dia, thick, pad, open, filled }) { // share, nm, um, um, share, share
  const rho = RHO.Pt * (1 - iridium) + RHO.Ir * iridium;
  const area = Math.PI / 4 * (dia * 1e-9) ** 2;
  const one = rho * 1e-9 * thick * 1e-6 / area;
  const channels = Math.floor(open * (pad * 1e3 / dia) ** 2 + 1e-6), live = Math.floor(channels * filled + 1e-6);
  const solid = rho * 1e-9 * thick * 1e-6 / (Math.PI / 4 * (pad * 1e-6) ** 2);
  return { rho, one, channels, live, all: live ? one / live : Infinity, solid, slim: thick * 1000 / dia, better: RHO.Pt / rho };
}
