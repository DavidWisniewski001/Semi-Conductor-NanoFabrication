// The eight machines, drawn with the Anatomy kit. FIGS[id](inputs, outputs) returns SVG markup for one moment.
import * as k from "./kit/iso-kit.mjs";
import T from "./text.en.mjs";
import { trenchDepth as depthAt } from "./model.mjs";
const W = 640, H = 420, AZ = 58, N = T.figs;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const B = { x: -150, y: -70, w: 300, d: 140, r: 9 };

function kit(top) {
  const P = k.fitProjection([...k.boxCorners(B, -17, 0), [B.x + 20, B.y + 10, top], [B.x + B.w - 20, B.y + 10, top]], W, H, { pad: 12, azimuth: AZ });
  const S = k.solidSvg, L = (d, tone = "lo", o) => k.lineSvg(d, { tone, ...o }), at = (p) => k.iso(p, P);
  const box = (x, y, z, w, d, h, o = {}) => h <= 0 || w <= 0 ? "" : S(k.slabOf({ x, y, w, d, r: Math.min(o.r ?? 1.2, w / 2, d / 2) }, z, h, P, 3, o.bevel ?? 0.4), { tone: "mid", ...o });
  const cyl = (x, y, r, z, h, o = {}) => h <= 0 ? "" : S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), { tone: "mid", ...o });
  const dots = (list, o) => k.dotsSvg(list.map(at), { size: 0.6, ...o });
  const seg = (a, b, tone, o) => L(k.segment(a, b, P), tone, o);
  const poly = (pts, cls, closed = true) => `<path class="${cls}" d="${k.pathOf(pts.map(at), closed)}"/>`;
  const wall = (y, pts, cls, closed) => poly(pts.map(([x, z]) => [x, y, z]), cls, closed);
  const text = (x, y, z, t, size = 9, tone = "hi", anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
  const topText = (x, y, z, t, size = 9, tone = "hi", anchor = "middle") => k.faceTextSvg(k.topMatrix([x, y], z, P, "x"), t, { size, tone, anchor });
  const mat = (cls, svg) => `<g class="m-${cls}">${svg}</g>`;
  const knob = (x, y, z, r, h, turn = 0) => cyl(x, y, r + 1.6, z, 1.2) + cyl(x, y, r, z + 1.2, h) + L(k.knurl(x, y, r, z + 1.2, z + 1.2 + h, 30, P)) + seg([x, y, z + 1.2 + h], [x + r * Math.sin(turn), y - r * Math.cos(turn), z + 1.2 + h], "hi") + dots([[x, y, z + 1.2 + h]], { tone: "hi" });
  // Any outline in x and z (listed clockwise as seen from the front), pushed back from y1 to y0. May be concave.
  const prism = (pts, y0, y1, o = {}) => {
    const c = k.cameraOf(P), n = pts.length;
    const f = pts.map((a, i) => {
      const b = pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
      return { a, b, nx, nz, seen: nx * c.cosA * c.cosE + nz * c.sinE > 1e-6, depth: (a[0] + b[0]) / 2 * c.cosA * c.cosE + (a[1] + b[1]) / 2 * c.sinE };
    });
    const shade = (q) => q.nz > 0.95 ? "iso-top" : `iso-shade" data-shade="${q.nz > 0.6 ? 3 : q.nz > 0.2 ? 2 : q.nz > -0.2 ? 1 : 0}`;
    const sharp = (i) => { const p = f[(i + n - 1) % n], q = f[i]; return p.nx * q.nx + p.nz * q.nz < 0.9; };
    let out = "";
    f.map((q, i) => ({ ...q, i })).filter((q) => q.seen).sort((p, q) => p.depth - q.depth).forEach((q) => {
      out += poly([[q.a[0], y0, q.a[1]], [q.b[0], y0, q.b[1]], [q.b[0], y1, q.b[1]], [q.a[0], y1, q.a[1]]], shade(q)) + wall(y0, [q.a, q.b], "iso-edge", false);
      for (const [j, p] of [[q.i, q.a], [(q.i + 1) % n, q.b]]) if (sharp(j)) out += poly([[p[0], y0, p[1]], [p[0], y1, p[1]]], "iso-edge", false);
    });
    return `<g class="iso-solid" data-seamless data-tone="${o.tone ?? "mid"}"${o.lit ? " data-lit" : ""}>${out}${wall(y1, pts, 'iso-shade" data-shade="3')}${wall(y1, pts, "iso-edge")}</g>`;
  };
  const halo = `<path class="iso-halo" d="${k.haloOf(B, -17, 12, P)}"/>`;
  const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  const bench = (() => {
    let s = halo; const c = k.corners(B, 10);
    for (const [x, y] of byDepth(k.corners(B, 20))) s += cyl(x, y, 7, -17, 1.6, { tone: "lo" }) + cyl(x, y, 5.4, -15.4, 3.4);
    s += S(k.slabOf(B, -12, 12, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(B, -8.5, P, 8), "faint") }) + L(k.planOutline(k.insetPlan(B, 4.5), 0, P), "faint");
    return s + L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join("")) + dots(c.map(([x, y]) => [x, y, 0]));
  })();
  // A scale along the front of the bench. f and mark run from 0 to 1.
  const R0 = -122, R1 = 122, RY = 43;
  const rail = ([name, a, b], f, mark) => {
    const t = k.topTicks(R0, R1 + 0.01, (R1 - R0) / 20, 5, RY + 0.4, 2.2, [2.2, 4.2], P), x = lerp(R0, R1, clamp(f, 0, 1)), m = mark == null ? null : lerp(R0, R1, clamp(mark, 0, 1));
    let s = box(R0 - 5, RY, 0, R1 - R0 + 10, 9, 2.2, { r: 1.4 }) + L(t.minor) + L(t.major, "mid") + box(R0 - 9, RY - 1, 0, 3.4, 11, 5, { r: 0.8 }) + dots([[R0 - 7.3, RY + 4, 5]]);
    if (m != null) s += mat("mark", box(m - 1, RY + 5, 2.2, 2, 4, 3, { r: 0.3, bevel: 0 }));
    s += mat("move", box(x - 3.4, RY - 1.4, 2.2, 6.8, 11.8, 3) + box(x - 1.6, RY + 1, 5.2, 3.2, 6.4, 3.6, { r: 0.8 })) + box(R1 + 5.6, RY - 1, 0, 3.4, 11, 5, { r: 0.8 }) + dots([[R1 + 7.3, RY + 4, 5]]);
    return s + topText(R0 - 4, RY + 20, 0, a, 8, "hi", "start") + topText(0, RY + 20, 0, name, 8) + topText(R1 + 4, RY + 20, 0, b, 8, "hi", "end");
  };
  // Panel meter with a round dial on its front face
  const meter = (x, y, z, w, d, h, f, label) => {
    const cx = x + w / 2, cz = z + h / 2 + 3, r = Math.min(w, h) * 0.36, y1 = y + d, ang = (t) => (210 - 240 * t) * Math.PI / 180, on = (a, q) => [cx + q * Math.cos(a), y1, cz + q * Math.sin(a)];
    const ringAt = (q, tone) => L(k.pathOf(Array.from({ length: 40 }, (_, i) => at(on(i * Math.PI / 20, q))), true), tone);
    let s = box(x, y, z, w, d, h, { r: 2, bevel: 0.8 }) + ringAt(r + 2, "mid") + ringAt(r, "hi");
    for (let i = 0; i <= 12; i++) s += seg(on(ang(i / 12), r - (i % 3 ? 2 : 3.6)), on(ang(i / 12), r), i % 3 ? "lo" : "mid");
    s += `<g class="needle">${seg(on(ang(0) + Math.PI, 0), on(ang(clamp(f, 0, 1)), r - 3.6), "lit", { free: true })}</g>` + dots([[cx, y1, cz]], { size: 1.3, tone: "hi" });
    return s + dots([[x + 3, y1, z + h - 3], [x + w - 3, y1, z + h - 3]]) + (label ? text(cx, y1, z + 2.5, label, 7) : "");
  };
  const post = (x, y, z, h, r = 3) => cyl(x, y, r + 2, z, 2) + cyl(x, y, r, z + 2, h - 2) + L(k.sideArc(x, y, r, z + h * 0.5, P, 16), "faint");
  const plate = (x, y, w) => box(x, y, 0, w, 11, 0.9, { r: 1, bevel: 0, tone: "lo" }) + [0.8, 0.6, 0.7].map((f, i) => L(k.lineOnTop([x + 4, y + 3 + i * 2.6], [x + 4 + (w - 8) * f, y + 3 + i * 2.6], 0.9, P), "lo", { free: true })).join("") + dots([[x + w - 2, y + 2, 0.9], [x + w - 2, y + 9, 0.9]]);
  const cable = (pts) => { const s = pts.map(at), d = `M${s[0].map((v) => v.toFixed(1))}C${s.slice(1).map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" ")}`; return `<path class="cable-o" d="${d}"/><path class="cable-i" d="${d}"/>` + dots([pts[0], pts.at(-1)], { size: 1.4, tone: "hi" }); };
  return { P, S, L, at, box, cyl, dots, seg, poly, wall, text, topText, mat, knob, prism, bench, rail, meter, post, plate, cable, byDepth };
}

