// The nine machines. Each layer draws from the settings s and the results r of the problem's own model, so a part can
// only move when the model does. Layers: "still" is drawn once, "state" when a value changes, "clock" on every frame.
import * as k from "./kit/iso-kit.mjs";
export const SIZE = [600, 390];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const logs = (v, a, b) => span(Math.log10(Math.max(v, 1e-30)), a, b); // position of v on a log scale from 10^a to 10^b
const frac = (v) => v - Math.floor(v);
const noise = (i, j = 0) => frac(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);

function bench(PL, tops) { // a projection fitted to one machine, and its parts vocabulary
  const P = k.fitProjection([...k.boxCorners(PL, -17, 0), ...tops], ...SIZE, { pad: 20, azimuth: 45 });
  const at = (p) => k.iso(p, P), S = k.solidSvg, L = k.lineSvg;
  const D = (pts, o) => k.dotsSvg(pts.map(at), o);
  const box = (x, y, w, d, z, h, tone = "mid", o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1 }, z, h, P, o.r > 3 ? 7 : 3, o.bevel ?? 0), { tone, crease: o.crease ?? "faint", lit: o.lit, inner: o.inner ?? "" });
  const cyl = (x, y, r, z, h, tone = "mid", o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? (r > 12 ? 60 : 26), o.bevel ?? 0), { tone, crease: o.crease ?? "faint", lit: o.lit, inner: o.inner ?? "" });
  const poly = (pts, cls, alpha) => `<path class="${cls}" fill-opacity="${alpha.toFixed(3)}" d="${k.pathOf(pts.map(at), true)}"/>`;
  const front = (cx, cy, r, z, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (-45 + (180 * i) / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a), z]; });
  const skin = (cx, cy, r, z0, z1, cls, alpha) => poly([...front(cx, cy, r, z1), ...front(cx, cy, r, z0).reverse()], cls, alpha); // tint the visible side of a round part
  const lid = (cx, cy, r, z, cls, alpha) => poly(k.circleRing(cx, cy, r, 48).map(([x, y]) => [x, y, z]), cls, alpha);
  const mix = (a) => `style="fill:color-mix(in oklab,var(--dope) ${(100 * a).toFixed(1)}%,var(--anatomy-shade-3))"`;
  const flat = (pts, a) => `<path ${mix(a)} d="${k.pathOf(pts.map(at), true)}"/>`;
  const near = (pts) => [...pts].sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const h = { P, at, S, L, D, box, cyl, poly, skin, lid, near };

  h.base = () => {
    const out = [`<path class="iso-halo" d="${k.haloOf(PL, -17, 12, P)}"/>`];
    for (const [x, y] of near(k.corners(PL, 20))) out.push(cyl(x, y, 7, -17, 1.6, "lo"), cyl(x, y, 5.4, -15.4, 3.4));
    out.push(S(k.slabOf(PL, -12, 12, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(PL, -4, P, 8), { tone: "faint" }) }), L(k.planOutline(k.insetPlan(PL, 4), 0, P), { tone: "lo" }));
    const sc = k.corners(PL, 9); out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join("")), D(sc.map(([x, y]) => [x, y, 0])));
    const st = { x: PL.x + 18, y: PL.y + PL.d - 13, w: PL.w - 36, d: 6, r: 1 }; // ruler strip
    out.push(box(st.x, st.y, st.w, st.d, 0, 0.6, "lo", { crease: "none" }));
    const t = k.topTicks(st.x + 4, st.x + st.w - 4, 4, 5, st.y + 0.6, 0.6, [2, 3.6], P); out.push(L(t.minor), L(t.major, { tone: "mid" }));
    return out.join("");
  };
  h.plate = (x, y) => box(x, y, 26, 14, 0, 0.8, "lo") + L([20, 15, 18].map((w, i) => k.lineOnTop([x + 3, y + 3.5 + i * 3.5], [x + 3 + w, y + 3.5 + i * 3.5], 0.8, P)).join(""), { free: true }) + D([[x + 24, y + 2, 0.8], [x + 24, y + 12, 0.8]], { size: 0.4 });
  h.strip = (x, y) => box(x, y, 42, 9, 0, 3, "mid", { bevel: 0.4 }) + [0, 1, 2, 3, 4].map((i) => cyl(x + 5 + i * 8, y + 4.5, 2.4, 3, 2.6, "mid", { steps: 6 }) + cyl(x + 5 + i * 8, y + 4.5, 1, 5.6, 1.6, "mid", { steps: 12, crease: "none" })).join(""); // earth terminals
  h.post = (x, y, z0, z1, r = 2.6) => cyl(x, y, r + 2, z0, 3) + cyl(x, y, r, z0 + 3, z1 - z0 - 3, "mid", { crease: "none", inner: L([0.33, 0.66].map((f) => k.sideArc(x, y, r, z0 + f * (z1 - z0), P, 14)).join(""), { tone: "faint" }) });

  // console with one knob per slider; a knob's pointer turns 270 degrees over its slider's range
  h.desk = (x, y, n) => box(x, y, 17, n * 14 + 6, 0, 3, "lo") + box(x + 1, y + 1, 15, n * 14 + 4, 3, 13, "mid", { bevel: 0.6, inner: L(k.sideSeam({ x: x + 1, y: y + 1, w: 15, d: n * 14 + 4, r: 1 }, 7, P, 3), { tone: "faint" }) })
    + Array.from({ length: n }, (_, i) => { const cy = y + 10 + i * 14, cx = x + 8.5; return L(k.ring(cx, cy, 6.2, 16, P, 28), { tone: "faint" }) + cyl(cx, cy, 4.6, 16, 4) + L(k.knurl(cx, cy, 4.6, 16, 20, 26, P)); }).join("");
  h.knobs = (x, y, turns) => turns.map((f, i) => { const a = (-135 + 270 * f) * Math.PI / 180, cx = x + 8.5, cy = y + 10 + i * 14; return L(k.lineOnTop([cx, cy], [cx + 4.6 * Math.sin(a), cy - 4.6 * Math.cos(a)], 20, P), { tone: "hi", free: "start" }); }).join("");

  // dial on a post: needle for now, short outer mark for the book's value
  const turn = (f) => (-140 + 280 * clamp(f)) * Math.PI / 180;
  h.dial = (x, y, z, r = 15) => h.post(x, y, 0, z) + cyl(x, y, r, z, 7, "mid", { bevel: 0.7 }) + L(k.knurl(x, y, r, z + 3.6, z + 7, 60, P, 0.2)) + L(k.sideArc(x, y, r, z + 3.6, P, 40), { tone: "faint" }) + L(k.ring(x, y, r - 1.8, z + 7, P, 48))
    + (() => { const t = k.radialTicks(x, y, r - 2.4, 29, 7, z + 7, [1.2, 2.4], P, turn(0), turn(1) - turn(0) + (turn(1) - turn(0)) / 28); return L(t.minor) + L(t.major, { tone: "mid" }); })() + L(k.ring(x, y, 1.5, z + 7, P, 14), { tone: "mid" });
  h.needle = (x, y, z, r, f, fb, lit) => { const a = turn(f), b = turn(fb), q = (ang, d) => [x + Math.sin(ang) * d, y - Math.cos(ang) * d];
    return `<path class="book" d="${k.lineOnTop(q(b, r - 1.8), q(b, r + 1.8), z + 7, P)}"/>` + `<path class="iso-line" data-tone="${lit ? "lit" : "hi"}" data-free="" style="stroke-width:1.1" d="${k.lineOnTop(q(a, -2.6), q(a, r - 3), z + 7.2, P)}"/>`; };

  // upright scale beside a sample, with a sliding pointer and a book mark
  h.scale = (x, y, z0, z1, n = 20) => box(x - 5, y - 3, 14, 14, 0, 3) + box(x, y, 3, 8, 3, z1 + 3, "mid", { r: 0.5 }) + L(k.segment([x + 3, y + 8, 3], [x + 3, y + 8, z1 + 6], P)) + L(Array.from({ length: n + 1 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / n; return k.segment([x + 3, y + 8, z], [x + 3, y + (i % 5 ? 5.8 : 3.6), z], P); }).join(""), { tone: "mid" });
  h.slide = (x, y, z, zb) => `<path class="book" d="${k.segment([x + 3, y + 8, zb], [x + 3, y, zb], P)}"/>` + box(x - 1.4, y - 1.4, 5.8, 10.8, z - 1.6, 3.2, "hi", { lit: true, r: 0.6 }) + D([[x + 4.4, y + 2, z], [x + 4.4, y + 7, z]], { size: 0.4 });

  // block of silicon cut out of a wafer; tint(depth 0..1) colours its two cut faces and its top
  h.block = (b, z0, z1, tint, seams = "") => {
    const { x, y, w, d } = b, n = 48, out = [S(k.extrude([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z0, z1 - z0, P), { tone: "hi", crease: "lo" })];
    for (let i = 0; i < n; i++) { const a = tint((i + 0.5) / n); const zt = z1 - ((z1 - z0) * i) / n, zb = z0;
      out.push(flat([[x + w, y, zt], [x + w, y + d, zt], [x, y + d, zt], [x, y + d, zb], [x + w, y + d, zb], [x + w, y, zb]], a)); }
    out.push(poly([[x + w, y, z0], [x + w, y + d, z0], [x + w, y + d, z1], [x + w, y, z1]], "dim", 0.08));
    out.push(flat([[x, y, z1], [x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1]], tint(0)));
    return out.join("") + L(k.pathOf([[x, y + d, z1], [x + w, y + d, z1], [x + w, y, z1]].map(at)) + k.segment([x + w, y + d, z0], [x + w, y + d, z1], P), { tone: "mid" }) + L(k.pathOf([[x, y + d, z1], [x, y + d, z0], [x + w, y + d, z0], [x + w, y, z0], [x + w, y, z1]].map(at)) + k.pathOf([[x, y + d, z1], [x, y, z1], [x + w, y, z1]].map(at)), { tone: "hi" }) + seams;
  };
  h.wrap = (cx, cy, r, z0, z1, a) => flat([...front(cx, cy, r, z1), ...front(cx, cy, r, z0).reverse()], a);
  h.cap = (cx, cy, r, z, a) => flat(k.circleRing(cx, cy, r, 48).map(([x, y]) => [x, y, z]), a);
  h.level = (b, z, cls) => `<path class="${cls}" d="${k.pathOf([[b.x, b.y + b.d, z], [b.x + b.w, b.y + b.d, z], [b.x + b.w, b.y, z]].map(at))}"/>`;
  h.stand = (b, z) => box(b.x - 8, b.y - 8, b.w + 16, b.d + 16, 0, z - 4, "mid", { r: 3, bevel: 0.8 }) + box(b.x - 4, b.y - 4, b.w + 8, b.d + 8, z - 4, 4, "mid", { r: 2 }) + D(k.corners({ x: b.x - 8, y: b.y - 8, w: b.w + 16, d: b.d + 16 }, 2.4).map(([x, y]) => [x, y, z - 4]));

  // column meter: a case with a filled level and a book mark on its right-hand face
  h.column = (x, y, H) => box(x - 2, y - 2, 16, 18, 0, 4) + box(x, y, 12, 14, 4, H + 6, "mid", { bevel: 0.5 }) + box(x + 1.5, y + 1.5, 9, 11, H + 10, 2.4)
    + L(k.segment([x + 12, y + 14, 4], [x + 12, y + 14, H + 10], P)) + L(Array.from({ length: 11 }, (_, i) => k.segment([x + 12, y + 14, 7 + (H * i) / 10], [x + 12, y + (i % 5 ? 12.4 : 11.2), 7 + (H * i) / 10], P)).join(""), { tone: "mid" });
  h.fill = (x, y, H, a, b, cls = "level") => { const z0 = 7 + H * clamp(a), z1 = 7 + H * clamp(b); return poly([[x + 12, y + 2, z0], [x + 12, y + 10, z0], [x + 12, y + 10, z1], [x + 12, y + 2, z1]], cls, 1); };
  h.well = (x, y, H) => L(k.pathOf([[x + 12, y + 2, 7], [x + 12, y + 10, 7], [x + 12, y + 10, 7 + H], [x + 12, y + 2, 7 + H]].map(at), true));
  h.mark = (x, y, H, f) => { const z = 7 + H * clamp(f); return `<path class="book" d="${k.segment([x + 12, y, z], [x + 12, y + 14, z], P)}"/>`; };
  return h;
}

