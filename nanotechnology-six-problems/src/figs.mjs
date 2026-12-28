// Six machines drawn with the anatomy kit. draw(v) takes eased inputs plus the model's outputs.
export function makeFigs(k, M, NAMES) {
  const W = 640, H = 430, A = 58;
  const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const tint = (c, svg, power = 100) => `<g style="--c:${c};--pw:${power}%" class="tint">${svg}</g>`;

  function kit(P) {
    const at = (p) => k.iso(p, P);
    const box = (x, y, z, w, d, h, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 1.2 }, z, h, P, o.steps ?? 3, o.bevel ?? 0.4), { tone: "mid", ...o });
    const cyl = (x, y, r, z, h, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), { tone: "mid", ...o });
    const dots = (list, o) => D(list.map(at), { size: 0.55, ...o });
    const seg = (a, b, tone = "lo", free) => L(k.segment(a, b, P), { tone, free });
    const wall = (y, pts, tone = "lo", closed = true) => L(k.pathOf(pts.map(([x, z]) => at([x, y, z])), closed), { tone });
    const wallCircle = (x, y, z, r, tone) => wall(y, Array.from({ length: 48 }, (_, i) => [x + r * Math.cos(i * Math.PI / 24), z + r * Math.sin(i * Math.PI / 24)]), tone);
    const text = (x, y, z, t, size = 5, tone = "mid", anchor = "middle") => k.faceTextSvg(k.sideMatrix([x, y], z, P, "left"), t, { size, tone, anchor });
    const topText = (x, y, z, t, size = 5, tone = "mid", anchor = "middle") => k.faceTextSvg(k.topMatrix([x, y], z, P, "x"), t, { size, tone, anchor });
    const ball = (p, r, cls = "") => { const [x, y] = at(p), s = r * P.scale * Math.sqrt(1.6); return `<g class="ball ${cls}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" class="b0"/><circle cx="${(x - s * 0.22).toFixed(1)}" cy="${(y - s * 0.24).toFixed(1)}" r="${(s * 0.62).toFixed(1)}" class="b1"/><circle cx="${(x - s * 0.34).toFixed(1)}" cy="${(y - s * 0.38).toFixed(1)}" r="${(s * 0.24).toFixed(1)}" class="b2"/></g>`; };
    const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], a[2] ?? 0], P) - k.depthOf([b[0], b[1], b[2] ?? 0], P));
    const knob = (x, y, z, r, h, turn = 0) => cyl(x, y, r + 1.6, z, 1.2) + cyl(x, y, r, z + 1.2, h) + L(k.knurl(x, y, r, z + 1.2, z + 1.2 + h, 32, P), { tone: "lo" }) + L(k.lineOnTop([x, y], [x + r * Math.sin(turn), y - r * Math.cos(turn)], z + 1.2 + h, P), { tone: "hi" }) + dots([[x, y, z + 1.2 + h]], { tone: "hi" });
    const bench = (B) => {
      let o = `<path class="iso-halo" d="${k.haloOf(B, -17, 12, P)}"/>`;
      for (const [x, y] of byDepth(k.corners(B, 20))) o += cyl(x, y, 7, -17, 1.6, { tone: "lo" }) + cyl(x, y, 5.4, -15.4, 3.4);
      o += S(k.slabOf(B, -12, 12, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(B, -8.5, P, 8), { tone: "faint" }) });
      o += L(k.planOutline(k.insetPlan(B, 4.5), 0, P), { tone: "faint" });
      const c = k.corners(B, 10);
      o += L(c.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }) + dots(c.map(([x, y]) => [x, y, 0]));
      return o;
    };
    // a log or linear scale lying on the bench, with a sliding pointer
    const rail = (x0, x1, y, n, every, zone) => {
      let o = S(k.slabOf({ x: x0 - 5, y, w: x1 - x0 + 10, d: 10, r: 1.4 }, 0, 2.2, P, 3, 0.4), { tone: "mid" });
      if (zone) o += tint("var(--ruby)", box(x0 + (x1 - x0) * zone[0], y + 6.4, 2.2, (x1 - x0) * (zone[1] - zone[0]), 2.8, 0.8, { r: 0.3, bevel: 0 }));
      const step = (x1 - x0) / n, t = k.topTicks(x0, x1 + 0.01, step, every, y + 0.4, 2.2, [2.2, 4.2], P);
      return o + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + [x0 - 7, x1 + 5].map((x) => box(x, y - 1, 0, 3.4, 12, 5, { r: 0.8 })).join("") + dots([[x0 - 5.3, y + 5, 5], [x1 + 6.7, y + 5, 5]]);
    };
    const cursor = (x, y) => box(x - 3.4, y - 1.4, 2.2, 6.8, 12.8, 3, { lit: true }) + box(x - 1.6, y + 1, 5.2, 3.2, 7, 4, { lit: true, r: 0.8 }) + L(k.lineOnTop([x, y - 1.4], [x, y + 11.4], 5.3, P), { tone: "lit" });
    // a standing column with tick marks on its front face and a sleeve that rides up and down
    const column = (x, y, h, ticks, w = 13) => {
      let o = box(x - 4, y - 4, 0, w + 8, 18, 4, { r: 2 }) + dots([[x - 1.6, y + 11.6, 4], [x + w + 1.6, y + 11.6, 4], [x + w + 1.6, y - 1.6, 4]]);
      o += box(x, y, 4, w, 10, h, { r: 0.6, bevel: 0.3 });
      for (const [f, big] of ticks) o += seg([x + w - (big ? 5.5 : 3), y + 10, 4 + h * f], [x + w, y + 10, 4 + h * f], big ? "mid" : "lo", true);
      return o + box(x - 1.4, y - 1.4, 4 + h, w + 2.8, 12.8, 3, { r: 1 }) + dots([[x + w / 2, y + 5, 7 + h]]);
    };
    const sleeve = (x, y, h, f, w = 13, o = {}) => { const z = 4 + clamp(f, 0, 1) * (h - 5); return box(x - 1.8, y - 1.8, z, w + 3.6, 13.6, 5, { lit: true, r: 1, ...o }) + seg([x - 1.8, y + 11.8, z + 2.5], [x + w + 1.8, y + 11.8, z + 2.5], "lit", true); };
    const ends = (x0, x1, y, a, b, mid) => topText(x0 + 9, y - 6, 0, a, 8, "hi", "start") + topText(x1 - 9, y - 6, 0, b, 8, "hi", "end") + (mid ? topText(...mid, 8, "hi") : "");
    const foot = (x, y, t) => topText(x + 6.5, y + 26, 0, t, 8, "hi");
    const plate = (x, y, w) => box(x, y, 0, w, 11, 0.9, { r: 1, bevel: 0, tone: "lo" }) + [0.8, 0.6, 0.7].map((f, i) => L(k.lineOnTop([x + 4, y + 3 + i * 2.6], [x + 4 + (w - 8) * f, y + 3 + i * 2.6], 0.9, P), { tone: "lo", free: true })).join("");
    // panel meter: box with a round dial on its front face
    const meter = (x, y, z, w, d, h, frac, r = Math.min(w, h) * 0.36) => {
      const cx = x + w / 2, cz = z + h / 2 + 1, f = y + d, ang = (t) => (210 - 240 * t) * Math.PI / 180;
      let o = box(x, y, z, w, d, h, { r: 2, bevel: 0.8 }) + wallCircle(cx, f, cz, r + 2.2, "mid") + wallCircle(cx, f, cz, r, "hi");
      for (let i = 0; i <= 16; i++) { const a = ang(i / 16), q = r - 0.6, p = q - (i % 2 ? 1.6 : 3.2); o += seg([cx + p * Math.cos(a), f, cz + p * Math.sin(a)], [cx + q * Math.cos(a), f, cz + q * Math.sin(a)], i % 2 ? "lo" : "mid", "start"); }
      const a = ang(clamp(frac, 0, 1));
      o += `<g class="needle">${seg([cx - 3 * Math.cos(a), f, cz - 3 * Math.sin(a)], [cx + (r - 3) * Math.cos(a), f, cz + (r - 3) * Math.sin(a)], "lit", true)}</g>` + wallCircle(cx, f, cz, 1.4, "hi");
      return o + dots([[x + 3, f, z + 3], [x + w - 3, f, z + 3], [x + 3, f, z + h - 3], [x + w - 3, f, z + h - 3]]);
    };
    return { P, at, box, cyl, dots, seg, wall, wallCircle, text, topText, ball, byDepth, knob, bench, rail, cursor, column, sleeve, plate, meter, ends, foot };
  }
  const B = { x: -150, y: -74, w: 300, d: 148, r: 9 };
  const cam = (top, az = A) => k.fitProjection([...k.boxCorners(B, -17, 0), [B.x + 20, B.y + 10, top], [B.x + B.w - 20, B.y + 10, top]], W, H, { pad: 16, azimuth: az });
  const every = (n, m) => Array.from({ length: n + 1 }, (_, i) => [i / n, i % m === 0]);

  // ---------- 1. cutting table ----------
  const cube = (() => {
    const g = kit(cam(128)), { P } = g, X = -42, Y = -10, T = 14, R0 = -128, R1 = 128, SIDE = 60, CX = 108, CY = -52, CH = 104;
    const base = g.bench(B) + g.rail(R0, R1, 55, 27, 3, [7 / 9, 1]) + g.ends(R0, R1, 55, ...NAMES.cube.rail) + g.plate(66, 12, 34)
      + g.column(CX, CY, CH, every(30, 10)) + g.foot(CX, CY, NAMES.cube.column)
      // rear uprights of the wire cutter
      + [X - 50, X + 50].map((x) => g.box(x - 9, Y - 47, 0, 18, 16, 5, { r: 2 }) + g.dots([[x - 6, Y - 34, 5], [x + 6, Y - 34, 5]]) + g.box(x - 4, Y - 43, 5, 8, 8, 112, { r: 1 }) + g.seg([x - 2, Y - 35, 5], [x - 2, Y - 35, 117], "faint")).join("")
      + g.box(X - 58, Y - 45, 117, 116, 12, 7, { r: 1.5, bevel: 0.8 }) + g.dots([-52, -46, 46, 52].map((x) => [X + x, Y - 39, 124]))
      + g.box(X - 7, Y - 42, 124, 14, 8, 5) + g.knob(X, Y - 38, 129, 5, 3.5, 0.7)
      // table on a weighing platform
      + g.box(X - 46, Y - 32, 0, 92, 84, 6, { r: 3, bevel: 0.6 }) + g.box(X - 42, Y - 28, 6, 84, 76, 2, { r: 2, tone: "lo" }) + g.box(X - 40, Y - 26, 8, 80, 72, 6, { r: 2, bevel: 0.8 })
      + L(k.planOutline(k.insetPlan({ x: X - 40, y: Y - 26, w: 80, d: 72, r: 2 }, 3), T, P), { tone: "faint" })
      // the scale's own dial, which never moves
      + g.box(X + 58, Y + 8, 0, 30, 24, 7, { r: 3, bevel: 0.6 }) + g.cyl(X + 73, Y + 20, 10, 7, 4, { steps: 48, bevel: 0.5 })
      + L(k.radialTicks(X + 73, Y + 20, 9.2, 24, 6, 11, [1.2, 2.4], P).minor, { tone: "lo" }) + L(k.radialTicks(X + 73, Y + 20, 9.2, 24, 6, 11, [1.2, 2.4], P).major, { tone: "mid" })
      + L(k.lineOnTop([X + 73, Y + 20], [X + 78, Y + 14.5], 11.1, P), { tone: "hi", free: true }) + g.dots([[X + 73, Y + 20, 11.1]], { tone: "hi" })
      + g.box(X + 46, Y + 16, 1, 12, 6, 4, { r: 0.6 });
    const cluster = (n, o) => {
      const cls = o.nm > 100 ? "au" : o.nm >= 2 ? "ruby" : "few", x0 = X - SIDE / 2, y0 = Y - 20, out = [];
      if (o.nm < 4) {
        const m = Math.max(2, Math.round(o.across)), s = SIDE / m, r = s / 2;
        const list = [];
        for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) for (let c = 0; c < m; c++) if (a === m - 1 || b === m - 1 || c === m - 1) list.push([x0 + s * (a + 0.5), y0 + s * (b + 0.5), T + s * (c + 0.5)]);
        return g.byDepth(list).map((p) => g.ball(p, r, cls)).join("");
      }
      const per = n < 0.5 ? 1 : n < 1.5 ? 2 : 4, g1 = per > 1 ? 5 : 0, g2 = per > 2 ? 1.8 : 0;
      const s = (SIDE - g1 - (per > 2 ? 2 * g2 : 0)) / per;
      const pos = (i) => i * s + (per > 1 && i >= per / 2 ? g1 : 0) + (per > 2 ? (Math.floor(i / 2) + (i % 2)) * g2 : 0);
      for (let c = 0; c < per; c++) for (let b = 0; b < per; b++) for (let a = 0; a < per; a++) out.push([a, b, c]);
      return `<g class="${cls}">` + out.sort((p, q) => p[2] - q[2] || k.depthOf([p[0], p[1], 0], P) - k.depthOf([q[0], q[1], 0], P)).filter(([a, b, c]) => per < 4 || a > 0 || b > 0 || c > 0)
        .map(([a, b, c]) => g.box(x0 + pos(a), y0 + pos(b), T + pos(c), s, s, s, { r: Math.min(1.2, s * 0.06), steps: 2, bevel: per === 4 ? 0 : 0.8, tone: "hi" })).join("") + "</g>";
    };
    const draw = (v, o) => {
      const dip = Math.sin(Math.PI * v.n) ** 2, z = 96 - dip * 16;
      const head = [X - 50, X + 50].map((x) => g.box(x - 6, Y - 45, z, 12, 12, 10, { r: 1 }) + g.dots([[x, Y - 33, z + 5]])).join("");
      const wires = [-14, 14].map((x) => `<g class="cutwire">${g.seg([X - 47, Y + 10 + x, z + 5], [X + 47, Y + 10 + x, z + 5], "lit")}</g>`).join("") + g.dots([-14, 14].flatMap((x) => [[X - 47, Y + 10 + x, z + 8], [X + 50, Y + 10 + x, z + 8]]));
      const f = clamp((0 - Math.log10(o.edge)) / 9, 0, 1);
      return head + g.box(X - 53, Y - 33, z + 2, 6, 76, 6, { r: 1 }) + cluster(v.n, o) + wires + g.box(X + 47, Y - 33, z + 2, 6, 76, 6, { r: 1 }) + g.sleeve(CX, CY, CH, v.n / 30) + g.cursor(lerp(R0, R1, f), 55);
    };
    return { base, draw };
  })();

  // ---------- 2. probe station ----------
  const moore = (() => {
    const g = kit(cam(112)), { P } = g, X = -36, Y = -10, R0 = -128, R1 = 128, T = 21, SZ = 60, CX = 118, CY = -56, CH = 96;
    const probe = (x, y, dx) => g.box(x - 9, y - 9, 0, 18, 18, 8, { r: 2 }) + g.dots([[x - 6, y + 6, 8], [x + 6, y + 6, 8]]) + g.cyl(x, y, 4, 8, 26) + L(k.sideArc(x, y, 4, 22, P, 16), { tone: "faint" }) + g.box(Math.min(x, x + dx * 24) - 3, y - 3, 34, 30, 6, 5, { r: 1 }) + g.knob(x, y, 39, 4.4, 4, 0.4);
    const base = g.bench(B) + g.rail(R0, R1, 55, 18, 5) + g.ends(R0, R1, 55, ...NAMES.moore.rail) + g.plate(24, 22, 28) + g.column(CX, CY, CH, every(12, 4)) + tint("var(--ruby)", g.box(CX + 1.5, CY + 10, 4 + CH * 0.28, 3, 0.6, CH * 0.72, { r: 0.1, steps: 1, bevel: 0 })) + g.foot(CX, CY, NAMES.moore.column)
      + g.cyl(X, Y, 52, 0, 5, { steps: 64, bevel: 0.6 }) + g.cyl(X, Y, 46, 5, 8, { steps: 64 }) + L(k.knurl(X, Y, 46, 5, 13, 90, P), { tone: "lo" })
      + g.cyl(X, Y, 50, 13, 4, { steps: 64, bevel: 0.6 }) + L(k.radialTicks(X, Y, 49, 72, 6, 17, [1.4, 3], P).minor, { tone: "lo" }) + L(k.radialTicks(X, Y, 49, 72, 6, 17, [1.4, 3], P).major, { tone: "mid" })
      + g.box(X - 33, Y - 33, 17, 66, 66, 4, { r: 1.5, bevel: 0.7, tone: "hi" })
      + probe(-124, -52, 1) + probe(28, -56, -1)
      // coin tray and its guide posts
      + g.box(58, -30, 0, 44, 44, 4, { r: 4, bevel: 0.7 }) + L(k.ring(80, -8, 18, 4, P, 48), { tone: "lo" })
      + [[63, -25], [97, -25]].map(([x, y]) => g.cyl(x, y, 1.8, 4, 104) + g.cyl(x, y, 2.6, 108, 2)).join("");
    const draw = (v, o) => {
      const side = 2 ** (o.gens / 2), c = SZ / side, x0 = X - SZ / 2, y0 = Y - SZ / 2, out = [];
      out.push(tint("var(--gold)", g.box(x0, y0, T, SZ, SZ, 0.8, { r: 0.4, bevel: 0, tone: "hi" })));
      const z = T + 0.8, lines = [];
      for (let i = 1; i * c < SZ - 0.05; i++) { lines.push(k.lineOnTop([x0 + i * c, y0], [x0 + i * c, y0 + SZ], z, P), k.lineOnTop([x0, y0 + i * c], [x0 + SZ, y0 + i * c], z, P)); }
      out.push(L(lines.join(""), { tone: side > 24 ? "lo" : "mid" }));
      if (c > 3.4) for (let i = 0; i * c < SZ - 0.05; i++) for (let j = 0; j * c < SZ - 0.05; j++) {
        const x = x0 + i * c, y = y0 + j * c; if (x + c > x0 + SZ + 0.1 || y + c > y0 + SZ + 0.1) continue;
        out.push(L(k.planOutline({ x: x + c * 0.14, y: y + c * 0.3, w: c * 0.72, d: c * 0.4, r: c * 0.04 }, z, P, 2), { tone: "mid" }), tint("var(--ruby)", g.box(x + c * 0.42, y + c * 0.16, z, c * 0.16, c * 0.68, Math.min(4, c * 0.12), { r: 0.1, steps: 1, bevel: 0, crease: "none", tone: "hi" })));
      }
      // probe needles land on the die's edge
      const tip = (a, b) => g.seg(a, b, "lit") + g.dots([b], { size: 1.1, tone: "hi" });
      out.push(tip([-97, -52, 36], [x0 + 2, y0 + 6, z]), tip([1, -56, 36], [x0 + SZ - 4, y0 + 3, z]));
      const coins = o.cost / 2, whole = Math.floor(coins + 1e-6);
      for (let i = 0; i < whole; i++) out.push(tint("var(--gold)", g.cyl(80, -8, 15, 4 + i * 1.5, 1.5, { steps: 32, tone: i === whole - 1 ? "hi" : "mid", crease: i === whole - 1 ? "lo" : "none" })));
      if (whole) out.push(L(k.ring(80, -8, 11.5, 4 + whole * 1.5, P, 36), { tone: "mid" }));
      out.push(g.cyl(97, 9, 1.8, 4, 104) + g.cyl(97, 9, 2.6, 108, 2));
      out.push(g.sleeve(CX, CY, CH, Math.log(350 / o.feature) / Math.log(350 / 4)), g.cursor(lerp(R0, R1, v.t / 18), 55));
      return out.join("");
    };
    return { base, draw };
  })();

  // ---------- 3. wire bench ----------
  const wire = (() => {
    const g = kit(cam(104)), { P } = g, R0 = -58, R1 = 86, Y = 4, CX = 122, CY = -40, CH = 92, ZW = 34;
    const base = g.bench(B) + g.rail(R0, R1 - 20, 50, 30, 10) + g.ends(R0, R1 - 20, 50, ...NAMES.wire.rail) + g.plate(-128, 44, 34)
      + g.box(-128, -66, 0, 104, 34, 6, { r: 2 })
      + g.column(CX, CY, CH, every(10, 5)) + g.foot(CX, CY, NAMES.wire.column)
      + g.box(-20, -52, 0, 136, 7, 5, { r: 1, bevel: 0.5 }) + g.dots([-14, 30, 74, 110].map((x) => [x, -48.5, 5]))
      + g.box(-24, -50, 0, 6, 12, 14, { r: 1 })
      + [-14, 16].map((y) => g.box(-66, y, 0, 180, 6, 4, { r: 1, bevel: 0.4 })).join("")
      + g.box(-126, -14, 0, 44, 40, 6, { r: 2, bevel: 0.5 });
    const block = (x, w) => g.box(x, Y - 16, 6, w, 34, 5, { r: 1.5 }) + g.box(x + 2, Y - 12, 11, w - 4, 26, 16, { r: 1.2, bevel: 0.6 }) + L(k.planOutline({ x: x + 4, y: Y - 10, w: w - 8, d: 22, r: 1 }, 27, P, 3), { tone: "faint" });
    const cap = (x, w) => g.box(x + 3, Y - 10, 27, w - 6, 22, 20, { r: 1.2, bevel: 0.6, tone: "hi" }) + g.dots([[x + 6, Y + 9, 47], [x + w - 6, Y + 9, 47]]) + g.knob(x + w / 2, Y - 2, 47, 5, 5, 0.9);
    const draw = (v, o) => {
      const gap = lerp(R0, R1 - 20, Math.log10(v.l) / 3), th = lerp(2.4, 24, Math.log(v.d / 0.29) / Math.log(130 / 0.29)), x1 = gap + 6;
      const from = -84, to = x1 + 4, y = Y + 1 - th / 2, z = ZW + 3 - th / 2;
      let w;
      if (v.d < 1.2) {
        const r = 2.9, count = Math.max(3, Math.round((to - from) / (2 * r))), rr = (to - from) / count / 2;
        w = Array.from({ length: count }, (_, i) => g.ball([from + rr * (2 * i + 1), Y + 1, ZW + 3], rr, "au")).join("");
      } else {
        w = `<g class="au">${g.box(from, y, z, to - from, th, th, { r: Math.min(1, th * 0.1), tone: "hi", bevel: 0.3 })}</g>`;
        const lanes = Math.min(7, Math.max(1, Math.round(th / 4)));
        for (let i = 0; i < lanes; i++) { const yy = y + th * (i + 0.5) / lanes; w += L(k.lineOnTop([from, yy], [to, yy], z + th + 0.1, P), { tone: "hi", flow: true }); }
      }
      const amp = clamp((Math.log10(o.i) + 9) / 8, 0, 1);
      const back = g.box(-74, -60, 6, 26, 16, 38, { r: 1.5 }) + g.meter(-92, -62, 44, 62, 20, 54, amp, 20) + g.box(-22, -72, 0, 40, 18, 40, { r: 1.5, bevel: 0.5 }) + g.knob(-2, -63, 40, 7.5, 6, -2.2 + 4.4 * v.v / 0.1) + g.dots([[-18, -54, 5], [14, -54, 5]]);
      const tie = g.box(-118, -38, 0, 12, 24, 5, { r: 1 });
      const carriage = g.box(x1 + 9, -54, 5, 10, 11, 4, { r: 1 }) + g.box(x1 + 11, -44, 5, 6, 34, 4, { r: 0.8 }) + g.box(x1, Y - 20, 4, 30, 44, 2.4, { r: 1.5 });
      // the wire's two ends sit inside the clamps: blocks behind, wire, then the caps over its ends
      const leftX = -122, lw = 38, rw = 30;
      return back + tie + block(leftX, lw) + carriage + block(x1, rw) + w + cap(leftX, lw) + `<g>${cap(x1, rw)}</g>` + g.sleeve(CX, CY, CH, o.share) + g.cursor(gap, 50);
    };
    return { base, draw };
  })();

  // ---------- 4. dot caliper under a lamp ----------
  const dot = (() => {
    const g = kit(cam(118)), { P } = g, R0 = -128, R1 = 14, X = -56, Y = 4, CX = 122, CY = -56, CH = 104, VX = 34;
    const sizes = [2, 3, 4, 5, 6, 7];
    const base = g.bench(B) + g.rail(R0, R1, 54, 25, 5) + g.ends(R0, R1, 54, ...NAMES.dot.rail) + g.plate(98, 48, 34) + g.column(CX, CY, CH, every(18, 5)) + g.foot(CX, CY, NAMES.dot.column)
      + g.box(-136, -66, 0, 30, 22, 6, { r: 2 }) + g.box(92, -66, 0, 22, 22, 6, { r: 2 })
      + g.box(-126, -60, 6, 10, 10, 98, { r: 1.2 }) + g.box(98, -60, 6, 10, 10, 98, { r: 1.2 })
      + g.seg([-122, -50, 6], [-122, -50, 104], "faint") + g.seg([102, -50, 6], [102, -50, 104], "faint")
      + g.dots([[-131, -48, 6], [-111, -48, 6], [97, -48, 6], [110, -48, 6]])
      + g.box(-126, 0, 0, 142, 8, 5, { r: 1.2, bevel: 0.5 }) + g.dots([[-121, 4, 5], [11, 4, 5]])
      + g.cyl(X, Y, 13, 5, 3) + g.cyl(X, Y, 9, 8, 4, { bevel: 0.4 })
      + g.box(VX - 10, -26, 0, 76, 58, 5, { r: 3, bevel: 0.6 }) + g.dots([[VX - 5, 27, 5], [VX + 61, 27, 5], [VX + 61, -21, 5]]);
    const draw = (v, o) => {
      const c = M.rgbOf(o.wave), lampC = v.lamp < 400 ? "rgb(120,90,255)" : M.rgbOf(v.lamp), r = lerp(8, 26, (v.d - 2) / 5), zc = 12 + r, out = [];
      out.push(g.box(-130, -64, 104, 246, 20, 12, { r: 3, bevel: 0.8 }), g.dots([[-124, -47, 116], [110, -47, 116], [-7, -47, 116]]), g.knob(70, -54, 116, 6, 4, (v.lamp - 365) / 60));
      out.push(tint(lampC, g.box(-104, -44, 105.5, 190, 5, 8, { r: 2, tone: "hi" })), [-108, 86].map((x) => g.box(x, -44.6, 104.5, 5, 7, 10, { r: 1 })).join(""));
      // caliper jaws: the far jaw, the dot, then the near jaw
      const jaw = (x) => g.box(x, Y - 8, 5, 7, 16, 9, { r: 1 }) + g.box(x + 1.4, Y - 4, 14, 4.2, 8, zc + 4 - 14, { r: 0.8, tone: "hi" }) + g.dots([[x + 3.5, Y + 6, 14]]);
      out.push(jaw(X - r - 5.8));
      if (o.glows) { const [x, y] = g.at([X, Y, zc]); out.push(`<circle class="glow" cx="${x}" cy="${y}" r="${(r * P.scale * 2.3).toFixed(1)}" style="fill:${c}"/>`); }
      out.push(`<g style="--b:${c}" class="qd${o.glows ? "" : " off"}">${g.ball([X, Y, zc], r, "q")}</g>`);
      out.push(jaw(X + r - 1.2));
      // rack of six vials, one per whole nanometre
      const vials = sizes.map((s, i) => [VX + 6 + (i % 3) * 22, i < 3 ? -12 : 16, s]);
      vials.forEach(([x, y, s]) => {
        const m = M.dot({ d: s, lamp: v.lamp }), cc = M.rgbOf(m.wave), near = Math.abs(s - v.d) < 0.5;
        out.push(g.cyl(x, y, 8.6, 5, 3), tint(cc, g.cyl(x, y, 6.6, 8, 24, { tone: near ? "hi" : "mid", lit: near }), m.glows ? 100 : 22), g.cyl(x, y, 6.6, 32, 7, { tone: near ? "hi" : "mid" }), g.cyl(x, y, 7.6, 39, 6), L(k.knurl(x, y, 7.6, 39, 45, 26, P), { tone: "lo" }), g.topText(x, y + 2.4, 45, String(s), 7, "hi"));
      });
      const f = (e) => clamp((e - 1.7) / 1.8, 0, 1);
      out.push(tint(lampC, g.sleeve(CX, CY, CH, f(o.lampE), 13, { lit: false, tone: "hi" })), tint(c, g.sleeve(CX, CY, CH, f(o.energy), 13, { lit: false, tone: "hi" })), g.cursor(lerp(R0, R1, (v.d - 2) / 5), 54));
      return out.join("");
    };
    return { base, draw };
  })();

  // ---------- 5. atom placer ----------
  const build = (() => {
    const g = kit(cam(122)), { P } = g, X = -50, Y = -2, T = 12, CX = 118, CY = -56, CH = 112, HX = -116, HY = 6;
    const base = g.bench(B) + g.rail(-128, 128, 55, 30, 10) + g.ends(-128, 128, 55, ...NAMES.build.rail) + g.foot(CX, CY, NAMES.build.column) + g.topText(67, 34, 0, NAMES.build.rack, 8, "hi")
      + g.column(CX, CY, CH, [[0, true], [4.94 / 20, true], [7.5 / 20, true], [9.4 / 20, true], [17.64 / 20, true], ...every(20, 100)])
      + [-128, 14].map((x) => g.box(x - 6, -66, 0, 20, 18, 6, { r: 2 }) + g.dots([[x - 2, -51, 6], [x + 10, -51, 6]]) + g.box(x, -62, 6, 8, 10, 100, { r: 1 }) + g.seg([x + 2, -52, 6], [x + 2, -52, 106], "faint")).join("")
      + g.box(X - 32, Y - 30, 0, 64, 64, 6, { r: 3, bevel: 0.6 }) + g.box(X - 28, Y - 26, 6, 56, 56, 6, { r: 2, bevel: 0.6 })
      // hopper of loose atoms
      + g.box(HX - 14, HY - 20, 0, 28, 40, 4, { r: 2 })
      // rack that holds one peg per tenfold of machines
      + g.box(34, -40, 0, 66, 60, 5, { r: 3, bevel: 0.6 }) + g.dots([[38, 16, 5], [96, 16, 5], [96, -36, 5]]);
    const pile = [[-7, -12], [1, -12], [8, -13], [-8, -3], [0, -4], [8, -4], [-7, 5], [1, 5], [8, 5], [-6, 13], [2, 13], [9, 13]];
    const draw = (v, o, clock = 0) => {
      const out = [], per = 7, s = 48 / per, r = s / 2, x0 = X - 24, y0 = Y - 22;
      out.push(g.box(-134, -64, 106, 158, 14, 9, { r: 2, bevel: 0.8 }), g.dots([[-130, -52, 115], [20, -52, 115]]));
      out.push(pile.map(([a, b]) => g.ball([HX + a, HY + b, 8], 4, "carbon")).join("") + [[-3, -8], [4, -8], [-3, 1], [5, 1], [-2, 9], [5, 9]].map(([a, b]) => g.ball([HX + a, HY + b, 13.5], 4, "carbon")).join(""));
      // the pile grows one layer for every four tenfolds of atoms
      const total = clamp(Math.round((Math.log10(o.atoms) - 5) / 21 * per * per * 6), 12, per * per * 6), list = [];
      for (let i = 0; i < total; i++) { const c = Math.floor(i / (per * per)), j = i % (per * per); list.push([x0 + s * ((j % per) + 0.5), y0 + s * (Math.floor(j / per) + 0.5), T + s * (c + 0.5), c]); }
      out.push(list.map((p) => g.ball(p, r, "carbon")).join(""));
      const last = list[list.length - 1], swing = (1 - Math.cos(clock * 1.6)) / 2, px = last[0], lift = 16 * swing, tipZ = last[2] + r * 2 + 3 + lift;
      out.push(g.ball([px, last[1], tipZ - r], r, "live"));
      out.push(g.cyl(px, last[1], 1.4, tipZ, 6, { steps: 12, lit: true }), g.cyl(px, last[1], 3.4, tipZ + 6, 8, { steps: 20 }), g.cyl(px, last[1], 5, tipZ + 14, 98 - tipZ - 14, { steps: 24 }), L(k.sideArc(px, last[1], 5, 88, P, 16), { tone: "faint" }));
      out.push(g.box(px - 8, last[1] - 8, 98, 16, 16, 6, { r: 2, bevel: 0.5 }), g.box(px - 5, -54, 104, 10, last[1] + 60, 5, { r: 1.4, bevel: 0.5 }), g.knob(px, last[1], 109, 4.4, 4, clock * 0.4), g.box(px - 10, -67, 115, 20, 20, 4, { r: 1.6, bevel: 0.5 }), g.dots([[px - 6, -50, 119], [px + 6, -50, 119]]));
      const lit = Math.floor(v.machines + 0.02) + 1;
      for (let i = 0; i < 16; i++) { const x = 44 + (i % 4) * 15, y = -30 + Math.floor(i / 4) * 14; out.push(g.cyl(x, y, 4.6, 5, 2, { steps: 20 })); if (i < lit) out.push(g.cyl(x, y, 3, 7, 14, { steps: 18, lit: true }), g.cyl(x, y, 1, 21, 5, { steps: 10, lit: true })); else out.push(L(k.ring(x, y, 2.4, 7, P, 18), { tone: "lo" })); }
      out.push(g.sleeve(CX, CY, CH, Math.log10(Math.max(1, o.seconds)) / 20), g.cursor(lerp(-128, 128, clamp(v.rate / 15, 0, 1)), 55));
      return out.join("");
    };
    return { base, draw, alive: true };
  })();

  // ---------- 6. base-pair comb ----------
  const probe = (() => {
    const g = kit(cam(110, 62)), { P } = g, LEN = 170, X0 = -128, Y = -14, CX = 120, CY = -56, CH = 96;
    const TALL = { A: 6, G: 10, C: 14, T: 18 }, Z0 = 16, FULL = 24;
    const post = (x) => g.cyl(x, Y, 3, 5, 82) + L(k.sideArc(x, Y, 3, 12, P, 14), { tone: "faint" }) + g.cyl(x, Y, 4.4, 87, 3);
    const base = g.bench(B) + g.rail(-128, 128, 55, 30, 3) + g.ends(-128, 128, 55, ...NAMES.probe.rail) + g.plate(-20, 32, 32) + g.column(CX, CY, CH, every(20, 5)) + g.foot(CX, CY, NAMES.probe.column)
      + g.box(X0 - 8, Y - 18, 0, LEN + 16, 38, 5, { r: 3, bevel: 0.6 }) + g.dots([[X0 - 4, Y + 16, 5], [X0 + LEN + 4, Y + 16, 5]])
      + post(X0 - 1) + post(X0 + LEN + 1)
      + g.box(66, -26, 0, 40, 44, 4, { r: 3, bevel: 0.6 }) + g.cyl(86, -4, 15, 4, 3);
    const draw = (v, o) => {
      const n = o.strand.length, pitch = Math.min(17, (LEN - 14) / n), w = pitch * 0.72, x0 = X0 + LEN / 2 - pitch * n / 2, out = [];
      const lift = Math.max(0, ...o.bad.map((i) => TALL[o.strand[i]] + TALL[o.probe[i]] - FULL)), open = v.open, zt = Z0 + FULL + lift + open;
      out.push(g.box(X0 + 6, Y - 9, 5, LEN - 12, 20, Z0 - 5, { r: 1.4, bevel: 0.5 }));
      const cx = (i) => x0 + pitch * i + (pitch - w) / 2;
      for (let i = 0; i < n; i++) {
        const h = TALL[o.probe[i]], t = TALL[o.strand[i]], bad = o.bad.includes(i);
        out.push(g.box(cx(i), Y - 6, Z0, w, 14, h, { r: 0.6, steps: 2, tone: "hi", bevel: 0.3 }));
        const top = g.box(cx(i), Y - 6, zt - t, w, 14, t, { r: 0.6, steps: 2, tone: "hi", bevel: 0.3 });
        out.push(bad ? tint("var(--ruby)", top) : tint("var(--gold)", top));
      }
      if (pitch > 8) for (let i = 0; i < n; i++) out.push(g.text(cx(i) + w / 2, Y + 11, 8, o.probe[i], 7.5, "hi"));
      out.push(g.box(X0 + 6, Y - 9, zt, LEN - 12, 20, 10, { r: 1.4, bevel: 0.6 }));
      if (pitch > 8) for (let i = 0; i < n; i++) out.push(g.text(cx(i) + w / 2, Y + 11, zt + 2.4, o.strand[i], 7.5, "hi"));
      out.push(g.knob(X0 + LEN / 2, Y, zt + 10, 6, 4, 0.3), g.dots([[X0 + 11, Y + 8, zt + 10], [X0 + LEN - 11, Y + 8, zt + 10]]));
      // gold-dot solution: ruby when the dots are apart, blue when a match pulls them together
      const bound = o.binds && open < 1, c = bound ? "#3d5fc4" : "#b3173f";
      out.push(tint(c, g.cyl(86, -4, 12, 7, 30, { steps: 40, tone: "hi" })), g.cyl(86, -4, 12, 37, 10, { steps: 40, tone: "hi" }), g.cyl(86, -4, 13.4, 47, 8, { steps: 40 }), L(k.knurl(86, -4, 13.4, 47, 55, 44, P), { tone: "lo" }), L(k.ring(86, -4, 9, 55, P, 40), { tone: "faint" }));
      out.push(g.sleeve(CX, CY, CH, (Math.log10(o.expected) + 10) / 20), g.cursor(lerp(-128, 128, v.tested / 10), 55));
      return out.join("");
    };
    return { base, draw };
  })();

  return { W, H, cube, moore, wire, dot, build, probe };
}
