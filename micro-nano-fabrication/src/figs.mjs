import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
/* Six isometric figures. s: layers never change. d: layers are redrawn from the state v and the model output o. */
const S = (p, o) => k.solidSvg(p, o), L = (d, o) => k.lineSvg(d, o), D = (p, o) => k.dotsSvg(p, o);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lg = (x, a, b) => clamp(Math.log(x / a) / Math.log(b / a));
const pts = (list, P) => list.map((q) => k.iso(q, P));
const poly = (list, P, cls, extra = "") => `<path class="${cls}" d="${k.pathOf(pts(list, P), true)}" ${extra}/>`;
const flat = (list, cls, extra = "") => `<path class="${cls}" d="${k.pathOf(list, true)}" ${extra}/>`;
const box = (x, y, w, d, r = 2) => ({ x, y, w, d, r });
const slab = (b, z, h, P, o = { tone: "mid" }, bevel = 0.6) => S(k.slabOf(b, z, h, P, 4, bevel), o);
const cyl = (x, y, r, z, h, P, o = { tone: "mid" }, n = 32) => S(k.cylinder(x, y, r, z, h, P, n), o);
const rings = (list, P) => list.flatMap(([x, y, r, z]) => k.circleRing(x, y, r, 40).map(([a, b]) => k.iso([a, b, z], P)));
const hull = (list, P) => G.hullOf(rings(list, P));
const near = (P, list) => [...list].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function bench(pl, P, z = 0) {
  const out = [`<path class="iso-halo" d="${k.haloOf(pl, z - 17, 12, P)}"/>`];
  for (const [x, y] of near(P, k.corners(pl, 22))) out.push(cyl(x, y, 7, z - 17, 1.6, P, { tone: "lo" }, 28), cyl(x, y, 5.4, z - 15.4, 3.4, P, { tone: "mid" }, 28));
  out.push(S(k.slabOf(pl, z - 12, 12, P, 8, 1.6), { tone: "mid" }), L(k.planOutline(k.insetPlan(pl, 5), z, P), { tone: "lo" }));
  const sc = k.corners(pl, 10);
  out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, z, P, 16)).join(""), { tone: "lo" }), D(sc.map(([x, y]) => k.iso([x, y, z], P)), { size: 0.5 }));
  return out.join("");
}
function ruler(x, y, w, z, P) {
  const st = box(x, y, w, 7, 1), t = k.topTicks(x + 4, x + w - 4, 4, 5, y + 0.8, z + 0.6, [2, 3.6], P);
  return S(k.slabOf(st, z, 0.6, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
}
function plaque(x, y, w, d, z, P) {
  const b = box(x, y, w, d, 1.5);
  return S(k.slabOf(b, z, 0.8, P, 4), { tone: "lo" }) + L(k.planOutline(k.insetPlan(b, 1.6), z + 0.8, P), { tone: "faint" }) +
    L([0.3, 0.52, 0.74].map((f, i) => k.lineOnTop([x + 5, y + d * f], [x + w * [0.85, 0.7, 0.5][i], y + d * f], z + 0.8, P)).join(""), { tone: "lo", free: true });
}
function dialBody(x, y, r, z, h, P, count = 50, every = 5) {
  const top = z + h, t = k.radialTicks(x, y, r - 3, count, every, top, [1.3, 2.8], P);
  return S(k.cylinder(x, y, r, z, h, P, 64, 0.8), { tone: "hi", crease: "lo" }) + L(k.knurl(x, y, r, top - 3.4, top, 84, P, 0.3), { tone: "lo" }) +
    L(k.sideArc(x, y, r, top - 3.4, P, 40), { tone: "faint" }) + L(k.ring(x, y, r - 2.2, top, P, 64), { tone: "lo" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }) + L(k.ring(x, y, 1.6, top, P, 16), { tone: "mid" });
}
const needle = (x, y, r, top, turn, P) => {
  const a = turn * Math.PI * 2;
  return `<path class="iso-line hand" data-free="start" d="${k.lineOnTop([x - Math.sin(a) * 4, y + Math.cos(a) * 4], [x + Math.sin(a) * (r - 4), y - Math.cos(a) * (r - 4)], top + 0.2, P)}"/>`;
};
function knob(x, y, r, z, h, P) {
  return cyl(x, y, r, z, h, P) + L(k.knurl(x, y, r, z, z + h, 36, P), { tone: "lo" }) + L(k.lineOnTop([x - r, y], [x + r, y], z + h, P), { tone: "hi" });
}
function glass(list, arcs, P) {
  return flat(hull(list, P), "glass") + L(arcs.map(([x, y, r, z]) => k.sideArc(x, y, r, z, P, 40)).join(""), { tone: "lo" });
}
const post = (x, y, r, z0, z1, P) => cyl(x, y, r + 1.8, z0, 4, P, { tone: "mid" }, 24) + cyl(x, y, r, z0 + 4, z1 - z0 - 4, P, { tone: "mid", crease: "none" }, 24) + cyl(x, y, r + 0.6, z1, 2, P, { tone: "mid" }, 24);
/* fixed, repeatable scatter */
const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
const GAS = Array.from({ length: 150 }, () => { const a = rnd() * 6.283, r = 54 * Math.sqrt(rnd()); return [r * Math.cos(a), r * Math.sin(a), 60 + rnd() * 125]; });
const ORDER = (() => { const a = Array.from({ length: 100 }, (_, i) => i); for (let i = 99; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
const RAYS = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283; return { a, u: ((i * 7) % 18 + 0.5) / 18, b: (i % 2 ? 1 : -1) * (6 + (i % 3) * 3) }; });

const W = 640;
function figure(H, points, opt) { return k.fitProjection(points, W, H, opt); }

/* 1 — vacuum evaporator */
const vac = (() => {
  const H = 500, PL = box(-140, -92, 290, 222, 8);
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [0, 0, 216]], { pad: 20, azimuth: 50 });
  const BOX = box(86, -34, 54, 60, 4), TR = box(-130, 58, 64, 64, 3);
  const top = (L_) => 84 + L_ * 88;
  return { H, P, s0: () => {
    const o = [bench(PL, P), ruler(-60, 116, 190, 0, P)];
    const legs = near(P, [[46, 46], [-46, 46], [46, -46], [-46, -46]]);
    for (const [x, y] of legs.slice(0, 3)) o.push(post(x, y, 4, 0, 40, P));
    o.push(cyl(0, 0, 30, 0, 6, P), cyl(0, 0, 23, 6, 30, P), L([12, 17, 22, 27].map((z) => k.sideArc(0, 0, 23, z, P, 32)).join(""), { tone: "lo" }), cyl(0, 0, 30, 36, 6, P));
    o.push(post(legs[3][0], legs[3][1], 4, 0, 40, P));
    o.push(S(k.cylinder(0, 0, 72, 42, 9, P, 72, 1), { tone: "mid" }), L(k.ring(0, 0, 66, 51, P, 72), { tone: "lo" }));
    o.push(D(k.circleRing(0, 0, 69, 24).map(([x, y]) => k.iso([x, y, 51], P)), { size: 0.5 }), cyl(0, 0, 63, 51, 3, P, { tone: "mid" }, 72));
    o.push(post(-34, -40, 2.4, 54, 184, P));
    for (const x of [-18, 18]) o.push(cyl(x, 0, 4.4, 54, 3, P, { tone: "mid" }, 20), cyl(x, 0, 2.6, 57, 9, P, { tone: "mid" }, 20));
    o.push(slab(box(-22, -7, 44, 14, 3), 66, 3, P), cyl(0, 0, 8, 69, 5, P, { tone: "hi", lit: true }, 28), `<path class="melt" d="${k.ring(0, 0, 6.2, 74, P, 28)}"/>`);
    return o.join("");
  }, d0: (v, o) => {
    const z1 = top(v.L), out = [];
    for (const { a, u, b } of RAYS) {
      const end = [28 * Math.cos(a), 28 * Math.sin(a), z1], f = -Math.log(1 - u) * o.mfp / v.L;
      const at = (q) => [end[0] * q, end[1] * q, 75 + (end[2] - 75) * q];
      if (f >= 1) out.push(`<path class="ray" d="${k.segment(at(0.04), end, P)}"/>`);
      else { const m = at(Math.max(0.05, f)), e = [m[0] + b * Math.cos(a + 1.4), m[1] + b * Math.sin(a + 1.4), Math.max(58, m[2] + b * 0.6)], c = k.iso(m, P);
        out.push(`<path class="ray" d="${k.segment(at(0.04), m, P)}"/><path class="ray lost" d="${k.segment(m, e, P)}"/><circle class="bump" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="1.8"/>`); }
    }
    const arm = [[-34, -40], [0, 0]], n = [0.76 * 2.4, -0.65 * 2.4];
    out.push(S(k.extrude([[arm[0][0] + n[0], arm[0][1] + n[1]], [n[0], n[1]], [-n[0], -n[1]], [arm[0][0] - n[0], arm[0][1] - n[1]]], z1 + 7, 3, P), { tone: "mid" }), cyl(-34, -40, 5, z1 + 4, 9, P, { tone: "mid" }, 20));
    out.push(S(k.cylinder(0, 0, 31, z1, 2.4, P, 56), { tone: "hi", lit: true }), S(k.cylinder(0, 0, 34, z1 + 2.4, 4, P, 56, 0.6), { tone: "mid" }), L(k.ring(0, 0, 27, z1 + 6.4, P, 48), { tone: "lo" }), cyl(0, 0, 6, z1 + 6.4, 5, P, { tone: "mid" }, 24));
    const N = Math.round(4 + 146 * lg(v.p, 1e-6, 100)), r = 1 + (v.d0 - 0.2) * 3.4;
    out.push(`<g class="gas">${GAS.slice(0, N).map((q) => { const c = k.iso(q, P); return `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r.toFixed(2)}"/>`; }).join("")}</g>`);
    return out.join("");
  }, s1: () => {
    const dome = [0, 0.3, 0.6, 0.85, 1].map((f) => [0, 0, 60 * Math.cos(f * 1.35), 184 + 25 * Math.sin(f * 1.35)]);
    const o = [glass([[0, 0, 60, 54], ...dome], [[0, 0, 60, 58], [0, 0, 60, 184]], P), cyl(0, 0, 5, 209, 5, P, { tone: "mid" }, 20)];
    o.push(k.wireSvg(k.iso([70, 4, 47], P), k.iso([86, 4, 12], P), { via: [k.iso([80, 4, 47], P), k.iso([80, 4, 12], P)], tone: "mid" }));
    o.push(slab(BOX, 0, 20, P, { tone: "mid" }, 1), L(k.planOutline(k.insetPlan(BOX, 3), 20, P), { tone: "faint" }), dialBody(113, -4, 23, 20, 5, P, 40, 5));
    o.push(slab(TR, 0, 8, P, { tone: "mid" }, 1), L(k.planOutline(k.insetPlan(TR, 4), 8, P), { tone: "lo" }), plaque(20, 92, 44, 16, 0, P), knob(112, 70, 9, 0, 8, P));
    return o.join("");
  }, d1: (v, o) => {
    const on = Math.round(o.cover * 100), spots = ORDER.map((c, i) => { const q = k.iso([-124.5 + (c % 10) * 5.9, 63.5 + Math.floor(c / 10) * 5.9, 8], P); return `<circle class="${i < on ? "site on" : "site"}" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i < on ? 2 : 1}"/>`; });
    return spots.join("") + needle(113, -4, 23, 25, 0.8 * lg(v.p, 1e-6, 100) - 0.4, P);
  }, pins: [[0, 0, 0], [0, 0, 70, -46, 2], [0, 0, 130, -92, 0], [-130, 58, 8, -14, -10], [113, -4, 25, 48, -8]], pinAt: (v) => ({ 0: [0, 0, top(v.L) + 4, 66, 0] }) };
})();

/* 2 — CVD reactor */
const cvd = (() => {
  const H = 440, PL = box(-150, -92, 300, 190, 8);
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [-110, -60, 128]], { pad: 20, azimuth: 52 });
  const TUBES = [[-122, -62], [-122, -22], [-122, 18]], DL = [104, 34];
  const lift = (o) => clamp(-o.dG / 60, -1, 1);
  return { H, P, s0: () => {
    const o = [bench(PL, P), ruler(-60, 82, 130, 0, P)];
    o.push(slab(box(-138, -80, 34, 118, 4), 0, 10, P, { tone: "mid" }, 1));
    for (const [x, y] of TUBES) o.push(cyl(x, y, 8, 10, 5, P, { tone: "mid" }, 24));
    return o.join("");
  }, d0: (v) => TUBES.map(([x, y], i) => {
    const z = 20 + 74 * lg([v.pS, v.pH, v.pC][i], 0.001, 1);
    return S(k.cylinder(x, y, 4.2, z, 7, P, 24), { tone: "hi", lit: true }) + glass([[x, y, 6, 15], [x, y, 6, 106]], [1, 2, 3, 4, 5, 6].map((n) => [x, y, 6, 15 + n * 13]), P) + cyl(x, y, 8, 106, 5, P, { tone: "mid" }, 24) + cyl(x, y, 2.4, 111, 8, P, { tone: "mid" }, 16);
  }).join("") , s1: () => {
    const o = [];
    TUBES.forEach(([x, y], i) => o.push(k.wireSvg(k.iso([-104, y, 5], P), k.iso([-58, -14 + i * 12, 5], P), { via: [k.iso([-90 + i * 6, y, 5], P), k.iso([-90 + i * 6, -14 + i * 12, 5], P)], tone: "mid" })));
    o.push(S(k.cylinder(0, 0, 66, 0, 5, P, 72, 0.8), { tone: "mid" }), S(k.cylinder(0, 0, 60, 5, 17, P, 72, 0.6), { tone: "mid" }));
    return o.join("");
  }, d1: (v, o) => {
    const heat = clamp((v.T - 700) / 900), out = [`<g class="heat" style="opacity:${(0.15 + 0.85 * heat).toFixed(2)}">${[8, 11.5, 15, 18.5].map((z) => `<path d="${k.sideArc(0, 0, 60, z, P, 48)}"/>`).join("")}</g>`];
    out.push(S(k.cylinder(0, 0, 50, 22, 6, P, 72, 0.6), { tone: "mid" }), `<path class="glow" style="opacity:${(heat * 0.55).toFixed(2)}" d="${k.ring(0, 0, 49, 28, P, 64)}"/>`);
    const q = lift(o), pin = [0.4, 2.5, 4.6].map((a) => [44 * Math.cos(a), 44 * Math.sin(a)]), peg = ([x, y]) => cyl(x, y, 2, 28, 7, P, { tone: "mid" }, 16);
    const far = pin.filter(([x, y]) => k.depthOf([x, y, 0], P) < k.depthOf([0, 0, 0], P));
    out.push(...far.map(peg));
    if (q >= 0) out.push(S(k.cylinder(0, 0, 37, 28, 7, P, 64), { tone: "mid" }), q > 0.005 ? S(k.cylinder(0, 0, 37, 35, Math.max(0.6, 13 * q), P, 64, 0.5), { tone: "hi", lit: true }) : "");
    else { const h = 7 + 5.4 * q; out.push(S(k.cylinder(0, 0, 37, 28, h, P, 64), { tone: "hi", lit: true }), D(GAS.slice(0, Math.round(-q * 90)).map(([x, y]) => k.iso([x * 0.62, y * 0.62, 28 + h], P)), { size: 1.1, tone: "hi" })); }
    out.push(...pin.filter((p) => !far.includes(p)).map(peg));
    return out.join("");
  }, s2: () => {
    const dome = [0, 0.3, 0.6, 0.85, 1].map((f) => [0, 0, 57 * Math.cos(f * 1.35), 62 + 26 * Math.sin(f * 1.35)]);
    const o = [glass([[0, 0, 57, 22], ...dome], [[0, 0, 57, 24], [0, 0, 57, 62]], P), cyl(0, 0, 4, 87, 8, P, { tone: "mid" }, 20)];
    o.push(cyl(DL[0], DL[1], 34, 0, 8, P, { tone: "mid" }, 56), dialBody(DL[0], DL[1], 31, 8, 8, P, 40, 5));
    for (const [t, a] of [["0", 0], ["+", 0.2], ["−", -0.2]]) { const r = 21, x = DL[0] + Math.sin(a * 6.283) * r, y = DL[1] - Math.cos(a * 6.283) * r; const c = k.iso([x, y, 16], P); o.push(`<text class="mark" x="${c[0].toFixed(1)}" y="${(c[1] + 3).toFixed(1)}">${t}</text>`); }
    o.push(plaque(24, -84, 46, 16, 0, P), knob(-70, 66, 9, 0, 8, P));
    return o.join("");
  }, d2: (v, o) => needle(DL[0], DL[1], 31, 16, clamp(o.dG / 150, -1, 1) * 0.4, P),
  pins: [[-122, -62, 126, 0, -8], [-122, -22, 126, 0, -8], [-122, 18, 126, 0, -8], [0, 0, 8, -96, 14], [0, 0, 44, 96, -8], [104, 34, 16, 58, 0]] };
})();

