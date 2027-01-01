// Main figures. Every part is a kit solid, and every size, angle and brightness comes from the model.
// Each figure is { draw(state, out) } and returns a list of [part name, svg], painted in order.
import * as k from './kit/iso-kit.mjs';
import * as G from './kit/lathe.mjs';
import * as M from './model.js';

export const FW = 640;
export const FH = 420;
const S = (p, o = {}) => k.solidSvg(p, { tone: 'mid', ...o });
const Ln = (d, tone = 'lo', o = {}) => k.lineSvg(d, { tone, ...o });
const Dt = (pts, P, size = 0.5, tone = 'mid') => k.dotsSvg(pts.map((p) => k.iso(p, P)), { size, tone });
const box = (x, y, w, d, z, h, P, r = 1, bevel = 0, o) => S(k.slabOf({ x, y, w, d, r }, z, h, P, r ? 3 : 1, bevel), o);
const rod = (x, y, r, z, h, P, o, n = 24, bevel = 0) => S(k.cylinder(x, y, r, z, h, P, n, bevel), o);
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const tint = (cls, s) => `<g class="tn-${cls}">${s}</g>`;
const pathOf = (pts, P) => pts.map((p, i) => { const [a, b] = k.iso(p, P); return `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`; }).join('') + 'Z';
// Colour of a laser line, for the beams. Light is the subject, so it is the one coloured thing.
export function hueOf(l) { return Math.round(l < 440 ? 265 : l < 490 ? 265 - (l - 440) * 0.9 : l < 580 ? 220 - (l - 490) * 1.75 : l < 645 ? 62 - (l - 580) * 0.93 : 0); }
const glow = (pts, P, alpha, hue, cls = 'gl') => (alpha < 0.004 ? '' : `<path class="${cls}" style="--h:${hue}" fill-opacity="${lim(alpha, 0, 1).toFixed(3)}" d="${pathOf(pts, P)}"/>`);
// A beam in the plane y = const, from a to b ([x, z]), as a bright core in a softer sleeve.
function beam(a, b, y, w, alpha, hue, P) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
  const strip = (h) => [[a[0] + nx * h, y, a[1] + nz * h], [b[0] + nx * h, y, b[1] + nz * h], [b[0] - nx * h, y, b[1] - nz * h], [a[0] - nx * h, y, a[1] - nz * h]];
  return glow(strip(w), P, alpha * 0.35, hue) + glow(strip(w * 0.45), P, alpha * 0.85, hue);
}

// ---------- shared parts ----------
function base(PL, P, { label, strip } = {}) {
  const near = (a) => [...a].sort((p, q) => k.depthOf([...p, 0], P) - k.depthOf([...q, 0], P));
  let s = `<path class="iso-halo" d="${k.haloOf(PL, -17, 12, P)}"/>`;
  for (const [x, y] of near(k.corners(PL, 18))) s += rod(x, y, 7, -17, 1.6, P, { tone: 'lo' }) + rod(x, y, 5.4, -15.4, 3.4, P);
  s += S(k.slabOf(PL, -12, 12, P, 8, 1.4), { inner: Ln(k.sideSeam(PL, -4, P, 8), 'faint') }) + Ln(k.planOutline(k.insetPlan(PL, 4), 0, P));
  for (const [x, y] of k.corners(PL, 10)) s += Ln(k.ring(x, y, 2.3, 0, P, 16)) + Dt([[x, y, 0]], P);
  if (label) {
    const l = { x: label[0], y: label[1], w: 30, d: 12, r: 1.2 };
    s += S(k.slabOf(l, 0, 0.8, P, 3), { tone: 'lo', crease: 'none' }) + Ln(k.planOutline(k.insetPlan(l, 1.4), 0.8, P, 3), 'faint');
    s += [[3.4, 20], [6, 14], [8.6, 17]].map(([dy, w]) => Ln(k.lineOnTop([l.x + 5, l.y + dy], [l.x + 5 + w, l.y + dy], 0.8, P), 'lo', { free: true })).join('');
    s += Dt([[l.x + 2.8, l.y + 6, 0.8], [l.x + 27.4, l.y + 6, 0.8]], P, 0.4);
  }
  if (strip) s += ruler(strip, P);
  return s;
}
function ruler({ x, y, w, step = 4, every = 5, z = 0 }, P) {
  const t = k.topTicks(x + 4, x + w - 4, step, every, y + 0.6, z + 0.6, [2, 4], P);
  return S(k.slabOf({ x, y, w, d: 7, r: 1 }, z, 0.6, P, 3), { tone: 'lo', crease: 'none' }) + Ln(t.minor) + Ln(t.major, 'mid');
}
const post = (x, y, z, P, r = 3) => rod(x, y, r + 3.4, 0, 1.6, P, { tone: 'lo' }) + rod(x, y, r + 2, 1.6, 4, P) + S(k.cylinder(x, y, r, 5.6, z - 5.6, P, 24), { crease: 'none', inner: Ln([0.35, 0.7].map((f) => k.sideArc(x, y, r, z * f, P, 14)).join(''), 'faint') }) + rod(x, y, r + 0.7, z, 2, P);
const thumb = (x, y, z, P) => box(x - 1.4, y - 3, 2.8, 4, z + 1, 4, P, 0.8, 0, { crease: 'none' }) + rod(x, y + 2, 3, z, 6, P, {}, 20) + Ln(k.knurl(x, y + 2, 3, z, z + 6, 18, P));
// Dial facing up on a drum. f runs 0 to 1 over three quarters of a turn.
function dial(x, y, R, z, f, P) {
  const a0 = -Math.PI * 0.75, a = a0 + lim(f, 0, 1) * Math.PI * 1.5, top = z + 8;
  const t = k.radialTicks(x, y, R - 2.6, 31, 5, top, [1.4, 3], P, a0, Math.PI * 1.55);
  const tip = [x + Math.sin(a) * (R - 5), y - Math.cos(a) * (R - 5)], tail = [x - Math.sin(a) * 4, y + Math.cos(a) * 4];
  return rod(x, y, R - 3, 0, 2, P, { tone: 'lo' }, 40) + rod(x, y, R - 6, 2, z - 2, P, { tone: 'lo' }, 40) + S(k.cylinder(x, y, R, z, 8, P, 56, 0.8), { tone: 'hi', crease: 'lo', inner: Ln(k.sideArc(x, y, R, top - 3.4, P, 40), 'faint') })
    + Ln(k.knurl(x, y, R, top - 3.4, top, 70, P, 0.2)) + Ln(k.ring(x, y, R - 2, top, P, 56)) + Ln(t.minor) + Ln(t.major, 'mid')
    + `<path class="iso-line" data-tone="lit" data-free="" style="stroke-width:1.6" d="${k.lineOnTop(tail, tip, top, P)}"/>` + rod(x, y, 1.8, top, 1.2, P, {}, 14);
}
// Upright gauge tube: a glass column on a socket, filled to share f, with a tick scale beside it.
function column(x, y, h, f, cls, P) {
  const top = 6 + h, fill = lim(f, 0, 1) * h, t = [];
  for (let i = 0; i <= 10; i++) t.push(k.segment([x + 5, y + 4.4, 6 + h * i / 10], [x + 5 + (i % 5 ? 2 : 4), y + 4.4, 6 + h * i / 10], P));
  let s = rod(x, y, 7, 0, 2, P, { tone: 'lo' }) + rod(x, y, 5.6, 2, 4, P) + Ln(k.knurl(x, y, 5.6, 2, 6, 22, P));
  if (fill > 0.4) s += tint(cls, S(k.cylinder(x, y, 3.8, 6, fill, P, 22), { crease: 'lo' }));
  s += `<g opacity=".55">${rod(x, y, 3.8, 6 + fill, Math.max(0.1, h - fill), P, { tone: 'mid' }, 22)}</g>` + rod(x, y, 5, top, 3, P);
  s += box(x + 5, y + 2.4, 6, 2, 5, h + 2, P, 0.4, 0, { tone: 'lo' }) + Ln(t.join(''), 'mid');
  return s;
}
const lineXZ = (a, b, y, P) => k.segment([a[0], y, a[1]], [b[0], y, b[1]], P);