// 1. The chip stands on posts over the plasma head. Vertical scale 0.2 per um.
const etch = (() => {
  const g = kit(128), U = 0.2, Z = 30, Y0 = -44, Y1 = 26, X0 = -104, X1 = 76;
  const base = g.bench + g.plate(100, 12, 34) + g.box(X0 - 8, Y0 - 6, 0, 196, 84, 4, { r: 4, bevel: 0.8 }) + g.dots([[X0 - 3, Y1 + 4, 4], [X1 + 3, Y1 + 4, 4], [X1 + 3, Y0 - 1, 4]])
    + g.cyl(-14, -9, 31, 4, 7, { steps: 60, bevel: 0.6 }) + g.L(k.knurl(-14, -9, 31, 4, 9, 70, g.P)) + g.cyl(-14, -9, 27, 11, 2, { steps: 56 }) + g.dots([10, 17, 24].flatMap((r, j) => Array.from({ length: 8 + j * 6 }, (_, i) => { const a = i * 2 * Math.PI / (8 + j * 6); return [-14 + r * Math.cos(a), -9 + r * Math.sin(a), 13]; })), { size: 0.8 })
    + [[X0 + 10, Y0 + 8], [X1 - 10, Y0 + 8], [X0 + 10, Y1 - 8], [X1 - 10, Y1 - 8]].map(([x, y]) => g.post(x, y, 4, Z - 4)).join("");
  const C0 = -66, C1 = 38;
  return (r, o) => {
    const h = r.wafer * U, left = Math.max(0, o.left * U), zc = Z + h - left, top = Z + h, reach = Math.min(left, o.reach * U), gw = clamp(r.gap * 0.5, 1, 9);
    let s = base;
    s += g.mat("si", g.prism([[X0, Z], [X0, top], [X1, top], [X1, Z]], Y0, Y0 + 12) + g.prism([[X0, Z], [X0, top], [C0, top], [C0, Z]], Y0 + 12, Y1));
    s += `<g class="plasma">${g.wall(0, [[-38, 13], [10, 13], [C1 - 1, zc], [C0 + 1, zc]], "glow")}${Array.from({ length: 7 }, (_, i) => g.seg([lerp(-34, 6, i / 6), 0, 13], [lerp(C0 + 8, C1 - 8, i / 6), 0, zc], "lit", { free: true })).join("")}</g>`;
    if (left > 0) {
      s += g.mat("si", g.prism([[C0, zc], [C0, top], [C1, top], [C1, zc]], Y0 + 12, Y1));
      for (let i = 0; i < 5; i++) { const x = lerp(C0 + 16, C1 - 16, i / 4) - gw / 2; s += g.poly([[x, Y0 + 20, top], [x + gw, Y0 + 20, top], [x + gw, Y1, top], [x, Y1, top]], "slot") + g.wall(Y1, [[x, top], [x + gw, top], [x + gw, top - reach], [x, top - reach]], "slot"); }
    }
    s += g.mat("si", g.prism([[C1, Z], [C1, top], [X1, top], [X1, Z]], Y0 + 12, Y1));
    for (const [a, w] of [[X0, C0 - X0], [C1, X1 - C1]]) s += g.mat("circuit", g.box(a + 3, Y0 + 14, top, w - 6, Y1 - Y0 - 17, 1.6, { r: 0.6 })) + g.L(k.dotGrid ? [0, 1, 2, 3].map((i) => k.planOutline({ x: a + 7, y: Y0 + 20 + i * 11, w: w - 14, d: 6, r: 0.5 }, top + 1.6, g.P, 2)).join("") : "", "mid");
    return s + g.text((X0 + C0) / 2, Y1, Z + 3, N.silicon, 8) + g.rail(N.etch, o.left / 525, o.reach / 525);
  };
})();

