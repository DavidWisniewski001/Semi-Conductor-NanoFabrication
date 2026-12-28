// Figures. Every part is a kit solid; every size comes from model.mjs.
import * as k from "./kit/iso-kit.mjs";
import { growthAt, wallView, reachOf, SWING } from "./model.mjs";
export const W = 640, H = 400;
const S = (p, o) => k.solidSvg(p, o), Ln = (d, tone = "lo", o = {}) => k.lineSvg(d, { tone, ...o }), D = (p, size = 0.5, tone = "mid") => k.dotsSvg(p, { size, tone });
const tint = (cls, s) => `<g class="t-${cls}">${s}</g>`;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const box = (x, y, w, d, z, h, P, r = 0, bevel = 0, o = { tone: "mid" }) => S(k.slabOf({ x, y, w, d, r }, z, h, P, r ? 3 : 1, bevel), o);
const rod = (x, y, r, z, h, P, o = { tone: "mid" }, n = 24) => S(k.cylinder(x, y, r, z, h, P, n), o);

function base(PL, P, { label = [0, 0], strip } = {}) {
  const near = (a) => [...a].sort((p, q) => k.depthOf([...p, 0], P) - k.depthOf([...q, 0], P));
  let s = `<path class="iso-halo" d="${k.haloOf(PL, -17, 12, P)}"/>`;
  for (const [x, y] of near(k.corners(PL, 16))) s += rod(x, y, 7, -17, 1.6, P, { tone: "lo" }) + rod(x, y, 5.4, -15.4, 3.4, P);
  s += S(k.slabOf(PL, -12, 12, P, 8, 1.4), { tone: "mid" }) + Ln(k.planOutline(k.insetPlan(PL, 4), 0, P), "faint");
  for (const [x, y] of k.corners(PL, 10)) s += Ln(k.ring(x, y, 2.2, 0, P, 16)) + D([k.iso([x, y, 0], P)]);
  const l = { x: label[0], y: label[1], w: 26, d: 11, r: 1.2 };
  s += S(k.slabOf(l, 0, 0.8, P, 3), { tone: "lo", crease: "none" });
  s += [[3, 20], [5.5, 14], [8, 17]].map(([dy, w]) => Ln(k.lineOnTop([l.x + 3, l.y + dy], [l.x + 3 + w, l.y + dy], 0.8, P), "lo", { free: true })).join("");
  if (strip) s += ruler(strip, P);
  return s;
}
function ruler({ x, y, w, step, every }, P) {
  const t = k.topTicks(x + 3, x + w - 3, step, every, y + 0.6, 0.6, [2, 4], P);
  return S(k.slabOf({ x, y, w, d: 7, r: 1 }, 0, 0.6, P, 3), { tone: "lo", crease: "none" }) + Ln(t.minor) + Ln(t.major, "mid");
}
// face-up dial on a drum foot; f = 0..1 over 270 degrees
function dial(x, y, R, z, f, P, cls) {
  const a0 = -Math.PI * 0.75, a = a0 + clamp(f, 0, 1) * Math.PI * 1.5, top = z + 9;
  const t = k.radialTicks(x, y, R - 3, 30, 5, top, [1.4, 3], P, a0, Math.PI * 1.5);
  const tip = [x + Math.sin(a) * (R - 5), y - Math.cos(a) * (R - 5)], tail = [x - Math.sin(a) * 4, y + Math.cos(a) * 4];
  return rod(x, y, R - 5, 0, z, P, { tone: "lo" }, 40) + S(k.cylinder(x, y, R, z, 9, P, 56, 0.8), { tone: "hi", crease: "lo" }) +
    Ln(k.knurl(x, y, R, top - 3.4, top, 70, P, 0.3)) + Ln(k.sideArc(x, y, R, top - 3.4, P, 40), "faint") + Ln(k.ring(x, y, R - 2, top, P, 56)) +
    Ln(t.minor) + Ln(t.major, "mid") + `<path class="needle ${cls || ""}" d="${k.lineOnTop(tail, tip, top, P)}"/>` + rod(x, y, 1.8, top, 1.2, P, { tone: "mid" }, 14);
}
function ball(x, y, z, r, cls, P) {
  const [a, b] = k.iso([x, y, z], P), R = r * P.scale * Math.sqrt(1.6);
  return `<g class="ball ${cls}"><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${R.toFixed(1)}"/><circle class="shine" cx="${(a - R * 0.3).toFixed(1)}" cy="${(b - R * 0.35).toFixed(1)}" r="${(R * 0.3).toFixed(1)}"/></g>`;
}
const text = (at, z, s, P, face, size = 6) => k.faceTextSvg(face ? k.sideMatrix(at, z, P, face) : k.topMatrix(at, z, P), s, { size, tone: "hi", anchor: "middle" });
const rnd = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const post = (x, y, z, P) => rod(x, y, 6, 0, 4, P) + rod(x, y, 3, 4, z - 4, P) + Ln([0.33, 0.66].map((f) => k.sideArc(x, y, 3, z * f, P, 14)).join(""), "faint") + rod(x, y, 3.7, z, 2, P);

/* ---------- Fig 0: the cycle ---------- */
const P0 = k.fitProjection([...k.boxCorners({ x: -104, y: -66, w: 208, d: 132 }, -17, 0), [-86, -46, 112]], W, H, { pad: 14, azimuth: 42 });
const G0 = [...Array(48)].map((_, i) => [-63 + (i % 8) * 18, -45 + Math.floor(i / 8) * 18]);
export const cycleFig = {
  draw({ phase, layers }) {
    const P = P0, PL = { x: -104, y: -66, w: 208, d: 132, r: 8 }, out = [];
    out.push(["base", base(PL, P, { label: [74, 48] })]);
    let s = post(-90, -52, 104, P) + post(90, -52, 104, P) + box(-96, -57, 192, 10, 92, 9, P, 2, 0.6) + D([-80, -40, 0, 40, 80].map((x) => k.iso([x, -47, 96], P)), 0.6);
    for (const [x, c] of [[-46, "A"], [46, "B"]]) s += rod(x, -52, 9, 101, 13, P) + tint(c, rod(x, -52, 9.4, 105, 4, P)) + Ln(k.knurl(x, -52, 9, 109, 114, 24, P)) + box(x - 5, -47, 10, 16, 94, 5, P, 1) + rod(x, -31, 7, 86, 13, P) + Ln(k.sideArc(x, -31, 7, 89, P, 16));
    out.push(["valves", s]);
    const h = 9 + layers * 3;
    let w = box(-76, -58, 152, 116, 0, 9, P, 3, 0.8);
    for (let i = 0; i < layers; i++) w += tint("film", box(-74, -56, 148, 112, 9 + i * 3, 3, P, 2, 0, { tone: "mid", crease: "lo" }));
    out.push(["wafer", w]);
    let m = "";
    for (const [x, y] of G0) {
      if (phase === 0 || phase === 4) m += rod(x, y, 2, h, 2.6, P, { tone: "lo" }, 10);
      else m += rod(x, y, 2, h, 2, P, { tone: "lo" }, 10) + ball(x, y, h + 8, 7, "A", P) + (phase === 3 ? ball(x + 6, y + 6, h + 12, 3.6, "B", P) : "");
    }
    out.push(["sites", m]);
    let g = "";
    if (phase === 1 || phase === 3) for (let i = 0; i < 26; i++) g += ball(-66 + rnd(i, 1) * 132, -40 + rnd(i, 2) * 90, h + 26 + rnd(i, 3) * 46, phase === 1 ? 5.5 : 3.6, phase === 1 ? "A" : "B", P);
    out.push(["gas", g]);
    return out;
  },
};

