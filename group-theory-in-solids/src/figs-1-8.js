/* ---------- FIGURES: eight bench machines, drawn with the anatomy kit (K, G). ---------- */
const FW = 480;
const S = (p, o) => K.solidSvg(p, o), L = (d, o) => K.lineSvg(d, o), D = (p, o) => K.dotsSvg(p, o);
const flip = ([x, y, z = 0]) => [x, -y, z];           /* maths axes (right-handed) to bench axes */
const rich = (t) => { let y = 0; return String(t).replace(/_(\w)|\^([−\d]+)|([^_^]+)/g, (_, a, b, c) => { const to = a ? 4 : b ? -5 : 0, d = to - y; y = to; return c ? (d ? `<tspan dy="${d}">${c}</tspan>` : c) : `<tspan class="sc" dy="${d}" font-size="10">${a || b}</tspan>`; }); };
const lab = (P, at, raw, cls = "", dy = 5, size = 14) => { const text = rich(raw); const [x, y] = K.iso(at, P); return `<text class="lb ${cls}" x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" font-size="${size}">${text}</text>`; };
const far = (P) => (a, b) => K.depthOf(a.at, P) - K.depthOf(b.at, P);
const paint = (P, items) => items.sort(far(P)).map((i) => i.svg).join("");
const EL = { E: "E", C2: "C_2", C4: "C_4", C4i: "C_4^−1", mx: "m_x", my: "m_y", ma: "m_a", mb: "m_b" };

