/* ---------- FIGURES, chapters 7 to 14 ---------- */
/* an upright board facing the viewer: u, v in 0..1 */
function board(P, x0, y, w, z0, h) {
  const at = (u, v) => [x0 + u * w, y, z0 + v * h], px = (u, v) => K.iso(at(u, v), P);
  return { at, px, back: S(K.slabOf({ x: x0 - 5, y: y - 5, w: w + 10, d: 5, r: 1 }, 0, z0 + h + 5, P, 3, 0.6), { tone: "mid" }) + [x0 + 8, x0 + w - 20].map((x) => S(K.slabOf({ x, y: y - 1, w: 12, d: 10, r: 1.6 }, 0, 5, P, 3, 0.5), { tone: "mid" })).join("") + screws(P, [[x0 + 14, y + 5], [x0 + w - 14, y + 5]], 5) + L(K.pathOf([px(0, 0), px(1, 0), px(1, 1), px(0, 1)], true), { tone: "lo" }),
    line: (pts, tone = "hi", bold = true) => L(K.pathOf(pts.map(([u, v]) => px(u, v))), { tone, className: bold ? "bold" : "", free: true }) };
}
const ball = (P, c, r, cls = "", lit = false) => `<g class="${cls}">${S(G.sphereOf(c, r, P), { tone: "hi", lit })}</g>`;
const rodAt = (P, a, b, r = 1.5, o = {}) => { const d = G.sub3(b, a), l = G.len3(d); return l < 0.3 ? "" : S(G.disc(0, l, r, G.frameAlong(a, G.mul3(d, 1 / l)), P), { tone: "mid", crease: "none", ...o }); };

