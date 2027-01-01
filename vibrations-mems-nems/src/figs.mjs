// The ten machines. Each figure is { pose, scene, live }:
//   pose(state, out)  numbers the drawing depends on; the page eases them, so parts glide to new settings
//   scene(p)          { back, front }: everything that does not vibrate
//   live(p, t)        the vibrating parts at phase t (radians), drawn between back and front
// Built with the drawing kit in kit/ (Anatomy, MIT licence). Sizes are drawing units, not device sizes.
import * as k from './kit/iso-kit.mjs';
import * as M from './model.mjs';

export const WIDTH = 600;
export const HEIGHT = 372;
const PLATE = { x: -132, y: -62, w: 264, d: 124, r: 8 };
const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [-108, 0, 92], [60, 0, 100]], WIDTH, HEIGHT, { pad: 20, azimuth: 54 });
const S = (paths, style) => k.solidSvg(paths, style), L = (d, style) => k.lineSvg(d, style), D = (pts, style) => k.dotsSvg(pts, style);
const at = p => k.iso(p, P);
const box = (x, y, w, d, z, h, style = { tone: 'mid' }, r = 1.5, bevel = 0.4) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 4, bevel), style);
const cyl = (x, y, r, z, h, style = { tone: 'mid' }, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, r > 14 ? 60 : 28, bevel), style);
const dots = (pts, size = 0.5, tone = 'mid') => D(pts.map(at), { size, tone });
const sorted = pts => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lg = (v, a, b) => clamp(Math.log(v / a) / Math.log(b / a), 0, 1);

// ---------- shared parts ----------
function thumb(x, y, z, r = 3, h = 4) {
  return cyl(x, y, r - 1.2, z, 1.6, { tone: 'mid', crease: 'none' }) + cyl(x, y, r, z + 1.6, h) + L(k.knurl(x, y, r, z + 1.6, z + 1.6 + h, 20, P), { tone: 'lo' }) + L(k.lineOnTop([x - r, y], [x + r, y], z + 1.6 + h, P), { tone: 'lo' });
}
const bench = (() => {
  const o = [`<path class="iso-halo" d="${k.haloOf(PLATE, -17, 12, P)}"/>`];
  for (const [x, y] of sorted(k.corners(PLATE, 20))) o.push(cyl(x, y, 7, -17, 1.6, { tone: 'lo' }), cyl(x, y, 5.4, -15.4, 3.4));
  o.push(S(k.slabOf(PLATE, -12, 12, P, 8, 1.6), { tone: 'mid', inner: L(k.sideSeam(PLATE, -7, P, 8), { tone: 'faint' }) }));
  o.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: 'lo' }));
  const sc = k.corners(PLATE, 11);
  o.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(''), { tone: 'lo' }), dots(sc.map(([x, y]) => [x, y, 0])));
  const strip = { x: -114, y: 45, w: 172, d: 7, r: 1 };
  o.push(S(k.slabOf(strip, 0, 0.8, P, 3), { tone: 'lo', crease: 'none' }));
  const t = k.topTicks(-110, 54, 4, 5, 45, 0.8, [2.2, 4], P);
  o.push(L(t.minor, { tone: 'lo' }), L(t.major, { tone: 'mid' }));
  const lab = { x: 72, y: 42, w: 40, d: 12, r: 1.5 };
  o.push(S(k.slabOf(lab, 0, 0.8, P, 4), { tone: 'lo' }), L(k.planOutline(k.insetPlan(lab, 1.6), 0.8, P), { tone: 'faint' }));
  o.push([[46, 0, 26], [49, 0, 18]].map(([y, a, w]) => L(k.lineOnTop([79, y], [79 + w, y], 0.8, P), { tone: 'lo', free: true })).join(''), dots([[75.4, 48, 0.8], [108.6, 48, 0.8]], 0.45));
  return o.join('');
})();

// Dial on a stand. now and book run from 0 to 1 over 300 degrees; the thin hand keeps the book's reading.
function dial(now, book, x = 98, y = -30) {
  const z = 34, R = 25, h = 9, top = z + h, a0 = -150 * Math.PI / 180, span = 300 * Math.PI / 180;
  const o = [cyl(x, y, 13, 0, 3), dots([0, 1, 2, 3, 4, 5].map(i => [x + 10 * Math.cos(i * 1.047), y + 10 * Math.sin(i * 1.047), 3]), 0.5), cyl(x, y, 6, 3, 3), cyl(x, y, 4.4, 6, z - 12, { tone: 'mid', crease: 'none' }), L(k.sideArc(x, y, 4.4, 14, P, 16) + k.sideArc(x, y, 4.4, 20, P, 16), { tone: 'faint' }), cyl(x, y, 8, z - 6, 6)];
  o.push(S(k.cylinder(x, y, R, z, h, P, 72, 0.8), { tone: 'hi', crease: 'lo' }), L(k.knurl(x, y, R, top - 3.4, top, 90, P, 0.3), { tone: 'lo' }), L(k.sideArc(x, y, R, top - 3.4, P, 44), { tone: 'faint' }), L(k.ring(x, y, R - 2.4, top, P, 64), { tone: 'lo' }));
  const t = k.radialTicks(x, y, R - 3.2, 30, 5, top, [1.8, 3.4], P, a0, span * 30 / 30);
  o.push(L(t.minor, { tone: 'lo' }), L(t.major, { tone: 'mid' }));
  const hand = (v, tail, len) => { const a = a0 + span * clamp(v, 0, 1); return k.lineOnTop([x - Math.sin(a) * tail, y + Math.cos(a) * tail], [x + Math.sin(a) * len, y - Math.cos(a) * len], top + 0.2, P); };
  o.push(`<path class="iso-line" data-tone="mid" data-free d="${hand(book, 0, R - 8)}"/>`, `<path class="iso-line" data-tone="lit" data-free d="${hand(now, 5, R - 5.4)}" style="stroke-width:1.6"/>`, cyl(x, y, 2, top, 1.4, { tone: 'hi' }));
  return o.join('');
}