// 2. Cross-section of the etched pit under a beam. 0.45 per um in both directions.
const release = (() => {
  const g = kit(100), U = 0.45, Y0 = -48, Y1 = 34, FLOOR = 6, TOP = 74, GAP = 20;
  const base = g.bench + g.box(-142, Y0 - 5, 0, 284, 93, FLOOR, { r: 3, bevel: 0.7 }) + g.dots([[-138, Y1 + 1, FLOOR], [138, Y1 + 1, FLOOR], [138, Y0, FLOOR]]);
  return (r, o) => {
    const half = r.width * U / 2, a = half + GAP, side = r.side * U, st = r.straight * U, E = 136;
    const away = (x) => { const q = Math.abs(x); return q < half ? half - q : q > a ? q - a : 0; };
    const h = (x) => { const d = away(x); if (d > 0 && d >= side) return TOP; if (side === 0 && st === 0) return TOP; return TOP - st - 0.6 * side * Math.sqrt(Math.max(0, 1 - (side ? d / side : 0) ** 2)); };
    const xs = new Set([-E, E, -half, half, -a, a]); for (let i = 0; i <= 90; i++) xs.add(lerp(-E, E, i / 90));
    for (const e of [half - side, a + side]) if (e > 0 && e < E) for (const q of [-0.01, 0.01, 0.5, 1.5]) { const v = e === a + side ? e - q : e + q; xs.add(v); xs.add(-v); }
    const line = [...xs].sort((p, q) => p - q).map((x) => [x, h(x)]);
    let s = base + g.mat("si", g.prism([[-E, FLOOR], ...line, [E, FLOOR]], Y0, Y1));
    const film = (x0, x1, cls, extra = "") => g.mat(cls, g.box(x0, Y0, TOP, x1 - x0, Y1 - Y0, 5, { r: 0.4 })) + extra;
    const chip = (x, w) => w > 4 ? g.mat("circuit", g.box(x, Y0 + 8, TOP + 5, w, Y1 - Y0 - 16, 3.4, { r: 1 })) + g.L([0, 1, 2, 3, 4].map((i) => k.planOutline({ x: x + 3, y: Y0 + 14 + i * 12, w: w - 6, d: 6, r: 0.5 }, TOP + 8.4, g.P, 2)).join(""), "mid") : "";
    const cx = Math.min(E - 6, a + r.margin * U);
    s += film(-E, -a, "film", chip(-E + 2, E - 2 - cx)) + g.mat("film", g.box(-a, Y0, TOP, 2 * a, 9, 5, { r: 0.2 })) + g.mat("beam", g.box(-half, Y0, TOP, half * 2, Y1 - Y0, 5, { r: 0.4, lit: true })) + film(a, E, "film", chip(cx, E - 2 - cx));
    return s + g.text(0, Y1, FLOOR + 3, N.silicon, 8) + g.rail(N.release, o.clearance / 110, 30 / 110);
  };
})();

