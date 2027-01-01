// The nine machines, drawn with the Anatomy kit. Geometry only: every size comes from the settings (s) or the model results (o).
// drawFig(id, s, o, t) returns [fixed parts, moving parts, front parts]; t is a phase from 0 to 1 for the few that swing or run.
import * as k from "./kit/iso-kit.mjs";
import { DET } from "./model.mjs";
export const W = 720, H = 400;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const S = (p, st = {}) => k.solidSvg(p, { tone: "mid", ...st }), Ln = (d, tone = "lo", x = {}) => k.lineSvg(d, { tone, ...x }), Dt = (p, size = .5, tone = "mid") => k.dotsSvg(p, { size, tone });
const pathOf = (p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

// A small drawing set bound to one camera.
function bench(plan, pts, azimuth = 62) {
  const FOOT = 5, TH = 9, P = k.fitProjection([...k.boxCorners(plan, -TH - FOOT, 0), ...pts], W, H, { pad: 14, azimuth });
  const at = (p) => k.iso(p, P), box = (x, y, z, w, d, h, st = {}, r = 1.2) => S(k.slabOf({ x, y, w, d, r: Math.min(r, w / 2 - .01, d / 2 - .01) }, z, h, P, 3, st.bevel ?? .5), st);
  const rod = (x, y, z, r, h, st = {}) => S(k.cylinder(x, y, r, z, h, P, r > 14 ? 56 : 24, st.bevel ?? 0), st);
  const seen = (pts) => pathOf(pts.map(at));
  const face = (p, shade, st = {}) => `<path class="${st.cls || "iso-shade"}" data-shade="${shade}" d="${seen(p)}"/>${st.line === 0 ? "" : `<path class="iso-line" data-tone="${st.tone || "mid"}" d="${seen(p)}"/>`}`;
  const top = (p, st = {}) => face(p, 3, { cls: "iso-top", ...st });
  const order = (a) => [...a].sort((p, q) => k.depthOf([p[0], p[1], 0], P) - k.depthOf([q[0], q[1], 0], P));
  const knob = (x, y, z, r = 5, h = 5) => rod(x, y, z, r, h) + Ln(k.knurl(x, y, r, z, z + h, 26, P)) + Ln(k.lineOnTop([x, y], [x + r, y], z + h, P), "hi") + Dt([at([x, y, z + h])], .9, "hi");
  const screws = (list, z) => Ln(list.map(([x, y]) => k.ring(x, y, 1.7, z, P, 14)).join("")) + Dt(list.map(([x, y]) => at([x, y, z])), .6);
  const strip = (x, y, w, z = 0) => { const t = k.topTicks(x + 3, x + w - 3, 4, 5, y + .4, z + .8, [2, 3.8], P); return box(x, y, z, w, 7, .8, { tone: "lo", crease: "none", bevel: 0 }) + Ln(t.minor) + Ln(t.major, "mid"); };
  const plate = (x, y, z = 0, w = 30, d = 14) => box(x, y, z, w, d, .8, { bevel: 0 }) + [[3, w - 7], [6, w - 11], [9, w - 15]].map(([q, l]) => Ln(k.lineOnTop([x + 4, y + q + 1], [x + 4 + l, y + q + 1], z + .8, P), "lo", { free: true })).join("");
  const dial = (x, y, z, R, share, st = {}) => { const h = 7, T = z + h, a = (-135 + 270 * clamp(share, 0, 1)) * Math.PI / 180, tk = k.radialTicks(x, y, R - 2.6, 31, 5, T, [1.6, 3.4], P, -Math.PI * .75, Math.PI * 1.5 * 31 / 30);
    return S(k.cylinder(x, y, R, z, h, P, 56, .8), { tone: "hi", crease: "lo" }) + Ln(k.knurl(x, y, R, T - 3, T, 64, P, .3)) + Ln(k.ring(x, y, R - 1.8, T, P, 56)) + Ln(tk.minor) + Ln(tk.major, "mid")
      + `<path class="iso-line needle" data-free d="${k.lineOnTop([x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.sin(a) * (R - 5), y - Math.cos(a) * (R - 5)], T + .2, P)}"/>` + rod(x, y, T, 1.7, 1.2, { bevel: 0 }) + (st.zero ? Ln(k.lineOnTop([x, y - R + 2], [x, y - R + 6], T, P), "hi") : ""); };
  const stand = (x, y, h, r = 2.6) => rod(x, y, 0, r + 3, 3.5) + rod(x, y, 3.5, r, h - 3.5, { crease: "none" }) + Ln(k.sideArc(x, y, r, h * .4, P, 12), "faint") + rod(x, y, h, r + .8, 2);
  const lead = (pts, st = {}) => `<path class="iso-line cable" d="M${pts.map((p) => at(p).map((v) => v.toFixed(1)).join(" ")).join("L")}"/>` + pts.filter((_, i) => i === 0 || i === pts.length - 1).map((p) => { const q = at(p); return `<circle class="iso-wire-end" cx="${q[0]}" cy="${q[1]}" r="1.8"/>`; }).join("");
  const base = (o = {}) => { const c = k.corners(plan, 14), g = k.insetPlan(plan, 4); return `<path class="iso-halo" d="${k.haloOf(plan, -TH - FOOT, TH, P)}"/>` + order(c).map(([x, y]) => S(k.cylinder(x, y, 7, -TH - FOOT, 1.6, P, 24), { tone: "lo" }) + S(k.cylinder(x, y, 5.4, -TH - FOOT + 1.6, FOOT - 1.6, P, 24))).join("")
      + S(k.slabOf(plan, -TH, TH, P, 8, 1.4), { inner: Ln(k.sideSeam(plan, -TH / 2, P, 8), "faint") }) + Ln(k.planOutline(g, 0, P)) + screws(k.corners(plan, 9), 0); };
  // A flat strip that can curve: X(i), Z(i) along its length, layers from bottom to top.
  const ribbon = (n, X, Z, y0, y1, layers) => { const up = Array.from({ length: n + 1 }, (_, i) => i), dn = [...up].reverse(); let out = "";
    for (const l of layers) out += face([...up.map((i) => [X(i), y1, Z(i) + l.a]), ...dn.map((i) => [X(i), y1, Z(i) + l.b])], 2, l) + face([[X(n), y0, Z(n) + l.a], [X(n), y1, Z(n) + l.a], [X(n), y1, Z(n) + l.b], [X(n), y0, Z(n) + l.b]], 1, l);
    const l = layers[layers.length - 1]; return out + face([...up.map((i) => [X(i), y0, Z(i) + l.b]), ...dn.map((i) => [X(i), y1, Z(i) + l.b])], 3, { ...l, cls: l.cls || "iso-top" }); };
  return { P, at, box, rod, face, top, order, knob, screws, strip, plate, dial, stand, lead, base, ribbon, plan };
}

const F = {};
// 1 Etch pit: a cut-open wafer in a hot cradle, with a depth gauge resting on the pit floor.
{ const B = bench({ x: -128, y: -80, w: 256, d: 160, r: 8 }, [[0, 0, 158]]), u = .24, z0 = 12, zt = z0 + 380 * u, X = 95, Y = 44, { P } = B;
  const fixed = B.base() + B.strip(-100, 64, 150) + B.plate(62, 60) + B.box(-86, -36, 0, 172, 72, 7, {}) + Ln(k.planOutline({ x: -80, y: -30, w: 160, d: 60, r: 3 }, 7, P), "faint") + B.stand(0, -62, 142)
    + B.box(-108, -50, 0, 13, 100, 46) + B.screws([[-101.5, -40], [-101.5, 40]], 46) + B.box(-108, -12, 46, 13, 24, 5) + B.knob(-101.5, 0, 51, 4.6, 5);
  F.pit = { labels: [["tl", "etchant"], ["tr", "depth"], ["bl", "w"], ["br", "floor"]], B, draw(s, o) {
    const a = s.w / 2 * u, b = o.top / 2 * u, c = o.floor / 2 * u, zf = zt - o.depth * u, m = 2.4;
    const y0 = -Y + 8, y1 = y0 + (b - c), gy = 30, scale = []; for (let d = 0; d <= 360; d += 20) scale.push([d % 100 ? "lo" : "mid", k.segment([X, Y, zt - d * u], [X - (d % 100 ? 2.4 : 4.4), Y, zt - d * u], P)]);
    const mid = B.top([[-X, -Y, zt], [X, -Y, zt], [X, Y, zt], [-X, Y, zt]], { tone: "hi" }) + B.box(-X, -Y, zt, 2 * X, 8, m, { bevel: 0, className: "f-mask" }, .4) + B.box(-X, y0, zt, X - a, Y - y0, m, { bevel: 0, className: "f-mask" }, .4)
      + B.face([[-b, y0, zt], [b, y0, zt], [c, y1, zf], [-c, y1, zf]], 2, { tone: "mid" }) + B.face([[-b, y0, zt], [-c, y1, zf], [-c, Y, zf], [-b, Y, zt]], 1, { cls: "f-cut", tone: "hi" }) + B.face([[b, y0, zt], [c, y1, zf], [c, Y, zf], [b, Y, zt]], 0, { cls: "f-cut", tone: "hi" }) + (c > .3 ? B.top([[-c, y1, zf], [c, y1, zf], [c, Y, zf], [-c, Y, zf]], { cls: "f-floor", tone: "hi" }) : "")
      + B.rod(0, gy, zf, 2.4, 1.8, { tone: "hi" }) + B.rod(0, gy, zf + 1.8, 1.4, zt + 6 - zf - 1.8, { tone: "hi", crease: "none" })
      + B.face([[-X, Y, z0], [X, Y, z0], [X, Y, zt], [b, Y, zt], [c, Y, zf], [-c, Y, zf], [-b, Y, zt], [-X, Y, zt]], 2, { tone: "hi" }) + scale.map(([q, d]) => Ln(d, q)).join("") + B.face([[X, -Y, z0], [X, Y, z0], [X, Y, zt], [X, -Y, zt]], 1, { tone: "hi" }) + B.box(a, y0, zt, X - a, Y - y0, m, { bevel: 0, className: "f-mask" }, .4);
    const front = B.box(95, -50, 0, 13, 100, 46) + B.screws([[101.5, -40], [101.5, 40]], 46) + B.box(95, -12, 46, 13, 24, 5) + B.knob(101.5, 0, 51, 4.6, 5) + B.rod(0, gy, zt + 6, 1.4, 132 - zt - 6, { tone: "hi", crease: "none" }) + B.rod(0, gy, 124, 3, 8) + B.box(-3, -62, 135, 6, 62 + gy - 14, 4) + B.dial(0, gy, 132, 17, o.depth / 380);
    this.on = { w: [-a, Y, zt + m], depth: [0, gy, 139], etchant: [-(b + c) / 2, y1 * .5 + Y * .5, (zt + zf) / 2], floor: [c * .5, Y, zf] }; return [fixed, mid, front]; } }; }

// 2 Membrane: an uneven wafer cut through two pressure sensors, each with its own signal dial.
{ const B = bench({ x: -128, y: -74, w: 256, d: 166, r: 8 }, [[-100, -40, 96]]), X = 114, Y = 36, q = 24, { P } = B, C = [-56, 56], z0 = q;
  const fixed = B.base() + B.strip(-60, 78, 120) + B.box(-118, -44, 0, 14, 88, q) + B.box(104, -44, 0, 14, 88, q) + B.box(-9, -44, 0, 18, 88, q) + C.map((c) => B.rod(c, 0, 0, 9, 5) + B.rod(c, 0, 5, 5, 8) + Ln(k.ring(c, 0, 3, 13, P, 20), "faint")).join("");
  F.membrane = { labels: [["tl", "dH"], ["tr", "method"], ["bl", "thin"], ["br", "thick"]], B, draw(s, o) {
    const e = .8, D = 40 * s.H / 380, un = s.dH * 1.0, stop = s.method === "stop", loc = [stop ? s.d : s.d - s.dH, stop ? s.d : s.d + s.dH].map((v) => Math.max(0, v) * e);
    const zs = (x) => z0 + s.d * e + D + un * e * x / 56, fl = (i) => z0 + loc[i], half = 11, wall = (i) => (zs(C[i]) - fl(i)) / 1.414, L = (i) => C[i] - half - wall(i), R = (i) => C[i] + half + wall(i), i2 = [0, 1];
    const poly = [[-X, Y, z0], [X, Y, z0], [X, Y, zs(X)], ...[1, 0].flatMap((i) => [[R(i), Y, zs(R(i))], [C[i] + half, Y, fl(i)], [C[i] - half, Y, fl(i)], [L(i), Y, zs(L(i))]]), [-X, Y, zs(-X)]];
    const mid = B.top([[-X, -Y, zs(-X)], [X, -Y, zs(X)], [X, Y, zs(X)], [-X, Y, zs(-X)]], { tone: "hi" }) + i2.map((i) => { const y0 = -Y + 4, y1 = y0 + wall(i), a = C[i] - half, b = C[i] + half, A = [L(i), zs(L(i))], Z = [R(i), zs(R(i))]; return B.face([[A[0], y0, A[1]], [Z[0], y0, Z[1]], [b, y1, fl(i)], [a, y1, fl(i)]], 2) + B.face([[A[0], y0, A[1]], [a, y1, fl(i)], [a, Y, fl(i)], [A[0], Y, A[1]]], 1, { cls: "f-cut" }) + B.face([[Z[0], y0, Z[1]], [b, y1, fl(i)], [b, Y, fl(i)], [Z[0], Y, Z[1]]], 0, { cls: "f-cut" }) + B.top([[a, y1, fl(i)], [b, y1, fl(i)], [b, Y, fl(i)], [a, Y, fl(i)]], { cls: loc[i] > 0 ? "f-floor" : "f-hole", tone: "hi" }); }).join("")
      + B.face(poly, 2, { tone: "hi" }) + (stop ? B.face([[-X, Y, z0], [X, Y, z0], [X, Y, z0 + s.d * e], [-X, Y, z0 + s.d * e]], 0, { cls: "f-accent" }) : i2.map((i) => loc[i] > 0 ? B.face([[C[i] - half, Y, z0], [C[i] + half, Y, z0], [C[i] + half, Y, fl(i)], [C[i] - half, Y, fl(i)]], 0, { cls: "f-accent" }) : "").join("")) + B.face([[X, -Y, z0], [X, Y, z0], [X, Y, zs(X)], [X, -Y, zs(X)]], 1, { tone: "hi" }) + (stop ? B.face([[X, -Y, z0], [X, Y, z0], [X, Y, z0 + s.d * e], [X, -Y, z0 + s.d * e]], 0, { cls: "f-accent" }) : "");
    const sh = [o.thin, o.thick].map((t) => t <= 0 ? 1 : (Math.log10((20 / t) ** 2) + 1.2) / 2.8);
    const front = C.map((c, i) => B.box(c - 5, Y + 2, 0, 10, 10, 4) + B.lead([[c, Y + 6, 4], [c, 52, 5]]) + B.dial(c, 61, 0, 15, sh[i])).join("") + B.knob(0, 60, 0, 6, 6) + B.knob(-106, 60, 0, 5, 5) + B.knob(106, 60, 0, 5, 5);
    this.on = { dH: [-X + 2, -Y + 2, zs(-X)], method: stop ? [X, -Y + 12, z0 + s.d * e / 2] : [106, 60, 5], thin: [C[0] - 6, Y, z0 + loc[0] / 2], thick: [C[1] + 6, Y, z0 + loc[1] / 2] }; return [fixed, mid, front]; } }; }

// 3 Porous silicon: one wafer at three stages, each on its own scale.
{ const B = bench({ x: -132, y: -66, w: 264, d: 150, r: 8 }, [[-84, 0, 104], [84, 0, 104]]), C = [-84, 0, 84], { P } = B, zb = 14;
  const fixed = B.base() + B.strip(-120, 70, 150) + B.plate(66, 66, 0, 40, 14) + C.map((c) => B.box(c - 34, -44, 0, 68, 70, zb, { bevel: .9 }, 4) + B.screws(k.corners({ x: c - 34, y: -44, w: 68, d: 70, r: 4 }, 6), zb) + B.rod(c, -9, zb, 8, 2.5) + B.dial(c, 45, 0, 15, 0).replace(/<path class="iso-line needle"[^>]*>/, "")).join("");
  F.porous = { labels: [["tl", "P"], ["tr", "layer"], ["bl", "a"], ["br", "b"]], B, draw(s, o) {
    const h = 4 * Math.sqrt(o.layer), loss = [0, s.a, s.a + s.b], half = 27, Y0 = -36, Y1 = 18, rr = 1.9 * Math.sqrt(o.P / 100), dep = C.map((_, i) => 7 + 9 * loss[i] / 400);
    const mid = C.map((c, i) => { const z = zb + dep[i], y0 = Y0, d = Y1 - Y0; let g = B.rod(c, -9, zb + 2.5, 4, dep[i] - 2.5, { crease: "none" }) + S(k.cylinder(c, -9, 32, z, 2, P, 56, .4)) + B.box(c - half, y0, z + 2, 2 * half, d, 16, { tone: "hi" });
      if (i < 2) { g += B.box(c - half, y0, z + 18, 2 * half, d, h, { tone: "hi", bevel: 0, className: i ? "f-film" : "" }, .6);
        if (i) { const top = [], fr = [], sd = [], zt = z + 18 + h; for (let x = -22; x <= 22; x += 5.5) { for (let y = Y0 + 5; y < Y1 - 2; y += 5.5) top.push(k.ring(c + x, y, rr, zt, P, 12)); for (let v = 2.6; v < h - 1.6; v += 4.6) fr.push(pathOf(Array.from({ length: 10 }, (_, j) => B.at([c + x + rr * Math.cos(j * .628), Y1, z + 18 + v + rr * Math.sin(j * .628)])))); }
          for (let y = Y0 + 5; y < Y1 - 2; y += 5.5) for (let v = 2.6; v < h - 1.6; v += 4.6) sd.push(pathOf(Array.from({ length: 10 }, (_, j) => B.at([c + half, y + rr * Math.cos(j * .628), z + 18 + v + rr * Math.sin(j * .628)])))); g += `<path class="f-pore" d="${top.join("")}${fr.join("")}${sd.join("")}"/>`; } }
      else g += Ln(k.planOutline({ x: c - half + 3, y: y0 + 3, w: 2 * half - 6, d: d - 6, r: 1 }, z + 18, P), "faint");
      const needle = B.dial(c, 45, 0, 15, loss[i] / 400).match(/<path class="iso-line needle"[^>]*>/)[0]; return g + needle + B.rod(c, 45, 7, 1.7, 1.2); }).join("");
    const z1 = zb + dep[1], z2 = zb + dep[2]; this.on = { a: [C[1], 45, 8], b: [C[2], 45, 8], P: [C[1] - 16, Y0 + 8, z1 + 18 + h], layer: [C[1] + half, Y0 + 14, z1 + 18 + h * .5] }; return [fixed, mid, ""]; } }; }

// 4 Bending strip: two bonded layers in a clamp, over a warm plate, with a height scale at the tip.
{ const B = bench({ x: -132, y: -62, w: 264, d: 124, r: 8 }, [[-100, -30, 104], [100, -30, 112]]), { P } = B, x0 = -78, zc = 62;
  const fixed = B.base() + B.strip(-70, 46, 180) + B.box(-122, -30, 0, 44, 60, 40, { bevel: 1 }, 3) + B.box(-119, -27, 40, 41, 54, 22, {}, 2) + Ln(k.planOutline({ x: -30, y: -30, w: 130, d: 60, r: 4 }, 0, P)) + B.box(-28, -28, 0, 126, 56, 6, { bevel: .8 }, 3) + [0, 1, 2, 3, 4].map((i) => Ln(k.planOutline({ x: -20 + i * 23, y: -22, w: 17, d: 44, r: 3 }, 6, P), "faint")).join("") + B.lead([[98, 10, 3], [112, 10, 1], [112, 40, 1]]) + B.knob(112, 40, 0, 6, 6);
  F.bend = { labels: [["tl", "t1"], ["tr", "z"], ["bl", "t2"], ["br", "dT"]], B, draw(s, o) {
    const L = s.l * .82, a = s.t2 * .018, b = s.t1 * .018, dz = 46 * (1 - Math.exp(-o.z / 220)), n = 24, X = (i) => x0 + L * i / n, Z = (i) => zc - dz * (i / n) ** 2, yy = 13, tip = Z(n) + a;
    const gx = X(n), gy = -30, stand = B.rod(gx, gy, 0, 6, 3) + B.box(gx - 3, gy - 3, 3, 6, 6, 97) + (() => { const m = []; for (let z = 10; z <= 98; z += 4) m.push(k.segment([gx - 3, gy + 3, z], [gx + (z % 20 === 10 ? .4 : -1.4), gy + 3, z], P)); return Ln(m.join(""), "mid"); })() + Ln(k.segment([gx - 3, gy + 3, zc + a], [gx + .4, gy + 3, zc + a], P), "hi");
    const glow = `<path class="f-hot" style="opacity:${(.12 + .7 * s.dT / 10).toFixed(2)}" d="${k.planOutline({ x: -24, y: -24, w: 118, d: 48, r: 3 }, 6.1, P)}"/>`;
    const mid = glow + stand + B.box(x0 - 34, -yy, zc, 34, 2 * yy, a, { tone: "hi", bevel: 0 }, .2) + B.box(x0 - 34, -yy, zc + a, 34, 2 * yy, b, { tone: "hi", bevel: 0, className: "f-film" }, .2) + B.ribbon(n, X, Z, -yy, yy, [{ a: 0, b: a, tone: "hi" }, { a, b: a + b, cls: "f-film", tone: "hi" }]) + B.box(gx - 1.6, -yy, tip + b, 3.2, 2 * yy, 2, { lit: true, bevel: 0 }) + B.box(gx - 1, gy + 3, tip + b, 2, 16, 1.6, { lit: true, bevel: 0 });
    const zt = zc + a + b, front = B.box(-119, -27, zt, 41, 54, 12, { bevel: .8 }, 2) + [-16, 16].map((y) => B.rod(-98, y, zt + 12, 5, 4) + Ln(k.knurl(-98, y, 5, zt + 12, zt + 16, 22, P)) + Ln(k.lineOnTop([-101, y], [-95, y], zt + 16, P), "hi", { free: true })).join("") + B.screws([[-112, 0], [-85, 0]], zt + 12);
    const mi = Math.round(n * .55), q = Math.round(n * .35); this.on = { t1: [X(q), -yy + 4, Z(q) + a + b], t2: [X(mi), yy, Z(mi) + a / 2], z: [gx, gy + 8, tip + b + 1], dT: [70, 24, 6] }; return [fixed, mid, front]; } }; }

// 5 Heat leak: the detector's head hung on two folded legs inside a chip package.
{ const B = bench({ x: -132, y: -74, w: 264, d: 148, r: 8 }, [[60, 0, 124]]), { P } = B, zh = 26, u = .8, x0 = -100, pins = Array.from({ length: 13 }, (_, i) => -96 + 16 * i);
  const wallB = B.box(-118, -56, 0, 236, 6, 15) + B.box(-118, -56, 0, 6, 112, 15), wallF = B.box(-118, 50, 0, 236, 6, 15) + B.box(112, -56, 0, 6, 112, 15);
  const fixed = B.base() + pins.map((x) => B.box(x - 2.5, -66, 0, 5, 10, 2, { bevel: 0 })).join("") + B.box(-112, -50, 0, 224, 100, 3, { bevel: 0 }) + Ln(k.planOutline({ x: -104, y: -43, w: 208, d: 86, r: 3 }, 3, P), "faint") + wallB + [-24, 24].map((y) => B.box(x0 - 9, y - 7, 3, 11, 14, zh - 3) + B.lead([[x0 - 5, y, zh], [-113, y, 15]])).join("");
  F.heat = { labels: [["tl", "P"], ["tr", "dT"], ["bl", "G"], ["br", "tau"]], B, draw(s, o) {
    const L = s.li * u, bx = x0 + L, hx = bx + 101 * u * .72, w = 1.5 * 2.6, th = s.tl * .012, hot = clamp(Math.log10(o.dT * 10 + 1) / 3.4, 0.04, 1), drop = 5 * (1 - Math.exp(-o.z / 4));
    const leg = (y) => B.box(x0 - 1, y - w / 2, zh, L + 2, w, Math.max(1, th), { tone: "hi", bevel: 0, className: "f-leg" }, .4) + B.box(bx, y - 4.5, zh, hx - bx + 2, 9, 5, { tone: "hi", bevel: 0 }, .6) + B.box(bx, y - 4.5, zh + 5, hx - bx + 2, 9, 1.4, { tone: "hi", bevel: 0, className: "f-gold" }, .6) + `<path class="iso-line f-flow" style="opacity:${clamp(o.G / 1.2, .25, 1)}" d="${k.lineOnTop([hx, y], [x0, y], zh + 7, P)}"/>` + Dt([B.at([hx, y, zh + 7]), B.at([x0, y, zh + 7])], 1.1, "hi");
    const air = s.pack === "air" ? Dt(Array.from({ length: 84 }, (_, i) => B.at([-100 + (i % 14) * 15.5 + (i % 3) * 3, -40 + Math.floor(i / 14) * 15 + (i % 5), 4 + (i * 7) % 18])), 1.3, "hi") : "";
    const hz = zh - drop, head = B.box(hx, -31, hz, 60, 62, 6, { tone: "hi", lit: true, bevel: .8 }, 2) + `<path class="f-hot" style="opacity:${hot.toFixed(2)}" d="${k.planOutline({ x: hx + 2, y: -29, w: 56, d: 58, r: 2 }, hz + 6, P)}"/>` + B.top([[hx + 6, -24, hz + 6], [hx + 54, -24, hz + 6], [hx + 54, 24, hz + 6], [hx + 6, 24, hz + 6]], { cls: "f-none", tone: "mid" });
    const lx = hx + 30, rays = [-14, 0, 14].flatMap((x) => [-14, 14].map((y) => Ln(k.segment([lx + x, y, 92], [lx + x, y, hz + 6], P), "red", { flow: true, className: "f-ray" }) + Dt([B.at([lx + x, y, 92]), B.at([lx + x, y, hz + 6])], 1.1, "hi"))).join("");
    const lamp = B.rod(lx, 0, 92, 24, 5, { bevel: .5 }) + B.rod(lx, 0, 97, 17, 14, { bevel: .6 }) + Ln(k.knurl(lx, 0, 17, 97, 111, 40, P)) + B.rod(lx, 0, 111, 8, 7);
    this.on = { P: [lx - 14, 0, 104], dT: [hx + 48, -18, hz + 6], G: [x0 + L * .5, 24, zh + th], tau: [hx + 30, 31, hz + 3] };
    const post = B.box(lx - 4, -70, 0, 8, 8, 106) + B.box(lx - 3, -62, 100, 6, 46, 4) + B.rod(lx, -66, 106, 3, 3);
    return [fixed, post + air + leg(-24) + head + leg(24) + rays + lamp, wallF + pins.map((x) => B.box(x - 2.5, 56, 0, 5, 10, 2, { bevel: 0 })).join("") + B.screws([[-115, 53], [115, 53], [115, -53]], 15)]; } }; }

// 6 Ringing beam: laser, clamped beam with gold and mercury, split light cell, and a centre-zero dial.
{ const B = bench({ x: -132, y: -70, w: 264, d: 140, r: 8 }, [[0, -40, 116]]), { P } = B, x0 = -76, zc = 54;
  const drops = Array.from({ length: 50 }, (_, i) => [(i * .7549 + .3) % 1, (i * .5698 + .6) % 1]);
  const fixed = B.base() + B.strip(-60, 56, 110) + B.box(-122, -30, 0, 46, 60, 34, { bevel: 1 }, 3) + B.box(-119, -27, 34, 43, 54, zc - 34, {}, 2) + B.stand(-20, -56, 100) + B.box(-27, -63, 86, 14, 14, 10) + B.box(-22, -50, 88, 5, 26, 5) + B.box(92, -52, 0, 26, 30, 5) + B.box(101, -41, 5, 8, 8, 60) + B.box(66, 22, 0, 52, 34, 3);
  F.beam = { live: 1, labels: [["tl", "dk"], ["tr", "dm"], ["bl", "f1"], ["br", "shift"]], B, draw(s, o, t = 0) {
    const L = s.l * .56, h = Math.max(1.6, s.t * 5), n = 22, amp = 5 * Math.sin(t * 2 * Math.PI), X = (i) => x0 + L * i / n, Z = (i) => zc + amp * ((i / n) ** 2) * (3 - i / n) / 2, y = 11, tip = Z(n) + h, ex = X(n), cover = s.dk > 0 ? 0 : .72, i0 = Math.round(n * cover);
    const strip = [B.box(x0 - 34, -y, zc, 34, 2 * y, h, { tone: "hi", bevel: 0 }, .2), B.ribbon(n, X, Z, -y, y, [{ a: 0, b: h, tone: "hi" }]), (() => { const m = n - i0; return B.ribbon(m, (i) => X(i + i0), (i) => Z(i + i0) + h, -y, y, [{ a: 0, b: 1.4, cls: "f-film", tone: "hi" }]); })()].join("");
    const nd = Math.round(s.dm), hg = drops.slice(0, nd).map(([a, b]) => B.at([ex - 3 - a * L * .22, -y + 3 + b * (2 * y - 6), tip + 1.8])), hs = s.dk > 0 ? drops.slice(0, Math.round(8 + s.dk * 12)).map(([a, b]) => B.at([x0 + 5 + a * L * .6, -y + 3 + b * (2 * y - 6), Z(Math.round(n * (.05 + a * .6))) + h + 1.8])) : [];
    const spot = [ex - L * .1, 0, tip + 1.6], las = [-19.5, -26, 90.5], cell = [101, -37, 72 + amp * 2.2];
    const optics = B.rod(-19.5, -26, 82, 4.5, 14) + Ln(k.knurl(-19.5, -26, 4.5, 90, 95, 18, P)) + B.box(96, -44, 60, 6, 16, 14, { tone: "hi" }) + B.box(96, -44, 74, 6, 16, 14, { tone: "hi" });
    const beamL = `<path class="iso-line f-beam" data-free d="${k.segment(las.map((v, i) => i === 2 ? 82 : v), spot, P)}${k.segment(spot, [102, -36, cell[2]], P)}"/>`;
    const mid = optics + strip + `<g class="f-hg">${[...hg, ...hs].map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="2.1"/>`).join("")}</g>` + beamL;
    const front = B.box(-119, -27, zc + h, 43, 54, 11, { bevel: .8 }, 2) + [-16, 16].map((q) => B.rod(-98, q, zc + h + 11, 5, 4) + Ln(k.knurl(-98, q, 5, zc + h + 11, zc + h + 15, 22, P))).join("") + B.dial(92, 39, 3, 16, .5 + .5 * Math.tanh(o.shift / 300), { zero: 1 }) + B.knob(20, 38, 0, 7, 7) + B.knob(42, 38, 0, 5, 6);
    this.on = { dk: [X(6), 0, Z(6) + h], dm: [ex - 6, 0, tip + 2], f1: [X(12), y, Z(12) + h / 2], shift: [92, 39, 11] }; return [fixed, mid, front]; } }; }

// 7 Quartz balance: a slab of quartz shearing between two clips, with a film on top.
{ const B = bench({ x: -132, y: -66, w: 264, d: 132, r: 8 }, [[-20, 0, 108]]), { P } = B, z0 = 20, X0 = -62, X1 = 30, Y = 34;
  const fixed = B.base() + B.strip(-110, 50, 130) + B.box(-86, -44, 0, 142, 86, 5, { bevel: .8 }, 4) + B.screws([[-79, -37], [49, -37], [-79, 35], [49, 35]], 5) + B.box(-16 - 20, -14, 5, 40, 28, z0 - 5) + B.box(-80, -10, 5, 10, 20, 30) + B.box(74, -50, 0, 48, 50, 34, { bevel: 1 }, 3) + Ln(k.planOutline({ x: 80, y: -44, w: 36, d: 38, r: 2 }, 34, P), "faint") + B.knob(90, -34, 34, 5, 5) + B.knob(107, -34, 34, 5, 5) + B.lead([[56, -20, 5], [66, -20, 2], [74, -20, 8]]);
  F.quartz = { live: 1, labels: [["tl", "h"], ["tr", "tq"], ["bl", "phase"], ["br", "full"]], B, draw(s, o, t = 0) {
    const hq = o.tq * .19, hf = 1 + s.h * 1.3, ph = Math.min(o.phase, 96) / 100 * Math.PI / 2, A = 6 * Math.sin(t * 2 * Math.PI), n = 12, uq = (z) => -A * Math.cos(Math.PI * z / hq), cp = Math.cos(ph), grow = Math.min(3, 1 / cp), uf = (z) => A * (1 + (grow - 1) * (cp > .99999 ? 0 : (Math.cos(ph * (1 - z / hf)) - cp) / (1 - cp)));
    const block = (za, h, u, st) => { const up = Array.from({ length: n + 1 }, (_, i) => h * i / n), dn = [...up].reverse(), g = [.25, .5, .75].map((f) => { const x = X0 + (X1 - X0) * f; return `M${up.map((z) => B.at([x + u(z), Y, za + z]).map((v) => v.toFixed(1)).join(" ")).join("L")}`; }).join("");
      return B.face([...up.map((z) => [X0 + u(z), Y, za + z]), ...dn.map((z) => [X1 + u(z), Y, za + z])], 2, st) + Ln(g, "faint") + B.face([...up.map((z) => [X1 + u(z), Y, za + z]), ...dn.map((z) => [X1 + u(z), -Y, za + z])], 1, st) + B.top([[X0 + u(h), -Y, za + h], [X1 + u(h), -Y, za + h], [X1 + u(h), Y, za + h], [X0 + u(h), Y, za + h]], { ...st, cls: st.cls || "iso-top" }); };
    const zt = z0 + hq, mid = block(z0, hq, uq, { tone: "hi" }) + block(zt, 1.4, () => A, { cls: "f-gold", tone: "mid" }) + block(zt + 1.4, hf, uf, { cls: "f-film", tone: "hi" });
    const top = zt + 1.4 + hf, c = (X0 + X1) / 2, sh = (o.full ?? 0) / 1200;
    const front = B.box(62, -8, 0, 8, 16, zt - 6, {}) + B.box(X1 + 12, -5, zt - 6, 70 - X1 - 12, 10, 3) + B.lead([[X1 + 13, 0, zt - 3], [X1 + A, 6, zt + .7]]) + (o.full === null ? B.dial(98, 34, 0, 18, 0).replace(/<path class="iso-line needle"[^>]*>/, "") : B.dial(98, 34, 0, 18, sh)) + B.lead([[98, 0, 6], [98, 15, 5]]);
    this.on = { h: [X0 + 22 + uf(hf), -Y + 20, top], phase: [c - 24 + uf(hf * .6), Y, zt + 1.4 + hf * .6], tq: [X1 + uq(hq * .45), -Y + 22, z0 + hq * .45], full: [98, 34, 8] }; return [fixed, mid, front]; } }; }

// 8 Hall plate: a thin square plate over a magnet pole, a battery behind and a voltmeter at the side contacts.
{ const B = bench({ x: -132, y: -76, w: 264, d: 156, r: 8 }, [[-19, -76, 116], [-14, -30, 112]]), { P } = B, zp = 34, cx = -14;
  const fixed = B.base() + B.plate(92, -62) + S(k.cylinder(cx, 0, 58, 0, 4, P, 64, .6)) + S(k.cylinder(cx, 0, 50, 4, 16, P, 64, .8)) + Ln(k.sideArc(cx, 0, 50, 9, P, 40), "faint") + Ln([0, 1, 2, 3].map((i) => k.sideArc(cx, 0, 50, 11 + i * 2, P, 40)).join("")) + S(k.cylinder(cx, 0, 40, 20, 4, P, 60, .6));
  F.hall = { live: 1, labels: [["tl", "V"], ["tr", "v"], ["bl", "L"], ["br", "VH"]], B, draw(s, o, t = 0) {
    const w = 26 + 20 * Math.log10(s.L / .5), n = clamp(Math.round(w / 6), 4, 12), rows = 5, bias = .32 * Math.tanh(s.B * o.v / 5000), z = zp + 4, cells = Math.max(1, Math.round(s.V / 1.5));
    const cellsG = B.order(Array.from({ length: cells }, (_, i) => [-112 + (i % 2) * 17, -52 + Math.floor(i / 2) * 17])).map(([x, y]) => B.rod(x, y, 0, 7, 24, { bevel: .5 }) + Ln(k.sideArc(x, y, 7, 6, P, 14) + k.sideArc(x, y, 7, 18, P, 14), "faint") + B.rod(x, y, 24, 2.4, 2.5)).join("");
    const tray = B.box(-122, -62, 0, 38, 78, 1.5, { bevel: 0 }), ins = B.box(cx - 74, -64, 24, 148, 128, 4, { bevel: .6 }, 4) + Ln(k.planOutline({ x: cx - 69, y: -59, w: 138, d: 118, r: 3 }, 28, P), "faint") + B.screws([[cx - 66, -56], [cx + 66, -56], [cx - 66, 56], [cx + 66, 56]], 28);
    const pads = [[cx - 60, -7, 12, 14], [cx + 48, -7, 12, 14], [cx - 7, -56, 14, 10], [cx - 7, 46, 14, 10]].map(([x, y, a, b]) => B.box(x, y, 28, a, b, 3, { className: "f-gold", bevel: 0 })).join("");
    const pl = B.box(cx - w / 2, -w / 2, 28, w, w, zp - 28 + 4, { tone: "hi", lit: true, bevel: .5 }, .8);
    const e = []; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const f = ((i + t * (1 + 0) + r * .37) / n) % 1, q = (r + .5) / rows - .5; e.push(B.at([cx - w / 2 + 2 + f * (w - 4), clamp((q + bias * (.5 - q) * 1.5) * (w - 5), -w / 2 + 2, w / 2 - 2), z])); }
    const wires = B.lead([[cx - 54, 0, 31], [cx - w / 2 + 1, 0, z]]) + B.lead([[cx + 54, 0, 31], [cx + w / 2 - 1, 0, z]]) + B.lead([[cx, -51, 31], [cx, -w / 2 + 1, z]]) + B.lead([[cx, 51, 31], [cx, w / 2 - 1, z]]);
    const drive = B.lead([[cx + 54, 0, 31], [cx + 74, 0, 28], [cx + 76, 70, .5], [-100, 70, .5], [-100, 10, 2]]), feed = B.lead([[cells > 1 ? -95 : -112, -52, 26.5], [cx - 70, -14, 28], [cx - 54, 0, 31]]);
    const field = [[-26, -26], [26, -26], [-26, 26], [26, 26]].map(([x, y]) => Ln(k.segment([cx + x, y, z], [cx + x, y, 104], P), "blue", { flow: true, className: "f-ray" }) + Dt([B.at([cx + x, y, z]), B.at([cx + x, y, 104])], 1.1, "hi")).join(""), tt = B.box(cx - 5, -76, 0, 10, 10, 112) + B.box(cx - 4, -66, 104, 8, 40, 5), pole = S(k.cylinder(cx, 0, 34, 92, 8, P, 56, .6), {}) + S(k.cylinder(cx, 0, 26, 100, 9, P, 48, .6)) + Ln(k.sideArc(cx, 0, 26, 104, P, 30), "faint") + B.screws([[cx - 12, 0], [cx + 12, 0]], 109);
    const front = B.box(82, 14, 0, 44, 44, 3) + B.dial(104, 36, 3, 18, Math.log10(o.VH * 100 + 1) / 4.3) + B.lead([[cx, 51, 31], [cx + 30, 64, 14], [98, 56, 5]]) + B.lead([[cx, -51, 31], [cx + 66, -62, 28], [104, 18, 8]]) + B.knob(104, -20, 0, 7, 7);
    this.on = { V: [-104, -44, 26], L: [cx - w / 2 + 3, w / 2, 32], v: [cx + w * .25, -w * .2, z], VH: [104, 36, 11] }; return [fixed, tt + tray + cellsG + ins + pads + pl + `<g class="f-e">${e.map(([a, b]) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="1.9"/>`).join("")}</g>` + wires + feed + drive + field + pole, front]; } }; }