/* base plate on feet, groove, corner screws, ruler strip with ticks, label plate */
function bench(P, B, { h = 9, strip = true } = {}) {
  const o = [`<path class="iso-halo" d="${K.haloOf(B, -h - 5, h, P)}"/>`];
  for (const [x, y] of K.corners(B, 20).sort((a, b) => K.depthOf([...a, 0], P) - K.depthOf([...b, 0], P)))
    o.push(S(K.cylinder(x, y, 7, -h - 5, 1.6, P, 24), { tone: "lo" }), S(K.cylinder(x, y, 5.4, -h - 3.4, 3.4, P, 24), { tone: "mid" }));
  o.push(S(K.slabOf(B, -h, h, P, 8, 1.4), { tone: "mid", inner: L(K.sideSeam(B, -h + 2.6, P, 8), { tone: "faint" }) }), L(K.planOutline(K.insetPlan(B, 4.5), 0, P), { tone: "lo" }));
  const sc = K.corners(B, 10);
  o.push(L(sc.map(([x, y]) => K.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(sc.map(([x, y]) => K.iso([x, y, 0], P)), { size: 0.7 }));
  if (strip) {
    const s = { x: B.x + 20, y: B.y + B.d - 13.5, w: B.w - 74, d: 6, r: 1 }, t = K.topTicks(s.x + 4, s.x + s.w - 4, 4, 5, s.y + 0.6, 0.6, [1.8, 3.4], P);
    o.push(S(K.slabOf(s, 0, 0.6, P, 3), { tone: "lo", crease: "none" }), L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
    const l = { x: B.x + B.w - 48, y: B.y + B.d - 14.5, w: 30, d: 8, r: 1.2 };
    o.push(S(K.slabOf(l, 0, 0.8, P, 3), { tone: "mid", crease: "none" }), L([[2.2, 22], [4, 17], [5.8, 20]].map(([y, w]) => K.lineOnTop([l.x + 4, l.y + y], [l.x + 4 + w, l.y + y], 0.8, P)).join(""), { tone: "lo", free: true }));
  }
  return o.join("");
}
const knob = (P, x, y, z, r = 6, h = 5) => S(K.cylinder(x, y, r, z, h, P, 30, 0.5), { tone: "mid" }) + L(K.knurl(x, y, r, z + 0.4, z + h - 0.6, 34, P), { tone: "lo" });
const screws = (P, pts, z) => L(pts.map(([x, y]) => K.ring(x, y, 1.7, z, P, 12)).join(""), { tone: "lo" }) + D(pts.map(([x, y]) => K.iso([x, y, z], P)), { size: 0.6 });
const fit = (B, tall, h, o = {}) => K.fitProjection([...K.boxCorners(B, -14, 0), ...tall], FW, h, { pad: 14, azimuth: 45, elevation: 34, ...o });
const memo = (f) => { let v; return () => (v ??= f()); };

/* 1. two tiles: the master in its tray, the copy on a lifting spindle, and a rack of pins */
const F1 = (() => {
  const h = 306, B = { x: -128, y: -62, w: 256, d: 124, r: 8 }, A = [-60, -14], C = [62, -14], R = 41;
  const P = fit(B, [[-60, -14, 20]], h);
  const base = memo(() => bench(P, B, { strip: false }));
  const shape = (n, r) => Array.from({ length: n }, (_, j) => { const a = ((2 * j + 1) * Math.PI) / n; return [r * Math.cos(a), r * Math.sin(a)]; });
  const wedge = (n, j, r) => { const mid = r * Math.cos(Math.PI / n), a = (i) => (i * Math.PI) / n, pt = (i) => { const q = i % 2 ? r : mid; return [q * Math.cos(a(i)), q * Math.sin(a(i))]; }; return [[0, 0], pt(j), pt(j + 1)]; };
  function tile(n, dark, F, click, t = 6) {
    const V = G.viewOf(P), n3 = G.cross3(F.u, F.v), a = G.dot3(n3, F.a) < 0 ? G.mul3(n3, -1) : n3, top = G.dot3(a, V) >= 0 ? 1 : -1;
    const put = ([x, y], z) => F.o.map((o, i) => o + F.u[i] * x + F.v[i] * y + a[i] * z);
    const body = G.prismOf(F, shape(n, R), -t / 2, t / 2, P), o = [S(body, { tone: "hi", crease: "none" })];
    for (let j = 0; j < 2 * n; j++) {
      const w = wedge(n, j, R), f = w.map((p) => K.iso(put(p, (top * t) / 2), P)), e = [w[1], w[2]];
      const nr = G.add3(G.mul3(F.u, w[1][0] + w[2][0]), G.mul3(F.v, w[1][1] + w[2][1])), mid = ((Math.floor((j + 1) / 2)) * 2 * Math.PI) / n;
      const face = G.add3(G.mul3(F.u, Math.cos(mid)), G.mul3(F.v, Math.sin(mid)));
      const side = G.dot3(face, V) > 1e-6 ? `<path class="iso-shade" data-shade="${G.toneOf(face, P)}" d="${K.pathOf([put(e[0], -t / 2), put(e[1], -t / 2), put(e[1], t / 2), put(e[0], t / 2)].map((q) => K.iso(q, P)), true)}"/>` : "";
      o.push(`<g class="${dark.has(j) ? "ink" : ""}${click ? " tap" : ""}" ${click ? `data-w="${j}"` : ""}>${side}<path class="iso-top" d="${K.pathOf(f, true)}"/>${L(K.pathOf(f, true), { tone: "lo" })}</g>`);
    }
    o.push(L(K.pathOf(shape(n, R).map((p) => K.iso(put(p, (top * t) / 2), P)), true), { tone: "hi" }), L(body.outline, { tone: "hi" }));
    return o.join("");
  }
  return { P, h, draw(v, s, out) {
    const n = s.n, dark = new Set(s.paint), o = [base()];
    /* master tray */
    const trayRing = (r) => shape(n, r).map(([x, y]) => [A[0] + x, A[1] - y]);
    o.push(S(K.extrude(trayRing(R + 9), 0, 5, P, { bevel: 0.8 }), { tone: "mid" }), L(K.onTop(trayRing(R + 5), 5, P, true), { tone: "faint" }), screws(P, trayRing(R + 6.6), 5));
    o.push(knob(P, -114, -48, 0), knob(P, 116, -48, 0));
    o.push(tile(n, dark, G.frameOf([A[0], A[1], 9], [0, 0, 1], [1, 0, 0], [0, -1, 0]), true));
    o.push(S(K.cylinder(A[0], A[1], 3, 12, 2.4, P, 20), { tone: "mid" }), D([K.iso([A[0], A[1], 14.4], P)], { size: 0.8 }));
    /* turntable */
    const T = K.radialTicks(C[0], C[1], R + 9, 72, 6, 5, [1.6, 3.4], P);
    o.push(S(K.cylinder(C[0], C[1], R + 11, 0, 5, P, 72, 0.8), { tone: "mid" }), L(T.minor, { tone: "lo" }), L(T.major, { tone: "mid" }), L(K.ring(C[0], C[1], R + 9, 5, P, 72), { tone: "lo" }));
    const turn = s.op === "turn", f = (v.flip * Math.PI) / 180, th = ((turn ? v.phi : 0) * Math.PI) / 180, l = (v.line * Math.PI) / 180;
    const lift = turn ? 7 * Math.abs(Math.sin((n / 2) * th)) : (R + 2) * Math.abs(Math.sin(f)), z = 9 + lift;
    o.push(S(K.cylinder(C[0], C[1], 6, 5, 1, P, 24), { tone: "mid" }));
    if (lift > 0.6) o.push(S(K.cylinder(C[0], C[1], 3, 6, z - 9 + 0.01, P, 18), { tone: "mid", crease: "none" }));
    /* linear map: Rz(line) Rx(flip) Rz(-line) Rz(turn), then maths to bench axes */
    const ax = [Math.cos(l), Math.sin(l), 0];
    const flipV = (p) => { const d = p[0] * ax[0] + p[1] * ax[1], par = [ax[0] * d, ax[1] * d, 0], per = [p[0] - par[0], p[1] - par[1], 0]; return [par[0] + per[0] * Math.cos(f), par[1] + per[1] * Math.cos(f), (-ax[1] * p[0] + ax[0] * p[1]) * Math.sin(f)]; };
    const u = flip(flipV([Math.cos(th), Math.sin(th), 0])), w = flip(flipV([-Math.sin(th), Math.cos(th), 0]));
    let a = G.cross3(u, w); if (a[2] < 0 || (Math.abs(a[2]) < 1e-9 && a[0] + a[1] < 0)) a = G.mul3(a, -1);
    if (!turn) { const e = R + 9, p = [ax[0] * e, ax[1] * e]; o.push(L(K.segment([C[0] - p[0], C[1] + p[1], 5], [C[0] + p[0], C[1] - p[1], 5], P), { tone: "lit", className: "bold" })); }
    o.push(`<g class="${out.match ? "won" : ""}">${tile(n, dark, G.frameOf([C[0], C[1], z], a, u, w), false)}</g>`);
    if (!turn) { const e = R + 9; for (const q of [1, -1]) { const x = C[0] + q * ax[0] * e, y = C[1] - q * ax[1] * e; o.push(S(K.cylinder(x, y, 2.2, 5, z - 3, P, 14), { tone: "hi", lit: true })); } }
    /* pin rack: one pin per symmetry of the bare tile */
    const rack = { x: -112, y: 41, w: 224, d: 14, r: 3 }, step = 212 / (2 * n);
    o.push(S(K.slabOf(rack, 0, 4, P, 4, 0.6), { tone: "mid" }));
    out.all.forEach((e, i) => { const x = -106 + step * (i + 0.5), now = out.outline && same(e, out.e), h = e.ok ? 15 : 2.4;
      o.push(L(K.ring(x, 48, 4.4, 4, P, 18), { tone: "lo" }), S(K.cylinder(x, 48, 3.2, 4, h, P, 18, 0.4), { tone: "hi", lit: now, crease: "lo" }), e.ok && e.m ? L(K.lineOnTop([x - 3.2, 48], [x + 3.2, 48], 4 + h, P), { tone: "hi" }) : ""); });
    return o.join("");
  } };
})();

/* 2. goniometer: a numbered triangle on a shaft, with the start position scribed on a glass-thin frame */
const F2 = (() => {
  const h = 380, B = { x: -76, y: -76, w: 152, d: 152, r: 8 }, Z = 66, R = 38;
  const P = fit(B, [[0, -60, 84]], h);
  const base = memo(() => bench(P, B, { strip: false }));
  const post = (x, y, h) => ({ at: [x, y, h / 2], svg: S(K.slabOf({ x: x - 9, y: y - 9, w: 18, d: 18, r: 3 }, 0, 5, P, 4, 0.6), { tone: "mid" }) + screws(P, [[x - 6, y - 6], [x + 6, y - 6], [x - 6, y + 6], [x + 6, y + 6]], 5) + S(K.cylinder(x, y, 4.4, 5, 3, P, 24), { tone: "mid" }) + S(K.cylinder(x, y, 3.2, 8, h - 16, P, 24), { tone: "mid", crease: "none" }) + L([24, 40].map((z) => K.sideArc(x, y, 3.2, z, P, 16)).join(""), { tone: "faint" }) + S(K.slabOf({ x: x - 6, y: y - 6, w: 12, d: 12, r: 2 }, h - 8, 15, P, 4, 0.6), { tone: "mid" }) + screws(P, [[x - 3.4, y - 3.4], [x + 3.4, y + 3.4]], h + 7) });
  return { P, h, draw(v, s, out) {
    const o = [base()], O = [0, 0, Z], c = v.inv, a = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[s.axis];
    const Rm = rotation(s.axis, v.phi), map = (p) => matVec(Rm, p).map((q) => q * c);
    const t = s.first === "turn" ? [v.shift, 0, 0] : map([v.shift, 0, 0]);
    const place = (p) => { const q = map(p); return G.add3(O, flip([q[0] + t[0], q[1] + t[1], q[2] + t[2]])); };
    const start = TRI.map((p) => G.add3(O, flip([p[0] * R, p[1] * R, 0])));
    const items = [], b = flip(a), e = 60;
    if (s.axis === "z") items.push({ at: [0, 0, 0], svg: S(K.cylinder(0, 0, 16, 0, 5, P, 44, 0.6), { tone: "mid" }) + screws(P, [[-11, 0], [11, 0], [0, 11], [0, -11]], 5) + S(K.cylinder(0, 0, 5, 5, 6, P, 24), { tone: "mid" }) + S(K.cylinder(0, 0, 2.2, 11, Z - 14, P, 18), { tone: "mid", crease: "none" }) });
    else for (const q of [1, -1]) {
      items.push(post(b[0] * e * q, b[1] * e * q, Z));
      items.push({ at: G.add3(O, G.mul3(b, 30 * q)), svg: S(G.disc(4, e - 6, 1.7, G.frameAlong(O, G.mul3(b, q)), P), { tone: "mid", crease: "none" }) });
    }
    if (s.axis !== "z") { const f = G.frameAlong(O, b[0] + b[1] > 0 ? b : G.mul3(b, -1)); items.push({ at: G.add3(O, G.mul3(f.a, e + 30)), svg: S(G.disc(e + 6, e + 11, 13, f, P), { tone: "mid" }) + L(G.ribsOf(f, e + 6, e + 11, 13, 40, P), { tone: "lo" }) + L(G.spokesOf(f, e + 11, 10.4, 13, 24, P), { tone: "lo" }) + L(G.spokesOf(f, e + 11, 0, 13, 1, P, { phase: (v.phi * Math.PI) / 180 }), { tone: "lit", className: "bold" }) + D([K.iso(G.add3(O, G.mul3(f.a, e + 11)), P)], { size: 1.4 }) }); }
    /* plate: a prism in the moved frame */
    const u = flip(map([1, 0, 0])), w = flip(map([0, 1, 0]));
    let nrm = flip(matVec(Rm, [0, 0, 1])); const V = G.viewOf(P); if (G.dot3(nrm, V) < 0) nrm = G.mul3(nrm, -1);
    const centre = G.add3(O, flip(t));
    if (Math.abs(c) > 0.03) {
      const poly = TRI.map(([x, y]) => [x * R, y * R]);
      items.push({ at: centre, svg: S(G.prismOf(G.frameOf(centre, nrm, u, w), poly, -2, 2, P), { tone: "hi", lit: true, crease: "lo" }) + L(TRI.map((p) => K.segment(G.add3(place([0, 0, 0]), G.mul3(nrm, 2)), G.add3(place(p.map((q) => q * R)), G.mul3(nrm, 2)), P)).join(""), { tone: "faint" }) });
    }
    if (v.shift > 0.5) items.push({ at: G.lerp3(O, centre, 0.4), svg: L(K.segment(O, centre, P), { tone: "lit", className: "bold" }) });
    const balls = TRI.map((p, i) => { const q = place(p.map((x) => x * (R + 1))); return ({ at: q, svg: S(G.sphereOf(q, 7, P), { tone: "hi", lit: i === 0 }) + lab(P, q, i + 1, i === 0 ? "lt" : "", 5) }); });
    items.push({ at: O, svg: S(G.sphereOf(O, 3.4, P), { tone: "mid" }) });
    const ghost = L(K.pathOf(start.map((p) => K.iso(p, P)), true), { tone: "mid", dashed: true });
    const ax = L(K.segment([-66, 60, 0], [-44, 60, 0], P) + K.segment([-66, 60, 0], [-66, 38, 0], P) + K.segment([-66, 60, 0], [-66, 60, 20], P), { tone: "hi" }) + D([[-44, 60, 0], [-66, 38, 0], [-66, 60, 20]].map((p) => K.iso(p, P)), { size: 1.4, tone: "hi" }) + lab(P, [-37, 60, 0], "x") + lab(P, [-66, 30, 0], "y") + lab(P, [-66, 60, 28], "z");
    return o.join("") + ax + ghost + paint(P, items) + paint(P, balls);
  } };
})();

/* 3. peg table: 64 pegs whose heights are the products, two slides, and three stations of one tile */
const F3 = (() => {
  const h = 340, B = { x: -112, y: -92, w: 224, d: 184, r: 8 }, X0 = -92, Y0 = -56, q = 14.5;
  const P = fit(B, [[-90, -90, 34]], h);
  const base = memo(() => bench(P, B, { strip: false }));
  const px = (i) => X0 + q * (i + 0.5), tall = (id) => 4 + 3.1 * C4V.findIndex((e) => e.id === id);
  return { P, h, draw(v, s, out) {
    const o = [base()], bed = { x: X0 - 4, y: Y0 - 4, w: q * 8 + 8, d: q * 8 + 8, r: 3 };
    /* slide rails for b (along x, behind) and a (along y, left) */
    const top = { x: X0, y: Y0 - 22, w: q * 8, d: 12, r: 2 };
    o.push(S(K.slabOf(top, 0, 4, P, 3, 0.5), { tone: "mid" }), L(K.lineOnTop([top.x, top.y + 6], [top.x + top.w, top.y + 6], 4, P), { tone: "faint" }));
    o.push(S(K.slabOf(bed, 0, 5, P, 4, 0.8), { tone: "mid" }));
    const lines = []; for (let i = 0; i <= 8; i++) lines.push(K.lineOnTop([X0 + q * i, Y0], [X0 + q * i, Y0 + 8 * q], 5, P), K.lineOnTop([X0, Y0 + q * i], [X0 + 8 * q, Y0 + q * i], 5, P));
    o.push(L(lines.join(""), { tone: "faint" }));
    const ib = C4V.findIndex((e) => e.id === s.b), ia = C4V.findIndex((e) => e.id === s.a), bx = X0 + q * (v.ib + 0.5), ay = Y0 + q * (v.ia + 0.5);
    o.push(S(K.slabOf({ x: bx - 6, y: top.y + 1, w: 12, d: 10, r: 1.6 }, 4, 6, P, 3, 0.5), { tone: "hi", lit: true }), L(K.lineOnTop([bx, top.y + 1], [bx, top.y + 11], 10, P), { tone: "lo" }), lab(P, [bx, top.y + 5, 10], EL[s.b], "on", -5));
    const items = [];
    C4V.forEach((a, i) => C4V.forEach((b, j) => { const id = mul4(a.id, b.id), x = px(j), y = Y0 + q * (i + 0.5), on = i === ia && j === ib, mir = i === ib && j === ia && !on, line = i === ia || j === ib;
      items.push({ at: [x, y, 0], svg: `<g class="${on ? "won" : mir ? "ink" : line ? "band" : ""}">${S(K.cylinder(x, y, 5, 5, tall(id), P, 18, 0.5), { tone: on || mir ? "hi" : line ? "mid" : "lo", lit: on, crease: line || mir ? "lo" : "faint" })}</g>` }); }));
    o.push(paint(P, items));
    const rail = { x: X0 + 8 * q + 8, y: Y0, w: 12, d: q * 8, r: 2 };
    o.push(S(K.slabOf(rail, 0, 4, P, 3, 0.5), { tone: "mid" }), L(K.lineOnTop([rail.x + 6, rail.y], [rail.x + 6, rail.y + rail.d], 4, P), { tone: "faint" }), S(K.slabOf({ x: rail.x + 1, y: ay - 6, w: 10, d: 12, r: 1.6 }, 4, 6, P, 3, 0.5), { tone: "hi", lit: true }), L(K.lineOnTop([rail.x + 1, ay], [rail.x + 11, ay], 10, P), { tone: "lo" }), lab(P, [rail.x + 6, ay, 10], EL[s.a], "on", -5));
    /* three stations of a numbered tile */
    const st = [["E", -36], [s.b, 18], [out.ab, 72]], cx = 80;
    st.forEach(([id, y], i) => { const r = 15; const M = MAT[id];
      o.push(S(K.slabOf({ x: cx - 21, y: y - 21, w: 42, d: 42, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" }), S(K.slabOf({ x: cx - r, y: y - r, w: 2 * r, d: 2 * r, r: 1 }, 4, 4, P, 3, 0.5), { tone: "hi", lit: i === 2, crease: "lo" }));
      [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach((p, c) => { const g = matVec(M, p); o.push(lab(P, [cx + g[0] * 8.6, y - g[1] * 8.6, 8], c + 1, i === 2 ? (c === 0 ? "lt u" : "lt") : c === 0 ? "on" : "", 4.5, 13)); }); });
    return o.join("");
  } };
})();

/* 4. class sorter: a dial that shows the move, and one tray per class */
const F4 = (() => {
  const h = 300, B = { x: -126, y: -74, w: 252, d: 148, r: 8 };
  const P = fit(B, [[-66, -50, 10]], h), C = [-66, -8], R = 40;
  const base = memo(() => bench(P, B));
  const nm = (e, n) => { if (n === 4) return EL[nameOf(e)]; if (e.m) return "m_" + e.k; if (!e.k) return "E"; const k = e.k > n / 2 ? e.k - n : e.k, g = gcd(n, k); return "C_" + n / g + { 1: "", 2: "^2", "-1": "^−1", "-2": "^−2" }[k / g]; };
  return { P, h, nm, draw(v, s, out) {
    const o = [base()], n = s.n;
    const T = K.radialTicks(C[0], C[1], R + 10, 72, 6, 6, [1.6, 3.4], P);
    o.push(S(K.cylinder(C[0], C[1], R + 12, 0, 6, P, 72, 0.8), { tone: "mid" }), L(T.minor, { tone: "lo" }), L(T.major, { tone: "mid" }), L(K.ring(C[0], C[1], R + 10, 6, P, 72), { tone: "lo" }));
    const poly = Array.from({ length: n }, (_, j) => { const a = ((2 * j + 1) * Math.PI) / n; return [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)]; });
    o.push(S(K.extrude(poly, 6, 6, P, { bevel: 0.8 }), { tone: "hi", crease: "lo" }));
    o.push(L(Array.from({ length: 2 * n }, (_, j) => { const a = (j * Math.PI) / n, r = j % 2 ? R : R * Math.cos(Math.PI / n); return K.lineOnTop([C[0], C[1]], [C[0] + r * Math.cos(a), C[1] - r * Math.sin(a)], 12, P); }).join(""), { tone: "faint" }));
    /* b and its conjugate as a rod (mirror) or an arc (turn) */
    const mark = (e, z, lit, shift, r) => { const A = (d) => [C[0] + r * Math.cos(d), C[1] - r * Math.sin(d)];
      if (e.m) { const d = shift ?? (e.k * Math.PI) / n, f = G.frameAlong([C[0], C[1], z], [Math.cos(d), -Math.sin(d), 0]); return S(G.disc(-r, r, 2, f, P), { tone: "hi", lit, crease: "lo" }); }
      if (!e.k) return S(K.cylinder(C[0], C[1], 5, z - 2, 4, P, 24), { tone: "hi", lit });
      const span = (e.k > n / 2 ? e.k - n : e.k) * 2 * Math.PI / n, d0 = shift ?? 0, pts = Array.from({ length: 30 }, (_, i) => [...A(d0 + (span * i) / 29), z]);
      const tip = pts[29], back = d0 + span * 0.86; return L(K.pathOf(pts.map((p) => K.iso(p, P))), { tone: lit ? "lit" : "hi", className: "bold" }) + L(K.segment(tip, [C[0] + (r - 6) * Math.cos(back), C[1] - (r - 6) * Math.sin(back), z], P) + K.segment(tip, [C[0] + (r + 5) * Math.cos(back), C[1] - (r + 5) * Math.sin(back), z], P), { tone: lit ? "lit" : "hi", className: "bold", free: "end" }) + S(K.cylinder(C[0], C[1], 3.4, z - 2, 4, P, 20), { tone: "mid" }) + D([K.iso(pts[0], P)], { size: 2, tone: "hi" }); };
    o.push(mark(out.eb, 14, false, null, out.eb.m ? 47 : 16));
    o.push(mark(out.result, 20, true, out.result.m ? (v.res * Math.PI) / 180 : 0, out.result.m ? 47 : 27));
    /* trays */
    const cl = out.classes, per = 3, W = 52, H = 34;
    const items = cl.map((els, i) => { const x = 8 + (i % 2) * 58, y = -58 + Math.floor(i / 2) * 40, mine = els === out.mine, t = [];
      t.push(S(K.slabOf({ x, y, w: W, d: H, r: 3 }, 0, 3, P, 4, 0.5), { tone: mine ? "hi" : "mid", crease: "lo" }));
      const wall = (a, b, w, d) => S(K.slabOf({ x: a, y: b, w, d, r: 0.8 }, 3, 6, P, 2, 0.3), { tone: mine ? "hi" : "mid", lit: mine });
      t.push(wall(x, y, W, 2), wall(x, y, 2, H));
      els.forEach((e, j) => { const px = x + (els.length === 1 ? 26 : els.length === 2 ? 14 + j * 24 : 10 + j * 16), py = y + (els.length === 3 ? 10 + j * 7 : 17), isR = same(e, out.result), isB = same(e, out.eb);
        t.push(`<g class="${isB && !isR ? "ink" : ""}">${S(K.cylinder(px, py, 7, 3, isR ? 9 : 5, P, 26, 0.6), { tone: "hi", lit: isR, crease: "lo" })}</g>`, lab(P, [px, py, 3 + (isR ? 9 : 5)], nm(e, n), isR ? "lt" : isB ? "inv" : "", 4.5, 13)); });
      t.push(wall(x + W - 2, y, 2, H), wall(x, y + H - 2, W, 2));
      return { at: [x + W / 2, y + H / 2, 0], svg: t.join("") }; });
    o.push(paint(P, items));
    return o.join("");
  } };
})();

/* 5. two stepped racks: left cosets and right cosets of the same subgroup */
const F5 = (() => {
  const h = 350, B = { x: -132, y: -70, w: 264, d: 140, r: 8 };
  const P = fit(B, [[-120, -58, 58], [20, -58, 58]], h);
  const base = memo(() => bench(P, B));
  function rack(x0, sets, mark, x, other) {
    const n = sets.length, dep = 100 / n, W = 106, rise = n === 1 ? 0 : 42 / (n - 1), o = [];
    sets.forEach((set, i) => {
      const y = -58 + dep * i, z = 8 + rise * (n - 1 - i), hot = set === mark, two = set.els.length === 8, m = set.els.length;
      const whole = other.some((r) => r.els.join() === set.els.join());
      o.push(S(K.slabOf({ x: x0, y, w: W, d: dep - 0.8, r: 1.4 }, 0, z, P, 3, 0.6), { tone: hot ? "hi" : "mid", crease: "lo", lit: hot }));
      o.push(L(K.lineOnTop([x0, y + dep - 3], [x0 + W, y + dep - 3], z, P), { tone: "faint" }), whole ? "" : D([K.iso([x0 + W - 4, y + dep / 2 - 0.4, z], P)], { size: 1.6, tone: "hi" }));
      set.els.forEach((id, j) => { const px = two ? x0 + 15 + (j % 4) * 25 : x0 + W / 2 + (j - (m - 1) / 2) * (m === 2 ? 40 : 25), py = two ? y + 28 + Math.floor(j / 4) * 42 : y + dep / 2 - 0.5, r = Math.min(7, dep / 2 - 1.4), on = id === x;
        o.push(S(K.cylinder(px, py, r, z, 3.4, P, 24, 0.5), { tone: "hi", lit: on || hot, crease: "lo" }), `${lab(P, [px, py, z + 3.4], EL[id], hot ? (on ? "lt u" : "lt") : "", 3, 13)}`); });
    });
    for (const q of [x0 - 4, x0 + W]) if (q > x0) o.push(S(K.slabOf({ x: q, y: -58, w: 4, d: 100, r: 1 }, 0, 6, P, 2, 0.4), { tone: "mid" }), screws(P, [[q + 2, -48], [q + 2, 32]], 6));
    return o.join("");
  }
  return { P, h, draw(v, s, out) { return base() + rack(-118, out.left, out.L, s.x, out.right) + rack(12, out.right, out.R, s.x, out.left); } };
})();

/* 6. tube former: a graphene sheet that rolls up on a cradle */
const F6 = (() => {
  const h = 350, B = { x: -92, y: -72, w: 184, d: 144, r: 8 }, a = 12.4, Z0 = 16;
  const P = fit(B, [[0, 0, 86]], h, { azimuth: 52 });
  const base = memo(() => bench(P, B));
  const cache = {};
  function sheet(n, m, len) {
    const key = n + "," + m; if (cache[key]) return cache[key];
    const s3 = Math.sqrt(3) / 2, C = [(n + m) * s3, (n - m) / 2], cl = Math.hypot(...C), e = [C[0] / cl, C[1] / cl], f = [-e[1], e[0]], half = len / 2;
    const atoms = [], bonds = [], N = 40, d1 = 1 / Math.sqrt(3);
    const uv = (p) => [p[0] * e[0] + p[1] * e[1], p[0] * f[0] + p[1] * f[1]];
    for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
      const A = [(i + j) * s3, (i - j) / 2], B2 = [A[0] + d1, A[1]];
      const p = uv(A), q0 = uv(B2), inU = (u) => u >= -1e-6 && u < cl - 1e-6, inV = (w) => Math.abs(w) <= half;
      if (inU(p[0]) && inV(p[1])) { atoms.push(p); for (const g of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) { const Q = uv([A[0] + d1 * Math.cos(g), A[1] + d1 * Math.sin(g)]); if (inV(Q[1])) bonds.push([p, Q]); } }
      if (inU(q0[0]) && inV(q0[1])) atoms.push(q0);
    }
    return (cache[key] = { cl, atoms, bonds });
  }
  const pos = (u, w, cl, r) => { const x = (u - cl / 2), th = r * 2 * Math.PI * x / cl; if (r < 1e-3) return [w * a, x * a, Z0]; const rho = cl / (2 * Math.PI * r); return [w * a, rho * Math.sin(th) * a, Z0 + rho * (1 - Math.cos(th)) * a]; };
  const draw = (v, s, out, bare) => {
    const o = [], len = 12, { cl, atoms, bonds } = sheet(s.n, s.m, len), r = v.roll;
    if (!bare) {
      o.push(base());
      for (const y of [-26, 21]) o.push(S(K.slabOf({ x: -80, y, w: 160, d: 5, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }), D([-64, 0, 64].map((x) => K.iso([x, y + 2.5, 3], P)), { size: 0.6 }));
      for (const x of [-54, 46]) { o.push(S(K.slabOf({ x, y: -32, w: 8, d: 64, r: 2 }, 3, 5, P, 3, 0.6), { tone: "mid" }), screws(P, [[x + 4, -27], [x + 4, 27]], 8), S(K.slabOf({ x: x + 1.5, y: -14, w: 5, d: 28, r: 1.6 }, 8, Z0 - 9.4, P, 3, 0.5), { tone: "hi", crease: "lo" })); }
      o.push(knob(P, 80, 44, 0, 6, 6));
    }
    const V = G.viewOf(P), items = [];
    for (const [p, q] of bonds) { const A = pos(...p, cl, r), Bq = pos(...q, cl, r); const mid = G.mul3(G.add3(A, Bq), 0.5); items.push({ d: K.depthOf(mid, P), A, B: Bq }); }
    const D0 = items.reduce((m, i) => Math.min(m, i.d), 1e9), D1 = items.reduce((m, i) => Math.max(m, i.d), -1e9);
    const axisZ = r < 1e-3 ? 1e6 : Z0 + (cl / (2 * Math.PI * r)) * a;
    const front = (p) => { if (r < 0.3) return 1; const y = p[1], z = p[2] - axisZ, l = Math.hypot(y, z) || 1; return (y * V[1] + z * V[2]) / l; };
    const groups = [["", ""], ["", ""], ["", ""]]; /* back, side, front */
    for (const i of items) { const f = front(G.mul3(G.add3(i.A, i.B), 0.5)), g = f < -0.12 ? 0 : f < 0.35 ? 1 : 2, d = K.segment(i.A, i.B, P); groups[g][0] += d; }
    const T = [[r < 0.85 ? "sd" : "bk"], ["sd"], ["ft"]];
    groups.forEach(([d], i) => { if (d) o.push(`<path class="bond ${T[i][0]}" d="${d}"/>`); if (i === 0) ring(0); if (i === 2) ring(1); });
    function ring(fr) { const n = 72; let d = "", pen = false; for (let i = 0; i <= n; i++) { const p = pos((cl * i) / n, 0, cl, r), f = front(p) >= 0 ? 1 : 0; if (f === fr || r < 0.3 && fr) { const q = K.iso(p, P); d += (pen ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); pen = true; } else pen = false; } if (d) o.push(`<path class="bond chir ${fr ? "" : "bk"}" d="${d}"/>`); }
    const dots = [["", 1.1], ["", 1.7]]; let ds = "";
    for (const at of atoms) { const p = pos(...at, cl, r), f = front(p); if (f < -0.12) continue; const [x, y] = K.iso(p, P); ds += `<circle class="atom" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${f < 0.35 ? 1.2 : 1.9}"/>`; }
    o.push(ds);
    if (r > 0.97 || r < 0.03) { const L0 = out.T; if (L0 <= len) { const A = pos(cl / 2 + (r > 0.5 ? cl * 0.36 : 0), -L0 / 2, cl, r), Bq = pos(cl / 2 + (r > 0.5 ? cl * 0.36 : 0), L0 / 2, cl, r); o.push(L(K.segment(A, Bq, P), { tone: "hi", className: "bold" }), D([K.iso(A, P), K.iso(Bq, P)], { size: 3, tone: "hi" })); } }
    return o.join("");
  };
  return { P, h, draw };
})();

/* 7. peg board and five counting posts */
const F7 = (() => {
  const h = 330, B = { x: -122, y: -78, w: 244, d: 156, r: 8 }, C = [-46, 0], R = 58;
  const P = fit(B, [[90, -60, 62]], h);
  const base = memo(() => bench(P, B, { strip: false }));
  return { P, h, draw(v, s, out) {
    const o = [base()], M = MAT[s.op], t = v.go;
    o.push(S(K.slabOf({ x: C[0] - R - 8, y: -R - 8, w: 2 * R + 16, d: 2 * R + 16, r: 4 }, 0, 5, P, 4, 0.8), { tone: "mid" }), S(K.slabOf({ x: C[0] - R, y: -R, w: 2 * R, d: 2 * R, r: 1.5 }, 5, 4, P, 3, 0.8), { tone: "hi", crease: "lo" }), screws(P, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [C[0] + x * (R + 4), y * (R + 4)]), 5));
    o.push(knob(P, 44, -64, 0));
    const ln = (x0, y0, x1, y1) => K.lineOnTop([C[0] + x0 * R, -y0 * R], [C[0] + x1 * R, -y1 * R], 9, P);
    o.push(L(ln(-1, 0, 1, 0) + ln(0, -1, 0, 1) + ln(-0.985, -0.985, 0.985, 0.985) + ln(-0.985, 0.985, 0.985, -0.985), { tone: "faint" }));
    const mir = { mx: [0, -1, 0, 1], my: [-1, 0, 1, 0], ma: [-1, 1, 1, -1], mb: [-1, -1, 1, 1] }[s.op];
    if (mir) o.push(L(ln(...mir), { tone: "lit", className: "bold" }));
    if (["C4", "C4i", "C2"].includes(s.op)) { const span = { C4: 90, C4i: -90, C2: 180 }[s.op], A = (d) => [C[0] + 15 * Math.cos(d * Math.PI / 180), -15 * Math.sin(d * Math.PI / 180), 9]; const pts = Array.from({ length: 24 }, (_, i) => A(20 + (span * i) / 23)); o.push(L(K.pathOf(pts.map((p) => K.iso(p, P))), { tone: "lit", className: "bold", free: true }), D([K.iso(pts[23], P)], { size: 2.4, tone: "hi" })); }
    const rot = { C4: 90, C4i: -90, C2: 180, E: 0 }[s.op];
    const items = out.pegs.map((p) => { const q = matVec(M, p), stay = Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9; let w;
      if (rot !== undefined) { const a = (rot * t * Math.PI) / 180; w = [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]; } else w = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const x = C[0] + w[0] * R, y = -w[1] * R;
      return { at: [x, y, 0], svg: S(K.cylinder(x, y, 3.6, 9, 2, P, 18), { tone: "mid" }) + S(K.cylinder(x, y, 1.8, 11, 6, P, 14), { tone: "mid", crease: "none" }) + `<g class="${stay ? "won" : ""}">${S(G.sphereOf([x, y, 21], 5.6, P), { tone: "hi", lit: stay })}</g>` }; });
    o.push(paint(P, items));
    /* counting posts: a disc per copy, twice as thick for E */
    const posts = out.counts.map((c, i) => { const y = -58 + i * 27, x = 92, k = [], u = 3.2 * c.dim;
      k.push(S(K.slabOf({ x: x - 13, y: y - 11, w: 26, d: 22, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" }), S(K.cylinder(x, y, 1.6, 4, 56, P, 14), { tone: "mid", crease: "none" }));
      const shown = v["n" + i]; for (let j = 0; j < Math.ceil(shown - 0.02); j++) { const drop = Math.max(0, j + 1 - shown) * 30; k.push(S(K.cylinder(x, y, 9, 4 + j * u + drop, u - 0.35, P, 30, 0.4), { tone: "hi", crease: "lo", lit: c.dim === 2 })); }
      k.push(S(K.cylinder(x, y, 1.6, 4 + Math.max(0.1, shown * u), Math.max(0.5, 56 - shown * u), P, 14), { tone: "mid", crease: "none" }), S(K.cylinder(x, y, 2.6, 60, 2.4, P, 16), { tone: "mid" }));
      k.push(lab(P, [x + 19, y + 3, 0], ["A_1", "A_2", "B_1", "B_2", "E"][i], "", 6, 14));
      return { at: [x, y, 0], svg: k.join("") }; });
    o.push(paint(P, posts));
    return o.join("");
  } };
})();

/* 8. a zone cube with the star of k as beads */
const F8 = (() => {
  const h = 440, B = { x: -88, y: -88, w: 176, d: 176, r: 8 }, H = 52, Z = 76;
  const P = fit(B, [-1, 1].flatMap((x) => [-1, 1].map((y) => [x * H, y * H, Z + H + 4])), h, { elevation: 26, azimuth: 36 });
  const base = memo(() => bench(P, B));
  const c3 = (x, y, z) => [x * H, y * H, Z + z * H], rod = (a, b, tone, r = 1.5) => S(G.disc(0, G.len3(G.sub3(b, a)), r, G.frameAlong(a, G.unit3(G.sub3(b, a))), P), { tone, crease: "none" });
  const frame = memo(() => { const back = [], front = []; const e = [];
    for (const s of [-1, 1]) for (const t of [-1, 1]) e.push([[-1, s, t], [1, s, t]], [[s, -1, t], [s, 1, t]], [[s, t, -1], [s, t, 1]]);
    for (const [a, b] of e) { const touch = (v) => [a, b].some((p) => p[0] === v && p[1] === v && p[2] === v); (touch(1) ? front : back).push([a, b]); }
    const byD = (l) => l.sort((p, q) => K.depthOf(c3(...G.lerp3(p[0], p[1], 0.5)), P) - K.depthOf(c3(...G.lerp3(q[0], q[1], 0.5)), P));
    const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y]) => S(K.slabOf({ x: x * H - 8, y: y * H - 8, w: 16, d: 16, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" }) + screws(P, [[x * H - 5, y * H - 5], [x * H + 5, y * H + 5]], 4) + S(K.cylinder(x * H, y * H, 3, 4, Z - H - 6, P, 20), { tone: "mid" })).join("");
    const cap = (l) => l.map(([x, y, z]) => S(G.sphereOf(c3(x, y, z), 2.6, P), { tone: "mid" })).join("");
    const plane = K.planOutline({ x: -H, y: -H, w: 2 * H, d: 2 * H, r: 0 }, 0.01, P);
    return { back: legs + byD(back).map(([a, b]) => rod(c3(...a), c3(...b), "mid")).join("") + cap([[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, -1]]),
      front: byD(front).map(([a, b]) => rod(c3(...a), c3(...b), "hi")).join("") + cap([[1, 1, 1]]) }; });
  return { P, h, draw(v, s, out) {
    const f = frame(), o = [base(), f.back], kk = [v.kx, v.ky, v.kz].map((x) => x / 10), W = (p) => c3(...flip(p));
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    o.push(L(axes.map((a) => K.segment(W(a.map((x) => -x)), W(a), P)).join(""), { tone: "lo" }), D(axes.flatMap((a) => [K.iso(W(a), P), K.iso(W(a.map((x) => -x)), P)]), { size: 1.6, tone: "hi" }));
    /* the learner's k as a three-leg walk from the centre */
    const step = [[0, 0, 0], [kk[0], 0, 0], [kk[0], kk[1], 0], kk];
    const beads = [], drawn = new Set();
    const star = new Set(out.star.map((q) => q.join()));
    OH.forEach(([p, g]) => { const q = [0, 1, 2].map((i) => g[i] * kk[p[i]]), key = [0, 1, 2].map((i) => g[i] * out.k[p[i]] || 0), id = key.join(); if (drawn.has(id)) return; drawn.add(id);
      const me = id === out.k.join(), main = star.has(id), at = W(q), edge = at[0] > H - 1 && at[1] > H - 1 || at[0] > H - 1 && at[2] > Z + H - 1 || at[1] > H - 1 && at[2] > Z + H - 1;
      beads.push({ at, edge, svg: `<g class="${me ? "won" : main ? "ink" : ""}">${S(G.sphereOf(at, me ? 5.6 : main ? 4.6 : 3.4, P), { tone: main ? "hi" : "mid", lit: me })}</g>` }); });
    o.push(paint(P, beads.filter((b) => !b.edge)));
    if (Math.max(...kk) > 0.01) o.push(L(step.slice(1).map((q, i) => K.segment(W(step[i]), W(q), P)).join(""), { tone: "lit", className: "bold" }));
    o.push(f.front, paint(P, beads.filter((b) => b.edge)));
    o.push(lab(P, W([1.3, 0, 0]), "k_x"), lab(P, W([0, 1.17, 0]), "k_y"), lab(P, W([0, 0, 1.13]), "k_z"));
    return o.join("");
  } };
})();