// 3. Laser head, tilted mirror and wafer on its stage. Wafer at 0.2 per um.
const laser = (() => {
  const g = kit(196), Y0 = -40, Y1 = 26, Z = 20, H0 = 84, X0 = -112, X1 = 92, EX = -56, YB = Y1 + 0.2, MZ = Z + H0 + 26;
  const back = g.bench + g.plate(118, 12, 26)
    + [-34, 12].map((y) => g.box(-122, y, 0, 230, 6, 4, { r: 1 })).join("") + g.box(-126, -40, 0, 6, 64, 9, { r: 1.2 }) + g.box(106, -40, 0, 6, 64, 9, { r: 1.2 }) + g.dots([[-123, 20, 9], [109, 20, 9], [109, -36, 9]])
    + g.box(X0 - 4, Y0 - 3, 4, X1 - X0 + 8, 72, 9, { r: 3, bevel: 0.7 }) + g.box(X0, Y0, 13, X1 - X0, 66, 7, { r: 2, bevel: 0.4 })
    + g.post(-128, -52, 0, 196, 4) + g.cyl(-128, -52, 5.4, 196, 3);
  return (r, o) => {
    const top = Z + H0, D = r.beam * 1.9, d = o.depth * 0.2 * Math.SQRT1_2, w = 2.6, tilt = Math.SQRT1_2, lensZ = 154 + (r.focal - 25) * 0.12;
    let s = back + g.mat("sapphire", g.prism([[X0 + 4, Z], [X0 + 4, top - 3], [X1 - 4, top - 3], [X1 - 4, Z]], Y0 + 2, Y1)) + g.mat("gan", g.prism([[X0 + 4, top - 3], [X0 + 4, top], [X1 - 4, top], [X1 - 4, top - 3]], Y0 + 2, Y1));
    s += g.poly([[EX - w, Y0 + 2, top], [EX + w, Y0 + 2, top], [EX + w, Y1, top], [EX - w, Y1, top]], "slot") + g.wall(Y1, [[EX - w, top], [EX + w, top], [EX + d + w * 0.3, top - d], [EX + d - w * 0.3, top - d]], "slot");
    const ticks = []; for (let n = 1; n <= Math.floor(r.passes + 1e-6); n++) { const q = depthAt(n) * 0.2 * tilt; ticks.push(g.seg([EX + q + 1.5, YB, top - q + 1.5], [EX + q + (n === 1 ? 9 : 6), YB, top - q + (n === 1 ? 9 : 6)], n === Math.floor(r.passes) ? "hi" : "mid", { free: true })); }
    s += ticks.join("");
    // Straight down through the lens, then turned 45 degrees by the mirror
    const m = EX - (MZ - top), half = D / 2, neck = half * 0.6, e = [m, MZ], n = [0.924, 0.383], u = [-0.383, 0.924], on = (a, b) => [e[0] + u[0] * a - n[0] * b, e[1] + u[1] * a - n[1] * b];
    s += g.box(-134, -57, lensZ - 1, 58, 10, 6, { r: 1 }) + g.mat("mirror", g.prism([on(-17, 3), on(17, 3), on(17, 0), on(-17, 0)], -8, Y1));
    s += `<g class="beam">${g.wall(YB, [[m - half, lensZ], [m + half, lensZ], on(neck * 1.2, 0), on(-neck * 1.2, 0)], "beam-fill")}${g.wall(YB, [on(neck * 1.2, 0), [EX + 0.8, top], [EX - 0.8, top], on(-neck * 1.2, 0)], "beam-fill")}</g>`;
    s += g.box(m - 5, -56, lensZ - 1, 10, 70, 6, { r: 1 }) + g.dots([[m, -50, lensZ + 5]]) + g.cyl(m, Y1, 15, lensZ, 5, { steps: 44, bevel: 0.5 }) + g.L(k.knurl(m, Y1, 15, lensZ, lensZ + 5, 40, g.P)) + g.L(k.ring(m, Y1, 12.4, lensZ + 5, g.P, 40), "mid") + `<g class="beam">${g.poly(Array.from({ length: 36 }, (_, i) => [m + half * Math.cos(i * Math.PI / 18), Y1 + half * Math.sin(i * Math.PI / 18), lensZ + 5]), "beam-fill")}</g>`;
    // spot seen in an eyepiece screen, 2 units per um
    const cx = 66, cy = top + 40, R = 26, circ = (q) => Array.from({ length: 48 }, (_, i) => [cx + q * Math.cos(i * Math.PI / 24), cy + q * Math.sin(i * Math.PI / 24)]);
    s += g.post(66, -46, 0, 116) + g.prism(circ(R + 4).reverse(), -50, -42) + g.wall(-42, circ(R), "screen") + `<g class="beam">${g.wall(-42, circ(clamp(o.spot, 0.8, R - 1)), "spot")}</g>`;
    s += g.dots([0, 1, 2, 3].map((i) => [cx + (R + 2) * Math.cos(i * Math.PI / 2 + 0.78), -42, cy + (R + 2) * Math.sin(i * Math.PI / 2 + 0.78)]));
    return s + g.text(40, Y1, Z + 6, N.sapphire, 9) + g.rail(N.laser, o.depth / 594, 401 / 594);
  };
})();