/* ---------- Fig 1: dosing chamber ---------- */
const P1 = k.fitProjection([...k.boxCorners({ x: -122, y: -74, w: 244, d: 148 }, -17, 0), [-104, -58, 108]], W, H, { pad: 12, azimuth: 45 });
const C1 = [-34, 0], SITE1 = [];
for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * 7.4 + (j % 2 ? 3.7 : 0), y = j * 6.6; if (Math.hypot(x, y) < 35) SITE1.push([C1[0] + x, C1[1] + y]); }
const ORDER1 = SITE1.map((_, i) => [rnd(i, 7), i]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
const RANK1 = []; ORDER1.forEach((i, r) => (RANK1[i] = r));
const SITED = SITE1.map((p, i) => [p, i]).sort((a, b) => k.depthOf([...a[0], 0], P1) - k.depthOf([...b[0], 0], P1));
const cloud1 = (v) => Math.round(2 + 6.5 * (Math.log10(v.P) + 7));
export const doseFig = {
  draw(v, m) {
    const P = P1, [cx, cy] = C1, PL = { x: -122, y: -74, w: 244, d: 148, r: 8 }, out = [];
    out.push(["base", base(PL, P, { label: [30, 58] })]);
    let c = rod(cx, cy, 62, 0, 7, P, { tone: "mid" }, 72);
    c += D([...Array(24)].map((_, i) => k.iso([cx + 58.5 * Math.cos(i * Math.PI / 12), cy + 58.5 * Math.sin(i * Math.PI / 12), 7], P)), 0.8);
    const arc = [], a0 = 0.8 * Math.PI, a1 = 1.7 * Math.PI, n = 40;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; arc.push([cx + 54 * Math.cos(a), cy + 54 * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; arc.push([cx + 49 * Math.cos(a), cy + 49 * Math.sin(a)]); }
    c += S(k.extrude(arc, 7, 30, P, { convex: false }), { tone: "mid" });
    out.push(["chamber", c]);
    let g = post(-104, -20, 96, P) + box(-111, -27, 14, 14, 78, 12, P, 2, 0.6) + box(-97, -23, 70, 6, 82, 5, P, 1.5) + D([-90, -60, -34].map((x) => k.iso([x, -20, 87], P)), 0.6);
    g += box(-74, -28, 18, 16, 79, 11, P, 2, 0.6) + rod(-65, -20, 6, 90, 5, P) + Ln(k.knurl(-65, -20, 6, 90, 95, 26, P));
    g += rod(-34, -20, 5, 70, 20, P) + rod(-34, -20, 9, 66, 5, P);
    out.push(["valve", g]);
    const hot = clamp((v.T - 200) / 600, 0, 1);
    let w = rod(cx, cy, 30, 7, 4, P, { tone: "lo" }, 48) + rod(cx, cy, 42, 11, 6, P, { tone: "mid" }, 60) + Ln([13, 15].map((z) => k.sideArc(cx, cy, 42, z, P, 40)).join(""), "faint");
    w += rod(cx, cy, 39, 17, 2, P, { tone: "hi" }, 60);
    out.push(["heater", w]);
    const filled = Math.round(m.cover * SITE1.length);
    out.push(["surface", SITED.map(([[x, y], i]) => (RANK1[i] < filled ? tint("A", rod(x, y, 2.9, 19, 3.6, P, { tone: "mid", crease: "none" }, 14)) : Ln(k.ring(x, y, 2.3, 19, P, 12)))).join("")]);
    out.push(["gas", ""]);
    let th = box(34, -66, 14, 14, 0, 5, P, 2) + rod(41, -59, 4, 5, 46, P, { tone: "lo" }, 18) + tint("hot", rod(41, -59, 4, 5, 3 + 42 * hot, P, { tone: "mid" }, 18)) + rod(41, -59, 5, 51, 3, P, { tone: "mid" }, 18);
    out.push(["thermo", th]);
    let q = dial(74, -36, 24, 12, (Math.log10(v.P) + 7) / 7, P);
    out.push(["pgauge", q]);
    out.push(["timer", dial(74, 26, 24, 12, (Math.log10(v.t) + 3) / 4, P)]);
    return out;
  },
  anim(v, m, t) {
    const n = cloud1(v), sp = m.speed / 47600, r = 1.5 + 0.5 * Math.cbrt({ N2: 28, H2O: 18, O2: 32, TMA: 72 }[v.gas] / 18), a = [];
    const tri = (x) => { const y = ((x % 2) + 2) % 2; return y < 1 ? y : 2 - y; };
    for (let i = 0; i < n; i++) {
      const ang = rnd(i, 1) * 6.283, rr = 36 * Math.sqrt(rnd(i, 2)) , vx = (rnd(i, 4) - 0.5) * 0.5 * sp, vz = (0.2 + rnd(i, 5) * 0.4) * sp;
      const x = C1[0] + rr * Math.cos(ang + vx * t), y = C1[1] + rr * Math.sin(ang + vx * t), z = 27 + 34 * tri(rnd(i, 3) * 2 + vz * t);
      a.push([k.depthOf([x, y, z], P1), ball(x, y, z, r, "A", P1)]);
    }
    return { gas: a.sort((p, q) => p[0] - q[0]).map((p) => p[1]).join("") };
  },
};

/* ---------- Fig 2: 3 nm x 3 nm patch, true scale in plan ---------- */
const P2 = k.fitProjection([...k.boxCorners({ x: -118, y: -66, w: 236, d: 132 }, -17, 0), [28, -56, 122]], W, H, { pad: 12, azimuth: 42 });
export const PATCH = 30; // angstrom
export const packFig = {
  draw(v, m) {
    const P = P2, PL = { x: -118, y: -66, w: 236, d: 132, r: 8 }, u = 3.6, x0 = -106, y0 = -54, side = PATCH * u, out = [];
    out.push(["base", base(PL, P, { label: [84, 50], strip: { x: 14, y: 54, w: 64, step: 4, every: 5 } })]);
    let s = box(x0 - 4, y0 - 4, side + 8, side + 8, 0, 8, P, 2, 0.8) + Ln(k.planOutline({ x: x0, y: y0, w: side, d: side, r: 0 }, 8, P));
    const need = Math.round(m.need * 9e-14), q = Math.round(Math.sqrt(need)), pg = side / q;
    let pegs = ""; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) pegs += k.ring(x0 + pg * (i + 0.5), y0 + pg * (j + 0.5), pg * 0.3, 8, P, 10);
    out.push(["board", s + Ln(pegs, "mid")]);
    const c = m.width * u, nb = Math.max(1, Math.round(side / c)), cell = side / nb; let b = "";
    for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) { const x = x0 + cell * (i + 0.5), y = y0 + cell * (j + 0.5); b += ball(x, y, 8 + cell * 0.42, cell * 0.42, "A clear", P) + ball(x, y, 8 + cell * 0.42, 1.75 * u * 0.55, "film", P); }
    out.push(["molecules", b]);
    // thickness gauge: 1 nm of film = 1 unit
    const cx = 48, hh = clamp(m.nm, 0, 100);
    let f = box(22, -48, 52, 52, 0, 6, P, 2, 0.6);
    f += post(28, -56, 112, P);
    out.push(["stand", f]);
    out.push(["film", tint("film", box(cx - 18, -40, 36, 36, 6, Math.max(0.6, hh), P, 1, 0.4, { tone: "hi", crease: "lo" }))]);
    const top = 6 + Math.max(0.6, hh);
    let gg = "";
    const t = []; for (let z = 0; z <= 100; z += 5) t.push([z, z % 25 === 0]);
    gg += box(80, -28, 5, 12, 0, 110, P, 0, 0);
    gg += Ln(t.filter((a) => !a[1]).map(([z]) => k.segment([80, -16, 6 + z], [82.4, -16, 6 + z], P)).join(""), "lo", { free: true }) + Ln(t.filter((a) => a[1]).map(([z]) => k.segment([80, -16, 6 + z], [85, -16, 6 + z], P)).join(""), "hi");
    gg += box(77, -31, 11, 18, top - 1, 3, P, 1) + box(67, -25, 11, 6, top, 1.6, P, 0.6, 0, { tone: "hi", lit: true }) + rod(82.5, -12, 2.6, top - 2, 5, P, { tone: "mid" }, 16);
    out.push(["gauge", gg]);
    out.push(["clock", dial(48, 32, 19, 8, m.time / 6000, P)]);
    return out;
  },
};