// A grey level for a concentration: nothing at the background, darkest near the top of the log scale.
const shade = (c, lo, hi) => 0.88 * logs(c, lo, hi);
const slider = (p) => (s) => p.controls.filter((c) => !c.options).map((c) => span(s[c.id], c.min, c.max));

function boule() {
  const h = bench({ x: -112, y: -84, w: 226, d: 168, r: 8 }, [[-76, 0, 176], [10, 0, 176]]), { P, S, L, D, box, cyl, poly, skin, lid, at } = h;
  const RIM = 40, R = 38, B = 24, heater = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * Math.PI + 0.08; return [52 * Math.cos(a), 52 * Math.sin(a)]; });
  const ell = (r, z) => k.circleRing(0, 0, r, 60).map(([x, y]) => at([x, y, z])), hole = ell(R, RIM), [cx, cy] = at([0, 0, RIM]);
  const bars = (front) => h.near(heater.filter(([x, y]) => (x + y > 0) === front)).map(([x, y]) => cyl(x, y, 2.4, 6, 26, "mid", { steps: 12 })).join("");
  const ppm = (v) => 0.12 + 0.72 * logs(v, -2, 1.6);
  return { layers: [["still", () => h.base() + h.plate(-98, 48) + h.strip(34, 58)
      + box(-96, -16, 32, 32, 0, 6, "mid", { r: 2 }) + box(-91, -11, 22, 22, 6, 150, "mid", { bevel: 0.8, r: 2 }) + L([50, 80, 110].map((z) => k.sideSeam({ x: -91, y: -11, w: 22, d: 22, r: 2 }, z, P, 3)).join(""), { tone: "faint" })
      + cyl(0, 0, 60, 0, 6, "mid", { bevel: 0.8 }) + L(k.ring(0, 0, 47, 6, P, 60), { tone: "faint" }) + bars(false) + cyl(0, 0, 14, 6, 3)
      + cyl(0, 0, 44, 9, RIM - 9, "mid", { inner: L([16, 34].map((z) => k.sideArc(0, 0, 44, z, P, 44)).join(""), { tone: "faint" }) })
      + `<path class="cavity" d="${k.pathOf(hole, true)}"/>` + `<clipPath id="fab-hole"><path d="${k.pathOf(hole, true)}"/></clipPath><clipPath id="fab-pull"><path d="M0 -60H${SIZE[0]}V${cy.toFixed(1)}H0ZM${hole.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z"/></clipPath>` ],
    ["state", (s, r) => { const z = 34 - 20 * s.X, len = 6 + 70 * s.X, n = 24, top = z + len; let g = cyl(0, 0, B, z, len, "hi", { lit: true });
      for (let i = 0; i < n; i++) g += h.wrap(0, 0, B, z, top - (len * i) / n, ppm(r.at((s.X * (i + 0.5)) / n)));
      g += L(k.sideArc(0, 0, B, z, P, 40), { tone: "lit" }) + h.cap(0, 0, B, top, ppm(r.top));
      for (let i = 0; i < 13; i++) { const q = B * Math.sqrt(1 - ((i + 1) / 14) ** 1.5) * 0.98; g += h.wrap(0, 0, q, top + i, top + i + 1, ppm(r.top)) + h.cap(0, 0, q, top + i + 1, ppm(r.top)); }
      g += L(k.sideArc(0, 0, B, top, P, 40), { tone: "mid" });
      g += cyl(0, 0, 2, top + 13, 10, "hi") + cyl(0, 0, 4.6, top + 23, 7) + L(k.knurl(0, 0, 4.6, top + 23, top + 30, 20, P)) + cyl(0, 0, 1.6, top + 30, 156 - top - 30, "mid", { crease: "none" });
      return `<g clip-path="url(#fab-hole)">${lid(0, 0, R, z, "melt", 1)}${lid(0, 0, R, z, "dope", ppm(r.melt))}${L(k.ring(0, 0, R, z, P, 60), { tone: "mid" })}${L([28, 32].map((q) => k.ring(0, 0, q, z, P, 60)).join(""), { tone: "faint" })}</g><g clip-path="url(#fab-pull)">${g}</g>`; }],
    ["still", () => L(k.pathOf(hole, true), { tone: "mid" }) + bars(true)
      + box(-94, -14, 110, 28, 156, 8, "mid", { r: 2, bevel: 0.8 }) + D([[-88, 8, 164], [-70, 8, 164], [10, 8, 164], [10, -8, 164]]) + box(-60, -8, 24, 16, 164, 11, "mid", { bevel: 0.6 }) + cyl(-24, 0, 7, 164, 9) + L(k.knurl(-24, 0, 7, 164, 173, 30, P)) + cyl(0, 0, 8, 164, 5) + L(k.ring(0, 0, 4, 169, P, 24))
      + h.dial(76, -58, 30) + h.desk(88, -14, 3)],
    ["state", (s, r, b) => h.needle(76, -58, 30, 15, logs(r.here, -2, 2), logs(b.here, -2, 2)) + h.knobs(88, -14, slider(boule.p)(s))]] };
}