const LANE = 6, BW = 24, BZ = 46; // beam lane: far edge y, width, height above the bench
// Clamp tower with its jaw line at beam height
function tower(x, w = 26, z = BZ, h = 3) {
  const y = LANE - 6, d = BW + 12, base = { x: x - 3, y: y - 3, w: w + 6, d: d + 6, r: 2 };
  const bolts = k.corners(base, 3);
  return S(k.slabOf(base, 0, 5, P, 4, 0.5), { tone: 'mid' }) + dots(bolts.map(([a, b]) => [a, b, 5]), 0.5)
    + S(k.slabOf({ x, y, w, d, r: 1.5 }, 5, z - 5, P, 4, 0.4), { tone: 'mid', inner: L(k.sideSeam({ x, y, w, d, r: 1.5 }, 16, P, 4) + k.sideSeam({ x, y, w, d, r: 1.5 }, z - 8, P, 4), { tone: 'faint' }) })
    + S(k.slabOf({ x: x + 0.6, y: y + 0.6, w: w - 1.2, d: d - 1.2, r: 1 }, z, h, P, 4), { tone: 'lo' })
    + S(k.slabOf({ x, y, w, d, r: 1.5 }, z + h, 9, P, 4, 0.6), { tone: 'mid' }) + L(k.planOutline(k.insetPlan({ x, y, w, d, r: 1.5 }, 3), z + h + 9, P, 4), { tone: 'faint' })
    + thumb(x + w / 2, y + 8, z + h + 9, 4, 5) + thumb(x + w / 2, y + d - 8, z + h + 9, 4, 5);
}
// Knife-edge stand: the beam rests on a ridge and is free to tilt
function knife(x, z = BZ) {
  const y = LANE - 4, d = BW + 8;
  return box(x - 11, y - 3, 22, d + 6, 0, 5) + dots(k.corners({ x: x - 11, y: y - 3, w: 22, d: d + 6 }, 3).map(([a, b]) => [a, b, 5])) + box(x - 6, y, 12, d, 5, z - 11) + box(x - 3.5, y, 7, d, z - 6, 3.4) + box(x - 1.2, y, 2.4, d, z - 2.6, 2.6, { tone: 'hi' }, 0.4, 0);
}
const rails = (a, b) => [LANE - 1, LANE + BW - 4].map(y => box(a, y, b - a, 5, 0, 3) + dots([[a + 5, y + 2.5, 3], [(a + b) / 2, y + 2.5, 3], [b - 5, y + 2.5, 3]], 0.45)).join('')
  + box(a - 5, LANE - 4, 5, BW + 8, 0, 6) + box(b, LANE - 4, 5, BW + 8, 0, 6) + dots([a - 2.5, b + 2.5].flatMap(x => [[x, LANE, 6], [x, LANE + BW, 6]]), 0.45);