/* ---------- Fig 3: contour gauge on a temperature rail ---------- */
const P3 = k.fitProjection([...k.boxCorners({ x: -134, y: -58, w: 268, d: 116 }, -17, 0), [-120, -40, 92]], W, H, { pad: 10, azimuth: 50 });
const X3 = (T) => -118 + (T / 500) * 200, U3 = 36;
export const windowFig = {
  draw(v, m) {
    const P = P3, PL = { x: -134, y: -58, w: 268, d: 116, r: 8 }, out = [];
    out.push(["base", base(PL, P, { label: [100, 34], strip: { x: -121, y: 38, w: 206, step: 8, every: 5 } })]);
    let pins = box(-124, -44, 212, 14, 0, 8, P, 2, 0.6) + D([-121, 85].map((x) => k.iso([x, -37, 8], P)), 0.6);
    for (let i = 0; i <= 40; i++) {
      const T = i * 12.5, g = growthAt(T, v), x = X3(T), inside = m.lo !== null && T >= m.lo && T <= m.hi;
      const r = S(k.slabOf({ x: x - 2, y: -39.5, w: 4, d: 5, r: 0.6 }, 8, Math.max(1, g * U3), P, 1), { tone: inside ? "hi" : "mid" });
      pins += inside ? tint("film", r) : r;
    }
    for (const x of [X3(0) - 4.5, X3(500) + 4.5]) pins += rod(x, -34.5, 1.2, 8, U3 + 3, P, { tone: "mid" }, 12);
    out.push(["pins", pins]);
    const xs = [k.iso([X3(0) - 4.5, -34.5, 8 + U3], P), k.iso([X3(500) + 4.5, -34.5, 8 + U3], P)];
    out.push(["line", `<path class="one" d="${k.pathOf(xs)}"/>` + k.dotsSvg(xs, { size: 1.4, tone: "hi" })]);
    out.push(["rail", [-10, 18].map((y) => box(-124, y, 212, 5, 0, 4, P, 1, 0.4) + D([-120, -40, 40, 84].map((x) => k.iso([x, y + 2.5, 4], P)))).join("") + [-129, 88].map((x) => box(x, -13, 5, 39, 0, 9, P, 1, 0.5)).join("")]);
    const gate = (T) => { const x = X3(T); return [x, rod(x, -20, 2.4, 0, 60, P, { tone: "hi" }, 16) + box(x - 1.4, -20, 2.8, 50, 58, 4, P, 0.6, 0, { tone: "hi" }), rod(x, 30, 2.4, 0, 58, P, { tone: "hi" }, 16) + rod(x, 30, 3.4, 62, 2, P, { tone: "hi" }, 16)]; };
    const xc = X3(v.T), hh = Math.max(0.8, m.g * U3);
    let car = box(xc - 10, -13, 20, 40, 4, 5, P, 2, 0.6) + tint("hot", box(xc - 8, -4, 16, 22, 9, 3, P, 1, 0.3)) + box(xc - 7, -3, 14, 20, 12, 2, P, 0.6, 0, { tone: "hi" });
    car += tint(m.inside ? "film" : "bad", box(xc - 6, -2, 12, 18, 14, hh, P, 0.6, 0, { tone: "hi", crease: "lo" }));
    car += box(xc - 1.2, 27, 2.4, 10, 5, 1.6, P, 0.4, 0, { tone: "hi", lit: true });
    const items = [[xc, "carriage", car]];
    if (m.lo !== null) { const a = gate(m.lo), b = gate(m.hi); items.push([a[0], "gateLo", a[1] + a[2]], [b[0], "gateHi", b[1] + b[2]]); }
    items.sort((a, b) => a[0] - b[0]).forEach((i) => out.push([i[1], i[2]]));
    out.push(["purge", dial(110, -8, 17, 10, Math.log10(Math.max(1, m.purge)) / 3.2, P)]);
    return out;
  },
};