function drive() {
  const h = bench({ x: -122, y: -78, w: 246, d: 156, r: 8 }, [[-90, -60, 100], [20, -20, 100]]), { P, L, D, box, cyl, lid, skin } = h;
  const b = { x: -8, y: -26, w: 62, d: 62 }, z0 = 16, z1 = 92, um = 12, z = (d) => z1 - (z1 - z0) * clamp(d / um);
  const lo = (s) => s.CB - 0.3;
  return { layers: [["still", () => h.base() + h.plate(-108, 40) + h.strip(10, 52)
      + box(-112, -66, 74, 64, 0, 8, "mid", { r: 2 }) + box(-108, -62, 66, 56, 8, 74, "mid", { r: 3, bevel: 1, inner: L([20, 70].map((q) => k.sideSeam({ x: -108, y: -62, w: 66, d: 56, r: 3 }, q, P, 3)).join(""), { tone: "faint" }) }) + box(-100, -54, 50, 40, 82, 4) + cyl(-75, -34, 9, 86, 10) + L(k.ring(-75, -34, 6, 96, P, 30))
      + [0, 1, 2, 3, 4, 5].map((i) => { const y = -6, zz = 26 + i * 7; return `<path class="cavity" d="${k.pathOf([[-98, y, zz], [-52, y, zz], [-52, y, zz + 3], [-98, y, zz + 3]].map(h.at), true)}"/>` + L(k.pathOf([[-98, y, zz], [-52, y, zz], [-52, y, zz + 3], [-98, y, zz + 3]].map(h.at), true)); }).join("")
      + h.stand(b, z0)],
    ["state", (s, r) => h.block(b, z0, z1, (f) => (r.at(f * um) > 10 ** s.CB ? 0.1 + shade(r.at(f * um), lo(s), 21) * 0.9 : 0)) + (r.xjUm ? h.level(b, z(r.xjUm), "joint") : "")],
    ["still", () => h.scale(60, 26, z0, z1, 24)],
    ["state", (s, r, q) => h.slide(60, 26, z(r.xjUm ?? 0), z(q.xjUm))],
    ["still", () => h.dial(-70, 30, 20, 14) + box(-46, 46, 22, 14, 0, 9) + cyl(-35, 53, 4.4, 9, 12, "mid", { inner: L(k.sideArc(-35, 53, 4.4, 17, P, 16), { tone: "faint" }) }) + cyl(-35, 53, 3, 21, 4) + h.desk(92, -62, 5)],
    ["state", (s, r, q) => h.needle(-70, 30, 20, 14, logs(r.Q, 14, 17), logs(q.Q, 14, 17)) + h.knobs(92, -62, slider(drive.p)(s))]] };
}