// Carriage with a pointer that reads the ruler on the bench
function carriage(x, w = 26) {
  const y = LANE - 4, d = BW + 8;
  return box(x - w / 2, y, w, d, 3, 5, { tone: 'mid' }, 2.5, 0.6) + dots(k.corners({ x: x - w / 2, y, w, d }, 3).map(([a, b]) => [a, b, 8]), 0.45)
    + box(x - 2, y + d, 4, 7, 4, 2.4, { tone: 'mid' }, 0.6, 0) + S(k.extrude([[x - 2, y + d + 7], [x + 2, y + d + 7], [x, y + d + 11.5]], 4, 2.4, P), { tone: 'hi' });
}
// A bent strip: pts are [x, z] along its underside
function ribbon(pts, y0, y1, h, style = { tone: 'hi', lit: true }) {
  const n = pts.length - 1, [xe, ze] = pts[n], [xs, zs] = pts[0];
  const T0 = pts.map(([x, z]) => at([x, y0, z + h])), T1 = pts.map(([x, z]) => at([x, y1, z + h])), B1 = pts.map(([x, z]) => at([x, y1, z]));
  const rev = a => [...a].reverse(), side = [...T1, ...rev(B1)], top = [...T0, ...rev(T1)], end = [at([xe, y0, ze + h]), at([xe, y1, ze + h]), at([xe, y1, ze]), at([xe, y0, ze])], c = q => k.pathOf(q, true);
  const hull = [...T0, end[3], ...rev(B1), T1[0]];
  return S({ fill: c(hull) + c(side) + c(top), outline: c(hull), crease: k.pathOf([...T1, T0[n]]) + k.pathOf([T1[n], B1[n]]), top: c(top), shades: [c(end), '', '', c(side)] }, style);
}
// Upright coil spring, split so a rod can stand inside it
function vcoil(x, y, r, z0, z1, turns, width = 0.9, tone = 'mid') {
  const n = Math.round(turns * 18), f = [], b = []; let run = [], near = null;
  for (let i = 0; i <= n; i++) {
    const a = i / 18 * 2 * Math.PI, p = at([x + r * Math.cos(a), y + r * Math.sin(a), z0 + (z1 - z0) * i / n]), is = Math.cos(a - 54 * Math.PI / 180) > 0;
    if (near === null) near = is;
    run.push(p);
    if (is !== near || i === n) { (near ? f : b).push(k.pathOf(run)); run = [p]; near = is; }
  }
  const line = (d, t) => `<path class="iso-line" data-tone="${t}" data-free d="${d}" style="stroke-width:${width.toFixed(2)}"/>`;
  return { back: line(b.join(''), 'lo'), front: line(f.join(''), tone) };
}
function hcoil(x0, x1, y, z, r, turns, width = 0.9) {
  const c = k.coil(x0, x1, [y, z], r, turns, 'x', P), line = (d, t) => `<path class="iso-line" data-tone="${t}" data-free d="${d}" style="stroke-width:${width.toFixed(2)}"/>`;
  return { back: line(c.back, 'lo'), front: line(c.front, 'mid') };
}
const beam = (shape, x0, x1, z, amp, h, style) => ribbon(shape.map(([u, y]) => [x0 + (x1 - x0) * u, z + amp * y]), LANE, LANE + BW, h, style);
const thin = (p, n) => p.filter((_, i) => i % n === 0);
const shapes = {}; const bareShape = e => shapes[e] ??= up(thin(M.beamModes({ ends: e, perSeg: 12 })[0].y, 3));
const up = p => p.reduce((a, q) => Math.abs(q[1]) > Math.abs(a) ? q[1] : a, 0) < 0 ? p.map(q => [q[0], -q[1]]) : p;
// Drive box with a knob and a cable gland, used where a machine is powered
function supply(x, y, turn) {
  const w = 34, d = 26, kx = x + 11, ky = y + 13, a = -2.4 + 4.8 * clamp(turn, 0, 1);
  return box(x, y, w, d, 0, 3, { tone: 'lo' }) + box(x + 1, y + 1, w - 2, d - 2, 3, 15, { tone: 'mid' }, 2, 0.6) + L(k.planOutline({ x: x + 3.5, y: y + 3.5, w: w - 7, d: d - 7, r: 1 }, 18, P, 4), { tone: 'faint' })
    + (() => { const t = k.radialTicks(kx, ky, 8.6, 13, 3, 18, [1, 1.8], P, -2.4, 4.8 * 13 / 13); return L(t.minor + t.major, { tone: 'lo', free: true }); })()
    + cyl(kx, ky, 6, 18, 5) + L(k.knurl(kx, ky, 6, 18, 23, 30, P), { tone: 'lo' }) + L(k.lineOnTop([kx, ky], [kx + 6 * Math.sin(a), ky - 6 * Math.cos(a)], 23, P), { tone: 'hi', free: true })
    + [y + 8, y + 18].map(q => cyl(x + 26, q, 2.6, 18, 2) + cyl(x + 26, q, 1.6, 20, 3, { tone: 'hi' })).join('');
}
const cable = (pts, tone = 'mid') => { const q = pts.map(at); return k.wireSvg(q[0], q[q.length - 1], { via: q.slice(1, -1), tone, size: 1.3 }); };

// ---------- 1 ----------
const X0 = -86;
const scaling = {
  pose: (s, o) => ({ len: 62 + 104 * lg(s.L, 1e-5, 0.5), h: clamp(300 / s.slender, 1.4, 10), d: lg(o.f, 1, 1e8), $e: s.ends, rate: 0.5 + 1.5 * lg(o.f, 1, 1e8) }),
  book: { L: 5e-4, slender: 100, ends: 'cf', mat: 'si' },
  scene(p, b) {
    const x1 = X0 + p.len, hh = p.$e === 'hh', right = p.$e === 'cc' ? tower(x1, 24, BZ, p.h) : hh ? knife(x1) : '';
    return { back: bench + rails(-46, 114) + dial(p.d, b.d) + (hh ? knife(X0) : tower(-112, 26, BZ, p.h)) + (p.$e === 'cf' ? carriage(x1) : '') + (hh ? right : ''), front: hh ? '' : right };
  },
  live: (p, t) => beam(bareShape(p.$e), X0 - (p.$e === 'hh' ? 4 : 0), X0 + p.len + (p.$e === 'hh' ? 4 : 0), BZ, 11 * Math.sin(t) * Math.min(1, 5 / p.h + 0.3), p.h),
};

// ---------- 2 ----------
const support = {
  pose: (s, o) => ({ at: s.at, k: Math.log10(s.K) / 5, d: (o.Om ** 2 - o.bare ** 2) / (o.second ** 2 - o.bare ** 2), $e: s.ends, $y: thin(up(o.shape), 2), rate: 0.8 + 0.5 * Math.min(2, o.gain) }),
  scene(p, b) {
    const x = X0 + 160 * p.at, y = LANE + BW / 2;
    return { back: bench + rails(-76, p.$e === 'cf' ? 90 : 66) + dial(p.d, b.d) + (p.$e === 'hh' ? knife(X0) : tower(-112)) + (p.$e === 'hh' ? knife(X0 + 160) : '') + carriage(clamp(x, -66, p.$e === 'cf' ? 78 : 58), 20) + cyl(x, y, 8, 8, 3) + cyl(x, y, 6.6, 11, 2.4), front: p.$e === 'cc' ? tower(X0 + 160, 24) : '' };
  },
  live(p, t) {
    const x = X0 + 160 * p.at, y = LANE + BW / 2, a = 12 * Math.sin(t), i = p.at * (p.$y.length - 1), j = Math.min(p.$y.length - 2, Math.floor(i)), z = BZ + a * (p.$y[j][1] + (p.$y[j + 1][1] - p.$y[j][1]) * (i - j));
    const c = vcoil(x, y, 5.4, 13.4, z - 2.4, 7 - 3 * p.k, 0.7 + 1.9 * p.k);
    return c.back + cyl(x, y, 2, 13.4, 12, { tone: 'mid', crease: 'none' }) + c.front + cyl(x, y, 6, z - 2.4, 2.4, { tone: 'hi' }) + beam(p.$y, X0, X0 + 160, BZ, a, 3);
  },
};

