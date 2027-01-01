// Eight machines drawn with the anatomy kit. base is static, draw(v, o, t) takes the eased inputs, the model's results and a clock in seconds.
export function makeFigs(k, NAMES) {
  const W = 640, H = 430, TAU = Math.PI * 2;
  const S = k.solidSvg, L = k.lineSvg;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), range = (n) => Array.from({ length: n }, (_, i) => i);
  const B = { x: -150, y: -74, w: 300, d: 148, r: 9 };
  const wrap = (cls, svg) => `<g class="${cls}">${svg}</g>`;

  function bench(top, id, az = 58) {
    const P = k.fitProjection([...k.boxCorners(B, -17, 0), [B.x + 20, B.y + 10, top], [B.x + B.w - 20, B.y + 10, top]], W, H, { pad: 14, azimuth: az });
    const at = (p) => k.iso(p, P);
    const box = (x, y, z, w, d, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1.2 }, z, h, P, o.steps ?? 3, o.bevel ?? 0.4), { tone: "mid", ...o });
    const cyl = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), { tone: "mid", ...o });
    const dots = (list, o) => k.dotsSvg(list.map(at), { size: 0.55, ...o });
    const seg = (a, b, tone = "lo", free) => L(k.segment(a, b, P), { tone, free });
    const shape = (pts, cls) => `<path class="${cls}" d="${k.pathOf(pts.map(at), true)}"/>`;
    const face = (y, pts, tone = "lo") => L(k.pathOf(pts.map(([x, z]) => at([x, y, z])), true), { tone });
    const faceRing = (x, y, z, r, tone) => face(y, range(48).map((i) => [x + r * Math.cos((i * TAU) / 48), z + r * Math.sin((i * TAU) / 48)]), tone);
    const topText = (x, y, z, t, size = 7.5, tone = "hi", anchor = "middle") => k.faceTextSvg(k.topMatrix([x, y], z, P, "x"), t, { size, tone, anchor });
    const deep = (list, f) => [...list].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P)).map(f).join("");
    const clip = (name, pts) => `<clipPath id="${id}-${name}"><path d="${k.pathOf(pts.map(at), true)}"/></clipPath>`;
    const knob = (x, y, z, r, h) => cyl(x, y, r + 1.6, z, 1.2) + cyl(x, y, r, z + 1.2, h) + L(k.knurl(x, y, r, z + 1.2, z + 1.2 + h, 30, P), { tone: "lo" }) + L(k.lineOnTop([x, y], [x + r * 0.7, y - r * 0.7], z + 1.2 + h, P), { tone: "hi" }) + dots([[x, y, z + 1.2 + h]], { tone: "hi" });
    // hole mouth: a circle that darkens with depth
    const mouth = (x, y, r, z, steps = 28) => `<path class="mouth" d="${k.ring(x, y, r, z, P, steps)}"/>`;
    const table = () => {
      let o = `<path class="iso-halo" d="${k.haloOf(B, -17, 12, P)}"/>`;
      o += deep(k.corners(B, 20), ([x, y]) => cyl(x, y, 7, -17, 1.6, { tone: "lo" }) + cyl(x, y, 5.4, -15.4, 3.4));
      o += S(k.slabOf(B, -12, 12, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(B, -8.5, P, 8), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(B, 4.5), 0, P), { tone: "faint" });
      const c = k.corners(B, 10);
      return o + L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }) + dots(c.map(([x, y]) => [x, y, 0]));
    };
    // ruler lying on the bench, with end stops and a name at each end
    const rail = (x0, x1, y, n, every, names) => {
      let o = S(k.slabOf({ x: x0 - 5, y, w: x1 - x0 + 10, d: 10, r: 1.4 }, 0, 2.2, P, 3, 0.4), { tone: "mid" });
      const t = k.topTicks(x0, x1 + 0.01, (x1 - x0) / n, every, y + 0.4, 2.2, [2.2, 4.2], P);
      o += L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
      o += [x0 - 8, x1 + 5].map((x) => box(x, y - 1, 0, 3.4, 12, 5, { r: 0.8 })).join("") + dots([[x0 - 6.3, y + 5, 5], [x1 + 6.7, y + 5, 5]]);
      return o + topText(x0 + 5, y - 5, 0, names[0], 7.5, "hi", "start") + topText(x1 - 7, y - 5, 0, names[1], 7.5, "hi", "end");
    };
    const zone = (x0, x1, y) => (x1 - x0 > 0.3 ? wrap("band", box(x0, y + 5.6, 2.2, x1 - x0, 3.6, 1.3, { r: 0.4, bevel: 0 })) : "");
    const cursor = (x, y) => wrap("ir", box(x - 3.2, y - 1.4, 2.2, 6.4, 12.8, 3, { lit: true }) + box(x - 1.5, y + 1, 5.2, 3, 7, 4, { lit: true, r: 0.8 }));
    const pin = (x, y, h = 13) => cyl(x, y + 2.4, 2.4, 2.2, 1.4, { steps: 18 }) + cyl(x, y + 2.4, 1.1, 3.6, h, { steps: 14, crease: "none" }) + cyl(x, y + 2.4, 2.2, 3.6 + h, 2.6, { steps: 18 });
    // standing column: a foot, a post with ticks on its front face, a cap
    const column = (x, y, h, n, every, w = 13) => {
      let o = box(x - 4, y - 4, 0, w + 8, 18, 4, { r: 2 }) + dots([[x - 1.6, y + 11.6, 4], [x + w + 1.6, y + 11.6, 4], [x + w + 1.6, y - 1.6, 4]]) + box(x, y, 4, w, 10, h, { r: 0.6, bevel: 0.3 });
      for (let i = 0; i <= n; i++) o += seg([x + w - (i % every ? 3 : 6), y + 10, 4 + (h * i) / n], [x + w, y + 10, 4 + (h * i) / n], i % every ? "lo" : "mid", "start");
      o += seg([x + w, y + 10, 4], [x + w, y + 10, 4 + h], "mid");
      return o + box(x - 1.4, y - 1.4, 4 + h, w + 2.8, 12.8, 3, { r: 1 }) + dots([[x + w / 2, y + 5, 7 + h]]);
    };
    const sleeve = (x, y, h, f, w = 13, lit = true) => { const z = 4 + clamp(f, 0, 1) * (h - 5); return wrap(lit ? "ir" : "", box(x - 1.8, y - 1.8, z, w + 3.6, 13.6, 5, { lit, r: 1 }) + seg([x - 1.8, y + 11.8, z + 2.5], [x + w + 1.8, y + 11.8, z + 2.5], lit ? "lit" : "mid", true)); };
    const sign = (x, y, w, t) => box(x, y, 0, w, 11, 0.9, { r: 1, bevel: 0, tone: "lo" }) + dots([[x + 2.5, y + 5.5, 0.9], [x + w - 2.5, y + 5.5, 0.9]]) + (t ? topText(x + w / 2, y + 8, 0.9, t, 7) : "");
    // panel meter: a box with a round dial on its front
    const meter = (x, y, z, w, d, h, n, every) => {
      const r = Math.min(w, h) * 0.38, cx = x + w / 2, cz = z + h / 2, f = y + d, ang = (t) => ((210 - 240 * t) * Math.PI) / 180;
      let o = box(x, y, z, w, d, h, { r: 2, bevel: 0.8 }) + faceRing(cx, f, cz, r + 2.2, "mid") + faceRing(cx, f, cz, r, "hi");
      for (let i = 0; i <= n; i++) { const a = ang(i / n), q = r - 0.1, p = q - (i % every ? 2 : 4); o += seg([cx + p * Math.cos(a), f, cz + p * Math.sin(a)], [cx + q * Math.cos(a), f, cz + q * Math.sin(a)], i % every ? "lo" : "mid", "start"); }
      o += dots([[x + 3, f, z + 3], [x + w - 3, f, z + 3], [x + 3, f, z + h - 3], [x + w - 3, f, z + h - 3]]) + box(x + w / 2 - 6, y + 3, z + h, 12, d - 6, 2.4, { r: 1 });
      const needle = (t) => { const a = ang(clamp(t, 0, 1)); return `<g class="needle">${seg([cx - 3 * Math.cos(a), f, cz - 3 * Math.sin(a)], [cx + (r - 3) * Math.cos(a), f, cz + (r - 3) * Math.sin(a)], "lit", true)}</g>` + faceRing(cx, f, cz, 1.4, "hi"); };
      return [o, needle];
    };
    // flat drawing on an upright face: (along, -height)
    const upright = (f) => { const o = f(0, 0), a = f(1, 0), z = f(0, 1); return `matrix(${[a[0] - o[0], a[1] - o[1], o[0] - z[0], o[1] - z[1], o[0], o[1]].map((q) => q.toFixed(4)).join(" ")})`; };
    const rect = (a, b, z0, z1) => (b > a ? `<rect class="cut" x="${a.toFixed(2)}" y="${(-z1).toFixed(2)}" width="${(b - a).toFixed(2)}" height="${(z1 - z0).toFixed(2)}"/>` : "");
    // holes that the front (y1) and right (x1) faces of a block cut open
    const cuts = (list, r, { x0, x1, y0, y1 }, z0, z1) => {
      let front = "", right = "";
      for (const [x, y] of list) {
        const p = r * r - (y - y1) ** 2, q = r * r - (x - x1) ** 2;
        if (p > 0) front += rect(Math.max(x0, x - Math.sqrt(p)), Math.min(x1, x + Math.sqrt(p)), z0, z1);
        if (q > 0) right += rect(Math.max(y0, y - Math.sqrt(q)), Math.min(y1, y + Math.sqrt(q)), z0, z1);
      }
      return `<g transform="${upright((x, z) => at([x, y1, z]))}">${front}</g><g transform="${upright((y, z) => at([x1, y, z]))}">${right}</g>`;
    };
    return { cuts, P, at, box, cyl, dots, seg, shape, face, faceRing, topText, deep, clip, knob, mouth, table, rail, zone, cursor, pin, column, sleeve, sign, meter };
  }
  const hex = (x0, x1, y0, y1, p) => { const out = [], q = (p * Math.sqrt(3)) / 2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, n = Math.ceil((x1 - x0) / p) + 1, m = Math.ceil((y1 - y0) / q / 2) + 1; for (let j = -m; j <= m; j++) for (let i = -n; i <= n; i++) { const x = cx + p * (i + (j & 1 ? 0.5 : 0)), y = cy + q * j; if (x > x0 - p && x < x1 + p && y > y0 - p && y < y1 + p) out.push([x, y]); } return out; };
  const decade = (q, lo, hi) => clamp((Math.log10(q) - lo) / (hi - lo), 0, 1);

  // ---------- 1. etched block between a laser and a detector ----------
  const holes = (() => {
    const g = bench(60, "holes"), { P } = g, BX = -66, BY = -46, BW = 118, BD = 82, Z0 = 9, BH = 44, T = Z0 + BH, YC = BY + BD / 2, R0 = -128, R1 = 128, RY = 55, X = (nm) => lerp(R0, R1, clamp((nm - 800) / 2400, 0, 1));
    const [m, needle] = g.meter(94, -66, 0, 48, 16, 50, 12, 2);
    const base = g.table() + g.rail(R0, R1, RY, 24, 4, NAMES.holes) + m
      // laser on its stand
      + g.box(-142, YC - 13, 0, 44, 26, 5, { r: 2 }) + g.dots([[-138, YC + 9, 5], [-102, YC + 9, 5], [-138, YC - 9, 5]]) + g.box(-138, YC - 10, 5, 34, 20, 14, { r: 1.5 })
      + S(k.slabOf({ x: -140, y: YC - 11, w: 38, d: 22, r: 3 }, 19, 20, P, 5, 0.8), { tone: "mid", inner: L(k.sideSeam({ x: -140, y: YC - 11, w: 38, d: 22, r: 3 }, 34, P, 5), { tone: "faint" }) }) + range(5).map((i) => L(k.planOutline({ x: -134 + i * 5, y: YC - 7, w: 1.6, d: 14, r: 0.7 }, 39, P, 3), { tone: "lo" })).join("") + g.knob(-108, YC - 5, 39, 3, 3)
      + g.box(-102, YC - 4, 26, 6, 8, 8, { r: 1 })
      // chuck under the block
      + g.box(BX - 7, BY - 7, 0, BW + 14, BD + 14, 6, { r: 4, bevel: 0.8 }) + g.dots([[BX - 3.5, BY + BD + 3.5, 6], [BX + BW + 3.5, BY + BD + 3.5, 6], [BX + BW + 3.5, BY - 3.5, 6]]) + g.box(BX - 2, BY - 2, 6, BW + 4, BD + 4, 3, { r: 2 });
    const clip = g.clip("top", [[BX, BY, T], [BX + BW, BY, T], [BX + BW, BY + BD, T], [BX, BY + BD, T]]);
    const beam = (a, b, cls) => g.shape([[a, YC - 3, 30], [b, YC - 3, 30], [b, YC + 3, 30], [a, YC + 3, 30]], "beam " + cls);
    return {
      base,
      draw(v, o) {
        const p = v.a * 0.034, r = v.r * p;
        const block = wrap("si", S(k.slabOf({ x: BX, y: BY, w: BW, d: BD, r: 0.6 }, Z0, BH, P, 2, 0.4), { tone: "hi" }) + g.cuts(hex(BX, BX + BW, BY, BY + BD, p), r, { x0: BX, x1: BX + BW, y0: BY, y1: BY + BD }, Z0, T) + clip + `<g clip-path="url(#holes-top)">${hex(BX, BX + BW, BY, BY + BD, p).map(([x, y]) => g.mouth(x, y, r, T, p < 14 ? 18 : 28)).join("")}</g>` + L(k.planOutline({ x: BX, y: BY, w: BW, d: BD, r: 0.6 }, T, P, 2), { tone: "hi" }));
        const det = g.box(80, YC - 13, 0, 30, 26, 5, { r: 2 }) + g.dots([[84, YC + 9, 5], [106, YC + 9, 5]]) + g.box(88, YC - 4, 5, 8, 8, 14, { r: 1 }) + g.box(82, YC - 11, 19, 18, 22, 22, { r: 2, bevel: 0.8 });
        const lens = L(k.sideRing([82 + 9, YC + 11, 30], 7, "y", P), { tone: "mid" }) + L(k.sideRing([82 + 9, YC + 11, 30], 4.6, "y", P), { tone: "lo" });
        return beam(-96, BX, "") + block + (o.blocked ? "" : beam(BX + BW, 82, "")) + det + wrap(o.blocked ? "" : "ir", lens + g.box(86, YC - 6, 41, 10, 12, 3, { lit: !o.blocked, r: 1 }))
          + needle(o.gap / 60) + (o.gap ? g.zone(X(o.short), X(o.long), RY) : "") + g.pin(X(1550), RY - 1.4);
      },
    };
  })();

  // ---------- 2. slab, escape-angle quadrant and field comb ----------
  const cone = (() => {
    const g = bench(80, "cone"), { P } = g, X0 = -112, X1 = 70, Y0 = -14, Y1 = 22, Z = 16, T = 8, TOP = Z + T, R0 = -128, R1 = 128, RY = 55, X = (f) => lerp(R0, R1, clamp(f / 0.5, 0, 1));
    const QX = -40, QY = -40, QR = 74, QZ = TOP;
    const arc = (r, a0 = 0, a1 = 90, n = 30) => range(n + 1).map((i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [QX + r * Math.sin(a), QY + 4, QZ + r * Math.cos(a)]; });
    let quad = g.box(QX - 14, QY - 8, 0, 28, 20, 5, { r: 2 }) + g.dots([[QX - 10, QY + 8, 5], [QX + 10, QY + 8, 5]]) + g.box(QX - 5, QY - 4, 5, 10, 8, QZ - 5, { r: 1 });
    quad += g.shape([[QX, QY, QZ], ...arc(QR).map(([x, , z]) => [x, QY, z])], "plateback") + g.shape([[QX, QY + 4, QZ], ...arc(QR)], "plate") + L(k.pathOf(arc(QR - 9).map(g.at)), { tone: "faint" });
    for (let a = 0; a <= 90; a += 5) { const r1 = QR - 0.1, r0 = QR - (a % 30 ? 4 : 8), s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180); quad += g.seg([QX + r0 * s, QY + 4, QZ + r0 * c], [QX + r1 * s, QY + 4, QZ + r1 * c], a % 30 ? "lo" : "mid", "start"); }
    const pat = hex(X0, X1, Y0, Y1, 13), CX = 104, CY = -8, NP = 12;
    const base = g.table() + g.rail(R0, R1, RY, 25, 5, NAMES.cone) + quad
      + g.box(CX - 6, CY - 5, 0, 24, 26, 5, { r: 2 }) + g.dots([[CX - 3, CY + 18, 5], [CX + 15, CY + 18, 5]]) + g.box(CX, CY, 5, 10, 14, TOP + 66 - 5, { r: 1 }) + g.box(CX - 1.4, CY - 1.4, TOP + 66, 12.8, 16.8, 3, { r: 1 }) + g.knob(CX + 5, CY + 7, TOP + 69, 3.4, 3);
    const block = (z, h, holed, x1) => wrap("glass", S(k.slabOf({ x: X0, y: Y0, w: x1 - X0, d: Y1 - Y0, r: 0.6 }, z, h, P, 2, 0.4), { tone: "mid" }) + (holed ? g.cuts(pat, 3.9, { x0: X0, x1, y0: Y0, y1: Y1 }, z, z + h) + g.clip("t" + z, [[X0, Y0, z + h], [x1, Y0, z + h], [x1, Y1, z + h], [X0, Y1, z + h]]) + `<g clip-path="url(#cone-t${z})">${pat.filter(([x]) => x < x1 + 6).map(([x, y]) => g.mouth(x, y, 3.9, z + h, 18)).join("")}</g>` + L(k.planOutline({ x: X0, y: Y0, w: x1 - X0, d: Y1 - Y0, r: 0.6 }, z + h, P, 2), { tone: "mid" }) : ""));
    return {
      base,
      draw(v, o) {
        const th = ((o.guided ? 90 : o.angle) * Math.PI) / 180, s = Math.sin(th), c = Math.cos(th), len = QR - 12, y = QY + 4.6;
        const arm = wrap("ir", g.shape([[QX - 2 * c, y, QZ + 2 * s], [QX + len * s - 2 * c, y, QZ + len * c + 2 * s], [QX + (len + 7) * s, y, QZ + (len + 7) * c], [QX + len * s + 2 * c, y, QZ + len * c - 2 * s], [QX + 2 * c, y, QZ - 2 * s]].map(([a, b, z]) => [a, b, Math.max(QZ - 2, z)]), "arm") + g.faceRing(QX, y, QZ, 2.6, "lit"));
        const under = v.back === "air" ? [X0 + 6, X1 - 18].map((x) => g.box(x, Y0 + 2, 0, 12, Y1 - Y0 - 4, Z, { r: 1.5 })).join("") : block(0, Z, v.back === "holed", X1);
        const slab = wrap("si", S(k.slabOf({ x: X0, y: Y0, w: X1 - X0, d: Y1 - Y0, r: 0.6 }, Z, T, P, 2, 0.4), { tone: "hi" }) + g.cuts(pat, 3.9, { x0: X0, x1: X1, y0: Y0, y1: Y1 }, Z, TOP) + g.clip("top", [[X0, Y0, TOP], [X1, Y0, TOP], [X1, Y1, TOP], [X0, Y1, TOP]]) + `<g clip-path="url(#cone-top)">${pat.map(([x, yy]) => g.mouth(x, yy, 3.9, TOP, 18)).join("")}</g>` + L(k.planOutline({ x: X0, y: Y0, w: X1 - X0, d: Y1 - Y0, r: 0.6 }, TOP, P, 2), { tone: "hi" }));
        // ripples on the slab: true spacing along x for period 13
        const wl = 13 / v.k, marks = []; for (let x = X0 + 34; x < X1 - 2; x += wl) marks.push(g.shape([[x, Y0 + 14, TOP], [x + Math.min(wl / 2, X1 - x), Y0 + 14, TOP], [x + Math.min(wl / 2, X1 - x), Y0 + 21, TOP], [x, Y0 + 21, TOP]], "beam"));
        const cover = v.back === "air" ? "" : block(TOP, 15, v.back === "holed", X0 + 30);
        const comb = range(NP).map((i) => { const h = 3 + i * 5.2, f = o.guided ? Math.exp(-(h / 13) / o.decay) : 1, l = 2 + 28 * f; return g.box(CX - l, CY + 4, TOP + h - 1.2, l, 5, 2.4, { r: 0.5, bevel: 0, lit: i === 0 }); }).join("");
        return arm + under + slab + marks.join("") + cover + wrap("ir", comb) + g.zone(X(o.gapLo), X(o.gapHi), RY) + g.pin(X(o.line), RY - 1.4) + g.cursor(X(v.f), RY);
      },
    };
  })();

  // ---------- 3. sample on a height gauge ----------
  const slab = (() => {
    const g = bench(82, "slab"), { P } = g, A = 17, X0 = -52, Y0 = -48, NX = 7, NY = 6, WX = NX * A, WY = NY * A, Z = 12, GX = -118, GY = -20, CX = 104, CY = -44, CH = 88, HH = 62;
    const base0 = g.table() + g.sign(-104, 54, 74) + range(3).map((i) => L(k.lineOnTop([-98, 57 + i * 2.6], [-98 + 60 - i * 9, 57 + i * 2.6], 0.9, P), { tone: "lo", free: true })).join("")
      + g.box(GX - 12, GY - 12, 0, 34, 34, 7, { r: 3, bevel: 0.8 }) + g.dots([[GX - 8, GY + 18, 7], [GX + 18, GY + 18, 7], [GX + 18, GY - 8, 7]]) + g.box(GX, GY, 7, 11, 9, 70, { r: 0.8 });
    let ticks = ""; for (let i = 0; i <= 30; i++) ticks += g.seg([GX + 11 - (i % 5 ? 3 : i % 10 ? 4.5 : 6.5), GY + 9, Z + (i * A) / 10], [GX + 11, GY + 9, Z + (i * A) / 10], i % 10 ? "lo" : "mid", "start");
    const base = base0 + ticks + g.seg([GX + 11, GY + 9, 7], [GX + 11, GY + 9, 77], "mid") + g.box(GX - 1.4, GY - 1.4, 77, 13.8, 11.8, 3, { r: 1 }) + g.knob(GX + 5.5, GY + 4.5, 80, 3, 3) + g.column(CX, CY, CH, 40, 10)
      + g.box(X0 - 9, Y0 - 9, 0, WX + 18, WY + 18, 7, { r: 4, bevel: 0.8 }) + g.dots([[X0 - 5, Y0 + WY + 5, 7], [X0 + WX + 5, Y0 + WY + 5, 7], [X0 + WX + 5, Y0 - 5, 7]]) + g.box(X0 - 3, Y0 - 3, 7, WX + 6, WY + 6, Z - 7, { r: 2 });
    const spots = range(NX).flatMap((i) => range(NY).map((j) => [X0 + (i + 0.5) * A, Y0 + (j + 0.5) * A])), corner = (z) => [[X0, Y0, z], [X0 + WX, Y0, z], [X0 + WX, Y0 + WY, z], [X0, Y0 + WY, z]];
    return {
      base,
      draw(v, o) {
        const h = v.h * A, z = Z + h, jaw = g.box(GX - 2, GY - 2, z - 3 + 3, 15, 13, 9, { r: 1.2, lit: true }) + g.cyl(GX + 5.5, GY + 13, 2.6, z + 2, 5, { steps: 18 }) + g.box(GX + 13, GY + 1, z, X0 - GX - 13 + 8, 7, 3, { r: 0.8, lit: true });
        const sample = v.kind === "rods" ? g.deep(spots, ([x, y]) => S(k.cylinder(x, y, 0.2 * A, Z, h, P, 20), { tone: "hi" })) : S(k.slabOf({ x: X0, y: Y0, w: WX, d: WY, r: 0.6 }, Z, h, P, 2, 0.4), { tone: "hi" }) + g.cuts(hex(X0, X0 + WX, Y0, Y0 + WY, A), 0.45 * A, { x0: X0, x1: X0 + WX, y0: Y0, y1: Y0 + WY }, Z, z) + g.clip("top", corner(z)) + `<g clip-path="url(#slab-top)">${hex(X0, X0 + WX, Y0, Y0 + WY, A).map(([x, y]) => g.mouth(x, y, 0.45 * A, z)).join("")}</g>` + L(k.planOutline({ x: X0, y: Y0, w: WX, d: WY, r: 0.6 }, z, P, 2), { tone: "hi" });
        const rule = g.box(78, 34, 0, 16, 16, Z, { r: 2 }) + wrap("brass", g.cyl(86, 42, 4.4, Z, o.rule * A, { steps: 24 }));
        return wrap("si", sample) + wrap("ir", jaw) + g.sleeve(CX, CY, CH, o.gap / 40) + rule;
      },
    };
  })();

  // ---------- 4. field of rods with one changed row ----------
  const guide = (() => {
    const g = bench(54, "guide"), { P } = g, A = 18, NX = 11, NY = 5, X0 = -120, Y0 = -57, Z = 14, HT = 2 * A, R0 = -128, R1 = 128, RY = 55, X = (f) => lerp(R0, R1, clamp((f - 0.32) / 0.14, 0, 1));
    const [m, needle] = g.meter(94, -64, 0, 48, 16, 50, 10, 5), WX = NX * A, WY = NY * A;
    const spots = range(NX).flatMap((i) => range(NY).map((j) => [X0 + (i + 0.5) * A, Y0 + (j + 0.5) * A, i, j - 2]));
    const base = g.table() + g.rail(R0, R1, RY, 28, 4, NAMES.guide) + m + g.box(X0 - 7, Y0 - 5, 0, WX + 14, WY + 10, 5, { r: 3, bevel: 0.8 }) + g.dots([[X0 - 3.5, Y0 + WY + 1.5, 5], [X0 + WX + 3.5, Y0 + WY + 1.5, 5], [X0 + WX + 3.5, Y0 - 1.5, 5]]);
    return {
      base, alive: true,
      draw(v, o, t) {
        const on = o.count > 0;
        const rods = g.deep(spots, ([x, y, i, j]) => {
          const r = (j ? 0.2 : v.r) * A, amp = on && !j ? Math.cos(TAU * v.k * (i - 5) - t * 1.6) : 0, foot = wrap("glass", S(k.cylinder(x, y, r, 5, Z - 5, P, 18), { tone: "mid" }));
          return foot + (on && !j ? `<g class="wave" style="--w:${Math.round(Math.abs(amp) * 100)}%;--c:var(--${amp > 0 ? "warm" : "cool"})">${S(k.cylinder(x, y, r, Z, HT, P, 20), { tone: "hi" })}</g>` : wrap("si", S(k.cylinder(x, y, r, Z, HT, P, 20), { tone: "hi" })));
        });
        return rods + needle(o.fd) + (o.hi > o.lo ? g.zone(X(o.lo), X(o.hi), RY) : "") + g.cursor(on ? X(o.f) : R0, RY);
      },
    };
  })();

  // ---------- 5. cavity with three collecting tubes ----------
  const budget = (() => {
    const g = bench(62, "budget"), { P } = g, A = 8.6, CX = -56, CY = -4, Z = 9, HT = 2 * A, TX = [50, 82, 114], TY = 26, TH = 62;
    const [m, needle] = g.meter(66, -66, 0, 62, 18, 62, 20, 4), R = 7 * A + A / 2;
    const base = g.table() + m + g.box(CX - R - 6, CY - R - 6, 0, 2 * R + 12, 2 * R + 12, 5, { r: 4, bevel: 0.8 }) + g.dots([[CX - R - 2, CY + R + 2, 5], [CX + R + 2, CY + R + 2, 5], [CX + R + 2, CY - R - 2, 5]]) + g.box(CX - R, CY - R, 5, 2 * R, 2 * R, Z - 5, { r: 2 })
      + L(k.planOutline({ x: CX - R + 2, y: CY - R + 2, w: 2 * R - 4, d: 2 * R - 4, r: 2 }, Z, P, 3), { tone: "faint" }) + g.box(36, TY - 14, 0, 98, 30, 5, { r: 3, bevel: 0.8 }) + g.dots([[40, TY + 12, 5], [130, TY + 12, 5], [130, TY - 10, 5]]) + TX.map((x, i) => g.topText(x, TY + 29, 0, NAMES.budget[i], 8)).join("");
    return {
      base,
      draw(v, o) {
        const n = Math.round(v.rings), list = range(2 * n + 1).flatMap((i) => range(2 * n + 1).map((j) => [CX + (i - n) * A, CY + (j - n) * A, Math.abs(i - n) + Math.abs(j - n)]));
        const rods = g.deep(list, ([x, y, d]) => wrap(d <= 1 ? "ir" : "si", S(k.cylinder(x, y, 0.2 * A, Z, HT, P, 12), { tone: "hi", lit: d <= 1 })));
        const tube = (x, f, main) => {
          const h = TH * clamp(f, 0, 1); let s = g.cyl(x, TY, 11, 5, 3, { steps: 36 });
          if (h > 0.3) s += wrap(main ? "ir" : "drain", S(k.cylinder(x, TY, 7.4, 8, h, P, 32), { tone: "hi", lit: main }));
          s += `<path class="tubeglass" d="${k.cylinder(x, TY, 8.6, 8, TH, P, 36).outline}"/>` + L(k.sideArc(x, TY, 8.6, 8 + TH / 4, P, 24) + k.sideArc(x, TY, 8.6, 8 + TH / 2, P, 24) + k.sideArc(x, TY, 8.6, 8 + (3 * TH) / 4, P, 24), { tone: "lo" });
          return s + L(k.ring(x, TY, 8.6, 8 + TH, P, 36), { tone: "mid" });
        };
        return needle(decade(o.Q, 1, 6)) + rods + tube(TX[0], o.upShare) + tube(TX[1], o.sideShare) + tube(TX[2], o.devShare, true);
      },
    };
  })();

  // ---------- 6. turntable with a ring of posts ----------
  const cancel = (() => {
    const g = bench(56, "cancel"), { P } = g, CX = -44, CY = 0, R = 68, Z = 10, A = 9.6, N = 11, QX = 104, QY = -30, QH = 84, POSTS = 72;
    const ticks = k.radialTicks(CX, CY, R + 4.8, 72, 6, Z, [1.8, 3.6], P);
    const base = g.table() + g.cyl(CX, CY, R + 1, 0, 4, { steps: 80 }) + g.cyl(CX, CY, R + 5, 4, Z - 4, { steps: 96, bevel: 0.8 }) + L(k.sideArc(CX, CY, R + 5, 7, P, 64), { tone: "faint" }) + L(ticks.minor, { tone: "lo" }) + L(ticks.major, { tone: "mid" }) + L(k.ring(CX, CY, R - 10, Z, P, 96), { tone: "faint" })
      + g.column(QX, QY, QH, 16, 4) + g.sign(66, 50, 62) + range(3).map((i) => L(k.lineOnTop([72, 53 + i * 2.6], [122 - i * 8, 53 + i * 2.6], 0.9, P), { tone: "lo", free: true })).join("");
    const sleeveAt = (o) => g.sleeve(QX, QY, QH, decade(o.Q, 1, 5));
    return {
      base,
      draw(v, o) {
        const posts = range(POSTS).map((i) => { const a = (i * TAU) / POSTS, d = (i * 360) / POSTS, q = d > 180 ? 360 - d : d, e = q > 90 ? 180 - q : q, j = Math.min(17.999, e / 5), n = Math.floor(j), p = o.pattern[n] + (o.pattern[n + 1] - o.pattern[n]) * (j - n); return [CX + (R - 4) * Math.cos(a), CY + (R - 4) * Math.sin(a), "p", p]; });
        const rods = range(N).map((i) => [CX + (i - 5) * A, CY, "r", i === 5 ? v.rd : 0.2, i]);
        return g.deep([...posts, ...rods], ([x, y, kind, q, i]) => kind === "p" ? wrap("ir", S(k.cylinder(x, y, 1.7, Z, 1 + 34 * q, P, 12), { tone: "mid", lit: q > 0.5 })) : wrap(i === 5 ? "ir" : "si", S(k.cylinder(x, y, q * A, Z, 20, P, 22), { tone: "hi", lit: i === 5 }))) + sleeveAt(o);
      },
    };
  })();

  // ---------- 7. rods under a microscope ----------
  const disorder = (() => {
    const g = bench(84, "disorder"), { P } = g, A = 17.4, N = 13, X0 = -126, Y = 14, Z = 9, C1 = 98, C2 = 122, CY = -44, CH = 88, MX = -30, MY = -46;
    // fixed random numbers so the sample does not jump about
    let s = 7; const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, gauss = () => clamp(Math.sqrt(-2 * Math.log(u())) * Math.cos(TAU * u()), -2.2, 2.2), noise = range(N).map(() => [gauss(), gauss(), gauss()]), WX = N * A;
    const base = g.table() + g.box(X0 - 8, Y - 24, 0, WX + 16, 48, 6, { r: 4, bevel: 0.8 }) + g.dots([[X0 - 4, Y + 20, 6], [X0 + WX + 4, Y + 20, 6], [X0 + WX + 4, Y - 20, 6]]) + g.box(X0 - 2, Y - 18, 6, WX + 4, 36, Z - 6, { r: 2 })
      + g.column(C1, CY, CH, 16, 4, 11) + g.column(C2, CY, CH, 16, 4, 11)
      // microscope: foot, pillar, arm and barrel, standing behind the sample
      + g.box(MX - 22, MY - 18, 0, 44, 30, 7, { r: 4, bevel: 0.8 }) + g.dots([[MX - 17, MY + 7, 7], [MX + 17, MY + 7, 7]]) + g.box(MX - 7, MY - 10, 7, 14, 12, 92, { r: 1.5 }) + g.seg([MX - 3, MY + 2, 7], [MX - 3, MY + 2, 99], "faint") + g.seg([MX + 3, MY + 2, 7], [MX + 3, MY + 2, 99], "faint")
      + g.box(MX - 8.5, MY - 11.5, 99, 17, 15, 3, { r: 1.5 }) + g.box(MX - 9, MY - 12, 74, 18, 17, 14, { r: 2 }) + g.knob(MX + 14, MY - 2, 76, 4, 6)
      + g.box(-126, 50, 0, 200, 14, 5, { r: 2, bevel: 0.6 });
    const over = g.box(MX - 5, MY + 5, 77, 10, 34, 8, { r: 1.5 }) + g.cyl(MX, Y - 12, 6, 62, 14, { steps: 28 }) + g.cyl(MX, Y - 12, 4, 56, 6, { steps: 24 }) + g.cyl(MX, Y - 12, 8, 76, 14, { steps: 32, bevel: 0.6 }) + g.cyl(MX, Y - 12, 6, 90, 14, { steps: 28 }) + g.cyl(MX, Y - 12, 7.4, 104, 5, { steps: 28 }) + L(k.knurl(MX, Y - 12, 8, 78, 84, 30, P), { tone: "lo" }) + L(k.sideArc(MX, Y - 12, 8, 78, P, 32) + k.sideArc(MX, Y - 12, 8, 84, P, 32), { tone: "lo" });
    return {
      base,
      draw(v, o) {
        const e = 8 / o.a, mid = 6, rd = { a35: 0.35, a38: 0.38, a40: 0.4 }[v.cav];
        const list = range(N).map((i) => { const [p, q, w] = noise[i], x = X0 + (i + 0.5) * A; return [x, Y, x + p * v.sp * e * A, Y + q * v.sp * e * A, Math.max(0.05, (i === mid ? rd : 0.2) + w * v.sr * e) * A, i]; });
        const marks = L(list.map(([x, y, , , , i]) => k.ring(x, y, (i === mid ? rd : 0.2) * A, Z, P, 24)).join(""), { tone: "hi" });
        const rods = g.deep(list.map((q) => [q[2], q[3], q]), ([x, y, q]) => wrap(q[5] === mid ? "ir" : "si", S(k.cylinder(x, y, q[4], Z, 22, P, 24), { tone: "hi", lit: q[5] === mid })));
        const w = 192 * clamp(o.share, 0, 1), bar = L(k.planOutline({ x: -122, y: 53, w: 192, d: 8, r: 1 }, 5, P, 3), { tone: "lo" }) + (w > 1 ? wrap("drain", g.box(-122, 53, 5, w, 8, 3, { r: 1, bevel: 0, tone: "hi" })) : "");
        return marks + rods + over + g.sleeve(C1, CY, CH, decade(o.Q0, 1, 5), 11, false) + g.sleeve(C2, CY, CH, decade(o.Q, 1, 5), 11) + bar;
      },
    };
  })();

  // ---------- 8. layered crystal, cut back in steps ----------
  const stack = (() => {
    const g = bench(92, "stack"), { P } = g, A = 40, D = A / Math.sqrt(3), PITCH = A * Math.SQRT1_2, LL = PITCH * Math.sqrt(3), X0 = -92, X1 = 74, Y1 = 40, Y0 = Y1 - 3 * PITCH, SUB = 50, N = 4, STEP = 36, Z = 6;
    const left = (i) => X0 + i * STEP, top = (i) => Z + SUB + i * D, GX = 108, GY = -46, GH = 100, EX = -132, EY = 2;
    const base = g.table() + g.box(X0 - 7, Y0 - 7, 0, X1 - X0 + 14, Y1 - Y0 + 14, Z, { r: 4, bevel: 0.8 }) + g.dots([[X0 - 3.5, Y1 + 3.5, Z], [X1 + 3.5, Y1 + 3.5, Z], [X1 + 3.5, Y0 - 3.5, Z]]) + g.column(GX, GY, GH, 25, 5)
      + g.box(EX - 8, EY - 10, 0, 32, 34, 5, { r: 3, bevel: 0.8 }) + g.dots([[EX - 4, EY + 20, 5], [EX + 20, EY + 20, 5]]);
    const F0 = g.at([0, Y1, 0]), FX = g.at([1, Y1, 0]), FZ = g.at([0, Y1, 1]), matrix = `matrix(${[FX[0] - F0[0], FX[1] - F0[1], F0[0] - FZ[0], F0[1] - FZ[1], F0[0], F0[1]].map((q) => q.toFixed(4)).join(" ")})`; // front face: (x, -z)
    return {
      base,
      draw(v, o) {
        const r = v.r * A, h = v.h * A; let s = "";
        for (let i = 0; i < N; i++) {
          const x0 = left(i), z0 = i ? top(i - 1) : Z, z1 = top(i), xe = i < N - 1 ? left(i + 1) : X1, off = X0 + 6 + (LL * (i % 3)) / 3;
          s += S(k.slabOf({ x: x0, y: Y0, w: X1 - x0, d: Y1 - Y0, r: 0.3 }, z0, z1 - z0, P, 2, 0.3), { tone: "hi" }) + g.clip("s" + i, [[x0, Y0, z1], [xe, Y0, z1], [xe, Y1, z1], [x0, Y1, z1]]);
          let m = ""; for (let n = -1; n < 5; n++) for (let j = 0; j < 4; j++) for (const [dx, dy] of [[0, 0], [LL / 2, PITCH / 2]]) { const x = off + n * LL + dx, y = Y1 - j * PITCH - dy; if (x > x0 - r && x < xe + r) m += g.mouth(x, y, r, z1); }
          s += `<g clip-path="url(#stack-s${i})">${m}</g>` + L(k.planOutline({ x: x0, y: Y0, w: X1 - x0, d: Y1 - Y0, r: 0.3 }, z1, P, 2), { tone: "hi" });
        }
        // holes cut open on the front and right faces
        let cuts = "";
        for (let i = 0; i < N; i++) for (let n = -1; n < 5; n++) { const x = X0 + 6 + (LL * (i % 3)) / 3 + n * LL, a = Math.max(left(i), x - r), b = Math.min(X1, x + r); if (b > a) cuts += `<rect class="cut" x="${a.toFixed(2)}" y="${(-top(i)).toFixed(2)}" width="${(b - a).toFixed(2)}" height="${h.toFixed(2)}"/>`; }
        const holesOf = (i) => { const list = [], off = X0 + 6 + (LL * (i % 3)) / 3; for (let n = -1; n < 5; n++) for (let j = 0; j < 4; j++) list.push([off + n * LL, Y1 - j * PITCH], [off + n * LL + LL / 2, Y1 - j * PITCH - PITCH / 2]); return list; };
        const side = range(N).map((i) => g.cuts(holesOf(i), r, { x0: X1, x1: X1, y0: Y0, y1: Y1 }, top(i) - h, top(i))).join("") + L(range(N).map((i) => k.segment([X1, Y0, top(i)], [X1, Y1, top(i)], P)).join(""), { tone: "hi" });
        const outline = range(N).map((i) => `M${left(i)} ${-(i ? top(i - 1) : Z)}V${-top(i)}H${i < N - 1 ? left(i + 1) : X1}`).join("") + `M${X1} ${-top(N - 1)}V${-Z}H${X0}`;
        // depth probe: rod as long as the hole beside a block as thick as a layer
        const probe = g.box(EX - 4, EY - 4, 5, 10, 24, D, { r: 0.8 }) + L(k.sideSeam({ x: EX - 4, y: EY - 4, w: 10, d: 24, r: 0.8 }, 5 + D / 2, P, 3), { tone: "faint" }) + wrap("ir", g.cyl(EX + 16, EY + 10, 5, 5, h, { lit: true, steps: 26 }));
        return probe + wrap("si", s + side) + `<g transform="${matrix}" class="section">${cuts}<path class="sectionline" d="${outline}"/></g>` + g.sleeve(GX, GY, GH, o.gap / 25);
      },
    };
  })();

  return { holes, cone, slab, guide, budget, cancel, disorder, stack };
}