// ---------- goniometer used by problems 1, 2 and 7 ----------
const Z0 = 94, GR = 40;
const PG = { x: -112, y: -58, w: 224, d: 116, r: 8 };
const camG = (top) => k.fitProjection([...k.boxCorners(PG, -17, 0), [-30, -40, top], [30, 0, top]], FW, FH, { pad: 16, azimuth: 56, elevation: 24 });
const P1 = camG(166), P2 = camG(172), P7 = camG(150);
const dirDown = (th, side) => [side * Math.sin(th * M.RAD), -Math.cos(th * M.RAD)]; // [x, z]
const halfDisc = (r, up, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [r * Math.cos(a), (up ? -1 : 1) * r * Math.sin(a)]; }).sort(() => 0);
const slabXZ = (poly, y0, y1, z, P) => G.prismOf(G.frameOf([0, y0, z], [0, 1, 0], [1, 0, 0], [0, 0, -1]), poly, 0, y1 - y0, P);
function gonioBack(P, theta, thetaC) {
  let s = post(-58, -44, Z0 - 8, P, 3.4) + post(58, -44, Z0 - 8, P, 3.4);
  s += S(slabXZ(halfDisc(84, false, 60), -38, -33, Z0, P), { crease: 'none' });
  s += Ln(pathOf(halfDisc(84, false, 72).map(([x, y]) => [x, -33, Z0 - y]), P), 'mid'); // front edge, which carries the ticks
  s += Ln(pathOf(halfDisc(77, false, 72).map(([x, y]) => [x, -33, Z0 - y]), P).slice(0, -1)); // inner ring of the scale
  const mi = [], ma = [];
  for (let a = -85; a <= 85; a += 5) { const [x, z] = dirDown(Math.abs(a), Math.sign(a) || 1), big = a % 15 === 0; (big ? ma : mi).push(lineXZ([x * 84, Z0 + z * 84], [x * (big ? 77 : 81), Z0 + z * (big ? 77 : 81)], -33, P)); }
  s += Ln(mi.join('')) + Ln(ma.join(''), 'mid');
  // Two black clips on the rim mark the critical angle.
  if (thetaC < 89) for (const q of [-1, 1]) { const [x, z] = dirDown(thetaC, q); s += tint('mark', S(G.prismOf(G.frameOf([x * 78, -33, Z0 + z * 78], [0, 1, 0], [x, 0, z], [z, 0, -x]), [[-7, -1.1], [8, -1.1], [8, 1.1], [-7, 1.1]], 0, 2.4, P), { lit: true })); }
  s += Dt([[-70, -33, Z0 - 6], [70, -33, Z0 - 6], [-58, -33, Z0 - 6], [58, -33, Z0 - 6]], P, 0.7);
  s += S(G.disc(0, 17, 9, G.frameAlong([0, -33, Z0 - 20], [0, 1, 0]), P)); // boss that carries the glass
  return s;
}
function laser(th, P) {
  const [x, z] = dirDown(th, -1), F = G.frameAlong([0, 0, Z0], [x, 0, z]);
  let s = box(-3 + x * 80, -33, 6, 30, Z0 + z * 80 - 2, 4, P, 0.8, 0, { crease: 'none' });
  const body = [[56, 2.6], [58, 2.6], [58, 4.6], [62, 4.6], [62, 6.6], [82, 6.6], [82, 5.4], [86, 5.4]];
  s += S(G.solidOf(body, F, P), { inner: Ln(G.arcOf(F, 66, 6.6, P) + G.arcOf(F, 78, 6.6, P), 'faint') }) + Ln(G.ribsOf(F, 58, 62, 4.6, 20, P));
  s += S(G.disc(86, 90, 1.8, F, P)) + Dt([[x * 72, 6.4, Z0 + z * 72]], P, 0.6);
  return s;
}
function detector(th, P, lit) {
  const [x, z] = dirDown(th, 1), F = G.frameAlong([0, 0, Z0], [x, 0, z]);
  return box(-2.4 + x * 50, -33, 4.8, 28, Z0 + z * 50 - 2, 4, P, 0.8, 0, { crease: 'none' }) + S(G.ringBand(46, 53, 4.2, 8, F, P), { tone: 'hi', lit }) + Ln(G.ribsOf(F, 46, 53, 8, 26, P));
}
const glassLow = (P, lit) => tint('glass', S(slabXZ(halfDisc(GR, false, 36), -16, 16, Z0, P), { tone: 'hi', crease: 'lo', lit }));
const heightGauge = (x, y, P, nm, scale, max) => { // column with ticks every 100 nm and a sliding collar
  const at = Z0 + lim(nm, 0, max) * scale, top = Z0 + max * scale; const t = [];
  for (let i = 0; i <= max; i += 50) t.push([i % 100 ? 2.4 : 4.6, Z0 + i * scale]);
  let s = post(x, y, top + 4, P, 2.6) + box(x + 3, y - 1, 6.5, 2, Z0 - 2, top - Z0 + 4, P, 0.4, 0, { tone: 'lo' });
  s += Ln(t.filter(([w]) => w < 3).map(([w, z]) => k.segment([x + 9.5, y + 1, z], [x + 9.5 - w, y + 1, z], P)).join('')) + Ln(t.filter(([w]) => w > 3).map(([w, z]) => k.segment([x + 9.5, y + 1, z], [x + 9.5 - w, y + 1, z], P)).join(''), 'mid');
  return [s, tint('mark', rod(x, y, 5, at - 2, 4, P, { tone: 'hi', lit: true }) + box(x - 40, y - 1, 35, 2, at - 0.6, 1.2, P, 0.6, 0, { tone: 'hi', lit: true })) + thumb(x, y + 5, at - 3, P)];
};
const FRONT1 = 0;
const evanFig = {
  draw(s, o) {
    const P = P1, hue = hueOf(s.lambda), th = s.theta, C = [0, Z0], sc = 0.075, u = dirDown(th, -1), v = dirDown(th, 1);
    const Rf = o.total ? 1 : lim(1 - M.film('s', [M.cx(s.n * s.n), M.cx(1), M.cx(1)], 1, th, s.lambda).T, 0, 1);
    const [g, mark] = heightGauge(66, -8, P, o.intDepth, sc, 800);
    let air = '';
    if (o.total) for (let i = 0; i < 40; i++) { const h0 = i * 20, a = 0.85 * Math.exp(-2 * o.gamma * (h0 + 10)); air += glow([[-24, FRONT1, Z0 + h0 * sc], [24, FRONT1, Z0 + h0 * sc], [24, FRONT1, Z0 + (h0 + 20) * sc], [-24, FRONT1, Z0 + (h0 + 20) * sc]], P, a, hue, 'gl gs'); }
    else { const q = Math.asin(lim(o.q, 0, 1)); air = beam(C, [Math.sin(q) * 60, Z0 + Math.cos(q) * 60], 0, 4, 1 - Rf, hue, P); }
    return [
      ['base', base(PG, P, { label: [-96, 38], strip: { x: -54, y: 44, w: 150 } })],
      ['plate', gonioBack(P, th, o.thetaC)], ['laser', laser(th, P)],
      ['gauge', g],
      ['glass', glassLow(P)],
      ['beamIn', beam([u[0] * 56, Z0 + u[1] * 56], C, 0, 4, 0.95, hue, P)],
      ['beamOut', beam(C, [v[0] * 52, Z0 + v[1] * 52], 0, 4, 0.95 * Rf, hue, P)],
      ['detector', detector(th, P)], ['air', air], ['mark', mark],
      ['control', dial(-78, 6, 15, 7, th / 90, P)],
    ];
  },
};
const ftirFig = {
  draw(s, o) {
    const P = P2, hue = hueOf(532), th = s.theta, sc = 0.045, gap = s.d * sc, zu = Z0 + gap, u = dirDown(th, -1), v = dirDown(th, 1), T = o.T / 100;
    let air = '';
    if (o.total) { const g = Math.min(gap, 40), n = 16; for (let i = 0; i < n; i++) { const a = Math.max(T, Math.exp(-(i + 0.5) / n * s.d / o.intDepth)); air += glow([[-20, 0, Z0 + g * i / n], [20, 0, Z0 + g * i / n], [20, 0, Z0 + g * (i + 1) / n], [-20, 0, Z0 + g * (i + 1) / n]], P, a * 0.8, hue, 'gl gs'); } }
    else air = beam([0, Z0], [0, zu], 0, 5, T, hue, P);
    const RU = 30, up = [-v[0], -u[1]];
    const F = G.frameAlong([0, 0, zu], [Math.sin(th * M.RAD), 0, Math.cos(th * M.RAD)]);
    return [
      ['base', base(PG, P, { label: [-96, 38], strip: { x: -54, y: 44, w: 150 } })],
      ['plate', gonioBack(P, th, o.thetaC)], ['laser', laser(th, P)],
      ['column', post(-40, -26, 168, P, 3.4) + box(-47, -33, 14, 14, zu + 8, 12, P, 2, 0.6) + box(-33, -29, 33, 8, zu + 10, 7, P, 1.5) + Dt([[-26, -25, zu + 17], [-8, -25, zu + 17]], P, 0.6) + thumb(-40, -17, zu + 10, P)],
      ['glass', glassLow(P)],
      ['beamIn', beam([u[0] * 56, Z0 + u[1] * 56], [0, Z0], 0, 4, 0.95, hue, P)],
      ['beamOut', beam([0, Z0], [v[0] * 52, Z0 + v[1] * 52], 0, 4, 0.95 * o.R / 100, hue, P)],
      ['detector', detector(th, P)],
      ['air', air],
      ['upper', tint('glass', S(slabXZ(halfDisc(RU, true, 30).map(([x, y]) => [x, y]).reverse(), -16, 16, zu, P), { tone: 'hi', crease: 'lo', lit: true }))],
      ['through', beam([0, zu], [Math.sin(th * M.RAD) * 46, zu + Math.cos(th * M.RAD) * 46], 0, 4, 0.95 * T, hue, P) + S(G.ringBand(38, 44, 4.2, 7.4, F, P), { tone: 'hi' }) + Ln(G.ribsOf(F, 38, 44, 7.4, 24, P))],
      ['dialR', dial(-78, 6, 15, 7, th / 90, P)], ['dialT', dial(82, 18, 17, 9, T, P)],
    ];
  },
};
const kretschFig = {
  draw(s, o) {
    const P = P7, hue = hueOf(633), th = s.theta, u = dirDown(th, -1), v = dirDown(th, 1), h = s.d * 0.08, zt = Z0 + h;
    let air = ''; const e = lim(o.enhance / 60, 0, 1), dep = th > o.thetaC ? 632.8 / (4 * Math.PI * Math.sqrt((1.5 * Math.sin(th * M.RAD)) ** 2 - s.nTop ** 2)) : 400;
    for (let i = 0; i < 26; i++) { const a = 0.9 * e * Math.exp(-(i + 0.5) * 20 / dep); air += glow([[-26, 0, zt + i * 1.5], [26, 0, zt + i * 1.5], [26, 0, zt + (i + 1) * 1.5], [-26, 0, zt + (i + 1) * 1.5]], P, a, hue, 'gl gs'); }
    const cell = (a) => `<g opacity="${(0.12 + (s.nTop - 1) * 1.6).toFixed(2)}">${tint('water', a)}</g>`;
    return [
      ['base', base(PG, P, { label: [-96, 38], strip: { x: -54, y: 44, w: 150 } })],
      ['plate', gonioBack(P, th, o.thetaC)], ['laser', laser(th, P)],
      ['glass', glassLow(P)],
      ['beamIn', beam([u[0] * 56, Z0 + u[1] * 56], [0, Z0], 0, 4, 0.95, hue, P)],
      ['beamOut', beam([0, Z0], [v[0] * 52, Z0 + v[1] * 52], 0, 4, 0.95 * o.R / 100, hue, P)],
      ['detector', detector(th, P)],
      ['film', tint(s.metal, box(-GR, -16, 80, 32, Z0, h, P, 0.4, 0, { tone: 'hi', crease: 'lo', lit: true }))],
      ['cellBack', box(-36, -14, 72, 3, zt, 16, P, 0.6) + box(-36, -11, 3, 22, zt, 16, P, 0.6)],
      ['air', cell(box(-33, -11, 66, 22, zt, 12, P, 0.4, 0, { tone: 'hi' })) + air],
      ['cellFront', box(33, -11, 3, 22, zt, 5, P, 0.6) + box(-36, 11, 72, 3, zt, 5, P, 0.6) + Dt([[-28, 12.5, zt + 5], [0, 12.5, zt + 5], [28, 12.5, zt + 5]], P, 0.5)],
      ['dialA', dial(-78, 6, 15, 7, th / 90, P)], ['dialR', dial(82, 18, 17, 9, o.R / 100, P)],
    ];
  },
};