// ---------- 3 ----------
const weigh = {
  pose: (s, o) => ({ at: s.at, r: 13 * Math.cbrt(s.r), len: 110 + 50 * (s.L - 5e-5) / 2.5e-4, d: o.drop / 0.6, rate: 1.5 * Math.sqrt(1 - o.drop) }),
  scene(p, b) {
    const tray = { x: -64, y: -50, w: 104, d: 26, r: 3 }, sizes = [2.8, 4.2, 6, 8.2, 10.4]; let x = -57;
    const pots = sizes.map(r => { x += r; const c = [x, -37]; x += r + 6.5; return L(k.ring(c[0], c[1], r + 1.2, 5, P, 28), { tone: 'faint' }) + cyl(c[0], c[1], r, 5, r * 1.15, { tone: 'mid' }, 0.4) + cyl(c[0], c[1], r * 0.4, 5 + r * 1.15, r * 0.35); }).join('');
    return { back: bench + S(k.slabOf(tray, 0, 5, P, 4, 0.7), { tone: 'mid' }) + L(k.planOutline(k.insetPlan(tray, 2), 5, P, 4), { tone: 'faint' }) + pots + dial(p.d, b.d) + rails(-76, 90) + tower(-112) + carriage(clamp(X0 + p.len * p.at, -65, 79), 20), front: '' };
  },
  live(p, t) {
    const sh = bareShape('cf'), a = 13 * Math.sin(t), i = p.at * (sh.length - 1), j = Math.min(sh.length - 2, Math.floor(i)), z = BZ + a * (sh[j][1] + (sh[j + 1][1] - sh[j][1]) * (i - j)) + 3, x = X0 + p.len * p.at - (p.at > 0.95 ? Math.min(p.r, 11) : 0), y = LANE + BW / 2;
    return beam(sh, X0, X0 + p.len, BZ, a, 3) + cyl(x, y, p.r, z, p.r * 1.15, { tone: 'hi' }, 0.5) + L(k.sideArc(x, y, p.r, z + p.r * 0.3, P, 28), { tone: 'faint' }) + cyl(x, y, p.r * 0.4, z + p.r * 1.15, p.r * 0.35, { tone: 'hi' });
  },
};

// ---------- 4 ----------
const stress = {
  pose: (s, o) => ({ e: clamp(s.e, -0.05, 0.3), h: clamp(300 / s.slender, 1.2, 6), d: o.buckled ? 0 : lg(o.rel, 0.1, 10), bow: o.buckled ? 9 : 0, rate: o.buckled ? 0 : 0.6 + 0.9 * Math.min(3, o.rel), amp: o.buckled ? 0 : 9 / Math.max(1, Math.sqrt(o.rel)) }),
  scene(p, b) {
    const x = 42 + 50 * p.e, y = LANE + BW / 2, z = 24, c = hcoil(x + 25, 106, y, z, 6.4, 8), ang = 40 * p.e;
    const wheel = [cyl(119, y, 11, 34, 4, { tone: 'hi' }, 0.4), L(k.knurl(119, y, 11, 34, 38, 44, P), { tone: 'lo' }), L(k.ring(119, y, 8, 38, P, 40), { tone: 'lo' }), cyl(119 + 7 * Math.cos(ang), y + 7 * Math.sin(ang), 1.8, 38, 6, { tone: 'hi' }), cyl(119, y, 2.4, 38, 2)].join('');
    return { back: bench + rails(-40, 96) + dial(p.d, b.d) + tower(-112, 26, BZ, p.h),
      front: tower(x, 24, BZ, p.h) + c.back + box(x + 24, y - 1.8, 84 - (x + 0), 3.6, z - 1.8, 3.6, { tone: 'mid', crease: 'none' }, 1.6, 0) + c.front + box(106, LANE - 4, 20, BW + 8, 0, 5) + box(108, LANE, 17, BW, 5, 27) + cyl(119, y, 4, 32, 2) + wheel };
  },
  live(p, t) {
    const sh = bareShape('cc'), x1 = 42 + 50 * p.e;
    return beam(sh, X0, x1, BZ, p.amp * Math.sin(t) + p.bow, p.h);
  },
};