function oxide() {
  const h = bench({ x: -120, y: -78, w: 242, d: 156, r: 8 }, [[-84, -40, 130], [20, 0, 130]]), { P, L, D, box, cyl } = h;
  const b = { x: -4, y: -26, w: 62, d: 62 }, z0 = 16, zi = 40, per = 21, z = (um) => zi + per * um;
  return { layers: [["still", () => h.base() + h.plate(-106, 42) + h.strip(0, 50)
      + cyl(-78, -34, 32, 0, 7, "mid", { bevel: 0.7 }) + cyl(-78, -34, 27, 7, 50, "mid", { bevel: 0.8, inner: L([16, 32, 48].map((q) => k.sideArc(-78, -34, 27, q, P, 40)).join(""), { tone: "faint" }) }) + cyl(-78, -34, 29, 57, 4) + D(k.circleRing(-78, -34, 25, 14).map(([x, y]) => [x, y, 61])) + cyl(-78, -34, 10, 61, 56, "mid", { inner: L([80, 100].map((q) => k.sideArc(-78, -34, 10, q, P, 24)).join(""), { tone: "faint" }) }) + cyl(-78, -34, 13, 117, 10)
      + h.post(-34, -34, 0, 108) + h.stand(b, z0)],
    ["state", (s, r) => h.block(b, z0, zi, () => 0) + h.S(k.extrude([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.d], [b.x, b.y + b.d]], zi, Math.max(0.05, per * r.tox), P), { tone: "hi", lit: true }) + h.poly([[b.x + b.w, b.y, z(r.tox)], [b.x + b.w, b.y + b.d, z(r.tox)], [b.x, b.y + b.d, z(r.tox)], [b.x, b.y + b.d, zi], [b.x + b.w, b.y + b.d, zi], [b.x + b.w, b.y, zi]], "glass", 0.35) + (s.t0 > 0.004 ? h.level(b, z(r.tox - s.t0), "old") : "")],
    ["clock", (s, r, q, t) => { const n = 26, top = z(r.tox), sp = 0.12 + 0.9 * logs(r.rate, -2, 0.6); return D(Array.from({ length: n }, (_, i) => { const f = frac(t * sp * 0.35 + noise(i)), side = i % 2, u = 4 + 54 * noise(i, 2), zz = top + 26 - f * (top + 26 - zi); return zz > top ? [b.x + 6 + 50 * noise(i, 3), b.y + 6 + 50 * noise(i, 4), zz] : side ? [b.x + b.w, b.y + u, zz] : [b.x + u, b.y + b.d, zz]; }), { size: 1.1, tone: "hi" }); }],
    ["still", () => box(-70, -42, 92, 16, 108, 12, "mid", { r: 1.5, bevel: 0.7 }) + D([[-60, -30, 120], [-30, -30, 120], [0, -30, 120]]) + box(2, -42, 50, 50, 106, 14, "mid", { r: 2, bevel: 0.8 }) + L(k.planOutline({ x: 7, y: -37, w: 40, d: 40, r: 1 }, 120, P, 3), { tone: "faint" }) + D(k.corners({ x: 2, y: -42, w: 50, d: 50 }, 3).map(([x, y]) => [x, y, 120])) + h.scale(64, 26, zi, z(2.6), 26)],
    ["state", (s, r, q) => h.slide(64, 26, z(Math.min(r.tox, 2.7)), z(q.tox))],
    ["still", () => h.dial(-60, 40, 20, 14) + h.desk(94, -48, 3)],
    ["state", (s, r, q) => h.needle(-60, 40, 20, 14, logs(r.rate, -1.5, 1), logs(q.rate, -1.5, 1)) + h.knobs(94, -48, slider(oxide.p)(s))]] };
}