/* 3 — anisotropic etch pit */
const pit = (() => {
  const H = 440, U = 0.16, PL = box(-226, -84, 384, 172, 8), Z0 = 10, X = 126, Y = 52;
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [0, 0, 172]], { pad: 20, azimuth: 62, elevation: 31 });
  const TET = [-184, 34];
  return { H, P, s0: () => {
    const o = [bench(PL, P), ruler(-120, 74, 250, 0, P)];
    o.push(post(-150, 8, 4.4, 0, 166, P));
    for (const x of [-104, 88]) o.push(slab(box(x, -66, 16, 136, 2), 0, 10, P));
    return o.join("");
  }, d0: (v, o) => {
    const top = Z0 + v.H * U, w = (v.W * U) / 2, f = (o.floor * U) / 2, zb = top - o.depth * U, out = [], thru = o.state === "through";
    const face = (l, sh) => poly(l, P, "iso-shade si", `data-shade="${sh}"`);
    out.push(poly([[-X, -Y, top], [-w, -Y, top], [-w, Y, top], [-X, Y, top]], P, "iso-top"));
    out.push(poly([[-w, -Y, top], [-f, -Y, zb], [-f, Y, zb], [-w, Y, top]], P, "wall"));
    if (f > 0.05) out.push(poly([[-f, -Y, zb], [f, -Y, zb], [f, Y, zb], [-f, Y, zb]], P, thru ? "hole" : "iso-shade", 'data-shade="1"'));
    out.push(S(k.slabOf(box(-X, -Y, X - w, 2 * Y, 0.2), top, 2.6, P, 2), { tone: "hi", crease: "lo" }));
    out.push(cyl(0, 8, 2.4, zb, 3, P, { tone: "hi", lit: true }, 16), cyl(0, 8, 1.3, zb + 3, 132 - zb, P, { tone: "hi", lit: true, crease: "none" }, 14));
    out.push(poly([[w, -Y, top], [X, -Y, top], [X, Y, top], [w, Y, top]], P, "iso-top"));
    out.push(S(k.slabOf(box(w, -Y, X - w, 2 * Y, 0.2), top, 2.6, P, 2), { tone: "hi", crease: "lo" }));
    out.push(face([[X, -Y, Z0], [X, Y, Z0], [X, Y, top], [X, -Y, top]], 0));
    if (thru) out.push(face([[-X, Y, Z0], [-f, Y, Z0], [-w, Y, top], [-X, Y, top]], 3), face([[X, Y, Z0], [f, Y, Z0], [w, Y, top], [X, Y, top]], 3));
    else out.push(face([[-X, Y, Z0], [X, Y, Z0], [X, Y, top], [w, Y, top], [f, Y, zb], [-f, Y, zb], [-w, Y, top], [-X, Y, top]], 3));
    const vz = top - o.vStop * U;
    if (vz > Z0 && o.state === "open") out.push(`<path class="iso-line" data-dashed="" data-tone="mid" d="${k.segment([-f, Y, zb], [0, Y, vz], P)}${k.segment([f, Y, zb], [0, Y, vz], P)}"/>`);
    out.push(`<path class="edge" d="${k.pathOf(pts([[-w, Y, top], [-f, Y, zb]], P))}${k.pathOf(pts([[w, Y, top], [f, Y, zb]], P))}"/>`);
    return out.join("");
  }, s1: () => {
    const o = [cyl(0, 8, 3, 132, 8, P, { tone: "mid" }, 20), slab(box(-157, 1, 14, 14, 2.5), 138, 12, P), slab(box(-143, 5, 124, 6, 2), 142, 4, P), dialBody(0, 8, 24, 140, 9, P)];
    const c = [TET[0], TET[1], 46], n = 22 / Math.sqrt(3), q = Math.SQRT2;
    const ends = [[q, 0, 1], [-q, 0, 1], [0, q, -1], [0, -q, -1]].map((e) => [c[0] + e[0] * n, c[1] + e[1] * n, c[2] + e[2] * n]);
    o.push(cyl(TET[0], TET[1], 17, 0, 5, P, { tone: "mid" }, 40), cyl(TET[0], TET[1], 2, 5, 34, P, { tone: "mid" }, 14));
    const items = [...ends.map((e, i) => ({ z: k.depthOf(e, P), s: `<path class="stick${i < 2 ? " lit" : ""}" d="${k.segment(c, e, P)}"/>` + S(G.sphereOf(e, 6, P), { tone: "hi" }) })), { z: k.depthOf(c, P), s: S(G.sphereOf(c, 7.5, P), { tone: "hi" }) }];
    o.push(...items.sort((a, b) => a.z - b.z).map((i) => i.s));
    o.push(plaque(108, 52, 40, 16, 0, P), knob(-140, 62, 8, 0, 8, P));
    return o.join("");
  }, d1: (v, o) => needle(0, 8, 24, 149, o.depth / 500, P),
  pins: [[-184, 34, 46], [0, 0, 0], [0, 0, 0], [60, 40, 0], [0, 8, 149, 48, -6]],
  pinAt: (v, o) => { const t = Z0 + v.H * U, w = v.W * U / 2; return { 0: [-184, 34, 76, 0, -8], 1: [-w - 26, 14, t + 3], 2: [-(w + o.floor * U / 2) / 2 - 7, Y, t - o.depth * U * 0.62], 3: [104, Y, Z0 + v.H * U / 2] }; } };
})();