// ---------- 5 ----------
const C = [-34, 0], RN = 9, AN = 40;
const sect = []; for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) sect.push([i, j]);
sect.sort((a, b) => { const q = ([i, j]) => (i + 0.5) * Math.cos((j + 0.5) / AN * 2 * Math.PI - 54 * Math.PI / 180); return q(a) - q(b); });
const plate = {
  pose: (s, o) => ({ R: 26 + 22 * lg(s.a, 1e-5, 5e-4), h: 1.2 + 5 * lg(s.h, 2e-7, 1e-5), d: lg(o.f, 1e4, 1e9), cl: s.edge === 'clamped' ? 1 : 0, $n: o.lines, $w: Array.from({ length: RN + 1 }, (_, i) => o.prof[Math.round(80 * i / RN)][1]), rate: 0.6 + 1.6 * lg(o.f, 1e4, 1e9) }),
  scene(p, b) {
    const [x, y] = C, R = p.R, o = [bench, dial(p.d, b.d), cyl(x, y, R + 13, 0, 5, { tone: 'mid' }, 0.6), dots([...Array(10)].map((_, i) => [x + (R + 10) * Math.cos(i * 0.6283), y + (R + 10) * Math.sin(i * 0.6283), 5]), 0.6)];
    o.push(cyl(x, y, R + 4, 5, 19), L(k.sideArc(x, y, R + 4, 10, P, 48) + k.sideArc(x, y, R + 4, 19, P, 48), { tone: 'faint' }), L(k.knurl(x, y, R + 4, 10, 19, 70, P, 0), { tone: 'faint' }));
    o.push(cyl(x, y, R + 9, 24, 5, { tone: 'mid' }, 0.5));
    if (p.cl > 0.5) { const bolts = [...Array(12)].map((_, i) => [x + (R + 5) * Math.cos(i * 0.5236 + 0.2), y + (R + 5) * Math.sin(i * 0.5236 + 0.2)]); o.push(cyl(x, y, R + 8, 29, p.h + 1, { tone: 'mid' }, 0.4), sorted(bolts).map(([a, c]) => cyl(a, c, 2, 30 + p.h, 2, { tone: 'hi' }) + dots([[a, c, 32 + p.h]], 0.5)).join('')); }
    else o.push(L(k.ring(x, y, R + 6, 29, P, 64), { tone: 'faint' }), cyl(x, y, R + 0.5, 29, p.h + 1, { tone: 'hi' }));
    o.push(L(k.ring(x, y, R + 0.5, 30 + p.h, P, 64), { tone: 'hi' }));
    return { back: o.join(''), front: supply(46, -4, p.d) + cable([[72, 4, 23], [72, 4, 30], [40, 4, 30], [C[0] + p.R + 9, 4, 26.5]], 'mid') };
  },
  live(p, t) {
    const [x, y] = C, z0 = 30 + p.h, A = 10 * Math.sin(t), pt = (i, j) => { const r = p.R * i / RN, a = j / AN * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a), z0 + A * p.$w[i] * Math.cos(p.$n * a)]; };
    const sh = ['', '', '', ''], q = [];
    for (const [i, j] of sect) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], len = Math.hypot(nx, ny, nz) || 1, g = clamp(Math.floor(2.6 + 5 * (nx * -0.81 + ny * 0.59) / len), 0, 4), pts = (i ? [a, b, c, d] : [a, b, c]).map(at);
      q.push(g === 4 ? `<path class="iso-top" d="${k.pathOf(pts, true)}"/>` : `<path class="iso-shade" data-shade="${g}" d="${k.pathOf(pts, true)}"/>`);
    }
    const ring = i => k.pathOf(Array.from({ length: AN }, (_, j) => at(pt(i, j))), true), rad = j => k.pathOf(Array.from({ length: RN + 1 }, (_, i) => at(pt(i, j))));
    return `<g class="iso-solid" data-seamless="">${q.join('')}</g>` + L([2, 4, 6, 8].map(ring).join('') + Array.from({ length: 10 }, (_, j) => rad(j * 4)).join(''), { tone: 'lo' }) + `<path class="iso-line iso-edge" data-tone="lit" d="${ring(RN)}" style="stroke-width:1.2"/>`;
  },
};

// ---------- 6 ----------
const amp6 = H => 25 * H / (H + 6);
const quality = {
  pose: (s, o) => ({ A: amp6(o.H), lag: o.phase * Math.PI / 180, c: 3.4 + 6 * lg(s.zeta, 0.01, 0.5), d: lg(o.H, 0.1, 60), rate: 0.25 + 1.5 * s.Om }),
  scene(p, b) {
    const o = [bench, dial(p.d, b.d)];
    for (const x of [-46, 40]) o.push(cyl(x, -16, 6, 0, 4), cyl(x, -16, 2.6, 4, 92, { tone: 'mid', crease: 'none' }), L([24, 48, 72].map(z => k.sideArc(x, -16, 2.6, z, P, 14)).join(''), { tone: 'faint' }));
    o.push(box(-52, -21, 98, 10, 94, 6, { tone: 'mid' }, 2, 0.6), dots([[-46, -16, 100], [40, -16, 100], [-3, -16, 100]], 0.6));
    // height scale between the two movers
    o.push(box(-60, 2, 5, 14, 0, 3), box(-59, 4, 3, 10, 3, 84, { tone: 'mid' }, 0.4, 0)); { const t = [...Array(17)].map((_, i) => k.segment([-59 + 3, 14, 7 + i * 5], [-56, 14 - (i % 4 ? 4 : 10), 7 + i * 5], P)); o.push(L(t.join('') + k.segment([-56, 14, 3], [-56, 14, 87], P), { tone: 'lo' })); }
    // drive housing, left
    o.push(cyl(-92, 14, 20, 0, 4, { tone: 'mid' }, 0.4), dots([0, 1, 2, 3, 4, 5].map(i => [-92 + 17 * Math.cos(i * 1.047 + 0.4), 14 + 17 * Math.sin(i * 1.047 + 0.4), 4]), 0.6), cyl(-92, 14, 14, 4, 26, { tone: 'mid' }, 0.6), L(k.knurl(-92, 14, 14, 9, 25, 44, P, 0), { tone: 'faint' }), L(k.sideArc(-92, 14, 14, 9, P, 32) + k.sideArc(-92, 14, 14, 25, P, 32), { tone: 'lo' }));
    // spring seat and damper body, right
    o.push(box(-40, -8, 74, 46, 0, 4, { tone: 'mid' }, 3, 0.6), dots(k.corners({ x: -40, y: -8, w: 74, d: 46 }, 4).map(([a, c]) => [a, c, 4]), 0.6), cyl(-22, 15, 12, 4, 3), cyl(18, 15, p.c + 3, 4, 3));
    return { back: o.join(''), front: '' };
  },
  live(p, t) {
    const push = 7 * Math.cos(t), z = 60 + p.A * Math.cos(t - p.lag), c = vcoil(-22, 15, 9, 7, z, 7, 1.2);
    return cyl(-92, 14, 5, 30, 14 + push, { tone: 'mid', crease: 'none' }) + cyl(-92, 14, 9, 44 + push, 4, { tone: 'hi' }) + S(k.extrude([[-83, 11], [-83, 17], [-62, 14]], 44 + push, 2.4, P), { tone: 'hi' })
      + c.back + cyl(-22, 15, 2, 7, 18, { tone: 'mid', crease: 'none' }) + c.front
      + cyl(18, 15, p.c, 7, 24, { tone: 'mid' }, 0.4) + L(k.sideArc(18, 15, p.c, 12, P, 24) + k.sideArc(18, 15, p.c, 27, P, 24), { tone: 'faint' }) + cyl(18, 15, 2, 31, z - 31, { tone: 'hi', crease: 'none' })
      + box(-38, 0, 70, 30, z, 18, { tone: 'hi', lit: true }, 2.5, 0.8) + S(k.extrude([[-38, 11], [-38, 17], [-53, 14]], z + 7, 2.4, P, {}), { tone: 'hi' }) + L(k.planOutline({ x: -34, y: 4, w: 62, d: 22, r: 1.5 }, z + 18, P, 4), { tone: 'faint' }) + dots([[-31, 7, z + 18], [25, 7, z + 18], [-31, 23, z + 18], [25, 23, z + 18]], 0.7);
  },
};