function implant() {
  const h = bench({ x: -112, y: -80, w: 230, d: 160, r: 8 }, [[-70, -50, 176], [10, 0, 176]]), { P, L, D, box, cyl } = h;
  const b = { x: -24, y: -28, w: 60, d: 60 }, z0 = 14, z1 = 78, nm = 1200, z = (d) => z1 - (z1 - z0) * clamp(d / nm), c = [6, 2];
  return { layers: [["still", () => h.base() + h.plate(-98, 44) + h.strip(-6, 50)
      + box(-104, -40, 42, 60, 0, 8, "mid", { r: 2 }) + box(-100, -36, 34, 52, 8, 138, "mid", { r: 2, bevel: 1, inner: L([35, 70, 105].map((q) => k.sideSeam({ x: -100, y: -36, w: 34, d: 52, r: 2 }, q, P, 3)).join(""), { tone: "faint" }) }) + L(k.planOutline({ x: -96, y: -32, w: 26, d: 44, r: 1 }, 146, P, 3), { tone: "faint" })
      + h.stand(b, z0)],
    ["state", (s, r) => h.block(b, z0, z1, (f) => (r.at(f * nm * 10) > 10 ** s.CB ? 0.08 + 0.85 * logs(r.at(f * nm * 10), s.CB - 0.2, Math.max(s.CB + 1, 21)) : 0)) + (r.deep ? h.level(b, z(r.deep / 10), "joint") : "") + (r.shallow ? h.level(b, z(r.shallow / 10), "joint") : "")],
    ["clock", (s, r, q, t) => { const n = 22, st = []; for (let i = 0; i < n; i++) { const f = frac(t * (0.35 + s.E / 260) + noise(i)); st.push([c[0] - 14 + 28 * noise(i, 1), c[1] - 14 + 28 * noise(i, 5), 112 - f * (112 - z1)]); }
      return D(st, { size: 1.2, tone: "hi" }) + D(Array.from({ length: 60 }, (_, i) => { const g = Math.sqrt(-2 * Math.log(noise(i, 7) + 1e-4)) * Math.cos(6.283 * noise(i, 8)), d = Math.max(0, r.Rp + g * r.dRp) / 10, u = 2 + 56 * noise(i, 9); return i % 2 ? [b.x + b.w, b.y + u, z(d)] : [b.x + u, b.y + b.d, z(d)]; }), { size: 0.9, tone: "hi" }); }],
    ["still", () => box(-92, -10, 82, 24, 146, 8, "mid", { r: 1.5 }) + [0, 1, 2, 3].map((i) => cyl(c[0], c[1], 19, 112 + i * 9, 3.4, "mid", { bevel: 0.4 }) + cyl(c[0], c[1], 9, 115.4 + i * 9, 5.6, "mid", { crease: "none" })).join("") + cyl(c[0], c[1], 23, 148, 9, "mid", { bevel: 0.7 }) + L(k.knurl(c[0], c[1], 23, 148, 157, 70, P)) + cyl(c[0], c[1], 12, 157, 12) + D(k.circleRing(c[0], c[1], 18, 10).map(([x, y]) => [x, y, 157])) + L(k.ring(c[0], c[1], 7, 169, P, 30))
      + h.scale(42, 22, z0, z1, 24)],
    ["state", (s, r, q) => h.slide(42, 22, z((r.deep ?? 0) / 10), z(q.deep / 10))],
    ["still", () => h.dial(-62, 44, 18, 14) + h.desk(90, -44, 3)],
    ["state", (s, r, q) => h.needle(-62, 44, 18, 14, logs(r.peak, 15, 22), logs(q.peak, 15, 22)) + h.knobs(90, -44, slider(implant.p)(s))]] };
}

function anneal() {
  const h = bench({ x: -114, y: -80, w: 232, d: 160, r: 8 }, [[-80, -40, 150], [10, 0, 140]]), { P, L, D, box, cyl, poly } = h;
  const b = { x: -22, y: -28, w: 60, d: 60 }, z0 = 14, z1 = 78, nm = 100, z = (d) => z1 - (z1 - z0) * clamp(d / nm), hot = (T) => span(T, 750, 1150);
  return { layers: [["still", () => h.base() + h.plate(-100, 44) + h.strip(-6, 50) + box(-98, -28, 30, 40, 0, 7, "mid", { r: 2 }) + box(-92, -20, 18, 24, 7, 118, "mid", { r: 2, bevel: 0.8, inner: L([40, 75, 110].map((q) => k.sideSeam({ x: -92, y: -20, w: 18, d: 24, r: 2 }, q, P, 3)).join(""), { tone: "faint" }) }) + h.stand(b, z0)],
    ["state", (s, r) => h.block(b, z0, z1, (f) => (r.at(f * nm) > 10 ** s.CB ? 0.08 + 0.85 * logs(r.at(f * nm), s.CB - 0.2, 22) : 0)) + (r.xjNm && r.xjNm < nm ? h.level(b, z(r.xjNm), "joint") : "")],
    ["clock", (s, r, q, t) => D(Array.from({ length: 40 }, (_, i) => { const f = frac(t * 0.5 + noise(i)); return [b.x + 60 * noise(i, 2), b.y + 60 * noise(i, 3), 112 - f * (112 - z1)]; }), { size: 0.9, tone: "mid" })],
    ["still", () => box(-74, -16, 118, 14, 126, 8, "mid", { r: 1.5, bevel: 0.6 }) + box(b.x - 2, b.y - 2, 64, 64, 112, 6, "mid", { r: 2 })],
    ["state", (s) => { let g = ""; for (let i = 0; i < 6; i++) { const y = b.y + 2 + i * 10.4; g += box(b.x + 2, y, 56, 6, 118, 5, "hi", { r: 2.4 }) + poly(k.ringOf({ x: b.x + 2, y, w: 56, d: 6, r: 2.4 }, 4).map(([x, yy]) => [x, yy, 123]), "heat", 0.9 * hot(s.T)); } return g; }],
    ["still", () => box(b.x - 6, b.y - 6, 6, 72, 118, 12, "mid") + box(b.x + 60, b.y - 6, 6, 72, 118, 12, "mid") + D([-20, 0, 20].map((y) => [b.x + 63, y, 130])) + h.scale(44, 22, z0, z1, 20)],
    ["state", (s, r, q) => h.slide(44, 22, z(r.xjNm ?? 0), z(q.xjNm))],
    ["still", () => h.dial(-60, 38, 22, 19) + cyl(-60, 38, 3, 29, 0.6, "mid") + h.desk(92, -60, 4)],
    ["state", (s, r, q) => h.needle(-60, 38, 22, 19, s.t / 2.5, 1 / 2.5) + h.knobs(92, -60, slider(anneal.p)(s))]] };
}