// ---------- 3. microscope and pin screen ----------
const PL3 = { x: -118, y: -62, w: 236, d: 124, r: 8 };
const P3 = k.fitProjection([...k.boxCorners(PL3, -17, 0), [-100, -36, 92], [-30, -36, 92]], FW, FH, { pad: 14, azimuth: 52, elevation: 30 });
const psfFig = {
  draw(s, o) {
    const P = P3, hue = hueOf(s.lambda), cx = -66, cy = -4, nm = 0.034;
    const zP = 88, sep = lim(s.sep * nm * 1.4, 2.4, 48), th = s.half * M.RAD, wide0 = 20, H = Math.min(44, wide0 / Math.tan(th)), wide = H * Math.tan(th), zL = zP - H;
    const F = G.frameAlong([cx, cy, 0], [0, 0, 1]);
    let sc = post(cx - 36, cy - 26, zP - 4, P, 2.8) + post(cx + 36, cy - 26, zP - 4, P, 2.8) + box(cx - 42, cy - 32, 84, 11, zP - 4, 5, P, 2, 0.6) + Dt([[cx - 30, cy - 26, zP + 1], [cx + 30, cy - 26, zP + 1]], P, 0.6);
    const prof = [[0, 26], [5, 26], [5, 22], [9, 22], [9, 18], [Math.max(10, zL - 24), 18], [Math.max(10, zL - 24), 24], [zL - 3, 24], [zL, 21.5]];
    const ob = S(G.solidOf(prof, F, P), { inner: Ln(G.arcOf(F, zL - 6, 24, P) + G.arcOf(F, zL - 18, 24, P), 'faint') }) + Ln(G.ribsOf(F, zL - 17, zL - 7, 24, 60, P, { seams: true })) + Ln(k.ring(cx, cy, 20, zL, P, 48)) + tint('glass', S(G.disc(zL, zL + 0.6, 18, F, P), { tone: 'hi' })) + Dt([0, 1, 2, 3, 4, 5].map((i) => [cx + 24 * Math.cos(i * Math.PI / 3), cy + 24 * Math.sin(i * Math.PI / 3), 5]), P, 0.6);
    const cone = glow([[cx, cy, zP], [cx - wide, cy, zL], [cx + wide, cy, zL]], P, 0.6, hue) + glow([[cx, cy, zP], [cx - wide * 0.5, cy, zL], [cx + wide * 0.5, cy, zL]], P, 0.45, hue);
    const med = s.medium === 'air' ? '' : `<g opacity=".42">${tint(s.medium, rod(cx, cy, 17, zL + 0.8, Math.max(1, H - 1), P, { tone: 'hi' }, 40))}</g>`;
    const stage = post(cx - 36, cy + 24, zP - 4, P, 2.8) + post(cx + 36, cy + 24, zP - 4, P, 2.8) + `<g opacity=".5">${tint('glass', box(cx - 40, cy - 24, 80, 46, zP, 1.6, P, 1, 0, { tone: 'hi' }))}</g>` + box(cx - 42, cy + 18, 84, 11, zP - 4, 5, P, 2, 0.6) + Dt([[cx - 30, cy + 23.5, zP + 1], [cx + 30, cy + 23.5, zP + 1]], P, 0.6) + thumb(cx + 36, cy + 31, zP - 4, P);
    const pts = [-1, 1].map((q) => `<g style="--h:${hue}" class="spark">${S(G.sphereOf([cx + q * sep / 2, cy, zP + 3], 2.1, P), { tone: 'hi', lit: true })}</g>`).join('');
    // The camera: a bed of pins. Each pin rises with the brightness at its spot.
    const nx = 25, ny = 13, px = 8, x0 = -4, y0 = -40, g = 4.4; let pins = '';
    const fr = box(x0 - 7, y0 - 7, nx * g + 12, ny * g + 12, 0, 12, P, 3, 0.9) + Ln(k.planOutline({ x: x0 - 3.4, y: y0 - 3.4, w: nx * g + 4.6, d: ny * g + 4.6, r: 1 }, 12, P)) + Dt(k.corners({ x: x0 - 7, y: y0 - 7, w: nx * g + 12, d: ny * g + 12, r: 3 }, 2.6).map((q) => [...q, 12]), P, 0.5);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const X = (i - (nx - 1) / 2) * 50, Y = (j - (ny - 1) / 2) * 50, q = o.NA / s.lambda;
      const b = M.airy(Math.hypot(X - s.sep / 2, Y) * q) + M.airy(Math.hypot(X + s.sep / 2, Y) * q), x = x0 + i * g, y = y0 + j * g, h = 1 + 26 * b;
      pins += `<g class="pin" style="--h:${hue};--p:${lim(b, 0, 1).toFixed(2)}">${S(k.slabOf({ x, y, w: 3.2, d: 3.2, r: 0 }, 12, h, P, 1), { crease: 'none' })}</g>`;
    }
    return [['base', base(PL3, P, { label: [-100, 42], strip: { x: -10, y: 42, w: 118 } })], ['stand', sc], ['lens', ob], ['cone', cone], ['medium', med], ['stage', stage], ['points', pts], ['camera', box(cx + 21, y0 + 24, x0 - 7 - cx - 21, 10, 1, 7, P, 1.5, 0.4) + fr], ['pins', pins]];
  },
};