// ---------- 7 ----------
const squeeze = {
  pose: (s, o) => ({ g: 7 + 25 * (s.gap - 2e-6) / 1.3e-5, w: 56 + 34 * (s.side - 5e-4) / 1e-3, n: lg(s.P, 5e2, 1e5), out: o.Sd / (o.Sd + o.Sk), d: lg(o.Q, 5, 2e5), rate: 1.4 }),
  scene(p, b) {
    const [x, y] = [-34, 4], w = p.w, h = w / 2, o = [bench, dial(p.d, b.d)];
    o.push(box(x - h - 9, y - h - 1, w + 18, w + 2, 0, 5, { tone: 'mid' }, 3, 0.6), dots(k.corners({ x: x - h - 9, y: y - h - 1, w: w + 18, d: w + 2 }, 3).map(([a, c]) => [a, c, 5]), 0.6));
    for (const [a, c] of feet7(p)) if (a < x) o.push(cyl(a, c, 6, 5, 4));
    const an = { x: x - h, y: y - h, w, d: w, r: 2 };
    o.push(S(k.slabOf(an, 5, 12, P, 4, 0.5), { tone: 'mid', inner: L(k.sideSeam(an, 10, P, 4), { tone: 'faint' }) }), L(k.planOutline(k.insetPlan(an, 4), 17, P, 4), { tone: 'faint' }));
    return { back: o.join(''), front: '' };
  },
  live(p, t) {
    const [x, y] = [-34, 4], w = p.w, h = w / 2, m = Math.min(4, p.g * 0.28) * Math.sin(t), z = 17 + p.g + m, o = [], f = feet7(p), near = c => {
      const q = vcoil(c[0], c[1], 4.4, 9, z + 1, 5, 1.1); return q.back + q.front + cyl(c[0], c[1], 5.6, z + 1, 5, { tone: 'hi' }) + dots([[c[0], c[1], z + 6]], 0.7);
    };
    for (const c of f) if (c[0] < x) o.push(near(c));
    // air: dots along the two open sides that face the reader, pushed out and drawn in by the plate
    const rows = 5, cols = Math.round(4 + 10 * p.n), flow = -9 * p.out * Math.sin(t), air = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = (i + 0.5) / cols * w - h, q = 3 + j * 4 + flow * (1 - j / 7), al = clamp((1 - j / rows) * (0.4 + 0.6 * p.n), 0.08, 1); if (q > 0.6) for (const c of [[x + u, y + h + q, 18 + p.g * 0.45], [x + h + q, y + u, 18 + p.g * 0.45]]) air.push([...at(c), al]); }
    const pl = { x: x - h, y: y - h, w, d: w, r: 2 };
    o.push(S(k.slabOf(pl, z, 8, P, 4, 0.8), { tone: 'hi', lit: true, inner: L(k.sideSeam(pl, z + 5, P, 4), { tone: 'faint' }) }), L(k.planOutline(k.insetPlan(pl, 5), z + 8, P, 4), { tone: 'faint' }), dots(k.corners(pl, 9).map(([a, c]) => [a, c, z + 8]), 0.8), L(k.ring(x, y, 9, z + 8, P, 32) + k.ring(x, y, 6, z + 8, P, 32), { tone: 'faint' }));
    o.push(D(air, { size: 0.95, tone: 'hi' })); for (const c of f) if (c[0] > x) o.push(near(c));
    return o.join('');
  },
};
const feet7 = p => { const h = p.w / 2 + 5.5, v = p.w / 2 - 10; return [[-34 - h, 4 - v], [-34 - h, 4 + v], [-34 + h, 4 - v], [-34 + h, 4 + v]]; };