// 4. The chip on a goniometer stand, cut open along its middle. 0.6 per um.
const led = (() => {
  const g = kit(128), U = 0.6, Y0 = -40, Y1 = 10, Z = 58, YB = Y1 + 0.2;
  const base = g.bench + g.plate(96, 12, 36) + g.cyl(0, -14, 46, 0, 6, { steps: 64, bevel: 0.7 }) + (() => { const t = k.radialTicks(0, -14, 45.3, 72, 6, 6, [2, 4], g.P); return g.L(t.minor) + g.L(t.major, "mid"); })() + g.cyl(0, -14, 22, 6, 5, { steps: 48, bevel: 0.5 }) + g.L(k.knurl(0, -14, 22, 6, 11, 50, g.P)) + g.cyl(0, -14, 9, 11, 40, { steps: 30 }) + g.L(k.sideArc(0, -14, 9, 22, g.P, 20) + k.sideArc(0, -14, 9, 40, g.P, 20), "faint") + g.box(-16, -34, 51, 32, 40, 7, { r: 2, bevel: 0.6 })
    + [-118, 108].map((x) => g.box(x - 4, -52, 0, 18, 18, 5, { r: 2 }) + g.post(x + 5, -43, 5, 96, 3) + g.box(x, -48, 101, 10, 10, 8, { r: 1.4 }) + g.dots([[x + 5, -38, 105]])).join("");
  return (r, o) => {
    const p = (q) => [q.x * U, Z + q.y * U], half = (y) => 150 - (100 - y) / Math.tan(r.wall * Math.PI / 180), q = (x, y) => [x * U, Z + y * U];
    let s = base + g.mat("gan", g.prism([q(-half(0), 0), q(-150, 100), q(150, 100), q(half(0), 0)], Y0, Y1)) + `<g class="glow-line">${g.wall(Y1, [q(-half(60), 60), q(half(60), 60)], "active", false)}</g>`;
    const hit = o.path[1], n = { top: [0, 1], bottom: [0, -1], right: [Math.sin(r.wall * Math.PI / 180), -Math.cos(r.wall * Math.PI / 180)], left: [-Math.sin(r.wall * Math.PI / 180), -Math.cos(r.wall * Math.PI / 180)] }[hit.face], c = p(hit);
    const arm = 24, arc = Array.from({ length: 13 }, (_, i) => { const t = (i / 6 - 1) * o.th * Math.PI / 180; return [c[0] - arm * (n[0] * Math.cos(t) - n[1] * Math.sin(t)), c[1] - arm * (n[0] * Math.sin(t) + n[1] * Math.cos(t))]; });
    s += g.wall(YB, [c, ...arc], "cone");
    const pts = o.path.map(p); let tail = "";
    if (o.out) { const e = o.path.at(-1), b = o.path.at(-2), f = { top: [0, 1], bottom: [0, -1], right: n, left: n }[e.face] || n, fn = e.face === "right" ? [Math.sin(r.wall * Math.PI / 180), -Math.cos(r.wall * Math.PI / 180)] : e.face === "left" ? [-Math.sin(r.wall * Math.PI / 180), -Math.cos(r.wall * Math.PI / 180)] : f;
      const L = Math.hypot(e.x - b.x, e.y - b.y), dx = (e.x - b.x) / L, dy = (e.y - b.y) / L, m = 2.585 / r.outside, ci = dx * fn[0] + dy * fn[1], sq = 1 - m * m * (1 - ci * ci), ct = Math.sqrt(Math.max(0, sq)), ox = m * dx + (ct - m * ci) * fn[0], oy = m * dy + (ct - m * ci) * fn[1], a = pts.at(-1);
      const tip = [a[0] + ox * 34, a[1] + oy * 34], bk = (t) => [tip[0] - 7 * (ox * Math.cos(t) - oy * Math.sin(t)), tip[1] - 7 * (ox * Math.sin(t) + oy * Math.cos(t))];
      tail = g.wall(YB, [a, tip], "ray", false) + g.wall(YB, [bk(0.45), tip, bk(-0.45)], "ray", false); }
    s += g.wall(YB, pts, "ray", false) + tail + g.dots(pts.slice(1).map(([x, z]) => [x, YB, z]), { size: 2.2, tone: "hi" }) + g.dots([[pts[0][0], YB, pts[0][1]]], { size: 3.4, tone: "hi" });
    return s + g.rail(N.led, o.fan);
  };
})();

// 5. Two pads with liquid between, a press above and a side reservoir. 0.45 per um.
const sensor = (() => {
  const g = kit(150), U = 0.45, X0 = -86, X1 = 14, Y0 = -44, Y1 = 26, Z = 18;
  const base = g.bench + g.plate(108, 14, 30) + g.box(X0 - 12, Y0 - 6, 0, 196, 84, 6, { r: 4, bevel: 0.8 }) + g.mat("rubber", g.box(X0 - 6, Y0 - 2, 6, 184, 74, 8, { r: 3, bevel: 0.6 })) + g.dots([[X0 - 9, Y1 + 5, 6], [92, Y1 + 5, 6], [92, Y0 - 3, 6]]) + g.mat("metal", g.box(X0, Y0 + 2, 14, X1 - X0, 68, 4, { r: 1, bevel: 0.6 }))
    + [-74, 4].map((x) => g.post(x - 1, -58, 0, 140, 3)).join("") + g.box(-84, -63, 140, 96, 10, 7, { r: 1.5, bevel: 0.6 }) + g.dots([[-74, -54, 144], [2, -54, 144]]) + g.box(-43, -56, 140, 14, 52, 7, { r: 1.5 });
  return (r, o) => {
    const gap = r.gap - r.press, a = Math.min(r.air, gap) * U, liq = gap * U - a, top = Z + gap * U, cls = r.eps < 24 ? "air" : r.eps < 60 ? "glyc" : "water";
    let s = base;
    // reservoir: liquid pushed out of the gap rises here
    const rise = 10 + r.press * 0.75, RX = 40, RW = 46;
    s += g.box(X1, -16, 14, RX - X1 + 4, 12, 7, { r: 2 }) + g.mat("rubber", g.box(RX, Y0 + 6, 14, RW, 54, 4, { r: 2 })) + g.mat(cls, g.box(RX + 4, Y0 + 10, 18, RW - 8, 46, rise, { r: 1.5 })) + g.L([k.segment([RX + 2, Y1 - 12, 18], [RX + 2, Y1 - 12, 76], g.P), k.segment([RX + RW - 2, Y1 - 12, 18], [RX + RW - 2, Y1 - 12, 76], g.P), k.segment([RX + RW - 2, Y0 + 8, 18], [RX + RW - 2, Y0 + 8, 76], g.P)].join(""), "mid") + g.L(k.planOutline({ x: RX + 2, y: Y0 + 8, w: RW - 4, d: 50, r: 0.5 }, 76, g.P, 2), "hi") + g.seg([RX + 2, Y1 - 12, 18], [RX + RW - 2, Y1 - 12, 18], "mid") + g.seg([RX + RW - 2, Y1 - 12, 18], [RX + RW - 2, Y0 + 8, 18], "mid");
    for (let i = 0; i <= 6; i++) s += g.seg([RX + 2, Y1 - 12, 22 + i * 8], [RX + (i % 3 ? 5 : 7), Y1 - 12, 22 + i * 8], "mid");
    s += g.mat(cls, g.box(X0 + 3, Y0 + 5, Z, X1 - X0 - 6, 62, liq, { r: 0.8, bevel: 0 }));
    if (a > 0.05) s += g.mat("bubble", g.box(X0 + 3, Y0 + 5, Z + liq, X1 - X0 - 6, 62, a, { r: 0.8, bevel: 0 }));
    s += g.mat("metal", g.box(X0, Y0 + 2, top, X1 - X0, 68, 4, { r: 1, bevel: 0.6 })) + g.mat("rubber", g.box(X0 - 4, Y0 - 1, top + 4, X1 - X0 + 8, 74, 6, { r: 2, bevel: 0.6 })) + g.dots([[X0, Y1 + 1, top + 10], [X1, Y1 + 1, top + 10]]);
    s += g.cyl(-36, -9, 15, top + 10, 5, { steps: 44, bevel: 0.5 }) + g.cyl(-36, -9, 5, top + 15, Math.max(0, 140 - top - 15)) + g.box(-46, -20, 140, 20, 22, 7, { r: 2 }) + g.knob(-36, -9, 147, 8, 6, r.press / 12);
    s += g.meter(98, -52, 0, 40, 18, 62, o.now * 1e12 / 24, "pF") + g.cable([[103, -34, 6], [103, -8, 0], [100, 34, 0], [X1 + 4, Y1, 10]]);
    return s + g.rail(N.sensor, o.gain * 1e12 / 12, null);
  };
})();