// ---------- 4. two probes cut open ----------
const PL4 = { x: -112, y: -54, w: 224, d: 108, r: 8 };
const P4 = k.fitProjection([...k.boxCorners(PL4, -17, 0), [-60, -30, 140]], FW, FH, { pad: 14, azimuth: 56, elevation: 26 });
const probeFig = {
  draw(s, o) {
    const P = P4, sc = 0.105, tip = 16, top = 116, tan = Math.tan(s.delta * M.RAD), hue = hueOf(488), out = [];
    const cone = (Dn) => (Dn - s.D) / (2 * tan) * sc, zShank = tip + cone(250);
    out.push(['base', base(PL4, P, { label: [-94, 34], strip: { x: -40, y: 40, w: 136 } })]);
    out.push(['frame', post(-100, -36, 126, P, 3.4) + post(100, -36, 126, P, 3.4) + box(-106, -42, 212, 12, 118, 9, P, 2, 0.7) + Dt([[-92, -36, 127], [-20, -36, 127], [20, -36, 127], [92, -36, 127]], P, 0.7)]);
    [['Al', -48, 160, o.xAl, 'al'], ['Id', 40, o.cutIdeal, o.xId, 'mirror']].forEach(([name, x, cut, X, cls]) => {
      const R = 125 * sc, r = s.D / 2 * sc, wall = 7, zc = tip + Math.max(0, cone(cut)), Y0 = -12, Y1 = 4;
      const at = (pts) => G.prismOf(G.frameOf([x, Y0, 0], [0, 1, 0], [1, 0, 0], [0, 0, -1]), pts.map(([a, z]) => [a, -z]), 0, Y1 - Y0, P);
      // Order the outline as the frame needs it: x to the right, z negated.
      let q = box(x - 17, -30, 34, 12, 112, 12, P, 2, 0.6) + S(k.slabOf({ x: x - 24, y: -16, w: 48, d: 24, r: 3 }, 0, 6, P, 4, 0.6)) + box(x - 19, -13, 38, 18, 6, 4, P, 1, 0, { tone: 'hi' }) + Dt([[x - 21, 5, 6], [x + 21, 5, 6]], P, 0.5);
      const zs = Math.min(zShank, top);
      const L = [[-R - wall, top], [-R, top], [-R, zs], [-r, tip], [-r - wall * 0.75, tip], [-R - wall, Math.max(zs, tip + 0.4)]];
      const Rr = L.map(([a, z]) => [-a, z]).reverse();
      const lowerWall = [[-R - wall, zs], [-R, zs], [-r, tip], [-r - wall * 0.75, tip]], upperWall = [[-R - wall, top], [-R, top], [-R, zs], [-R - wall, zs]];
      const flip = (a) => a.map(([b, z]) => [-b, z]).reverse();
      const W = (a) => tint(cls, S(at(a), { crease: 'none' }));
      q += W(lowerWall) + W(upperWall);
      q += tint('glass', S(at([[-R, top], [R, top], [R, zs], [r, tip], [-r, tip], [-R, zs]]), { tone: 'hi', crease: 'none' }));
      // Light in the core: full above cut-off, then fading by the model's own exponent.
      const tot = X, z2 = (D) => tip + cone(D), n = 34; let g = glow([[x - R, Y1, top], [x + R, Y1, top], [x + R, Y1, zs], [x - R, Y1, zs]], P, 0.8, hue);
      for (let i = 0; i < n; i++) { const Da = s.D + (250 - s.D) * i / n, Db = s.D + (250 - s.D) * (i + 1) / n, Dm = (Da + Db) / 2, m = M.probe({ D: Dm, delta: s.delta }), lost = name === 'Al' ? m.xAl : m.xId; const a = 0.8 * Math.max(0, 1 - lost / Math.LN10 / 5); g += glow([[x - Db / 2 * sc, Y1, z2(Db)], [x + Db / 2 * sc, Y1, z2(Db)], [x + Da / 2 * sc, Y1, z2(Da)], [x - Da / 2 * sc, Y1, z2(Da)]], P, a, hue, 'gl gs'); }
      q += g + W(flip(lowerWall)) + W(flip(upperWall));
      const wc = cut / 2 * sc;
      if (cut > s.D) q += tint('mark', box(x - wc - wall - 5, Y1, 2 * (wc + wall + 5), 1.6, zc - 0.8, 1.6, P, 0.3, 0, { tone: 'hi', lit: true }));
      q += box(x - R - wall - 3, -15, 2 * (R + wall + 3), 22, top - 8, 7, P, 1.5, 0.5) + Dt([[x - 16, 7, top - 4], [x + 16, 7, top - 4]], P, 0.6);
      out.push([name, q]);
      out.push(['col' + name, column(x + 34, 16, 62, 1 + Math.log10(name === 'Al' ? o.PAl : o.PId) / 12, 'beam', P)]);
    });
    return out;
  },
};