/* ---------- Fig 4: two trenches in one block ---------- */
const P4 = k.fitProjection([...k.boxCorners({ x: -128, y: -50, w: 256, d: 100 }, -17, 0), [-106, -40, 226]], W, H + 40, { pad: 12, azimuth: 52 });
export const trenchFig = {
  h: H + 40,
  draw(v, m) {
    const P = P4, PL = { x: -128, y: -50, w: 256, d: 100, r: 8 }, out = [], y = -26, d = 52, s = 0.36;
    const w = v.w * s, t = v.t * s, tin = Math.min(t, w / 2), dep = 24 + 92 * (v.AR / 40), z0 = 6, zt = z0 + 14 + dep, zf = zt - dep;
    out.push(["base", base(PL, P, { label: [94, 34] })]);
    let c = box(-114, y - 8, 10, d + 16, 0, 12, P, 2, 0.6) + box(-108, y - 4, 216, d + 8, 0, z0, P, 2, 0.6);
    out.push(["cradle", c]);
    const xs = [-104, -52 - w / 2, -52 + w / 2, 52 - w / 2, 52 + w / 2, 104];
    const si = (x, wd, z, h) => S(k.slabOf({ x, y, w: wd, d, r: 0 }, z, h, P, 1), { tone: "mid", crease: "faint" });
    const fm = (x, wd, z, h, c = "film") => (wd > 0.05 && h > 0.05 ? tint(c, S(k.slabOf({ x, y, w: wd, d, r: 0 }, z, h, P, 1), { tone: "faint", crease: "none" })) : "");
    // left trench = ALD
    const cut = zt - dep * m.coated, floorA = m.full ? tin : 0;
    let a = si(xs[0], xs[1] - xs[0], z0, zt - z0) + si(xs[1], w, z0, zf - z0) + fm(xs[1], w, zf, Math.min(floorA, dep));
    const wallA = Math.max(0, zt - Math.max(cut, zf + floorA));
    a += fm(xs[1], tin, zt - wallA, wallA) + fm(xs[2] - tin, tin, zt - wallA, wallA);
    out.push(["ald", a]);
    let mid = si(xs[2], xs[3] - xs[2], z0, zt - z0);
    out.push(["mid", mid]);
    // right trench = line of sight
    const wallN = 22, floorB = Math.min(m.pvd * s, dep); let b = si(xs[3], w, z0, zf - z0) + fm(xs[3], w, zf, floorB, "pvd"), L = "", R2 = "";
    for (let i = 0; i < wallN; i++) { const z = zf + dep * (i / wallN), depth = (1 - (i + 0.5) / wallN) * v.AR, th = Math.min(w / 2, t * wallView(depth)); L += fm(xs[3], th, z, dep / wallN + 0.1, "pvd seg"); R2 += fm(xs[4] - th, th, z, dep / wallN + 0.1, "pvd seg"); }
    out.push(["pvd", b + L + R2]);
    out.push(["rightblock", si(xs[4], xs[5] - xs[4], z0, zt - z0)]);
    let tops = fm(xs[0], xs[1] - xs[0] + tin, zt, t) + fm(xs[2] - tin, (xs[2] + xs[3]) / 2 - xs[2] + tin, zt, t) + fm((xs[2] + xs[3]) / 2, (xs[3] - xs[2]) / 2, zt, t, "pvd") + fm(xs[4], xs[5] - xs[4], zt, t, "pvd");
    out.push(["tops", tops + box(108, y - 8, 8, d + 16, 0, 12, P, 2, 0.6) + D([y - 3, y + d + 3].map((q) => k.iso([112, q, 12], P)), 0.7)]);
    // sources, hung from a rear beam; drawn after since they are above everything
    let g = "";
    const zb = 206;
    g += box(-112, -44, 224, 9, zb, 8, P, 2, 0.6) + D([-96, -52, 0, 52, 96].map((x) => k.iso([x, -35, zb + 4], P)), 0.7);
    g += box(-74, -30, 44, 48, zb - 6, 7, P, 2, 0.6) + tint("A", box(-72, -28, 40, 44, zb - 9, 3, P, 2)) + rod(-52, -8, 5, zb + 1, 13, P) + Ln(k.sideArc(-52, -8, 5, zb + 6, P, 14));
    g += rod(52, -6, 25, zb - 6, 7, P, { tone: "mid" }, 44) + tint("pvd", rod(52, -6, 22, zb - 9, 3, P, { tone: "mid" }, 40)) + rod(52, -6, 8, zb + 1, 8, P) + Ln(k.knurl(52, -6, 8, zb + 1, zb + 9, 24, P));
    const nb = clamp(Math.round(4 + 7 * Math.log10(v.D)), 3, 26); let mol = "";
    for (let i = 0; i < nb; i++) mol += ball(-74 + rnd(i, 1) * 44, -26 + rnd(i, 2) * 44, zt + t + 8 + rnd(i, 3) * Math.max(6, zb - 24 - zt - t), 2.4, "A", P);
    let rays = ""; for (let i = 0; i < 7; i++) rays += ball(34 + i * 6, -14 + rnd(i, 4) * 18, zt + t + 8 + rnd(i, 5) * Math.max(6, zb - 24 - zt - t), 2, "pvd", P);
    out.unshift(["posts", ""]);
    out.splice(2, 0, ["posts2", post(-106, -40, zb, P) + post(106, -40, zb, P)]);
    out.push(["gas", mol + rays], ["sources", g]);
    return out;
  },
};

/* ---------- Fig 5: spatial head over a wafer ---------- */
const P5 = k.fitProjection([...k.boxCorners({ x: -136, y: -58, w: 272, d: 116 }, -17, 0), [-120, -40, 74]], W, H, { pad: 10, azimuth: 52 });
export const VIEW5 = 224; // mm of head shown
export const spatialFig = {
  draw(v, m) {
    const P = P5, PL = { x: -136, y: -58, w: 272, d: 116, r: 8 }, out = [];
    out.push(["base", base(PL, P, { label: [104, 40], strip: { x: -114, y: 45, w: 206, step: 5, every: 5 } })]);
    let tr = box(-128, -26, 226, 64, 0, 6, P, 2, 0.6) + D([...Array(22)].map((_, i) => k.iso([-122 + i * 10, 34, 6], P)), 0.7) + [-28.5, 38].map((y) => box(-128, y, 226, 3, 0, 11, P, 0.6)).join("");
    out.push(["track", tr]);
    out.push(["wafer", ""]);
    const z = 11 + clamp(v.gap, 20, 300) / 300 * 16, x0 = -120, wv = 210, q = (v.L / 4) * (wv / VIEW5), n = Math.floor(wv / q + 1e-9), mix = m.mixing;
    let cur = "", hd = "";
    for (let i = 0; i < n; i++) {
      const kind = ["A", "N", "B", "N"][i % 4], x = x0 + i * q;
      const p = [[x, 10, z], [x + q, 10, z], [x + q, 10, 11], [x, 10, 11]].map((c) => k.iso(c, P));
      cur += `<path class="curtain ${mix ? "mix" : kind}" d="${k.pathOf(p, true)}"/>`;
      const b = S(k.slabOf({ x, y: -34, w: q - 0.5, d: 44, r: 0 }, z, 26, P, 1), { tone: "mid", crease: "faint" });
      hd += kind === "N" ? b : tint(kind, b);
    }
    out.push(["gap", cur]);
    out.push(["head", box(-128, -38, 7, 52, 0, z + 30, P, 1, 0.5) + hd + box(x0 + n * q, -38, 7, 52, 0, z + 30, P, 1, 0.5)]);
    const zz = z + 26; let man = "";
    for (const [y, c] of [[-28, "A"], [-14, "N"], [0, "B"]]) {
      const pipe = box(x0, y - 2.6, n * q, 5.2, zz, 6, P, 1.4, 0.3); man += c === "N" ? pipe : tint(c, pipe);
      man += D([...Array(12)].map((_, i) => k.iso([x0 + (n * q * (i + 0.5)) / 12, y, zz + 6], P)), 0.7);
    }
    out.push(["manifold", man]);
    // film coupon on the front right: 2 units per nm
    let g = box(102, -30, 28, 30, 0, 5, P, 2, 0.5) + tint("film", box(107, -25, 18, 20, 5, clamp(v.nm * 1.2, 1, 62), P, 0.8, 0.3, { tone: "hi", crease: "lo" }));
    out.push(["film", g]);
    out.push(["clock", dial(114, 20, 16, 8, (Math.log10(m.time) + 2) / 6, P)]);
    return out;
  },
  anim(v, m, t) { // slowed 40x; wafer is 156 mm long at the head's own scale
    const wl = 156 * (210 / VIEW5), span = 226 - wl, sp = ((v.v * 1000) / 40) * (210 / VIEW5);
    const u = ((t * sp) / span) % 2, f = u < 1 ? u : 2 - u, x = -128 + f * span;
    let s = box(x, -24, wl, 60, 8, 2, P5, 3, 0, { tone: "hi", crease: "lo" }) + tint("film", box(x + 1, -23, wl - 2, 58, 10, 1, P5, 3, 0, { tone: "mid", crease: "none" }));
    return { wafer: s + Ln([...Array(6)].map((_, i) => k.lineOnTop([x + 12 + (i * (wl - 24)) / 5, 12], [x + 12 + (i * (wl - 24)) / 5, 35], 11, P5)).join(""), "lo", { free: true }) };
  },
};