/* 9. ion in a cage of ligands, and five plates, one per d orbital */
const F9 = (() => {
  const h = 372, B = { x: -122, y: -72, w: 244, d: 144, r: 8 }, C = [-54, 0, 62];
  const P = fit(B, [[-54, 0, 118], [90, -56, 116]], h), base = memo(() => bench(P, B, { strip: false }));
  const nm = { "z^2": "z^2", "x^2-y^2": "x^2−y^2", xy: "xy", xz: "xz", yz: "yz" };
  return { P, h, draw(v, s, out) {
    const o = [base(), S(K.cylinder(C[0], 0, 24, 0, 4, P, 56, 0.6), { tone: "mid" }), screws(P, [[C[0] - 18, 0], [C[0] + 18, 0], [C[0], 18], [C[0], -18]], 4), S(K.cylinder(C[0], 0, 2.4, 4, C[2] - 12, P, 16), { tone: "mid", crease: "none" })];
    const U = 37, it = [{ at: C, svg: ball(P, C, 8, "", true) }];
    for (const [x, y, z] of CAGES[s.cage]) { const q = G.add3(C, flip([x * v.R * U, y * v.R * U, z * v.R * v.c * U])); it.push({ at: q, svg: ball(P, q, 6.4, "ink") }, { at: G.lerp3(C, q, 0.5), svg: rodAt(P, G.lerp3(C, q, 0.2), G.lerp3(C, q, 0.86), 1.2) }); }
    o.push(paint(P, it));
    const Z0 = 60, zz = (e) => Math.max(9, Math.min(108, Z0 + e * 3.6)), posts = out.E.map((e, i) => { const y = -54 + 27 * i, x = 74, z = zz(v["e" + i]), k = [];
      k.push(S(K.slabOf({ x: x - 13, y: y - 11, w: 26, d: 22, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" }), S(K.cylinder(x, y, 1.6, 4, z - 4, P, 14), { tone: "mid", crease: "none" }));
      if (z > Z0) k.push(L(K.ring(x, y, 5, Z0, P, 20), { tone: "mid" }));
      k.push(S(K.slabOf({ x: x - 11, y: y - 9, w: 22, d: 18, r: 2 }, z, 5, P, 3, 0.6), { tone: "hi", lit: i < 2, crease: "lo" }), S(K.cylinder(x, y, 1.6, z + 5, Math.max(0.5, 112 - z - 5), P, 14), { tone: "mid", crease: "none" }), S(K.cylinder(x, y, 2.6, 112, 2.4, P, 16), { tone: "mid" }));
      if (z <= Z0) k.push(L(K.ring(x, y, 5, Z0, P, 20), { tone: "mid" }));
      k.push(lab(P, [x + 22, y + 2, 0], nm[e.id], "", 6, 13)); return { at: [x, y, 0], svg: k.join("") }; });
    return o.join("") + paint(P, posts);
  } };
})();

/* 10. a 2:1 gear pair: the small gear is the turn, the large one the spin. Beside it, the level as a stack of states */
const F10 = (() => {
  const h = 340, B = { x: -128, y: -68, w: 256, d: 136, r: 8 }, A = [-94, -6], C = [-31, -6], r1 = 21, r2 = 42;
  const P = fit(B, [[96, -50, 84]], h), base = memo(() => bench(P, B));
  const gear = (c, r, n, ang) => { const pts = []; for (let i = 0; i < n; i++) for (const [f, q] of [[-0.27, -2], [-0.13, 2], [0.13, 2], [0.27, -2]]) { const a = ang + ((i + f) * 2 * Math.PI) / n; pts.push([c[0] + (r + q) * Math.cos(a), c[1] + (r + q) * Math.sin(a)]); } return pts; };
  const needle = (c, r, ang, z, tone) => { const p = [c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)]; return L(K.lineOnTop(c, p, z, P), { tone, className: "bold", free: true }) + D([K.iso([...p, z], P)], { size: 3, tone: "hi" }); };
  return { P, h, draw(v, s, out) {
    const o = [base()], th = (-v.th * Math.PI) / 180;
    for (const [c, r] of [[A, r1], [C, r2]]) o.push(S(K.cylinder(c[0], c[1], r * 0.45, 0, 6, P, 40), { tone: "mid" }));
    o.push(S(K.extrude(gear(A, r1, 16, th), 6, 7, P, { convex: false }), { tone: "hi", crease: "lo" }), S(K.extrude(gear(C, r2, 32, -th / 2 + Math.PI + Math.PI / 32), 6, 7, P, { convex: false }), { tone: "hi", crease: "lo" }));
    for (const [c, r] of [[A, r1], [C, r2]]) o.push(L(K.ring(c[0], c[1], r - 5, 13, P, 56), { tone: "faint" }), S(K.cylinder(c[0], c[1], 4, 13, 3, P, 24, 0.5), { tone: "mid" }));
    o.push(needle(A, r1 - 6, th, 16, "hi"), needle(C, r2 - 7, -th / 2, 16, "lit"));
    o.push(lab(P, [A[0] + 4, 38, 0], "turn"), lab(P, [C[0] + 26, 46, 0], "spin", "on"));
    const col = (x, y, e, n, lit, name) => { const z = 38 + e * 34, k = [S(K.slabOf({ x: x - 13, y: y - 13, w: 26, d: 26, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" }), S(K.cylinder(x, y, 1.6, 4, z - 4, P, 14), { tone: "mid", crease: "none" })]; if (z > 38) k.push(L(K.ring(x, y, 4, 38, P, 20), { tone: "mid" })); for (let i = 0; i < n; i++) k.push(S(K.cylinder(x, y, 10, z + i * 4, 3.6, P, 32, 0.4), { tone: "hi", lit, crease: "lo" })); if (name) k.push(lab(P, [x + 20, y + 4, 0], name, "", 6)); return { at: [x, y, 0], svg: k.join("") }; };
    const cols = [col(42, -34, 0, out.before, false, "")]; out.parts.forEach((p, i) => cols.push(col(88, -34 + 42 * i, v["e" + i], p.dim, true, "Γ^" + p.id[1])));
    return o.join("") + paint(P, cols);
  } };
})();

/* 11. bands on a board, the zone as a hexagonal tray, and a cursor that carries both energies */
const F11 = (() => {
  const h = 360, B = { x: -122, y: -72, w: 244, d: 144, r: 8 }, C = [-52, 18], Rk = 40;
  const P = fit(B, [[-116, -52, 126], [116, -52, 126]], h, { azimuth: 68, elevation: 30 }), base = memo(() => bench(P, B)), bd = memo(() => board(P, -108, -52, 216, 12, 100));
  const q = ([x, y]) => [C[0] + (x / (4 * Math.PI / 3)) * Rk, C[1] - (y / (4 * Math.PI / 3)) * Rk], hex = (r) => Array.from({ length: 6 }, (_, i) => [C[0] + r * Math.cos((i * Math.PI) / 3), C[1] - r * Math.sin((i * Math.PI) / 3)]);
  return { P, h, draw(v, s, out) {
    const b = bd(), o = [base(), b.back], ey = (E) => 0.5 + E / 20.5, up = [], dn = [];
    for (let i = 0; i <= 120; i++) { const f = fk(pathK(i / 120)), E = Math.sqrt(v.d * v.d + v.t * v.t * f * f); up.push([i / 120, ey(E)]); dn.push([i / 120, ey(-E)]); }
    o.push(L(K.segment(b.at(0, 0.5), b.at(1, 0.5), P) + GSTOP.slice(1, 3).map((u) => K.segment(b.at(u, 0), b.at(u, 1), P)).join(""), { tone: "lo" }), b.line(up), b.line(dn));
    const u = v.s / 100, f = fk(pathK(u)), E = Math.sqrt(v.d * v.d + v.t * v.t * f * f);
    o.push(L(K.segment(b.at(u, 0), b.at(u, 1), P), { tone: "lit" }), [E, -E].map((e) => ball(P, G.add3(b.at(u, ey(e)), [0, 2, 0]), 4.2, "", true)).join(""));
    ["K'", "Γ", "M", "K"].forEach((t, i) => o.push(lab(P, G.add3(b.at(GSTOP[i], 1), [0, 0, 11]), t, "", 4)));
    o.push(S(K.extrude(hex(Rk + 8), 0, 5, P, { bevel: 0.8 }), { tone: "mid" }), S(K.extrude(hex(Rk), 5, 3, P, { bevel: 0.6 }), { tone: "hi", crease: "lo" }), L(["K1", "G", "M", "K"].slice(1).map((id, i) => K.lineOnTop(q(GP[["K1", "G", "M"][i]]), q(GP[id]), 8, P)).join(""), { tone: "mid", className: "bold" }));
    for (const id of ["K1", "G", "M", "K"]) o.push(S(K.cylinder(...q(GP[id]), 2.6, 8, 2, P, 16), { tone: "hi" }));
    o.push(ball(P, [...q(pathK(u)), 13], 5, "", true), lab(P, [...q(GP.G), 8], "Γ", "", 17), lab(P, [q(GP.K)[0] + 12, q(GP.K)[1], 6], "K"), lab(P, [q(GP.M)[0] + 9, q(GP.M)[1] + 9, 6], "M"));
    /* honeycomb coupon: the two sublattices, unequal when the site energies differ */
    const it = [], X = 62, Y = 20, a = 17; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 1], [1, -1], [0, -1], [-1, 0]]) { const c = [X + a * Math.sqrt(3) * (i + j / 2) * 0.62, Y + a * 1.5 * j * 0.62]; for (const [k, dy] of [[0, 0], [1, a * 0.62]]) it.push([c[0], c[1] + dy, k]); }
    o.push(S(K.slabOf({ x: X - 40, y: Y - 30, w: 80, d: 66, r: 4 }, 0, 4, P, 4, 0.6), { tone: "mid" }));
    const bonds = []; it.forEach((p, i) => it.forEach((r, j) => { if (j > i && p[2] !== r[2] && Math.hypot(p[0] - r[0], p[1] - r[1]) < a * 0.66) bonds.push({ at: [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 0], svg: rodAt(P, [p[0], p[1], 9], [r[0], r[1], 9], 1.1) }); }));
    o.push(paint(P, [...bonds, ...it.map((p) => ({ at: [p[0], p[1], 3], svg: ball(P, [p[0], p[1], 9], 3.4 + (p[2] ? 1 : -1) * v.d * 0.7, p[2] ? "ink" : "") }))]));
    return o.join("");
  } };
})();

/* 12. slabs in air, the Fourier pins, and the rebuilt profile on a board */
const F12 = (() => {
  const h = 340, B = { x: -122, y: -72, w: 244, d: 144, r: 8 };
  const P = fit(B, [[-116, -52, 106], [116, -52, 106]], h, { azimuth: 68, elevation: 30 }), base = memo(() => bench(P, B, { strip: false })), bd = memo(() => board(P, -108, -52, 216, 12, 86));
  return { P, h, draw(v, s, out) {
    const b = bd(), o = [base(), b.back], y = (k) => 0.08 + k * 0.76, g = v.g, tr = [], se = [], N = Math.round(v.N), c = Array.from({ length: N + 1 }, (_, n) => kappa(n, g, v.eps, s.sig));
    const M = Math.min(900, 200 + 14 * N); for (let i = 0; i <= M; i++) { const x = (i / M) * 2 - 1; se.push([i / M, y(seriesAt(x, N, g, v.eps, s.sig, c))]); }
    const k0 = 1 / v.eps; if (s.sig < 1e-6) { tr.push([0, y(1)]); if (g > 0.999) tr[0] = [0, y(k0)]; const e = [-1 - g / 2, -1 + g / 2, -g / 2, g / 2, 1 - g / 2, 1 + g / 2]; tr.length = 0; const val = (x) => trueAt(x, g, v.eps, 0); let last = val(-1); tr.push([0, y(last)]); for (const x of e) if (x > -1 && x < 1) { const nx = val(x + 1e-6); tr.push([(x + 1) / 2, y(last)], [(x + 1) / 2, y(nx)]); last = nx; } tr.push([1, y(last)]); } else for (let i = 0; i <= 400; i++) tr.push([i / 400, y(trueAt((i / 400) * 2 - 1, g, v.eps, s.sig))]);
    o.push(L(K.segment(b.at(0, y(0)), b.at(1, y(0)), P) + K.segment(b.at(0, y(1)), b.at(1, y(1)), P), { tone: "faint" }), b.line(se, "lit", true), b.line(tr, "hi", false));
    /* two periods of the real crystal, lined up with the board */
    const it = [], w = 108 * g; for (const cx of [-108, 0, 108]) { const x0 = Math.max(-108, cx - w / 2), x1 = Math.min(108, cx + w / 2); if (x1 - x0 > 1) it.push({ at: [cx, 0, 0], svg: `<g class="ink">${S(K.slabOf({ x: x0, y: -34, w: x1 - x0, d: 44, r: 0.6 }, 3, 13, P, 2, 0.5), { tone: "hi", crease: "lo" })}</g>` }); }
    o.push(S(K.slabOf({ x: -112, y: -38, w: 224, d: 52, r: 2 }, 0, 3, P, 3, 0.5), { tone: "mid" }), paint(P, it));
    const rk = { x: -112, y: 32, w: 224, d: 20, r: 3 }; o.push(S(K.slabOf(rk, 0, 5, P, 4, 0.6), { tone: "mid" }));
    for (let n = 0; n <= 24; n++) { const x = -104 + n * 8.7, on = n <= N, kv = Math.abs(kappa(n, g, v.eps, s.sig)); o.push(L(K.ring(x, 42, 3.6, 5, P, 14), { tone: "lo" }), on ? S(K.cylinder(x, 42, 2.6, 5, 1 + kv * 74, P, 14, 0.3), { tone: "hi", lit: true, crease: "lo" }) : ""); }
    return o.join("");
  } };
})();

/* 13. rods on a bench, a light beam at the chosen frequency, and the calculated bands behind */
const F13 = (() => {
  const h = 370, B = { x: -126, y: -78, w: 252, d: 156, r: 8 };
  const P = fit(B, [[-116, -60, 128], [116, -60, 128]], h, { azimuth: 68, elevation: 30 }), base = memo(() => bench(P, B, { strip: false })), bd = memo(() => board(P, -108, -60, 216, 12, 102));
  return { P, h, draw(v, s, out) {
    const b = bd(), o = [base(), b.back], y = (w) => Math.min(1, w / 1.0);
    if (out.gap) o.push(`<path class="gapband" d="${K.pathOf([b.px(0, y(out.top)), b.px(1, y(out.top)), b.px(1, y(out.bot)), b.px(0, y(out.bot))], true)}"/>`);
    const Us = [0, 0.5 / (1 + Math.SQRT1_2), 1 / (1 + Math.SQRT1_2), 1];
    o.push(L(Us.slice(1, 3).map((u) => K.segment(b.at(u, 0), b.at(u, 1), P)).join(""), { tone: "lo" }));
    for (let k = 0; k < 6; k++) { let run = []; const flush = () => { if (run.length > 1) o.push(b.line(run)); run = []; }; out.rows.forEach((r, i) => { if (r[k] <= 1) run.push([PPATH[i].u, y(r[k])]); else flush(); }); flush(); }
    o.push(L(K.segment(b.at(0, y(v.w)), b.at(1, y(v.w)), P), { tone: "lit", className: "bold" }));
    ["Γ", "X", "M", "Γ"].forEach((t, i) => o.push(lab(P, G.add3(b.at(Us[i], 1), [0, 0, 11]), t, "", 4)));
    const X0 = -46, Y0 = -28, q = 25; o.push(S(K.slabOf({ x: X0 - 17, y: Y0 - 15, w: q * 4 + 9, d: q * 3 + 30, r: 3 }, 0, 4, P, 4, 0.8), { tone: "mid" }));
    const lamp = { x: -112, y: 10 }, by = Y0 + q * 1.5, it = [], pass = out.passes, zb = 17;
    it.push({ at: [-100, by, 0], svg: S(K.slabOf({ x: -114, y: by - 11, w: 28, d: 22, r: 3 }, 0, 8, P, 4, 0.6), { tone: "mid" }) + S(G.disc(-13, 11, 7, G.frameAlong([-100, by, zb], [1, 0, 0]), P), { tone: "hi", crease: "lo" }) });
    it.push({ at: [92, by, 0], svg: S(K.slabOf({ x: 78, y: by - 13, w: 28, d: 26, r: 3 }, 0, 8, P, 4, 0.6), { tone: "mid" }) + S(G.disc(-6, 6, 11, G.frameAlong([92, by, zb + 3], [1, 0, 0]), P), { tone: "hi", lit: pass, crease: "lo" }) });
    const beam = (x0, x1) => { for (let x = x0; x < x1 - 0.1; x += 12) it.push({ at: [x + 6, by, 0], svg: L(K.segment([x, by, zb], [Math.min(x1, x + 12), by, zb], P), { tone: "lit", className: "beam", free: true }) }); };
    beam(-88, pass ? 86 : -62 + 8);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = X0 + q * i, yy = Y0 + q * j; it.push({ at: [x, yy, 0], svg: `<g class="ink" style="opacity:${(0.25 + 0.75 * Math.min(1, (v.eps - 1) / 6)).toFixed(2)}">${S(K.cylinder(x, yy, v.R * q, 4, 28, P, 30, 0.6), { tone: "hi", crease: "lo" })}</g>` }); }
    return o.join("") + paint(P, it);
  } };
})();

/* 14. the reciprocal lattice as a rack of beads, with one shell lit */
const F14 = (() => {
  const h = 420, B = { x: -80, y: -80, w: 160, d: 160, r: 8 }, C = [0, 0, 80], q = 38;
  const P = fit(B, [[0, 0, 146]], h, { elevation: 28, azimuth: 36 }), base = memo(() => bench(P, B, { strip: false }) + S(K.cylinder(0, 0, 18, 0, 5, P, 48, 0.6), { tone: "mid" }) + screws(P, [[-12, 0], [12, 0], [0, 12], [0, -12]], 5));
  return { P, h, draw(v, s, out) {
    const o = [base()], it = [], on = new Set(out.q.map((x) => x.join())), V = G.viewOf(P), at = (x) => G.add3(C, G.mul3(flip(x), q));
    it.push({ at: [0, 0, 20], svg: S(K.cylinder(0, 0, 1.8, 5, C[2] - 9, P, 14), { tone: "mid", crease: "none" }) }, { at: C, svg: S(G.sphereOf(C, 3, P), { tone: "mid" }) });
    const pts = out.points, key = new Set(pts.map((p) => p.join()));
    for (const p of pts) { for (let i = 0; i < 3; i++) { const r = [...p]; r[i] += 1; if (key.has(r.join())) it.push({ at: G.lerp3(at(p), at(r), 0.5), svg: L(K.segment(at(p), at(r), P), { tone: "lo" }) }); }
      const me = on.has(p.join()), z = at(p); if (me && out.rr > 0) { it.push({ at: G.lerp3(C, z, 0.6), svg: L(K.segment(C, z, P), { tone: "lit" }) }); if (s.wave === "light") { const n = G.unit3(G.sub3(z, C)), a = G.unit3(G.cross3(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = G.cross3(n, a); it.push({ at: G.add3(z, G.mul3(V, 7)), svg: L([a, b].map((d) => K.segment(G.add3(z, G.mul3(d, 11)), G.sub3(z, G.mul3(d, 11)), P)).join(""), { tone: "hi", className: "bold", free: true }) }); } }
      it.push({ at: z, svg: ball(P, z, me ? 5.4 : 2.8, "", me) }); }
    return o.join("") + paint(P, it);
  } };
})();

/* 15. XeF4 on a stand, with two lamps for infrared and Raman */
const F15 = (() => {
  const h = 350, B = { x: -92, y: -80, w: 184, d: 160, r: 8 }, C = [-6, -10, 44], A = 56;
  const P = fit(B, [[-6, -74, 60]], h), base = memo(() => bench(P, B) + S(K.cylinder(C[0], C[1], 20, 0, 5, P, 48, 0.6), { tone: "mid" }) + screws(P, [[C[0] - 14, C[1]], [C[0] + 14, C[1]], [C[0], C[1] + 14], [C[0], C[1] - 14]], 5) + S(K.cylinder(C[0], C[1], 2, 5, C[2] - 14, P, 14), { tone: "mid", crease: "none" }));
  return { P, h, draw(v, s, out) {
    const o = [base()], it = [], amp = v.amp * Math.sin((v.phase * Math.PI) / 180) * 20, D0 = XEM[s.mode];
    const rest = XEP.map((p) => G.add3(C, G.mul3(flip(p), A))), now = rest.map((r, i) => G.add3(r, G.mul3(flip(D0[i]), amp)));
    o.push(L(rest.slice(1).map((r) => K.ring(r[0], r[1], 7, 0, P, 24)).join(""), { tone: "lo" }), D(rest.slice(1).map((r) => K.iso([r[0], r[1], 0], P)), { size: 0.8 }));
    const line = { C4: null, C2x: [[-1, 0], [1, 0]], my: [[-1, 0], [1, 0]], C2a: [[-0.8, -0.8], [0.8, 0.8]], ma: [[-0.8, 0.8], [0.8, -0.8]] }[s.op];
    if (line) o.push(L(K.lineOnTop([C[0] + line[0][0] * 78, C[1] - line[0][1] * 78], [C[0] + line[1][0] * 78, C[1] - line[1][1] * 78], 0.1, P), { tone: "lit", dashed: true, free: true }));
    now.forEach((p, i) => { const stay = matVec(XEOP[s.op], XEP[i]).every((x, j) => Math.abs(x - XEP[i][j]) < 1e-9);
      it.push({ at: p, svg: ball(P, p, i ? 7.5 : 11, i ? (stay ? "" : "ink") : "", stay) });
      if (i) { const d = G.unit3(G.sub3(p, now[0])), a = G.add3(now[0], G.mul3(d, 11)), b = G.sub3(p, G.mul3(d, 7)), f = G.frameAlong(a, d), l = G.len3(G.sub3(b, a)); let c = ""; for (let k = 0; k <= 84; k++) { const t = k / 84, e = k < 6 || k > 78 ? 0 : 3.6, g = t * 2 * Math.PI * 7, q = K.iso(G.add3(a, G.add3(G.mul3(d, t * l), G.add3(G.mul3(f.u, e * Math.cos(g)), G.mul3(f.v, e * Math.sin(g))))), P); c += (k ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); } it.push({ at: G.lerp3(a, b, 0.5), svg: L(c, { tone: "mid", className: "coil", free: true }) }); }
      const m = D0[i]; if (G.len3(m) > 0.05) { const len = 20 * v.amp + 14, u = G.mul3(flip(m), 1), e = G.add3(rest[i], G.mul3(u, len)); it.push({ at: G.add3(p, G.mul3(G.viewOf(P), 9)), svg: L(K.segment(rest[i], e, P), { tone: "lit", className: "bold", free: true }) + D([K.iso(e, P)], { size: 2.6, tone: "hi" }) }); } });
    o.push(paint(P, it));
    for (const [t, on, x] of [["IR", out.infra, 42], ["Raman", out.raman, 74]]) { const y = 48; o.push(S(K.cylinder(x, y, 10, 0, 6, P, 32, 0.6), { tone: "mid" }), S(G.sphereOf([x, y, 13], 7.5, P), { tone: "hi", lit: on }), S(K.cylinder(x, y, 5, 5, 4, P, 24), { tone: "mid" }), S(G.sphereOf([x, y, 13], 7.5, P), { tone: "hi", lit: on }), lab(P, [x + 8, y + 16, 0], t, "", 4)); }
    return o.join("");
  } };
})();

/* 16. a crystal cage with a movable centre atom, and the free energy as a bed of pins with a ball on it */
const F16 = (() => {
  const h = 370, B = { x: -124, y: -66, w: 248, d: 132, r: 8 }, C = [-80, -4, 50];
  const P = fit(B, [[-106, -30, 92], [-54, -30, 92], [-54, 22, 92]], h, { azimuth: 60, elevation: 30 }), base = memo(() => bench(P, B)), X = (p) => 48 + p * 42;
  return { P, h, draw(v, s, out) {
    const o = [base()], tri = s.dir === "tri", w = 26, hh = 34, it = [], cor = tri ? [0, 1, 2].map((i) => [30 * Math.cos((i * 2 * Math.PI) / 3 + Math.PI), 30 * Math.sin((i * 2 * Math.PI) / 3 + Math.PI)]) : [[-w, -w], [w, -w], [w, w], [-w, w]];
    o.push(S(K.slabOf({ x: C[0] - 36, y: C[1] - 36, w: 72, d: 72, r: 4 }, 0, 4, P, 4, 0.8), { tone: "mid" }));
    const pt = (c, z) => [C[0] + c[0], C[1] - c[1], C[2] + z]; cor.forEach((c, i) => { const n = cor[(i + 1) % cor.length]; for (const z of [-hh, hh]) { it.push({ at: pt(c, z), svg: ball(P, pt(c, z), 5.4, "ink") }, { at: G.lerp3(pt(c, z), pt(n, z), 0.5), svg: rodAt(P, G.lerp3(pt(c, z), pt(n, z), 0.13), G.lerp3(pt(c, z), pt(n, z), 0.87), 1) }); } it.push({ at: pt(c, 0), svg: rodAt(P, pt(c, -hh + 6), pt(c, hh - 6), 1) }); it.push({ at: [...pt(c, 0).slice(0, 2), 5], svg: S(K.cylinder(...pt(c, 0).slice(0, 2), 2.4, 4, C[2] - hh - 8, P, 14), { tone: "mid" }) }); });
    const dv = { z: [0, 0, 1], x: [1, 0, 0], d: [Math.SQRT1_2, Math.SQRT1_2, 0], tri: [1, 0, 0] }[s.dir], pos = G.add3(C, G.mul3(flip(dv), v.p * 14));
    const wells = { z: [[0, 0, 1], [0, 0, -1]], x: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], d: [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0]].map((q) => q.map((x) => x * Math.SQRT1_2)), tri: [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3), Math.sin((i * 2 * Math.PI) / 3), 0]) }[s.dir];
    if (out.p0) for (const q of wells) { const c = G.add3(C, G.mul3(flip(q), out.p0 * 14)); it.push({ at: c, svg: S(G.sphereOf(c, 2.6, P), { tone: "mid" }) }); }
    it.push({ at: G.add3(pos, G.mul3(G.viewOf(P), 4)), svg: ball(P, pos, 8, "", true) }); o.push(paint(P, it));
    const Gv = (p) => v.tau * p * p / 2 - (tri ? v.c : 0) * p ** 3 / 3 + v.b * p ** 4 / 4, z = (g) => Math.max(8, Math.min(72, 52 + g * 48)), Y = -6;
    o.push(S(K.slabOf({ x: X(-1.5) - 6, y: Y - 11, w: X(1.5) - X(-1.5) + 12, d: 22, r: 2 }, 0, 5, P, 3, 0.6), { tone: "mid" }));
    for (let i = 0; i <= 30; i++) { const p = -1.5 + i * 0.1; o.push(S(K.slabOf({ x: X(p) - 2, y: Y - 7, w: 3.8, d: 14, r: 0.5 }, 5, z(Gv(p)) - 5, P, 2), { tone: "mid", crease: "lo" })); }
    const bp = [X(v.p), Y, z(Gv(v.p)) + 6]; o.push(L(K.segment([X(-1.5), Y + 7, 52], [X(1.5), Y + 7, 52], P), { tone: "mid", dashed: true, free: true }), ball(P, bp, 6, "", true), lab(P, [X(0), Y + 20, 0], "0"), lab(P, [X(1), Y + 20, 0], "p"));
    return o.join("");
  } };
})();