// ---------- 5. emitter over a surface ----------
const PL5 = { x: -112, y: -58, w: 224, d: 116, r: 8 };
const P5 = k.fitProjection([...k.boxCorners(PL5, -17, 0), [-20, -20, 150]], FW, FH, { pad: 14, azimuth: 54, elevation: 24 });
const dipoleFig = {
  draw(s, o) {
    const P = P5, hue = hueOf(488), zs = 60, h = 3 + Math.sqrt(s.z) * 1.7, z = zs + h, metal = s.surface === 'al', X = -34, YF = 10;
    const fan = (a0, a1, r, alpha, dn, y) => { const pts = [[X, y, dn ? zs : z]]; for (let i = 0; i <= 20; i++) { const a = (a0 + (a1 - a0) * i / 20) * M.RAD; pts.push([X + r * Math.sin(a), y, (dn ? zs : z) + (dn ? -1 : 1) * r * Math.cos(a)]); } return glow(pts, P, alpha, hue); };
    const block = box(X - 56, -34, 112, 44, 6, zs - 6, P, 1.5, 0.8, { tone: 'hi', crease: 'lo' });
    let inside = '';
    if (metal) { const q = lim(0.25 * Math.log10(1 + 30 * o.heat), 0, 1); for (const [r, a] of [[42, 0.18], [30, 0.25], [19, 0.4], [10, 0.6]]) { const pts = []; for (let i = 0; i <= 24; i++) { const t = Math.PI * i / 24; pts.push([X + r * Math.cos(t), YF, zs - r * 0.8 * Math.sin(t)]); } inside += glow(pts, P, a * q, 0, 'gl heat'); } }
    else { const c = 41.8; inside = fan(-c, c, 46, o.allowed * 0.8, true, YF) + fan(-88, -c, 46, o.forbidden * 0.6, true, YF) + fan(c, 88, 46, o.forbidden * 0.6, true, YF); inside += [-c, c].map((a) => Ln(lineXZ([X, zs], [X + Math.sin(a * M.RAD) * 54 / Math.cos(a * M.RAD) , 6], YF, P), 'mid')).join(''); }
    const F = s.orient === 'h' ? G.frameAlong([X, YF, z], [1, 0, 0]) : G.frameAlong([X, YF, z], [0, 0, 1]);
    const em = tint('beam', S(G.solidOf([[-5, 0.8], [-4, 1.6], [4, 1.6], [4, 2.8], [8, 0.3]], F, P), { tone: 'hi', lit: true })) + tint('beam', S(G.sphereOf([X, YF, z], 2.7, P), { tone: 'hi', lit: true }));
    const arm = post(-4 + X + 34, -46, 146, P, 3.2);
    const ax = X + 30, slide = box(ax - 7, -53, 14, 14, z + 26, 13, P, 2, 0.6) + box(ax - 34, -49, 30, 6, z + 30, 5, P, 1) + box(X - 3, -49, 6, YF + 52, z + 30, 5, P, 1) + rod(X, YF, 2, z + 14, 16, P) + S(k.cylinder(X, YF, 0.7, z + 3, 11, P, 10), { crease: 'none' }) + thumb(ax, -38, z + 28, P);
    const scale = [];
    return [
      ['base', base(PL5, P, { label: [66, 40], strip: { x: -96, y: 40, w: 150 } })],
      ['post', arm],
      ['block', box(X - 60, -38, 120, 52, 0, 6, P, 2, 0.6) + tint(metal ? 'al' : 'glass', block) + Dt([[X - 57, 11, 6], [X + 57, 11, 6]], P, 0.6)],
      ['inside', inside],
      ['up', fan(-88, 88, 40, lim(o.up * 0.5, 0, 0.75), false, YF) + fan(-60, 60, 28, lim(o.up * 0.35, 0, 0.6), false, YF)],
      ['arm', slide], ['emitter', em],
      ['gUp', column(48, 8, 84, o.up / 2.5, 'beam', P)],
      ['gDown', column(72, 8, 84, (metal ? o.heat : o.down) / 2.5, metal ? 'heat' : 'beam', P)],
      ['life', dial(84, -28, 17, 9, o.life / 3, P)],
    ];
  },
};