/* 4 — thermal oxide */
const ox = (() => {
  const H = 450, U = 26, PL = box(-160, -118, 326, 212, 8), Z0 = 62, B = [-116, 122], Y0 = 6, Y1 = 66;
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [60, 20, 156]], { pad: 20, azimuth: 62 });
  const C = [-78, 46];
  return { H, P, s0: () => {
    const o = [bench(PL, P), ruler(-110, 80, 230, 0, P)];
    for (const x of [-128, 60]) o.push(slab(box(x, C[0] - 26, 16, 52, 3), 0, 18, P));
    const c = k.coil(-122, 82, C, 27, 13, "x", P);
    o.push(L(c.back, { tone: "lo" }));
    o.push(slab(box(-60, C[0] - 6, 84, 12, 2), 29, 3, P));
    for (let x = -52; x <= 18; x += 8) o.push(S(G.disc(0, 1.6, 15, G.frameAlong([x, C[0], C[1]], [1, 0, 0]), P), { tone: "hi" }));
    const ring = (x, r) => Array.from({ length: 40 }, (_, i) => k.iso([x, C[0] + r * Math.cos(i / 6.366), C[1] + r * Math.sin(i / 6.366)], P));
    o.push(flat(G.hullOf([...ring(-134, 22), ...ring(94, 22)]), "glass"), S(G.disc(0, 6, 25, G.frameAlong([94, C[0], C[1]], [1, 0, 0]), P), { tone: "mid" }), S(G.disc(0, 9, 7, G.frameAlong([100, C[0], C[1]], [1, 0, 0]), P), { tone: "mid" }));
    return o.join("");
  }, d0: (v) => `<path class="coils" style="opacity:${(0.2 + 0.8 * clamp((v.C - 750) / 450)).toFixed(2)}" d="${k.coil(-122, 82, C, 27, 13, "x", P).front}"/>`,
  s1: () => [slab(box(116, -100, 40, 46, 3), 0, 34, P, { tone: "mid" }, 1), knob(128, -76, 6, 34, 5, P), knob(144, -76, 6, 34, 5, P), post(56, -16, 4, 0, 140, P), slab(box(49, -23, 14, 14, 2.5), 112, 12, P), slab(box(53, -9, 6, 14, 1.5), 116, 4, P),
    slab(box(B[0] - 6, Y0 - 4, B[1] - B[0] + 12, Y1 - Y0 + 8, 3), 0, 8, P), S(k.slabOf(box(B[0], Y0, 106, Y1 - Y0, 0.3), 8, Z0 - 8, P, 2), { tone: "hi", crease: "lo" })].join(""),
  d1: (v, o) => {
    const x = -10, w = B[1] - x, zs = Z0 - o.used * U, h = v.X * U, up = Z0 + o.up * U, out = [];
    out.push(S(k.slabOf(box(x, Y0, w, Y1 - Y0, 0.3), 8, zs - 8, P, 2), { tone: "hi", crease: "lo" }));
    out.push(`<g class="oxide">${S(k.slabOf(box(x, Y0, w, Y1 - Y0, 0.3), zs, h, P, 2), { tone: "hi", lit: true })}</g>`);
    out.push(`<path class="datum" d="${k.pathOf(pts([[B[0], Y1, Z0], [B[1], Y1, Z0], [B[1], Y0, Z0]], P))}"/>`);
    out.push(cyl(56, 28, 2.6, up, 3, P, { tone: "hi", lit: true }, 16), cyl(56, 28, 1.4, up + 3, 106 - up, P, { tone: "hi", lit: true, crease: "none" }, 14));
    return out.join("");
  }, s2: () => cyl(56, 28, 3.2, 106, 8, P, { tone: "mid" }, 20) + dialBody(56, 28, 24, 114, 9, P) + plaque(-150, 74, 34, 14, 0, P) + knob(146, 60, 8, 0, 8, P),
  d2: (v, o) => needle(56, 28, 24, 123, o.up / 1.25, P),
  pins: [[-20, -78, 74], [-60, 36, 62], [110, 66, 60], [110, 66, 60], [56, 28, 123, 50, -4]],
  pinAt: (v, o) => ({ 2: [84, Y1, Z0 + o.up * U * 0.5 + 1], 3: [84, Y1, Z0 - o.used * U - 12] }) };
})();