// 9 Counting pulses: a gate frame over a strip of sensor pulses, and one pulse stretched over a comb of clock ticks.
{ const B = bench({ x: -136, y: -84, w: 272, d: 168, r: 8 }, [[-90, -50, 62]]), { P } = B, G0 = -84, G1 = 74, wheels = (x, y, text) => { const t = text.padStart(8, " "); return B.box(x, y, 0, 88, 24, 18, { bevel: .9 }, 3) + [...t].map((ch, i) => { const X = x + 4 + i * 10.1; return `<path class="f-win" d="${pathOf([[X, y + 24, 3], [X + 9, y + 24, 3], [X + 9, y + 24, 15], [X, y + 24, 15]].map(B.at))}"/>${ch === " " ? "" : k.faceTextSvg(k.sideMatrix([X + 4.5, y + 24, 5.4], 5.4, P, "left"), ch, { size: 10.5, tone: "hi", anchor: "middle" })}`; }).join(""); };
  const fixed = B.base() + B.box(-122, -58, 0, 244, 26, 6, { bevel: .6 }, 2) + B.box(-122, 0, 0, 160, 26, 6, { bevel: .6 }, 2) + B.box(-128, -62, 0, 6, 34, 11) + B.box(122, -62, 0, 6, 34, 11) + B.box(-128, -4, 0, 6, 34, 11) + B.box(38, -4, 0, 6, 34, 11) + B.strip(-100, 66, 90);
  const cap = (n, top) => n <= top ? n : top;
  F.count = { labels: [["tl", "fx"], ["tr", "T0"], ["bl", "f0"], ["br", "pulses"]], B, draw(s, o) {
    const N = cap(Math.max(.4, o.pulses), 44), gap = (G1 - G0) / N, off = .45 * gap, pegs = []; for (let x = G0 + off - gap * Math.ceil((G0 + off + 118) / gap); x <= 118; x += gap) if (x > -118) pegs.push(x);
    const pw = clamp(gap * .4, 1.4, 9), strip = pegs.map((x) => { const on = x >= G0 && x <= G1; return B.box(x - pw / 2, -54, 6, pw, 18, 10, { tone: on ? "hi" : "lo", lit: on, bevel: 0, className: on ? "f-in" : "" }, .4); }).join("");
    const ticks = s.f0 / s.fx, M = Math.round(cap(ticks, 60)), a = -104, b = 22, comb = Array.from({ length: M + 1 }, (_, i) => a + (b - a) * i / M).map((x) => B.box(x - .5, 6, 6, 1, 12, 5, { bevel: 0, tone: "lo", crease: "none" }, .2)).join(""), big = [a, b].map((x) => B.box(x - 4, 3, 6, 8, 20, 16, { lit: true, tone: "hi", bevel: 0 }, 1)).join("");
    const back = B.box(G0 - 3, -66, 0, 3, 5, 34) + B.box(G1, -66, 0, 3, 5, 34) + B.box(G0 - 3, -66, 34, G1 - G0 + 6, 5, 4), fr = B.box(G0 - 3, -29, 0, 3, 5, 34) + B.box(G1, -29, 0, 3, 5, 34) + B.box(G0 - 3, -61, 34, 3, 32, 4) + B.box(G1, -61, 34, 3, 32, 4) + B.box(G0 - 3, -29, 34, G1 - G0 + 6, 5, 4, { tone: "hi" }) + B.knob((G0 + G1) / 2, -26.5, 38, 2.4, 5);
    const whole = (x) => String(Math.floor(x + 1e-9));
    const front = wheels(42, 34, whole(o.pulses)) + wheels(-66, 38, whole(ticks));
    const p0 = pegs.find((x) => x >= G0) ?? 0; this.on = { fx: [p0, -45, 16], T0: [G1 - 30, -26, 38], f0: [a + 30, 18, 9], pulses: [90, 58, 9] }; return [fixed, back + strip + fr + comb + big, front]; } }; }

export const FIGS = F;
export const drawFig = (id, s, o, t = 0) => F[id].draw(s, o, t);