// ---------- 6. plasmon track ----------
const PL6 = { x: -130, y: -52, w: 260, d: 104, r: 8 };
const P6 = k.fitProjection([...k.boxCorners(PL6, -17, 0), [-112, 0, 96], [-28, -36, 96]], FW, FH, { pad: 12, azimuth: 60, elevation: 28 });
const sppFig = {
  draw(s, o) {
    const P = P6, hue = hueOf(633), x0 = -44, L = 160, n = 60, um = L / 100, z = 18;
    const Lx = Math.min(100, o.length) * um; let vanes = '';
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * L / n, I = Math.exp(-(i + 0.5) * 100 / n / o.length); vanes += `<g class="pin" style="--h:${hue};--p:${I.toFixed(2)}">${box(x - 0.8, -16, 1.6, 26, z, 1 + 34 * I, P, 0, 0, { crease: 'none' })}</g>`; }
    // Window at the launch end: the field on both sides of the surface, 0.08 units per nm.
    const wx = -112, wy = 12, zz = 44, c = 0.075, W = 34; let win = box(wx - 4, -12, W + 8, 24, 0, 10, P, 2, 0.6) + box(wx, -8, W, 16, 10, 6, P, 1);
    win += tint(s.metal, box(wx, -6, W, 14, 16, zz - 16, P, 0.4, 0, { tone: 'hi' })) + `<g opacity=".5">${tint('water', box(wx, -6, W, 14, zz, 44, P, 0.4, 0, { tone: 'hi' }))}</g>`;
    for (let i = 0; i < 24; i++) { const u = i * 1.83, a = 0.9 * Math.exp(-(u + 0.9) / c / o.airDepth * 1); win += glow([[wx, 8, zz + u], [wx + W, 8, zz + u], [wx + W, 8, zz + u + 1.83], [wx, 8, zz + u + 1.83]], P, a, hue, 'gl gs'); }
    for (let i = 0; i < 14; i++) { const u = i * 1; win += glow([[wx, 8, zz - u], [wx + W, 8, zz - u], [wx + W, 8, zz - u - 1], [wx, 8, zz - u - 1]], P, 0.9 * Math.exp(-(u + 0.5) / c / o.metalDepth), hue, 'gl gs'); }
    win += box(wx - 3, -8, 3, 18, 10, 82, P, 0.5) + box(wx + W, -8, 3, 18, 10, 82, P, 0.5) + box(wx - 3, -8, W + 6, 18, 90, 4, P, 0.8, 0.4) + Dt([[wx, 6, 94], [wx + W, 6, 94]], P, 0.5);
    const fx = x0 + Lx;
    return [
      ['base', base(PL6, P, { label: [92, 32] })],
      ['launch', post(-28, -36, 92, P, 3) + box(-35, -43, 14, 14, 76, 12, P, 2, 0.6) + box(-48, -39, 13, 6, 79, 6, P, 1) + box(-48, -33, 7, 34, 79, 6, P, 1)],
      ['track', box(x0 - 6, -24, L + 12, 42, 0, 9, P, 2, 0.7) + tint(s.metal, box(x0 - 2, -20, L + 4, 34, 9, 9, P, 1, 0.6, { tone: 'hi', crease: 'lo' })) + Dt([-40, 0, 40, 80, 112].map((x) => [x, -22, 9]), P, 0.5)],
      ['vanes', vanes],
      ['nozzle', S(G.solidOf([[0, 6], [18, 6], [18, 4], [26, 3], [28, 1.6]], G.frameAlong([-44.5, -3, 92], [0, 0, -1]), P)) + Ln(G.ribsOf(G.frameAlong([-44.5, -3, 92], [0, 0, -1]), 3, 11, 6, 26, P, { seams: true })) + beam([-44.5, 64], [-44.5, z], -3, 1.6, 0.9, hue, P)],
      ['flag', tint('mark', box(fx - 1, 14, 2, 6, 9, 40, P, 0.4, 0, { tone: 'hi', lit: true }) + box(fx - 1, 14, 12, 2, 38, 11, P, 0.4, 0, { tone: 'hi', lit: true }) + box(fx - 4, 13, 8, 9, 9, 5, P, 1, 0, { tone: 'hi', lit: true }))],
      ['ruler', ruler({ x: x0 - 4, y: 22, w: L + 8, step: L / 50, every: 5 }, P)],
      ['window', win],
    ];
  },
};