function rtp() {
  const h = bench({ x: -114, y: -84, w: 234, d: 168, r: 8 }, [[-60, -60, 150], [0, 0, 150]]), { P, L, D, box, cyl, lid, skin, poly } = h;
  const c = [-14, -8], zw = 40, glow = (T) => 0.9 * span(T, 450, 1200), pins = [0.6, 2.7, 4.8], H = 62, X = [56, 78], Y = [40, 18], kw = (v) => logs(v, 1, 5);
  return { layers: [["still", () => h.base() + h.plate(-100, 50) + h.strip(0, 60) + cyl(c[0], c[1], 66, 0, 8, "mid", { bevel: 0.9 }) + cyl(c[0], c[1], 60, 8, 5, "mid", { inner: "" }) + L(k.ring(c[0], c[1], 54, 13, P, 64), { tone: "faint" }) + D(k.circleRing(c[0], c[1], 63, 18).map(([x, y]) => [x, y, 8])) + [15, 30].map((q) => L(k.ring(c[0], c[1], q, 13, P, 50), { tone: "faint" })).join("")
      + h.post(c[0] - 46, c[1] - 46, 13, 112) + h.post(c[0] + 46, c[1] - 46, 13, 112)],
    ["state", (s, r) => { const R = s.D / 6, g = glow(s.T); return h.near(pins.map((a) => [c[0] + R * 0.75 * Math.cos(a), c[1] + R * 0.75 * Math.sin(a)])).map(([x, y]) => cyl(x, y, 1.3, 13, zw - 13, "mid", { crease: "none" })).join("") + cyl(c[0], c[1], R, zw, 3, "hi", { lit: true }) + skin(c[0], c[1], R, zw, zw + 3, "heat", g) + lid(c[0], c[1], R, zw + 3, "heat", g) + L(k.ring(c[0], c[1], R * 0.94, zw + 3, P, 60), { tone: "faint" }); }],
    ["clock", (s, r, q, t) => { const R = s.D / 6, up = 8 + Math.round(26 * logs(r.lossPer, -1.3, 1.6)), dn = r.total > 0 ? Math.round(30 * clamp(r.total / 14000) + 6) : 0, out = [];
      for (let i = 0; i < up; i++) { const a = 6.283 * noise(i, 3), f = frac(t * 0.6 + noise(i)); out.push([c[0] + R * Math.sqrt(noise(i, 1)) * Math.cos(a), c[1] + R * Math.sqrt(noise(i, 1)) * Math.sin(a), zw + 4 + 40 * f, 1 - f]); }
      const pts = out.map(([x, y, z, al]) => [...h.at([x, y, z]), al]); const lamp = Array.from({ length: dn }, (_, i) => { const f = frac(t * 0.8 + noise(i, 6)); return [c[0] - 40 + 80 * noise(i, 4), c[1] - 40 + 80 * noise(i, 5), 104 - f * 40]; });
      return `<g class="warm">${k.dotsSvg(pts, { size: 1.2, tone: "hi" })}</g>` + D(lamp, { size: 0.9, tone: "hi" }); }],
    ["still", () => h.post(c[0] - 46, c[1] + 46, 13, 112) + box(c[0] - 52, c[1] - 52, 104, 104, 108, 6, "mid", { r: 3 })],
    ["state", (s, r) => { let g = ""; for (let i = 0; i < 8; i++) { const y = c[1] - 46 + i * 11.8; g += box(c[0] - 45, y, 90, 7, 114, 6, "hi", { r: 3 }) + poly(k.ringOf({ x: c[0] - 45, y, w: 90, d: 7, r: 3 }, 4).map(([x, yy]) => [x, yy, 120]), "heat", 0.85 * Math.sqrt(clamp(r.total / 16000))); } return g; }],
    ["still", () => box(c[0] - 52, c[1] - 50, 6, 100, 114, 10, "mid") + box(c[0] + 46, c[1] - 50, 6, 100, 114, 10, "mid") + D([-40, -14, 14, 40].map((y) => [c[0] + 49, c[1] + y, 124])) + [0, 1].map((i) => h.column(X[1 - i], Y[1 - i], H) + h.well(X[1 - i], Y[1 - i], H)).join("")],
    ["state", (s, r, q) => h.fill(X[0], Y[0], H, 0, kw(r.hold)) + h.fill(X[1], Y[1], H, 0, kw(r.extra)) + h.mark(X[0], Y[0], H, kw(q.hold)) + h.mark(X[1], Y[1], H, kw(q.extra))],
    ["still", () => h.desk(94, -66, 4)], ["state", (s) => h.knobs(94, -66, slider(rtp.p)(s))]] };
}