// ---------- 8 ----------
const electro = {
  pose: (s, o) => ({ g: 12 + 22 * (s.gap - 1e-6) / 3e-6, w: o.stuck ? 1 : o.w, V: s.V / 8, d: o.On, A: o.stuck ? 0 : 1, rate: 0.3 + 1.4 * o.On }),
  scene(p, b) {
    const el = { x: -76, y: -22, w: 84, d: 54, r: 2 }, o = [bench, dial(p.d, b.d)];
    o.push(cyl(-94, 5, 8, 0, 4), dots([[-99, 5, 4], [-89, 5, 4]], 0.6), cyl(-94, 5, 3.4, 4, 90, { tone: 'mid', crease: 'none' }), L([26, 50, 74].map(z => k.sideArc(-94, 5, 3.4, z, P, 16)).join(''), { tone: 'faint' }));
    for (const [a, c] of sorted(k.corners(el, 8))) o.push(cyl(a, c, 5, 0, 2), cyl(a, c, 3.4, 2, 4));
    o.push(S(k.slabOf(el, 6, 5, P, 4, 0.6), { tone: 'hi' }), L(k.planOutline(k.insetPlan(el, 4), 11, P, 4), { tone: 'faint' }), dots(k.corners(el, 6).map(([a, c]) => [a, c, 11]), 0.7));
    const f = [cyl(26, 5, 8, 0, 4), dots([[21, 5, 4], [31, 5, 4]], 0.6), cyl(26, 5, 3.4, 4, 90, { tone: 'mid', crease: 'none' }), L([26, 50, 74].map(z => k.sideArc(26, 5, 3.4, z, P, 16)).join(''), { tone: 'faint' }), box(-101, 0, 134, 10, 94, 7, { tone: 'mid' }, 2, 0.7), dots([-94, -64, -4, 26].map(x => [x, 5, 101]), 0.7), thumb(-94, 5, 101, 3.4, 4), thumb(26, 5, 101, 3.4, 4)];
    f.push(supply(58, 6, p.V), cable([[84, 14, 23], [84, 14, 29], [62, 14, 29], [26 + 2.4, 7.4, 29]]), cable([[84, 24, 23], [84, 24, 27], [54, 34, 1], [16, 34, 1], [8, 28, 8.5]]));
    return { back: o.join(''), front: f.join('') };
  },
  live(p, t) {
    const z = 11 + p.g * (1 - p.w) + p.A * Math.min(2.6, p.g * 0.12) * Math.sin(t), pl = { x: -78, y: -20, w: 88, d: 50, r: 2 }, o = [];
    o.push(S(k.slabOf(pl, z, 6, P, 4, 0.8), { tone: 'hi', lit: true }), L(k.planOutline(k.insetPlan(pl, 5), z + 6, P, 4), { tone: 'faint' }), dots(k.corners(pl, 9).map(([a, c]) => [a, c, z + 6]), 0.7));
    for (const x of [-64, -4]) { const c = vcoil(x, 5, 5.6, z + 9, 94, 8, 1.2); o.push(cyl(x, 5, 7, z + 6, 3, { tone: 'hi' }), c.back, c.front); }
    return o.join('');
  },
};

// ---------- 9 ----------
const M1 = -62, M2 = 8, MW = 32;
const filter = {
  pose: (s, o) => ({ c: (s.k21 - 0.001) / 0.019, d: Math.min(1, o.ripple / 20), rate: 1.7 }),
  scene(p, b) {
    const o = [bench, dial(p.d, b.d)], y = 14;
    for (const x of [M1, M2]) { // fixed comb behind each mass
      o.push(box(x - 16, -46, 32, 12, 0, 20), dots([[x - 11, -40, 20], [x + 11, -40, 20]], 0.7)); for (let i = 0; i < 6; i++) o.push(box(x - 14 + i * 5.2, -34, 1.7, 15, 15, 4, { tone: 'mid', crease: 'none' }, 0.3, 0)); }
    o.push(rails(-104, 50), box(-126, y - 14, 14, 28, 0, 34, { tone: 'mid' }, 2, 0.6), dots([[-119, y - 9, 34], [-119, y + 9, 34]], 0.7), L(k.planOutline({ x: -123.5, y: y - 11.5, w: 9, d: 23, r: 1 }, 34, P, 4), { tone: 'faint' }));
    const f = [box(58, y - 14, 14, 28, 0, 34, { tone: 'mid' }, 2, 0.6), dots([[65, y - 9, 34], [65, y + 9, 34]], 0.7), L(k.planOutline({ x: 60.5, y: y - 11.5, w: 9, d: 23, r: 1 }, 34, P, 4), { tone: 'faint' })];
    return { back: o.join(''), front: f.join('') };
  },
  live(p, t) {
    // free motion of two equal coupled resonators started by pulling the first one: energy passes over and back
    const s = t * (0.04 + 0.13 * p.c), a = 9, x1 = M1 + a * Math.cos(t) * Math.cos(s), x2 = M2 + a * Math.sin(t) * Math.sin(s), y = 14, z = 22, o = [];
    const spring = (a, b, n, w) => { const c = hcoil(a, b, y, z, w === 1.2 ? 6 : 4.4, n, w); return c.back + box(a - 0.4, y - 1.6, b - a + 0.8, 3.2, z - 1.6, 3.2, { tone: 'mid', crease: 'none' }, 1.4, 0) + c.front; };
    const mass = (x, lit) => { const q = []; for (let i = 0; i < 6; i++) q.push(box(x - 11.4 + i * 5.2, -24, 1.7, 24, 15, 4, { tone: 'hi', crease: 'none' }, 0.3, 0)); return q.join('') + box(x - MW / 2 - 1, 0, MW + 2, 28, 3, 5) + box(x - MW / 2, 0, MW, 28, 8, 26, { tone: 'hi', lit }, 2, 0.8) + L(k.planOutline({ x: x - MW / 2 + 3, y: 3, w: MW - 6, d: 22, r: 1 }, 34, P, 4), { tone: 'faint' }) + dots(k.corners({ x: x - MW / 2, y: 0, w: MW, d: 28 }, 5.5).map(([a, c]) => [a, c, 34]), 0.7) + thumb(x, y, 34, 4, 4); };
    o.push(spring(-112, x1 - MW / 2, 6, 1.2), mass(x1, false), spring(x1 + MW / 2, x2 - MW / 2, 7, 0.5 + 1.2 * p.c), mass(x2, true), spring(x2 + MW / 2, 58, 6, 1.2));
    return o.join('');
  },
};