// ---------- 8. gold sphere ----------
const PL8 = { x: -116, y: -56, w: 232, d: 112, r: 8 };
const P8 = k.fitProjection([...k.boxCorners(PL8, -17, 0), [-62, -31, 131], [46, -31, 131]], FW, FH, { pad: 14, azimuth: 52, elevation: 26 });
const sphereFig = {
  draw(s, o) {
    const P = P8, hue = hueOf(s.lambda), r = 5 + s.a * 0.34, zc = 74, sw = lim(o.pole / 12, 0.05, 1), cx = -8, R = 40;
    const F = G.frameAlong([-112, 0, zc], [1, 0, 0]);
    const lamp = box(-112, -14, 40, 28, 0, 6, P, 2, 0.6) + post(-92, 0, zc - 16, P, 4) + S(G.solidOf([[0, 9], [4, 13], [34, 13], [34, 11], [38, 11]], F, P)) + Ln(G.ribsOf(F, 8, 20, 13, 30, P, { seams: true }));
    const bw = 11, ext = Math.min(1, o.Qext * r * r / (bw * bw));
    const wave = beam([-74, zc], [cx - r, zc], 0, bw, 0.55, hue, P), after = beam([cx + r, zc], [72, zc], 0, bw, 0.55 * (1 - ext * 0.9), hue, P);
    // Field at the poles, drawn as arcs whose strength follows |E|/E0. The field points up.
    let halo = ''; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const pts = [], rr = r + 2 + i * 3; for (let j = 0; j <= 14; j++) { const a = (-50 + 100 * j / 14) * M.RAD; pts.push([cx + rr * Math.sin(a), 0, zc + q * rr * Math.cos(a)]); } for (let j = 14; j >= 0; j--) { const a = (-50 + 100 * j / 14) * M.RAD; pts.push([cx + (rr - 3) * Math.sin(a), 0, zc + q * (rr - 3) * Math.cos(a)]); } halo += glow(pts, P, sw * (0.9 - i * 0.2), hue, 'gl gs'); }
    const scat = lim(o.share / 45, 0, 1); let rays = ''; for (const a of [35, 65, 115, 145, 215, 245, 295, 325]) { const c = Math.cos(a * M.RAD), q = Math.sin(a * M.RAD); rays += beam([cx + c * (r + 5), zc + q * (r + 5)], [cx + c * (R + 6), zc + q * (R + 6)], 0, 1.3, 0.12 + 0.88 * scat, hue, P); }
    const env = lim((s.n - 1) / 0.6, 0, 1);
    return [
      ['base', base(PL8, P, { label: [-20, 38] })],
      ['lamp', lamp],
      ['frame', box(cx - 30, -30, 60, 10, 0, 8, P, 2, 0.6) + post(cx - 48, -26, 128, P, 3) + post(cx + 48, -26, 128, P, 3) + box(cx - 54, -31, 108, 10, 122, 8, P, 2, 0.6) + Dt([[cx - 40, -26, 130], [cx + 40, -26, 130]], P, 0.7)],
      ['needle', rod(cx, 0, 9, 0, 4, P) + rod(cx, 0, 5, 4, 10, P) + Ln(k.knurl(cx, 0, 5, 4, 14, 24, P)) + S(G.solidOf([[14, 2.6], [zc - r - 8, 1.4], [zc - r, 0.4]], G.frameAlong([cx, 0, 0], [0, 0, 1]), P))],
      ['wave', wave], ['rays', rays],
      ['ball', tint('au', S(G.sphereOf([cx, 0, zc], r, P), { tone: 'hi', lit: true }))], ['poles', halo],
      ['after', after],
      ['medium', `<g opacity="${(env * 0.3).toFixed(2)}">${tint('water', box(cx - 40, -16, 80, 32, 22, 96, P, 2, 0, { tone: 'hi' }))}</g>`],
      ['screen', box(70, -16, 26, 34, 0, 6, P, 2, 0.6) + box(74, -14, 5, 30, 6, 90, P, 1, 0.5, { tone: 'hi' }) + Dt([[79, -10, 12], [79, 12, 12], [79, -10, 90], [79, 12, 90]], P, 0.6)],
      ['gAbs', column(20, 34, 58, (Math.log10(o.abs) + 2) / 7, 'heat', P)],
      ['gSca', column(46, 34, 58, (Math.log10(o.scat) + 2) / 7, 'beam', P)],
    ];
  },
};