/* 5 — contact and proximity print */
const aligner = (() => {
  const H = 500, PL = box(-150, -96, 300, 176, 8), X = 92, Y = 34;
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [0, -20, 226]], { pad: 20, azimuth: 62 });
  const g = (v, o) => { const hz = 5 + 44 * lg(v.z, 0.5, 2000), gap = v.s * 0.32, zr = 26, zt = zr + hz, zm = zt + gap; return { zr, zt, zm, p: 9 + 38 * lg(o.b, 0.2, 60) }; };
  return { H, P, g, s0: () => [bench(PL, P), ruler(-110, 66, 220, 0, P), slab(box(-26, -86, 52, 30, 4), 0, 172, P, { tone: "mid" }, 1), L([30, 60, 90, 120, 150].map((z) => k.sideSeam(box(-26, -86, 52, 30, 4), z, P, 4)).join(""), { tone: "faint" }),
    slab(box(-104, -44, 208, 88, 4), 0, 8, P), slab(box(-98, -39, 196, 78, 3), 8, 10, P, { tone: "mid" }, 0.8), L(k.sideSeam(box(-98, -39, 196, 78, 3), 13, P, 4), { tone: "lo" }),
    S(k.slabOf(box(-X, -Y, 2 * X, 2 * Y, 0.3), 18, 8, P, 2), { tone: "hi", crease: "lo" })].join(""),
  d0: (v, o) => {
    const q = g(v, o), out = [], n = Math.floor((X - 2) / q.p), c = Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * q.p), w = q.p / 4;
    out.push(S(k.slabOf(box(-X, -Y, 2 * X, 2 * Y, 0.3), q.zr, q.zt - q.zr, P, 2), { tone: "hi", crease: "lo" }));
    const e = Math.min(w * 1.8, X);
    for (const x of c) { const a = Math.max(-X, x - w), b = Math.min(X, x + w), a2 = Math.max(-X, x - e), b2 = Math.min(X, x + e);
      out.push(poly([[a, Y, q.zt], [b, Y, q.zt], [b2, Y, q.zr], [a2, Y, q.zr]], P, "dose"), poly([[a, -Y, q.zt], [b, -Y, q.zt], [b, Y, q.zt], [a, Y, q.zt]], P, "dose")); }
    for (let i = 0; i <= c.length; i++) { const a = i ? c[i - 1] + w : -X, b = i < c.length ? c[i] - w : X; if (b - a > 0.6) out.push(S(k.slabOf(box(a, -Y, b - a, 2 * Y, 0.1), q.zm, 2, P, 2), { tone: "hi", crease: "none", className: "chrome" })); }
    out.push(`<g class="plate">${S(k.slabOf(box(-X - 14, -Y - 8, 2 * X + 28, 2 * Y + 10, 1), q.zm + 2, 7, P, 3, 0.5), { tone: "mid" })}</g>`);
    for (const x of c) out.push(poly([[Math.max(-X, x - w), -Y, q.zm + 9], [Math.min(X, x + w), -Y, q.zm + 9], [Math.min(X, x + w), Y, q.zm + 9], [Math.max(-X, x - w), Y, q.zm + 9]], P, "dose soft"));
    const arms = [-X - 10, X + 6].map((x) => slab(box(x, -Y - 4, 4, 2 * Y + 2, 1), q.zm + 9, 4, P));
    out.push(...arms);
    for (let x = -60; x <= 60; x += 15) for (const y of [-16, 0, 16]) out.push(`<path class="beam" d="${k.segment([x, y, q.zm + 9], [x, y, 172], P)}"/>`);
    return out.join("");
  }, s1: () => [slab(box(-76, -86, 152, 116, 8), 172, 8, P, { tone: "mid" }, 1), cyl(0, -28, 44, 180, 16, P, { tone: "mid" }, 64), L([184, 188, 192].map((z) => k.sideArc(0, -28, 44, z, P, 48)).join(""), { tone: "lo" }), cyl(0, -28, 32, 196, 16, P, { tone: "mid" }, 56), L(k.knurl(0, -28, 32, 196, 212, 60, P), { tone: "lo" }), cyl(0, -28, 9, 212, 8, P, { tone: "mid" }, 28), D(k.corners(box(-76, -86, 152, 116, 8), 8).map(([x, y]) => k.iso([x, y, 180], P)), { size: 0.6 }),
    cyl(126, 20, 10, 0, 22, P), L(k.sideArc(126, 20, 10, 8, P), { tone: "faint" }), knob(126, 20, 8, 22, 10, P), plaque(-144, 52, 34, 14, 0, P)].join(""),
  pins: [[0, -28, 200, 84, -6], [0, 0, 0], [0, 0, 0], [0, 0, 0], [92, 34, 22]],
  pinAt: (v, o) => { const q = g(v, o); return { 1: [-X - 14, Y - 4, q.zm + 6], 2: [X + 8, Y, (q.zt + q.zm) / 2 + 1], 3: [-X + 10, Y, (q.zr + q.zt) / 2] }; } };
})();