function etch() {
  const h = bench({ x: -106, y: -88, w: 222, d: 176, r: 8 }, [[-50, -50, 146], [0, 0, 146]]), { P, L, D, box, cyl, lid } = h;
  const c = [-14, 0], zt = 24, seats = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * Math.PI + Math.PI / 4; return [c[0] + 41 * Math.cos(a), c[1] + 41 * Math.sin(a), i]; });
  const order = [0, 3, 1, 4, 2, 5];
  return { layers: [["still", () => h.base() + h.plate(-94, 58) + h.strip(22, 62) + cyl(c[0], c[1], 40, 0, 10, "mid") + cyl(c[0], c[1], 66, 10, 14, "mid", { bevel: 1, inner: L([14, 20].map((q) => k.sideArc(c[0], c[1], 66, q, P, 60)).join(""), { tone: "faint" }) }) + L(k.ring(c[0], c[1], 63, zt, P, 64), { tone: "faint" }) + cyl(c[0], c[1], 8, zt, 2) + D([[c[0], c[1], zt + 2]])
      + seats.map(([x, y]) => L(k.ring(x, y, 19, zt, P, 44)) + L(k.ring(x, y, 17, zt, P, 44), { tone: "faint" })).join("") + [[-62, -8], [-8, -62]].map(([x, y]) => h.post(c[0] + x, c[1] + y, zt, 122)).join("")],
    ["state", (s, r) => { const film = 8 * clamp(r.left / s.film); return seats.map((q) => [...q]).sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y, i]) => { const on = clamp(s.n - order.indexOf(i)); if (on < 0.02) return ""; const lift = 30 * (1 - on);
      return `<g opacity="${on.toFixed(2)}">` + cyl(x, y, 17, zt + lift, 2.4, "hi") + (film > 0.05 ? cyl(x, y, 15.6, zt + 2.4 + lift, film, "hi", { lit: true }) + h.skin(x, y, 15.6, zt + 2.4 + lift, zt + 2.4 + film + lift, "glass", 0.45) : "") + [5, 10].map((g) => L(k.ring(x, y, g, zt + 2.4 + film + lift, P, 30), { tone: "faint" })).join("") + "</g>"; }).join(""); }],
    ["clock", (s, r, q, t) => { const n = 90, live = 1 / (1 + s.n * r_kA(s)); return D(Array.from({ length: n }, (_, i) => { const a = 6.283 * noise(i, 1), rr = 56 * Math.sqrt(noise(i, 2)), f = frac(t * 0.35 + noise(i, 3)), z = 112 - f * 84; return i / n > live && f > 0.55 ? null : [c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a), z]; }).filter(Boolean), { size: 1.1, tone: "hi" }); }],
    ["still", () => cyl(c[0], c[1], 64, 118, 9, "mid", { bevel: 0.9, inner: L(k.sideArc(c[0], c[1], 64, 122, P, 60), { tone: "faint" }) }) + D(k.circleRing(c[0], c[1], 58, 20).map(([x, y]) => [x, y, 127])) + cyl(c[0], c[1], 30, 127, 6) + L(k.ring(c[0], c[1], 24, 133, P, 50), { tone: "faint" }) + cyl(c[0], c[1], 8, 133, 12) + L(k.knurl(c[0], c[1], 8, 133, 145, 28, P)) + cyl(c[0], c[1], 5, 145, 3)
      + h.dial(84, -62, 30) + h.desk(90, -24, 4)],
    ["state", (s, r, q) => h.needle(84, -62, 30, 15, r.rate / 800, q.rate / 800, true) + h.knobs(90, -24, slider(etch.p)(s))]] };
}
const r_kA = (s) => (s.kA === 0.33 ? 1 / 3 : s.kA);

function evap() {
  const h = bench({ x: -110, y: -86, w: 226, d: 172, r: 8 }, [[0, 0, 168], [-50, -50, 168]]), { P, L, D, box, cyl, lid, skin } = h;
  const c = [-12, 0], zc = 26, top = (r) => zc + 34 + 1.05 * r, ringR = 38, seats = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * Math.PI + 0.2; return [c[0] + ringR * Math.cos(a), c[1] + ringR * Math.sin(a)]; });
  return { layers: [["still", () => h.base() + h.plate(-96, 54) + cyl(c[0], c[1], 72, 0, 7, "mid", { bevel: 1 }) + L(k.ring(c[0], c[1], 68, 7, P, 64)) + L(k.ring(c[0], c[1], 65, 7, P, 64), { tone: "faint" }) + D(k.circleRing(c[0], c[1], 70, 24).map(([x, y]) => [x, y, 7]), { size: 0.4 })
      + [[-52, -14], [-14, -52]].map(([x, y]) => h.post(c[0] + x, c[1] + y, 7, 164)).join("") + box(c[0] - 22, c[1] - 22, 44, 44, 7, 6, "mid", { r: 3 }) + [[-17, 17], [17, -17], [17, 17]].map(([x, y]) => cyl(c[0] + x, c[1] + y, 2, 13, 6)).join("")],
    ["state", (s) => { const R = 3 + s.d * 1.5; return cyl(c[0], c[1], R + 3, 13, zc - 13, "mid", { inner: L(k.sideArc(c[0], c[1], R + 3, 19, P, 30), { tone: "faint" }) }) + L(k.knurl(c[0], c[1], R + 3, 13, 19, 30, P)) + lid(c[0], c[1], R, zc, "cavity", 1) + lid(c[0], c[1], R, zc, "heat", 0.25 + 0.7 * span(s.T, 950, 1300)) + L(k.ring(c[0], c[1], R, zc, P, 40), { tone: "mid" }); }],
    ["clock", (s, r, q, t) => { const n = 90, al = Math.round(n * (1 - r.share)), z = top(s.r) - 2, A = [], B = [];
      for (let i = 0; i < n; i++) { const f = frac(t * 0.5 + noise(i)), a = 6.283 * noise(i, 1), rr = (ringR + 8) * Math.sqrt(noise(i, 2)); if (i < al) A.push([c[0] + rr * f * Math.cos(a), c[1] + rr * f * Math.sin(a), zc + 1 + f * (z - zc)]); else { const g = 6.283 * noise(i, 4), e = 62 * (1 - f); B.push([c[0] + rr * Math.cos(a) + e * Math.cos(g), c[1] + rr * Math.sin(a) + e * Math.sin(g), z - (1 - f) * 34 * noise(i, 5) - 1]); } }
      return `<g class="water">${D(B, { size: 1.2, tone: "hi" })}</g>` + D(A, { size: 1.2, tone: "hi" }); }],
    ["state", (s) => { const z = top(s.r); return L(k.ring(c[0], c[1], ringR + 13, z, P, 60), { tone: "lo" }) + [[-52, -14], [-14, -52]].map(([x, y]) => cyl(c[0] + x, c[1] + y, 4.6, z - 2, 8)).join("") + cyl(c[0], c[1], ringR + 13, z, 3, "mid", { bevel: 0.6 })
      + h.near(seats).map(([x, y]) => cyl(x, y, 13, z + 3, 2, "hi", { steps: 40 }) + L(k.ring(x, y, 11, z + 5, P, 36), { tone: "faint" }) + D([[x - 12, y, z + 5], [x + 12, y, z + 5]], { size: 0.4 })).join("") + cyl(c[0], c[1], 10, z + 3, 7) + L(k.knurl(c[0], c[1], 10, z + 3, z + 10, 30, P)) + cyl(c[0], c[1], 3, z + 10, 6); }],
    ["still", () => h.dial(80, -60, 34) + h.desk(88, -22, 4) + cyl(70, 60, 10, 0, 5) + cyl(70, 60, 6, 5, 16, "mid", { inner: L([10, 16].map((q) => k.sideArc(70, 60, 6, q, P, 20)).join(""), { tone: "faint" }) }) + cyl(70, 60, 8, 21, 4)],
    ["state", (s, r, q) => h.needle(80, -60, 34, 15, logs(r.rateA, -1, 4), logs(q.rateA, -1, 4), true) + h.knobs(88, -22, slider(evap.p)(s))]] };
}