// 6. A cantilever over the wafer. 2.4 per um along, 0.05 per nm up.
const pull = (() => {
  const g = kit(138), U = 2.4, V = 0.05, Y0 = -34, Y1 = 14, X0 = -132, A = -92, Z = 22, G = 1019 * V;
  const base = g.bench + g.box(X0 - 6, Y0 - 8, 0, 206, 66, 6, { r: 3, bevel: 0.8 }) + g.dots([[X0 - 2, Y1 + 6, 6], [70, Y1 + 6, 6], [70, Y0 - 4, 6]]) + g.mat("si", g.box(X0, Y0 - 3, 6, 194, 54, 16, { r: 0.8 }));
  return (r, o) => {
    const h = r.t * V, zb = Z + G, L = r.L * U, cl = A - r.extra * U, full = L + r.extra * U;
    let s = base + g.mat("oxide", g.box(X0, Y0 - 3, Z, cl - X0, 54, G, { r: 0.4, bevel: 0 }));
    const sag = o.sag * V, shape = (q) => q * q * (6 - 4 * q + q * q) / 3, n = 26, low = [], up = [];
    for (let i = 0; i <= n; i++) { const q = i / n, x = cl + q * full, f = o.snapped ? Math.min(1, 1.12 * shape(Math.min(1, q * 1.25))) : shape(q), z = zb - sag * f; low.push([x, z]); up.push([x, z + h]); }
    s += g.mat("beam", g.prism([[X0, zb], [X0, zb + h], ...up, ...low.reverse()], Y0, Y1, { lit: true }));
    s += g.seg([A, Y0, zb + h], [A, Y1, zb + h], "mid") + g.mat("metal", g.box(X0 + 6, -18, zb + h, 24, 20, 1.4, { r: 1 })) + g.dots([[X0 + 12, -8, zb + h + 1.4], [X0 + 24, -8, zb + h + 1.4]]);
    // supply, with one lead on the beam and one on the wafer
    s += g.meter(82, -56, 0, 54, 24, 76, r.V / 40, "V") + g.cable([[108, -44, 76], [96, -44, 150], [-60, -30, 158], [X0 + 18, -8, zb + h + 1.4]]) + g.cable([[96, -32, 8], [92, -6, 0], [84, 4, 2], [62, 4, 14]]);
    s += g.knob(124, 4, 0, 8, 6, r.V / 7) + g.text(-104, Y1 + 3, 10, N.silicon, 8) + (cl - X0 > 24 ? g.text((X0 + cl) / 2, Y1 + 3, Z + 20, N.oxide, 8) : "");
    return s + g.rail(N.pull, r.V / 40, o.vpi / 40);
  };
})();