/* ================= Chapters 2 to 8 ================= */
const fitB = (PL, tops, az = 45, pad = 12) => k.fitProjection([...k.boxCorners(PL, -17, 0), ...tops], W, H, { pad, azimuth: az });
const poly = (pts, P, kind) => `<path class="${kind === "top" ? "iso-top" : "iso-shade"}"${kind === "top" ? "" : ` data-shade="${kind}"`} d="${k.pathOf(pts.map((p) => k.iso(p, P)), true)}"/>`;
const edge = (pts, P, tone = "mid") => Ln(k.pathOf(pts.map((p) => k.iso(p, P)), true), tone);
// a thin disc standing on edge, facing +x
function plate(x, cy, cz, r, w, P, cls) {
  const c = (q) => [...Array(36)].map((_, i) => [q, cy + r * Math.cos((i * Math.PI) / 18), cz + r * Math.sin((i * Math.PI) / 18)]);
  const s = poly(c(x), P, 1) + edge(c(x), P) + poly(c(x + w), P, "top") + edge(c(x + w), P);
  return cls ? tint(cls, s) : s;
}
const wire = (pts, P, cls = "") => `<path class="cable ${cls}" d="${k.pathOf(pts.map((p) => k.iso(p, P)))}"/>`;
const lamp = (x, y, on, P) => rod(x, y, 8, 0, 6, P) + Ln(k.knurl(x, y, 8, 0, 6, 26, P)) + rod(x, y, 5, 6, 5, P) + ball(x, y, 19, 8.5, on ? "hot" : "off", P) + rod(x, y, 3, 26, 2, P, { tone: "mid" }, 14);
const gauge = (x, y, max, z0, P, top, step = 5) => { // upright rule with a slider, face toward +y
  let s = box(x, y, 5, 12, 0, max + z0 + 4, P); const a = [], b = [];
  for (let z = 0; z <= max + 0.01; z += max / 20) (Math.round(z / (max / 20)) % step ? a : b).push(k.segment([x, y + 12, z0 + z], [x + (Math.round(z / (max / 20)) % step ? 2.4 : 5), y + 12, z0 + z], P));
  return s + Ln(a.join(""), "lo", { free: true }) + Ln(b.join(""), "hi") + box(x - 3, y - 3, 11, 18, z0 + top - 1.5, 3, P, 1) + box(x - 13, y + 3, 11, 6, z0 + top, 1.6, P, 0.6, 0, { tone: "hi", lit: true });
};

/* ---------- Ch 4a: gate stack, 0.3 unit per angstrom ---------- */
const B6 = { x: -122, y: -62, w: 244, d: 124, r: 8 }, P6 = fitB(B6, [[-60, -40, 122]]);
export const stackFig = {
  draw(v, m) {
    const P = P6, u = 0.3, out = [["base", base(B6, P, { label: [84, 44], strip: { x: -112, y: 48, w: 116, step: 4, every: 5 } })]];
    const slab = (x, wd, z, h, c) => { const s = box(x, -42, wd, 78, z, h, P, 1.5, 0.4, { tone: "mid", crease: "lo" }); return c ? tint(c, s) : s; };
    let s = slab(-112, 100, 0, 14), z = 14; s += D([-104, -90, -76, -62, -48, -34, -20].map((x) => k.iso([x, 36, 7], P)), 0.8, "hi");
    const nq = clamp(Math.round(m.cap * v.V * 6), 0, 36);
    if (v.ti > 0) { s += slab(-112, 100, z, Math.max(0.8, v.ti * u), "pvd"); z += Math.max(0.8, v.ti * u); }
    out.push(["silicon", s], ["film", slab(-112, 100, z, v.t * u, "film")]); z += v.t * u;
    let e = slab(-112, 100, z, 8); for (let i = 0; i < nq; i++) e += ball(-104 + (i % 9) * 10.5, 28 - Math.floor(i / 9) * 14, z + 10.5, 2.6, "hot", P);
    e += rod(-24, -30, 5, z + 8, 10, P) + Ln(k.knurl(-24, -30, 5, z + 8, z + 18, 18, P));
    out.push(["charge", e]);
    let g = slab(2, 56, 0, 14) + slab(2, 56, 14, Math.max(0.8, m.eot * u), "pvd") + slab(2, 56, 14 + Math.max(0.8, m.eot * u), 8);
    out.push(["equiv", g]);
    const zt = z + 18; out.unshift(["", ""]);
    out.push(["cable", wire([[-24, -30, zt], [-24, -30, zt + 10], [40, -52, zt + 10], [86, -30, zt + 10], [86, -30, 27]], P) ]);
    out.push(["meter", dial(88, -22, 23, 12, v.V / 5, P)]);
    return out;
  },
};