function cvd() {
  const h = bench({ x: -122, y: -84, w: 246, d: 168, r: 8 }, [[-90, -50, 116], [0, -50, 116]]), { P, L, D, box, cyl, lid, skin, poly } = h;
  const c = [-2, -30], zw = 34, H = 46, cols = [[46, 54], [64, 36], [82, 18]], f = (v) => logs(v, 0, 7.2);
  const vz = [-84, -8];
  return { layers: [["still", () => h.base() + h.plate(-110, 48) + h.strip(-34, 56)
      + box(-114, -34, 56, 52, 0, 8, "mid", { r: 2 }) + box(-110, -30, 48, 44, 8, 66, "mid", { r: 3, bevel: 1, inner: L([24, 50].map((q) => k.sideSeam({ x: -110, y: -30, w: 48, d: 44, r: 3 }, q, P, 3)).join(""), { tone: "faint" }) }) + cyl(vz[0], vz[1], 17, 74, 5, "mid", { bevel: 0.5 }) + cyl(vz[0], vz[1], 13, 79, 9, "mid") + L(k.knurl(vz[0], vz[1], 13, 79, 88, 44, P)) + D(k.circleRing(vz[0], vz[1], 15, 8).map(([x, y]) => [x, y, 79]))
      + cyl(c[0], c[1], 46, 0, 7, "mid", { bevel: 0.8 }) + D(k.circleRing(c[0], c[1], 43, 16).map(([x, y]) => [x, y, 7])) + cyl(c[0], c[1], 16, 7, 15, "mid", { inner: L(k.sideArc(c[0], c[1], 16, 14, P, 30), { tone: "faint" }) })],
    ["state", (s, r, q) => { const g = 0.9 * span(s.T, 450, 1000), film = 0.6 + 11 * f(r.rate), z = zw + 2; return `<path class="iso-line" data-tone="lit" data-free="" style="stroke-width:1.1" d="${(() => { const a = (-135 + 270 * span(s.supply, 3, 7)) * Math.PI / 180; return k.lineOnTop([vz[0], vz[1]], [vz[0] + 12 * Math.sin(a), vz[1] - 12 * Math.cos(a)], 88, P); })()}"/>`
      + cyl(c[0], c[1], 38, 22, 10, "mid", { bevel: 0.6 }) + skin(c[0], c[1], 38, 22, 32, "heat", g) + lid(c[0], c[1], 38, 32, "heat", g) + cyl(c[0], c[1], 32, 32, 3, "hi") + cyl(c[0], c[1], 30, 35, film, "hi", { lit: true }) + skin(c[0], c[1], 30, 35, 35 + film, "glass", 0.45) + L([10, 20].map((v) => k.ring(c[0], c[1], v, 35 + film, P, 40)).join(""), { tone: "faint" }); }],
    ["clock", (s, r, q, t) => { const n = 12 + Math.round(48 * span(s.supply, 3, 7)), used = clamp(r.rate / 10 ** s.supply), top = 36 + 11 * f(r.rate); return D(Array.from({ length: n }, (_, i) => { const u = frac(t * 0.3 + noise(i)), y = -26 + 36 * noise(i, 2), x = -58 + 110 * u, stick = noise(i, 4) < used, z = 56 + 9 * noise(i, 3), xs = c[0] - 20 + 40 * noise(i, 5); return stick ? (x < xs ? [x, y, z - (z - top) * Math.pow(span(x, -58, xs), 3)] : null) : [x, y, z]; }).filter(Boolean), { size: 1.2, tone: "hi" }); }],
    ["still", () => box(-62, -28, 8, 40, 46, 22, "mid", { r: 1.5, bevel: 0.5 }) + D([[-58, -24, 68], [-58, 8, 68]]) + [cols[0], cols[1], cols[2]].map(([x, y]) => h.column(x, y, H) + h.well(x, y, H)).join("")],
    ["state", (s, r, q) => h.fill(...cols[0], H, 0, f(r.react)) + h.fill(...cols[1], H, 0, s.supply / 7.2) + h.fill(...cols[2], H, 0, f(r.rate), "level2") + h.mark(...cols[0], H, f(q.react)) + h.mark(...cols[1], H, 7 / 7.2) + h.mark(...cols[2], H, f(q.rate))],
    ["still", () => h.desk(96, -56, 3)], ["state", (s) => h.knobs(96, -56, slider(cvd.p)(s))]] };
}

const makers = { boule, drive, oxide, implant, anneal, rtp, etch, evap, cvd };
export function figure(p) { const f = makers[p.id]; f.p = p; return f(); }