/* 6 — projection stepper */
const step = (() => {
  const H = 600, PL = box(-120, -112, 270, 226, 8);
  const P = figure(H, [...k.boxCorners(PL, -17, 0), [0, 0, 272], [-104, -104, 256]], { pad: 20, azimuth: 50 });
  const ZW = 24, ZL = 84, ZR = 150, ZC = 204, rp = (n) => 8 + 44 * n, rc = (n) => 3 + 47 * n, PU = [106, 62], R = 34;
  const cone = (z0, r0, z1, r1) => flat(hull([[0, 0, Math.max(0.3, r0), z0], [0, 0, Math.max(0.3, r1), z1]], P), "cone");
  const lens = (z, r, h) => S(G.solidOf([[0, 0.4], [0.1 * h, r * 0.55, 1], [0.3 * h, r * 0.86, 1], [0.5 * h, r, 1], [0.7 * h, r * 0.86, 1], [0.9 * h, r * 0.55, 1], [h, 0.4]], G.frameOf([0, 0, z], [0, 0, 1], [1, 0, 0], [0, 1, 0]), P), { tone: "hi", lit: true, className: "lens" });
  const holder = (z) => slab(box(-76, -76, 26, 26, 3), z - 4, 12, P);
  const arc = (z, r, front) => { const d = k.towardViewer(P), a0 = Math.atan2(d[1], d[0]) + (front ? -Math.PI / 2 : Math.PI / 2); const mk = (q) => Array.from({ length: 33 }, (_, i) => { const a = a0 + (i / 32) * Math.PI; return [q * Math.cos(a), q * Math.sin(a)]; }); return S(k.extrude([...mk(r + 7), ...mk(r).reverse()], z, 6, P, { convex: false }), { tone: "mid", crease: "none" }); };
  return { H, P, s0: () => {
    const o = [bench(PL, P), ruler(-90, 100, 130, 0, P), slab(box(-104, -104, 34, 34, 4), 0, 252, P, { tone: "mid" }, 1), L([40, 110, 180, 230].map((z) => k.sideSeam(box(-104, -104, 34, 34, 4), z, P, 4)).join(""), { tone: "faint" })];
    o.push(slab(box(-62, -58, 124, 116, 5), 0, 8, P, { tone: "mid" }, 1), slab(box(-54, -52, 108, 104, 4), 8, 7, P, { tone: "mid" }, 0.8), S(k.cylinder(0, 0, 50, 15, 4, P, 72, 0.5), { tone: "mid" }), S(k.cylinder(0, 0, 45, 19, 3, P, 72), { tone: "hi", lit: true }));
    const cells = []; for (let i = -4; i <= 4; i++) { const r = Math.sqrt(41 * 41 - (i * 9) ** 2); if (r > 0) { cells.push(k.lineOnTop([i * 9, -r], [i * 9, r], 22, P), k.lineOnTop([-r, i * 9], [r, i * 9], 22, P)); } }
    o.push(L(k.ring(0, 0, 41, 22, P, 64), { tone: "lo" }), L(cells.join(""), { tone: "lo" }));
    return o.join("");
  }, d0: (v) => {
    const a = rp(v.nap), c = rc(v.nac), o = [];
    o.push(flat(pts([[-4.5, -4.5, 22.2], [4.5, -4.5, 22.2], [4.5, 4.5, 22.2], [-4.5, 4.5, 22.2]], P), "shot"), cone(22, 1, ZL, a));
    o.push(holder(ZL), arc(ZL, 54, false), lens(ZL - 6, a, 14), arc(ZL, 54, true), cone(ZL + 5, a, ZR, 1));
    o.push(holder(ZR), slab(box(-46, -42, 92, 84, 3), ZR, 4, P, { tone: "mid" }, 0.6), S(k.slabOf(box(-34, -30, 68, 60, 1), ZR + 4, 2, P, 3), { tone: "hi" }));
    const ln = 26 - 2.2 * (10 - v.demag) * 0.5, gap = 3 + 0.5 * v.demag; let d = ""; for (let x = -26; x <= 26; x += gap) d += k.lineOnTop([x, -24], [x, 24], ZR + 6, P); o.push(L(k.planOutline(box(-29, -24, 58, 48, 0.5), ZR + 6, P), { tone: "lo" }), L(d, { tone: "hi" }));
    o.push(cone(ZR + 6, 1, ZC, c), holder(ZC), arc(ZC, 54, false), lens(ZC - 5, Math.max(4, c), 12), arc(ZC, 54, true), cone(ZC + 4, c, 240, c));
    return o.join("");
  }, s1: () => [slab(box(-60, -60, 104, 104, 8), 240, 9, P, { tone: "mid" }, 1), cyl(-8, -8, 36, 249, 14, P, { tone: "mid" }, 60), L([253, 257].map((z) => k.sideArc(-8, -8, 36, z, P, 44)).join(""), { tone: "lo" }), cyl(-8, -8, 10, 263, 7, P, { tone: "mid" }, 28),
    S(k.cylinder(PU[0], PU[1], 42, 0, 7, P, 72, 1), { tone: "mid" }), L(k.ring(PU[0], PU[1], 38, 7, P, 72), { tone: "lo" }), (() => { const t = k.radialTicks(PU[0], PU[1], 42, 60, 5, 7, [1.6, 3.4], P); return L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" }); })()].join(""),
  d1: (v) => { const a = R * v.nap / 0.9, c = R * v.nac / 0.9; const big = `<path class="pupil" d="${k.ring(PU[0], PU[1], a, 7.2, P, 64)}"/>`, src = c > 0.3 ? `<path class="source" d="${k.ring(PU[0], PU[1], c, 7.3, P, 56)}"/>` : `<circle class="source" cx="${k.iso([PU[0], PU[1], 7], P)[0].toFixed(1)}" cy="${k.iso([PU[0], PU[1], 7], P)[1].toFixed(1)}" r="1.4"/>`; return c > a ? src + big : big + src; },
  pins: [[0, 0, 207, 114, 0], [0, 0, 153, 114, 0], [0, 0, 87, 114, 0], [0, 0, 22, -96, 0], [106, 62, 7, 82, 0]] };
})();

export const FIGS = { vac, cvd, pit, ox, aligner, step };
export const LAYERS = ["s0", "d0", "s1", "d1", "s2", "d2"];
export const draw = (f, name, v, o) => f[name] ? f[name](v, o) : "";
export function pinSpots(f, v, o) { const m = f.pinAt ? f.pinAt(v, o) : {}; return f.pins.map((p, i) => { const q = k.iso((m[i] || p).slice(0, 3), f.P); const e = m[i] || p; return [((q[0] + (e[3] || 0)) / W) * 100, ((q[1] + (e[4] || 0)) / f.H) * 100]; }); }
export const figHtml = (f, v, o, label) => k.figureSvg({ width: W, height: f.H, label, body: LAYERS.filter((n) => f[n]).map((n) => `<g data-l="${n}">${draw(f, n, v, o)}</g>`).join("") });