// 7. Left: a magnified slice, always drawn the same height. Right: a strip of it bending under a fixed weight.
const skins = (() => {
  const g = kit(116), X0 = -128, X1 = -16, Y0 = -40, Y1 = 28, Z = 14, HT = 82;
  const base = g.bench + g.box(X0 - 8, Y0 - 6, 0, 128, 82, 6, { r: 4, bevel: 0.8 }) + g.box(X0 - 2, Y0 - 1, 6, 116, 71, 8, { r: 2, bevel: 0.5 }) + g.dots([[X0 - 4, Y1 + 4, 6], [-12, Y1 + 4, 6], [-12, Y0 - 2, 6]])
    + g.box(18, -56, 0, 30, 34, 6, { r: 2 }) + g.dots([[22, -26, 6], [44, -26, 6]]) + g.box(24, -50, 6, 18, 22, 92, { r: 1.4, bevel: 0.6 })
    + g.box(122, -58, 0, 16, 20, 5, { r: 2 }) + g.box(126, -52, 5, 8, 8, 108, { r: 0.8 }) + Array.from({ length: 21 }, (_, i) => g.seg([126, -44, 10 + i * 5], [i % 5 ? 128.2 : 129.4, -44, 10 + i * 5], i % 5 ? "lo" : "mid")).join("");
  return (r, o) => {
    const ox = r.ox / o.total * HT, si = HT - 2 * ox, w = X1 - X0;
    let s = base + (ox > 0.05 ? g.mat("oxide", g.box(X0, Y0, Z, w, Y1 - Y0, ox, { r: 0.6, bevel: 0 })) : "") + g.mat("si", g.box(X0, Y0, Z + ox, w, Y1 - Y0, si, { r: 0.6, bevel: 0 })) + (ox > 0.05 ? g.mat("oxide", g.box(X0, Y0, Z + ox + si, w, Y1 - Y0, ox, { r: 0.6, bevel: 0.4 })) : "");
    const top = Z + HT, rad = Math.sqrt(r.hole * w * (Y1 - Y0) / (15 * Math.PI));
    if (rad > 0.2) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) s += g.poly(Array.from({ length: 24 }, (_, q) => [X0 + w * (i + 0.5) / 5 + rad * Math.cos(q * Math.PI / 12), Y0 + (Y1 - Y0) * (j + 0.5) / 3 + rad * Math.sin(q * Math.PI / 12), top]), "slot");
    s += g.text((X0 + X1) / 2, Y1, Z + HT / 2 - 3, N.silicon, 10) + (ox > 7 ? g.text((X0 + X1) / 2, Y1, Z + ox / 2 - 3, N.oxide, 7) + g.text((X0 + X1) / 2, Y1, Z + HT - ox / 2 - 3, N.oxide, 7) : "");
    const sag = 14 * 169 / Math.max(20, o.final), x0 = 42, len = 74, up = [], low = [];
    for (let i = 0; i <= 20; i++) { const q = i / 20, z = 78 - sag * q * q * (3 - q) / 2; up.push([x0 + q * len, z + 5]); low.push([x0 + q * len, z]); }
    s += g.mat("beam", g.prism([...low.slice(0, 1), ...up, ...low.slice(1).reverse()], -46, -32, { lit: true })) + g.box(22, -52, 88, 22, 26, 5, { r: 1.4 }) + g.dots([[27, -30, 93], [39, -30, 93]]);
    const tip = 78 - sag, wx = x0 + len - 7, hq = 1 - 7 / len;
    s += g.seg([wx, -32, 78 - sag * hq * hq * (3 - hq) / 2], [wx, -32, tip - 9], "hi") + g.cyl(wx, -34, 9, tip - 27, 18, { steps: 32, bevel: 0.5 }) + g.L(k.sideArc(wx, -34, 9, tip - 14, g.P, 24), "faint") + g.cyl(wx, -34, 3, tip - 9, 3);
    return s + g.rail(N.skins, o.final / 180, 169 / 180);
  };
})();

// 8. The ceramic sheet cut along one row of channels. Height 0.8 per um; one row drawn of thousands.
const feed = (() => {
  const g = kit(146), Y0 = -42, Y1 = 24, Z = 24, X0 = -112;
  const base = g.bench + g.plate(104, 16, 32) + g.box(X0 - 8, Y0 - 6, 0, 176, 82, 6, { r: 4, bevel: 0.8 }) + g.dots([[X0 - 4, Y1 + 5, 6], [52, Y1 + 5, 6], [52, Y0 - 2, 6]]) + g.mat("circuit", g.box(X0 + 2, Y0, 6, 156, 66, 8, { r: 2, bevel: 0.6 }));
  return (r, o) => {
    const h = r.thick * 0.8, w = 156, cw = 40 + r.pad * 0.5, c0 = X0 + 2 + (w - cw) / 2, top = Z + h;
    const wire = clamp(1.6 + r.dia / 400 * 9, 1.6, 10.6), pitch = wire / r.open * 0.62, n = Math.max(1, Math.floor((cw - 4) / pitch)), x = (i) => c0 + cw / 2 + (i - (n - 1) / 2) * pitch, full = Math.round(n * r.filled);
    // spread the unfilled ones evenly
    const ok = (i) => Math.floor((i + 1) * full / n + 1e-9) > Math.floor(i * full / n + 1e-9);
    let s = base + g.box(c0 + 6, Y0 + 14, 14, cw - 12, 40, 4, { r: 2 }) + g.mat("metal", g.box(c0, Y0 + 6, 18, cw, 54, 6, { r: 1 }));
    s += g.mat("ceramic", g.box(X0 + 2, Y0, Z, w, Y1 - Y0, h, { r: 0.8, bevel: 0.6 }));
    s += `<g style="--mix:${Math.round(r.iridium * 100)}%">`;
    for (let i = 0; i < n; i++) { const a = x(i) - wire / 2, b = a + wire, f = ok(i) ? h : h * (0.35 + 0.4 * ((i * 7) % 5) / 5); s += g.wall(Y1, [[a, Z], [a, top], [b, top], [b, Z]], "slot") + `<g class="${ok(i) ? "wire" : "wire part"}">${g.wall(Y1, [[a, Z], [a, Z + f], [b, Z + f], [b, Z]], "wire-fill")}</g>`; }
    s += "</g>" + g.mat("metal", g.box(c0, Y0 + 6, top, cw, 54, 5, { r: 1, bevel: 0.6 })) + g.dots([[c0 + 4, Y1 - 10, top + 5], [c0 + cw - 4, Y1 - 10, top + 5]]);
    const f = o.all === null ? 0 : clamp(1 - (Math.log10(o.all) + 5) / 8, 0.02, 1);
    s += g.meter(76, -54, 0, 58, 26, 80, f, N.current) + g.cable([[104, -41, 80], [104, -41, 150], [40, -20, 150], [c0 + cw / 2, -12, top + 5]]) + g.cable([[90, -28, 8], [92, 0, 0], [70, 10, 0], [46, 10, 10]]) + g.knob(122, -4, 0, 7, 5, 0.6);
    return s + (c0 - X0 > 30 && h > 12 ? g.text((X0 + c0) / 2, Y1, Z + 4, N.ceramic, 6.5) : "") + g.rail(N.feed, o.rho / 120, 47.1 / 120);
  };
})();