/* ---------- Ch 4b: balance and layered stack ---------- */
const B7 = { x: -126, y: -60, w: 252, d: 120, r: 8 }, P7 = fitB(B7, [[-60, -30, 106], [-112, 20, 90], [70, -40, 108]]);
export const mixFig = {
  draw(v, m) {
    const P = P7, out = [["base", base(B7, P, { label: [88, 42], strip: { x: -116, y: 46, w: 132, step: 4, every: 5 } })]];
    // the beam runs across the view, so level looks level on screen; more A pulls the left pan down
    const cx = -56, z0 = 82, tilt = clamp(Math.log(m.ratio) * 0.42, -0.34, 0.34), L = 48, q = Math.SQRT1_2;
    const end = (e) => [cx + e * L * q * Math.cos(tilt), -6 - e * L * q * Math.cos(tilt), z0 + e * L * Math.sin(tilt)], lp = end(-1), rp = end(1);
    let s = box(cx - 24, -26, 48, 40, 0, 7, P, 3, 0.8) + rod(cx, -6, 5, 7, z0 - 10, P) + Ln([25, 50].map((q) => k.sideArc(cx, -6, 5, 7 + q, P, 18)).join(""), "faint") + rod(cx, -6, 7, z0 - 5, 5, P);
    out.push(["post", s]);
    const pan = ([x, y, z], n, c) => { const zp = z - 46; let g = wire([[x, y, z], [x - 11, y + 11, zp + 2]], P) + wire([[x, y, z], [x + 11, y - 11, zp + 2]], P) + rod(x, y, 17, zp, 3, P, { tone: "hi" }, 40); for (let i = 0; i < n; i++) { const an = i * 2.4, rr = 3.6 * Math.sqrt(i); g += ball(x + rr * Math.cos(an), y + rr * Math.sin(an), zp + 6.5, 3.4, c, P); } return g; };
    const off = ([x, y, z], n, h) => [x + n, y + n, z + h], fr = [off(lp, 2, 0), off(rp, 2, 0), off(rp, 2, 4), off(lp, 2, 4)], tp = [off(lp, -2, 4), off(rp, -2, 4), off(rp, 2, 4), off(lp, 2, 4)];
    out.push(["balance", pan(lp, clamp(Math.round(v.a * v.r), 1, 24), "A") + pan(rp, v.b, "B") + poly(fr, P, 3) + poly(tp, P, "top") + edge(fr, P) + edge(tp, P) + rod(cx, -6, 4, z0 + 4, 6, P)]);
    // stack: visible bilayers, 12 units per nm up to what fits
    let f = box(40, -42, 62, 62, 0, 6, P, 2, 0.6), z = 6; const hA = Math.max(0.55, (m.pair * v.a * 3.2) / (v.a + v.b)), hB = Math.max(0.55, (m.pair * v.b * 3.2) / (v.a + v.b));
    for (let i = 0; i < 90 && z + hA + hB < 92; i++) { f += tint("A", box(44, -38, 54, 54, z, hA, P, 1, 0, { tone: hA > 2 ? "mid" : "faint", crease: "none" })); z += hA; f += tint("B", box(44, -38, 54, 54, z, hB, P, 1, 0, { tone: hB > 2 ? "mid" : "faint", crease: "none" })); z += hB; }
    out.push(["film", f]);
    for (const [x, c, q] of [[34, "A", v.a * v.m / 240], [72, "B", v.b * v.m / 240]]) out.push(["count" + c, dial(x, 42, 14, 6, q, P)]);
    return out;
  },
};

/* ---------- Ch 5: batch tube and cycle bar ---------- */
const B8 = { x: -134, y: -62, w: 268, d: 124, r: 8 }, P8 = fitB(B8, [[-120, -30, 78], [110, -30, 60]], 50, 10);
export const slowFig = {
  draw(v, m) {
    const P = P8, cy = -16, cz = 40, R = 26, out = [["base", base(B8, P, { label: [100, 40] })]];
    const ring = (x) => { let s = box(x, cy - 32, 7, 64, 0, 10, P, 1.5, 0.4); const arc = (q, r) => [...Array(41)].map((_, i) => [q, cy + r * Math.cos((i * Math.PI) / 40), cz + r * Math.sin((i * Math.PI) / 40)]).reduce((a, p, i, all) => (i === 0 ? [[q, cy + r, 10], p] : i === all.length - 1 ? [...a, p, [q, cy - r, 10]] : [...a, p]), []); const o = arc(x + 7, 33), n = arc(x + 7, 28).reverse(), bo = arc(x, 33); return [s, poly([...bo, ...arc(x, 28).reverse()], P, 1) + poly([...bo, ...[...o].reverse()], P, 2) + tint("hot", poly([...o, ...n], P, "top")) + edge([...o, ...n], P) + Ln(k.pathOf(bo.map((p) => k.iso(p, P)))) ]; };
    const xs = [-112, -62, -12, 38, 88], n = clamp(Math.round(1 + 5.5 * Math.log(v.B)), 1, 30);
    out.push(["cradle", box(-116, cy - 5, 214, 10, 0, 12, P, 1.5, 0.4)]);
    let w = ""; const items = [];
    for (const x of xs) { const [a, b] = ring(x); items.push([x, "hot" + x, a + b]); }
    for (let i = 0; i < n; i++) { const x = n === 1 ? -36 : -104 + (i * 190) / 29; items.push([x, "wafer", plate(x, cy, cz, R - 2, 1.6, P, "film")]); }
    items.sort((a, b) => a[0] - b[0]); out.push(["boat", items.map((i) => i[2]).join("")]);
    // cycle bar: length share of waiting and of everything else
    const LB = 200, wA = LB * m.share; let b = box(-112, 34, LB + 8, 18, 0, 4, P, 1.5, 0.4);
    if (wA > 0.5) b += tint("B", box(-108, 37, wA, 12, 4, 9, P, 0, 0)); if (LB - wA > 0.5) b += box(-108 + wA, 37, LB - wA, 12, 4, 9, P);
    out.push(["bar", b], ["pgauge", dial(114, -26, 17, 12, (Math.log10(v.p) + 2) / 3, P)]);
    return out;
  },
};