// ---------- 9. optical trap ----------
const PL9 = { x: -118, y: -60, w: 236, d: 120, r: 8 };
const P9 = k.fitProjection([...k.boxCorners(PL9, -17, 0), [-96, -51, 140], [4, -51, 140]], FW, FH, { pad: 14, azimuth: 54, elevation: 27 });
const trapFig = {
  draw(s, o) {
    const P = P9, hue = 0, X = -46, Y = -22, sc = 0.07, w0 = o.w0 * sc, zf = 84, zl = 44, zR = Math.PI * o.w0 ** 2 * 1.3266 / 800 * sc;
    const wid = (z) => Math.min(38, w0 * Math.sqrt(1 + ((z - zf) / zR) ** 2)), L = []; for (let z = zl; z <= 116; z += 2) L.push([wid(z), z]);
    const str = 0.3 + 0.6 * lim(Math.log10(s.P) / 2, 0, 1);
    const hour = (f, a) => glow([...L.map(([w, z]) => [X - w * f, Y, z]), ...[...L].reverse().map(([w, z]) => [X + w * f, Y, z])], P, a * str, hue);
    const F = G.frameAlong([X, Y, 0], [0, 0, 1]);
    const lens = box(X - 32, Y - 24, 64, 48, 0, 6, P, 2, 0.6) + S(G.solidOf([[6, 20], [14, 20], [14, 24], [32, 24], [36, 18], [zl - 2, 16], [zl, 14]], F, P), { inner: Ln(G.arcOf(F, 18, 24, P) + G.arcOf(F, 28, 24, P), 'faint') }) + Ln(G.ribsOf(F, 19, 27, 24, 56, P, { seams: true }));
    const frame = post(X - 44, Y - 24, 138, P, 3) + post(X + 44, Y - 24, 138, P, 3) + box(X - 50, Y - 29, 100, 10, 130, 8, P, 2, 0.6) + Dt([[X - 30, Y - 24, 138], [X + 30, Y - 24, 138]], P, 0.7);
    const cell = `<g opacity=".34">${tint('water', box(X - 40, Y - 14, 80, 28, 52, 66, P, 1, 0, { tone: 'hi' }))}</g>`;
    const cellF = box(X - 43, Y - 16, 86, 32, 48, 4, P, 1.5, 0.4) + '';
    const bx = lim(X + s.x * sc, X, X + 38), rb = Math.max(1.2, s.d / 2 * sc), kk = lim(o.stiff / 8, -1, 1);
    const f = lim(Math.abs(o.force) / 0.6, 0, 1), sgn = Math.sign(o.force); let pull = '';
    if (s.x > 0 && f > 0.004) { const len = 4 + 22 * Math.sqrt(f), a = bx - sgn * (rb + 1), F2 = G.frameAlong([a, Y, zf], [-sgn, 0, 0]); pull = tint('mark', S(G.solidOf([[0, 1], [len, 1], [len, 2.6], [len + 5, 0.2]], F2, P), { tone: 'hi', lit: true })); }
    const bead = tint(s.eps < 1.76 ? 'water' : 'bead', S(G.sphereOf([bx, Y, zf], rb, P), { tone: 'hi', lit: true }));
    // Energy landscape: a comb of vanes, 1 unit per kT, cut off at 20 kT.
    const ex = 22, n = 33, w = 84, zt = 44; let comb = box(ex - 5, 6, w + 10, 30, 0, 8, P, 2, 0.7), c2 = '';
    for (let i = 0; i < n; i++) { const q = -500 + 1000 * i / (n - 1), E = -o.UkT * Math.exp(-2 * (q / o.w0) ** 2), hh = 26 + lim(E, -20, 14) * 1.1, near = Math.abs(q - s.x) <= 500 / (n - 1) ; c2 += (near ? tint('mark', box(ex + i * w / n, 12, 2, 18, 8, hh, P, 0, 0, { tone: 'hi', lit: true })) : box(ex + i * w / n, 12, 2, 18, 8, hh, P, 0, 0, { crease: 'none' })); }
    const ten = 8 + 26 - 11;
    comb += c2 + box(ex - 4, 30, 3, 4, 8, ten - 8 + 2, P, 0.4) + box(ex + w, 30, 3, 4, 8, ten - 8 + 2, P, 0.4) + box(ex - 4, 31, w + 7, 1.4, ten - 0.7, 1.4, P, 0.3, 0, { tone: 'hi', lit: true });
    return [
      ['base', base(PL9, P, { label: [-98, 40], strip: { x: -40, y: 46, w: 146 } })],
      ['frame', frame], ['lens', lens], ['cell', cellF + cell], ['focus', hour(1, 0.35) + hour(0.6, 0.45) + hour(0.28, 0.6)],
      ['bead', bead], ['pull', pull],
      ['power', dial(-86, 24, 16, 8, s.P / 100, P)], ['depth', dial(86, -32, 17, 9, lim(o.UkT / 20, 0, 1), P)],
      ['well', comb],
    ];
  },
};

export const figures = { evanescent: evanFig, ftir: ftirFig, psf: psfFig, probe: probeFig, dipole: dipoleFig, spp: sppFig, kretschmann: kretschFig, sphere: sphereFig, trap: trapFig };