export const FIGS = { etch, release, laser, led, sensor, pull, skins, feed };
export const FIG_CSS = (() => {
  const grab = (re) => Object.fromEntries([...k.ISO_CSS.match(re)[1].matchAll(/(--anatomy-[\w-]+):(#[0-9a-f]+)/g)].map((m) => [m[1], m[2]]));
  const dark = grab(/\.iso\{([\s\S]*?)\n\}/), light = grab(/\.iso\[data-theme="light"\]\{([\s\S]*?)\n\}/);
  const pairs = Object.keys(dark).filter((n) => light[n]).map((n) => `${n}:${/paper|card/.test(n) ? "var(--pane)" : `light-dark(${light[n]},${dark[n]})`}`).join(";");
  const m = (name, l, d) => `.m-${name}{--c:light-dark(${l},${d})}`;
  return k.ISO_CSS.split("\n").filter((l) => !/iso-(plate|legend|key|swatch|figure|pulse)|data-pulse|^\.tb-/.test(l)).join("\n") + `
.iso.fig{${pairs};--anatomy-halo-opacity:.28;--anatomy-weight:.8px}
.fig [class^="m-"]{--anatomy-top:color-mix(in srgb,var(--c) 72%,white);--anatomy-lit-top:color-mix(in srgb,var(--c) 72%,white);--anatomy-lit-shade:var(--c);--anatomy-shade-3:var(--c);--anatomy-shade-2:color-mix(in srgb,var(--c) 90%,black);--anatomy-shade-1:color-mix(in srgb,var(--c) 80%,black);--anatomy-shade-0:color-mix(in srgb,var(--c) 68%,black);--anatomy-paper:var(--c);--anatomy-faint:color-mix(in srgb,var(--c) 75%,black)}
${[["si", "#b9c3cc", "#75838f"], ["sapphire", "#cfe3ec", "#5f7f8f"], ["gan", "#a9d3c4", "#4f8a78"], ["oxide", "#e3b98f", "#a9784b"], ["film", "#d8c9a3", "#8b7c55"], ["circuit", "#6f9b7d", "#4a7458"], ["beam", "#8fb8ea", "#3f73b5"], ["metal", "#d9b65c", "#a98832"], ["rubber", "#a4a9ae", "#50565c"], ["water", "#7fb4e6", "#2f6ba6"], ["glyc", "#c3aede", "#75599b"], ["air", "#e4e8eb", "#3a4249"], ["bubble", "#ffffff", "#0d1012"], ["ceramic", "#e6e0d6", "#8a8378"], ["mirror", "#dfe7ec", "#9fb0bb"], ["move", "#2a78d6", "#3987e5"], ["mark", "#eb6834", "#d95926"]].map((q) => m(...q)).join("\n")}
.fig .iso-face-text{font-weight:600;font-family:inherit;letter-spacing:0;fill:var(--ink)}
.fig .iso-dots circle{opacity:.6}
.fig .iso-edge{fill:none}.fig .iso-solid>.iso-edge{stroke:color-mix(in srgb,var(--c,#888) 45%,light-dark(#30383f,#0a0c0e))}.fig .iso-solid[data-lit]>.iso-edge{stroke:light-dark(#173a68,#cfe2ff)}.glow{fill:light-dark(#9a5bd0,#c79af0);opacity:.22}
.slot{fill:light-dark(#2b333a,#07090b);stroke:none}.fig .plasma .iso-line{stroke:light-dark(#9a5bd0,#c79af0);stroke-width:1.6;opacity:.7}
.beam-fill{fill:light-dark(#8a4fd6,#b48af0);opacity:.5;stroke:none}.spot{fill:light-dark(#8a4fd6,#c9a6fa);stroke:none}.screen{fill:light-dark(#fff,#0c0f12);stroke:var(--soft);stroke-width:1}
.ray{fill:none;stroke:light-dark(#1748b0,#e4eeff);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round}.cone{fill:light-dark(#fff,#fff);opacity:.6;stroke:none}.active{fill:none;stroke:light-dark(#2a78d6,#8fc0ff);stroke-width:2.4}
.fig .needle path{stroke:var(--dot);stroke-width:2.2}.cable-o,.cable-i{fill:none;stroke-linecap:round}.cable-o{stroke:light-dark(#5b646c,#0a0c0e);stroke-width:4.4}.cable-i{stroke:light-dark(#8e979f,#6d7780);stroke-width:2.4}
.wire-fill{fill:color-mix(in srgb,light-dark(#17707a,#48b3bd) var(--mix),light-dark(#b9c4cd,#a7b2bb));stroke:none}.part .wire-fill{opacity:.7}
.key{display:flex;flex-wrap:wrap;gap:4px 20px;list-style:none;padding:0;margin:6px 0 0;font-size:16px}.key li::before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:7px;vertical-align:-1px;background:var(--sw);border:1px solid var(--soft)}`;
})();