/* ---------- Ch 6: islands on a 14 nm patch ---------- */
const B9 = { x: -120, y: -66, w: 240, d: 132, r: 8 }, P9 = fitB(B9, [[-50, -40, 46], [80, -40, 60]], 44, 26);
const SEED9 = [...Array(200)].map((_, i) => { const g = 0.7548776662, h = 0.569840291; return [(0.5 + g * (i + 1)) % 1, (0.5 + h * (i + 1)) % 1]; });
export const islandFig = {
  draw(v, m) {
    const P = P9, u = 0.8, side = 140 * u, x0 = -110, y0 = -56, out = [["base", base(B9, P, { label: [82, 46], strip: { x: 14, y: 54, w: 60, step: 4, every: 5 } })]];
    let s = box(x0 - 4, y0 - 4, side + 8, side + 8, 0, 9, P, 2, 0.8); out.push(["board", s]);
    const n = Math.round(v.Nd * 1.96e-12), r = m.r * 10 * u; let q = "";
    const dots = SEED9.slice(0, n).map(([a, b]) => [x0 + a * side, y0 + b * side]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    if (r < 0.6) q = dots.map(([x, y]) => Ln(k.ring(x, y, 1.1, 9, P, 10), "mid")).join("");
    else if (m.cover > 0.995) { const h = Math.min(34, m.mean * 10 * u), bump = Math.max(0, Math.min(3, (m.r - m.mean) * 10 * u)); q = tint("metal", box(x0, y0, side, side, 9, h, P, 0.5, 0, { tone: "hi", crease: "lo" }) + (bump > 0.4 ? dots.map(([x, y]) => Ln(k.ring(x0 + 6 + ((x - x0) * (side - 12)) / side, y0 + 6 + ((y - y0) * (side - 12)) / side, 2 + bump, 9 + h, P, 14), "lo")).join("") : "")); }
    else {
      const e = Math.min(r, 26) * 1.7, K = P.scale * Math.sqrt(1.6);
      const clip = k.pathOf([[x0, y0, 9 + e], [x0 + side, y0, 9 + e], [x0 + side, y0, 9], [x0 + side, y0 + side, 9], [x0, y0 + side, 9], [x0, y0 + side, 9 + e]].map((c) => k.iso(c, P)), true);
      q = `<clipPath id="patch"><path d="${clip}"/></clipPath><g clip-path="url(#patch)">` + dots.map(([x, y]) => { const [a, b] = k.iso([x, y, 9], P), w = r * K; return `<g class="dome"><path d="M${(a - w).toFixed(1)} ${b.toFixed(1)}A${w.toFixed(1)} ${w.toFixed(1)} 0 0 1 ${(a + w).toFixed(1)} ${b.toFixed(1)}A${w.toFixed(1)} ${(w / 2).toFixed(1)} 0 0 1 ${(a - w).toFixed(1)} ${b.toFixed(1)}Z"/><ellipse class="shine" cx="${(a - w * 0.32).toFixed(1)}" cy="${(b - w * 0.55).toFixed(1)}" rx="${(w * 0.26).toFixed(1)}" ry="${(w * 0.18).toFixed(1)}"/></g>`; }).join("") + "</g>";
    }
    out.push(["islands", q]);
    const on = m.wired === 1;
    let c = box(12, -46, 10, 14, 0, 14, P, 1) + rod(17, -39, 3.4, 14, 5, P) + box(12, 26, 10, 14, 0, 14, P, 1) + rod(17, 33, 3.4, 14, 5, P);
    c += box(4, -42, 10, 5, 9 + Math.min(34, Math.max(1, r)), 2, P, 0.5, 0, { tone: "hi" }) + box(4, 30, 10, 5, 9 + Math.min(34, Math.max(1, r)), 2, P, 0.5, 0, { tone: "hi" });
    out.push(["clips", c], ["wires", wire([[17, -39, 19], [40, -44, 14], [64, -40, 4]], P, on ? "live" : "") + lamp(72, -40, on, P) + wire([[17, 33, 19], [30, 36, 8], [46, 28, 4]], P, on ? "live" : "")]);
    out.push(["meter", dial(66, 18, 24, 12, m.cover, P)]);
    return out;
  },
};

/* ---------- Ch 2: cold station and hot station ---------- */
const B10 = { x: -130, y: -58, w: 260, d: 116, r: 8 }, P10 = fitB(B10, [[-90, -44, 104], [90, -44, 104]], 46);
const S10 = [...Array(36)].map((_, i) => [(i % 6) * 9 - 22.5, Math.floor(i / 6) * 9 - 22.5]);
export const swingFig = {
  draw(v, m) {
    const P = P10, out = [["base", base(B10, P, { label: [94, 40], strip: { x: -118, y: 44, w: 196, step: 4, every: 5 } })]], X = [-66, 54], layers = 6;
    let r = [-30, 22].map((y) => box(-116, y, 220, 5, 0, 4, P, 1, 0.4)).join("") + [-121, 104].map((x) => box(x, -33, 5, 63, 0, 9, P, 1, 0.5)).join("");
    out.push(["rail", r]);
    out.push(["posts", post(X[0] - 40, -44, 88, P) + box(X[0] - 44, -47, 50, 6, 84, 5, P, 1.5) + rod(X[0], -44, 6, 66, 18, P) + rod(X[0], -44, 10, 62, 5, P) + post(X[1] - 40, -44, 88, P) + post(X[1] + 40, -44, 88, P) + box(X[1] - 44, -48, 88, 8, 84, 7, P, 1.5) + [-28, 0, 28].map((d) => tint("hot", rod(X[1] + d, -44, 5, 74, 10, P))).join("")]);
    const block = (cx, T, caps, hot) => {
      const h = 50 * clamp((T - 200) / 500, 0, 1); let s = box(cx - 34, -32, 68, 64, 4, 6, P, 2, 0.6) + (hot ? tint("hot", box(cx - 31, -29, 62, 58, 10, 4, P, 1, 0.3)) : tint("B", box(cx - 31, -29, 62, 58, 10, 4, P, 1, 0.3)));
      for (let i = 0; i < layers; i++) s += box(cx - 28, -26, 56, 52, 14 + i * 3.4, 3.4, P, 0.5, 0, { tone: "mid", crease: "faint" });
      const zt = 14 + layers * 3.4, got = hot ? 0 : 1; if (hot) { const e = clamp(m.gpc / 1.4, 0, 3) * 3.4; s += tint("film", box(cx - 28, -26, 56, 52, zt, Math.max(0.3, e), P, 0.5, 0, { tone: "hi", crease: "lo" })); }
      const zz = zt + (hot ? Math.max(0.3, clamp(m.gpc / 1.4, 0, 3) * 3.4) : 0);
      S10.forEach(([x, y], i) => { const rank = (i * 17) % 36; s += rank < caps ? ball(cx + x, y, zz + 3.4, 3.1, "B", P) : Ln(k.ring(cx + x, y, 2, zz, P, 10), "mid"); });
      return s;
    };
    out.push(["cold", block(X[0], v.TL, 36, false)], ["hot", block(X[1], v.TH, Math.round(36 * m.left), true)]);
    for (const [x, T, id] of [[-6, v.TL, "tcold"], [X[1] + 60, v.TH, "thot"]]) { const h = 48 * clamp((T - 200) / 500, 0, 1); out.push([id, box(x - 6, 2, 12, 12, 0, 5, P, 2) + rod(x, 8, 3.8, 5, 50, P, { tone: "lo" }, 18) + tint("hot", rod(x, 8, 3.8, 5, Math.max(1, h), P, { tone: "mid" }, 18)) + rod(x, 8, 4.8, 55, 3, P, { tone: "mid" }, 18)]); }
    return out;
  },
};

/* ---------- Ch 3: rotating susceptor ---------- */
const B11 = { x: -126, y: -72, w: 252, d: 144, r: 8 }, P11 = fitB(B11, [[-44, -62, 96], [-92, -66, 90], [80, -40, 100]], 45);
const C11 = [-46, 0];
export const galliumFig = {
  draw(v, m) {
    const P = P11, [cx, cy] = C11, out = [["base", base(B11, P, { label: [92, 54] })]];
    out.push(["drum", rod(cx, cy, 20, 0, 8, P, { tone: "lo" }, 40) + rod(cx, cy, 66, 8, 8, P, { tone: "mid" }, 80) + Ln(k.sideArc(cx, cy, 66, 12, P, 60), "faint")]);
    out.push(["disc", ""]);
    // gas ports on a rear bridge: gallium source left, arsenic source right
    let s = "";
    for (const [x, y, c] of [[cx - 42, cy - 6, "A"], [cx + 42, cy - 6, "B"]]) s += rod(x, y, 13, 34, 5, P) + tint(c, rod(x, y, 10, 39, 16, P)) + Ln(k.knurl(x, y, 10, 39, 55, 28, P)) + rod(x, y, 4, 55, 14, P);
    s = post(cx - 42, -62, 78, P) + post(cx + 42, -62, 78, P) + box(cx - 48, -66, 96, 9, 78, 7, P, 2, 0.5) + box(cx - 45, -60, 6, 58, 68, 5, P, 1) + box(cx + 39, -60, 6, 58, 68, 5, P, 1) + s;
    out.push(["ports", s]);
    // layers on the surface after one pulse, 12 units per layer
    const x0 = 52, y0 = -44, w = 56, u = 12, h = clamp(m.ml, 0, 7) * u; let f = box(x0 - 4, y0 - 4, w + 8, w + 8, 0, 8, P, 2, 0.6);
    if (m.ml < 1.15) f += tint("film", box(x0, y0, w, w, 8, h, P, 0.5, 0, { tone: "hi", crease: "lo" }));
    else for (let i = 0; i < Math.ceil(m.ml - 1e-6) && i < 7; i++) f += tint(i === 0 ? "film" : "bad", box(x0, y0, w, w, 8 + i * u, Math.min(u, h - i * u), P, 0.5, 0, { tone: "hi", crease: "lo" }));
    for (let i = 0; i < 25; i++) if ((i * 7) % 25 < m.blocked * 25) f += ball(x0 + 6 + (i % 5) * 11, y0 + 6 + Math.floor(i / 5) * 11, 8 + h + 3, 2.9, "A", P);
    out.push(["layers", f], ["gauge", gauge(114, y0 + 8, 84, 8, P, h, 5)]);
    out.push(["timer", dial(78, 42, 19, 10, v.tp / 20, P)]);
    return out;
  },
  anim(v, m, t) {
    const [cx, cy] = C11, a0 = t * 0.55; let s = "";
    const it = [0, 1, 2].map((i) => { const a = a0 + (i * 2 * Math.PI) / 3; return [cx + 42 * Math.cos(a), cy + 42 * Math.sin(a)]; }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (const [x, y] of it) s += rod(x, y, 18, 16, 1.4, P11, { tone: "mid" }, 36) + tint("film", rod(x, y, 15.5, 17.4, 0.9, P11, { tone: "mid", crease: "none" }, 36));
    return { disc: s + rod(cx, cy, 8, 16, 5, P11, { tone: "mid" }, 28) + Ln(k.knurl(cx, cy, 8, 16, 21, 26, P11)) };
  },
};

/* ---------- Ch 7: chains on a board ---------- */
const B12 = { x: -122, y: -66, w: 244, d: 132, r: 8 }, P12 = fitB(B12, [[-60, -50, 124]], 45);
export const mldFig = {
  draw(v, m) {
    const P = P12, out = [["base", base(B12, P, { label: [88, 48], strip: { x: 26, y: 52, w: 50, step: 4, every: 5 } })]], u = 92 / 200;
    let s = box(-114, -56, 118, 112, 0, 9, P, 3, 0.8), q = [];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const id = j * 6 + i, rank = ((id * 23) % 36 + 0.5) / 36, end = m.p > 0 ? Math.log(1 - rank) / Math.log(1 - m.p) : 1e9, dead = end < v.N, n = Math.min(v.N, end), h = Math.max(1.5, n * u);
      const x = -102 + i * 19, y = -46 + j * 18.5; let c = rod(x, y, 3, 9, h, P, { tone: "mid", crease: "none" }, 12); c = tint("film", c); let b = ""; for (let z = 6; z < h - 1; z += 6) b += k.sideArc(x, y, 3, 9 + z, P, 8);
      c += Ln(b, "mid"); c += dead ? tint("bad", rod(x, y, 4.2, 9 + h, 2.4, P, { tone: "mid" }, 14)) : ball(x, y, 9 + h + 3.2, 3.8, "B", P); q.push([x + y, c]);
    }
    out.push(["board", s], ["chains", q.sort((a, b) => a[0] - b[0]).map((a) => a[1]).join("")]);
    const top = clamp((m.nm * 92) / (0.1 * v.len * 200), 0, 92); // same height scale as the chains
    out.push(["film", box(34, -44, 48, 48, 0, 9, P, 2, 0.6) + tint("film", box(39, -39, 38, 38, 9, Math.max(0.6, top), P, 1, 0.4, { tone: "hi", crease: "lo" })) + edge([[39, -1, 9 + v.N * u], [77, -1, 9 + v.N * u], [77, -39, 9 + v.N * u], [39, -39, 9 + v.N * u]], P, "hi") + Ln([[39, -1], [77, -1], [77, -39]].map(([x, y]) => k.segment([x, y, 9 + top], [x, y, 9 + v.N * u], P)).join(""), "hi")]);
    out.push(["gauge", gauge(92, -30, 92, 9, P, top, 5)], ["meter", dial(56, 30, 17, 10, m.alive, P)]);
    return out;
  },
};

/* ---------- Ch 8: optical bench ---------- */
const B13 = { x: -138, y: -50, w: 276, d: 100, r: 8 }, P13 = fitB(B13, [[-110, -30, 84], [110, -30, 70]], 50, 10);
export const optHue = (nm) => (nm < 430 ? 275 : nm < 490 ? 240 : nm < 560 ? 130 : nm < 590 ? 60 : nm < 630 ? 30 : 5);
export const opticFig = {
  draw(v, m) {
    const P = P13, zc = 46, yc = -6, out = [["base", base(B13, P, { label: [100, 32], strip: { x: -128, y: 32, w: 214, step: 4, every: 5 } })]];
    out.push(["rail", [-20, 4].map((y) => box(-130, y, 260, 5, 0, 5, P, 1, 0.4)).join("") + [-135, 130].map((x) => box(x, -24, 5, 38, 0, 9, P, 1, 0.5)).join("")]);
    const h = optHue(v.lam), ray = (x0, x1, dz, i) => `<path class="ray" style="--h:${h};opacity:${(0.12 + 0.88 * Math.sqrt(clamp(i, 0, 1))).toFixed(2)};stroke-width:${(1 + 6 * Math.sqrt(clamp(i, 0, 1))).toFixed(1)}" d="${k.pathOf([[x0, yc, zc + dz], [x1, yc, zc + dz]].map((p) => k.iso(p, P)))}"/>`;
    // laser
    let l = box(-126, -24, 40, 36, 5, 5, P, 2, 0.5) + rod(-106, yc, 5, 10, 20, P) + box(-124, -20, 38, 28, 30, 30, P, 3, 0.8) + D([-118, -106, -94].map((x) => k.iso([x, 8, 54], P)), 0.8) + box(-86, -12, 8, 12, 40, 12, P, 1.5);
    out.push(["laser", l]);
    // detector for reflected light sits above the incoming beam
    const t1 = v.d1 * 0.16, t2 = v.d2 * 0.16, gx = 2 + t1 + t2;
    out.push(["beamR", ray(-78, -t1 - t2, 0, 1) + (m.R > 5e-4 ? ray(-52, -t1 - t2, 12, m.R) : "")]);
    out.push(["rdet", box(-60, -13, 10, 14, 52, 13, P, 1.5) + rod(-55, yc, 2.6, 65, 9, P)]);
    const pl = (x, w, c, tone = "mid") => { if (w < 0.05) return ""; const s = box(x, -30, w, 48, 14, 60, P, 0, 0, { tone, crease: "faint" }); return c ? tint(c, s) : s; };
    out.push(["glass", box(-32, -26, 64, 42, 5, 9, P, 2, 0.6) + tint("glass", ""), ], ["coat2", pl(-t2 - t1, t2, "B")], ["coat1", pl(-t1, t1, "film")], ["plate", pl(0, 9, "glass", "hi")]);
    out.push(["beamT", ray(9, 84, 0, 1 - m.R)]);
    out.push(["tdet", box(80, -24, 34, 36, 5, 5, P, 2, 0.5) + rod(97, yc, 5, 10, 20, P) + box(84, -20, 26, 28, 30, 32, P, 3, 0.8) + D([k.iso([90, 8, 56], P), k.iso([104, 8, 56], P)], 0.8)]);
    out.push(["meter", dial(56, 28, 15, 8, m.R / 0.4, P)]);
    return out;
  },
};