// ---------- 10 ----------
const harvest = {
  pose(s, o) {
    const ke2 = M.kE2(s.k33), A = 1 - s.Om ** 2 * (1 + 2 * s.zeta * o.r), B = s.Om * (2 * s.zeta + o.r * (1 + ke2 - s.Om ** 2)), w = Math.hypot(1, s.Om * o.r) / Math.hypot(A, B); // Eq. 2.150, stretch of the block at fixed acceleration
    return { a: 9 * w / (w + 5), R: lg(s.R, 1e3, 3e6), d: lg(o.W, 1e-8, 1e-3), glow: clamp(lg(o.W, 1e-7, 4e-4), 0, 1), rate: 0.4 + 1.1 * s.Om };
  },
  scene(p, b) {
    const x = -72, y = 4, o = [bench, dial(p.d, b.d)];
    o.push(cyl(x, y, 34, 0, 5, { tone: 'mid' }, 0.6), dots([...Array(10)].map((_, i) => [x + 30.5 * Math.cos(i * 0.6283), y + 30.5 * Math.sin(i * 0.6283), 5]), 0.7), cyl(x, y, 25, 5, 17, { tone: 'mid' }, 0.5), L(k.knurl(x, y, 25, 9, 18, 64, P, 0), { tone: 'faint' }), L(k.sideArc(x, y, 25, 9, P, 44) + k.sideArc(x, y, 25, 18, P, 44), { tone: 'lo' }), cyl(x, y, 12, 22, 2));
    // lamp on the bench, then the load box
    const lx = 10, ly = -34; o.push(cyl(lx, ly, 12, 0, 4, { tone: 'mid' }, 0.4), cyl(lx, ly, 7, 4, 10), L(k.knurl(lx, ly, 7, 4, 14, 26, P), { tone: 'lo' }));
    const [gx, gy] = at([lx, ly, 25]); o.push(`<circle cx="${gx}" cy="${gy}" r="${(13 + 15 * p.glow).toFixed(1)}" class="lampglow" style="opacity:${(0.6 * p.glow).toFixed(2)}"/>`, cyl(lx, ly, 6, 14, 12, { tone: 'hi', lit: p.glow > 0.35 }, 0.6), cyl(lx, ly, 3.6, 26, 4, { tone: 'hi', lit: p.glow > 0.35 }), L(k.sideArc(lx, ly, 6, 18, P, 20), { tone: 'faint' }));
    o.push(cable([[21, ly, 2], [40, -18, 0.5], [48, 6, 0.5]]));
    const f = [box(-40, 28, 18, 12, 0, 7, { tone: 'mid' }, 1.5, 0.5), dots([[-34, 34, 7], [-28, 34, 7]], 1), supply(34, 4, p.R), cable([[-22, 32, 3], [-10, 35, 0.5], [70, 35, 0.5], [76, 22, 14], [60, 22, 23]]), cable([[-22, 36, 3], [-12, 39, 0.5], [73, 39, 0.5], [80, 12, 16], [60, 12, 23]])];
    return { back: o.join(''), front: f.join('') };
  },
  live(p, t) {
    const x = -72, y = 4, base = 24 + 2.6 * Math.sin(t), st = p.a * Math.sin(t - 1.2), H = 30 + st, n = 6, o = [];
    o.push(cyl(x, y, 20, base, 4, { tone: 'mid' }, 0.5), dots([0, 1, 2, 3, 4, 5].map(i => [x + 17 * Math.cos(i * 1.047), y + 17 * Math.sin(i * 1.047), base + 4]), 0.7));
    for (let i = 0; i < n; i++) { const z = base + 4 + H * i / n; o.push(cyl(x, y, 11, z, H / n - 1, { tone: 'hi', lit: true }), cyl(x, y, 11.8, z + H / n - 1, 1, { tone: 'mid', crease: 'none' })); }
    const z = base + 4 + H; o.push(cyl(x, y, 20, z, 17, { tone: 'hi' }, 0.8), L(k.sideArc(x, y, 20, z + 4, P, 36) + k.sideArc(x, y, 20, z + 13, P, 36), { tone: 'faint' }), L(k.ring(x, y, 14, z + 17, P, 40), { tone: 'faint' }), thumb(x, y, z + 17, 4, 4));
    o.push(cable([[x + 7, y + 9.6, base + 8], [-46, 27, base + 2], [-34, 34, 9]]), cable([[x + 8.4, y + 8.3, base + 4 + H * 0.66], [-40, 24, base + 14], [-28, 34, 9]]));
    return o.join('');
  },
};

export const FIGS = { scaling, support, weigh, stress, plate, quality, squeeze, electro, filter, harvest };
