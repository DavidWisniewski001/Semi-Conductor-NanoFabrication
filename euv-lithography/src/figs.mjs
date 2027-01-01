// The nine machines. Each has view(state, results) -> plain numbers, and draw(numbers) -> SVG.
// `back` holds the parts that never change, drawn once.
// The page eases the numbers, so every part moves together. Built with the Anatomy kit in ./kit.
import * as k from './kit/iso-kit.mjs';
import * as G from './kit/lathe.mjs';

const W = 600, HT = 400, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function bench(pts, plate, azimuth, elevation = 30) {
  const P = k.fitProjection([...k.boxCorners(plate, -17, 0), ...pts], W, HT, { pad: 26, azimuth, elevation });
  const at = p => k.iso(p, P).map(v => +v.toFixed(1));
  const T = {
    P, at, S: (p, o) => k.solidSvg(p, o), L: (d, o) => k.lineSvg(d, o), D: (p, o) => k.dotsSvg(p, o),
    box: (x, y, w, d, z, h, o = {}, r = 1.2) => k.solidSvg(k.slabOf({ x, y, w, d, r }, z, h, P, 3, Math.min(0.6, h / 4)), { tone: 'mid', ...o }),
    can: (x, y, r, z, h, o = {}) => k.solidSvg(k.cylinder(x, y, r, z, h, P, r > 14 ? 60 : 26, Math.min(0.6, h / 4)), { tone: 'mid', ...o }),
    dots: (ps, o) => k.dotsSvg(ps.map(p => k.iso(p, P)), { size: 0.5, ...o }),
    poly: (ps, cls, op = 1) => `<path class="${cls}" style="opacity:${(+op).toFixed(3)}" d="M${ps.map(p => at(p).join(' ')).join('L')}Z"/>`,
    ray: (a, b, cls, op = 1) => `<path class="${cls}" style="opacity:${(+op).toFixed(3)}" d="M${at(a).join(' ')}L${at(b).join(' ')}"/>`,
    disc: (x, y, z, r, cls, op = 1) => `<path class="${cls}" style="opacity:${(+op).toFixed(3)}" d="${k.ring(x, y, r, z, P, 48)}"/>`,
    hull: (ps, cls, op = 1) => { const h = G.hullOf(ps.map(p => k.iso(p, P))); return `<path class="${cls}" style="opacity:${(+op).toFixed(3)}" d="${k.pathOf(h, true)}"/>`; },
    text: (x, y, z, s, size = 5) => k.faceTextSvg(k.topMatrix([x, y], z, P, 'x'), s, { size, tone: 'mid', anchor: 'middle' }),
  };
  // A post on a collar with seams and a cap.
  T.post = (x, y, z, h, r = 3) => T.can(x, y, r + 2, z, 3) + T.dots([[x + r + 1, y, z + 3], [x, y + r + 1, z + 3]], { size: 0.35 }) + k.solidSvg(k.cylinder(x, y, r, z + 3, h - 3, P, 24), { tone: 'mid', crease: 'none', inner: T.L([0.35, 0.7].map(f => k.sideArc(x, y, r, z + 3 + (h - 3) * f, P, 14)).join(''), { tone: 'faint' }) }) + T.can(x, y, r + 0.7, z + h, 2);
  T.knob = (x, y, r, z, h) => T.can(x, y, r, z, h) + T.L(k.knurl(x, y, r, z, z + h, Math.round(r * 6), P), { tone: 'lo' }) + T.L(k.lineOnTop([x, y], [x + r, y], z + h, P), { tone: 'hi' }) + T.dots([[x, y, z + h]], { tone: 'hi' });
  // A clamp dog: block, screw and washer, holding a part down.
  T.dog = (x, y, z, h = 5) => T.box(x - 3.5, y - 3, 7, 6, z, h, {}, 0.8) + T.can(x, y, 2, z + h, 1.6) + T.dots([[x, y, z + h + 1.6]], { size: 0.4 });
  // A supply box with vents and two knobs.
  T.supply = (x, y, w = 46, d = 22) => [[4, 4], [w - 4, 4], [4, d - 4], [w - 4, d - 4]].map(([a, b]) => T.can(x + a, y + b, 2, 0, 2)).join('') + T.box(x, y, w, d, 2, 18, { tone: 'hi' }) + T.L(k.sideSeam(plan(x, y, w, d, 1.2), 16, P, 3), { tone: 'faint' }) + T.knob(x + 10, y + d / 2, 4, 20, 3.4) + T.knob(x + 22, y + d / 2, 4, 20, 3.4)
    + T.L([0, 1, 2, 3].map(i => k.planOutline(plan(x + 31, y + 4 + i * 4, 11, 1.8, 0.7), 20, P)).join(''), { tone: 'lo' }) + T.L([5, 8, 11].map(z => k.pathOf([[x + 6, y + d, z], [x + w - 6, y + d, z], [x + w - 6, y + d, z + 1.3], [x + 6, y + d, z + 1.3]].map(p => k.iso(p, P)), true)).join(''), { tone: 'lo' });
  // An upright scale: slider at `f` (0 to 1) of the height, coloured bar below it.
  T.gauge = (x, y, h, f, cls, major = 5) => {
    const w = 13, d = 4, z = 5, top = y + d; let a = '', b = '';
    for (let i = 0; i <= major * 5; i++) { const q = z + 3 + (h - 6) * i / (major * 5), l = k.segment([x, top, q], [x + (i % 5 ? 2.4 : 4.6), top, q], P); if (i % 5) a += l; else b += l; }
    const q = z + 3 + (h - 6) * clamp(f, 0, 1);
    return T.box(x - 4, y - 4, w + 8, d + 8, 0, 5, { tone: 'lo' }) + T.dots([[x - 1.5, top + 1.5, 5], [x + w + 1.5, top + 1.5, 5]], { size: 0.4 }) + T.box(x, y, w, d, z, h, {}, 0.6)
      + T.poly([[x + 6.5, top, z + 3], [x + 10.5, top, z + 3], [x + 10.5, top, q], [x + 6.5, top, q]], cls, 0.85) + T.L(a, { tone: 'lo' }) + T.L(b, { tone: 'mid' })
      + T.box(x - 1.2, y - 1, w + 2.4, d + 3, q - 1.1, 2.2, { lit: true, tone: 'hi' }, 0.6);
  };
  T.base = (() => {
    const o = [`<path class="iso-halo" d="${k.haloOf(plate, -17, 12, P)}"/>`];
    for (const [x, y] of k.corners(plate, 20).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P))) o.push(T.can(x, y, 7, -17, 1.6, { tone: 'lo' }), T.can(x, y, 5.2, -15.4, 3.4));
    o.push(T.S(k.slabOf(plate, -12, 12, P, 8, 1.6), { tone: 'mid', inner: T.L(k.sideSeam(plate, -8.5, P, 8), { tone: 'faint' }) }), T.L(k.planOutline(k.insetPlan(plate, 4), 0, P), { tone: 'lo' }));
    const sc = k.corners(plate, 9);
    o.push(T.L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(''), { tone: 'lo' }), T.dots(sc.map(([x, y]) => [x, y, 0])));
    const st = { x: plate.x + 18, y: plate.y + plate.d - 13, w: plate.w * 0.56, d: 6.5, r: 0.8 };
    const t = k.topTicks(st.x + 3, st.x + st.w - 3, 4, 5, st.y, 0.6, [2.2, 4], P);
    o.push(T.S(k.slabOf(st, 0, 0.6, P, 3), { tone: 'lo', crease: 'none' }), T.L(t.minor, { tone: 'lo' }), T.L(t.major, { tone: 'mid' }));
    const lp = { x: plate.x + plate.w - 48, y: plate.y + plate.d - 15, w: 30, d: 10, r: 1.4 };
    o.push(T.S(k.slabOf(lp, 0, 0.8, P, 4), { tone: 'lo' }), T.L(k.planOutline(k.insetPlan(lp, 1.4), 0.8, P), { tone: 'faint' }), T.L([18, 13, 20].map((w, i) => k.lineOnTop([lp.x + 4, lp.y + 3 + i * 2], [lp.x + 4 + w, lp.y + 3 + i * 2], 0.8, P)).join(''), { tone: 'lo', free: true }));
    return o.join('');
  })();
  return T;
}
const plan = (x, y, w, d, r = 8) => ({ x, y, w, d, r });
const FIGS = {};
const lg = (v, lo, hi) => (Math.log10(Math.max(v, 10 ** lo)) - lo) / (hi - lo);

/* 1. Tin drops cross the focus of a bowl mirror. The bowl throws the glow up through a pinhole. */
{
  const T = bench([[0, 0, 172], [-105, 0, 100], [105, 0, 95]], plan(-128, -64, 256, 128), 42), { P } = T;
  const FZ = 74, IF = 144, F = G.frameOf([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const bowl = [[8, 16], [9, 24, 1], [13, 34, 1], [19, 43, 1], [28, 50]];
  const back = T.base
    + T.post(0, -52, 0, IF + 8, 3.4) + T.box(-6, -58, 12, 12, IF - 8, 9)
    + T.post(-104, 0, 0, 62) + T.box(-114, -10, 20, 20, 64, 20) + T.L(k.sideSeam(plan(-114, -10, 20, 20, 1.2), 78, P, 3), { tone: 'faint' }) + T.can(-104, 0, 7, 84, 7) + T.knob(-104, 0, 4, 91, 4)
    + T.S(G.disc(-94, -78, 4, G.frameAlong([0, 0, FZ], [1, 0, 0]), P)) + T.S(G.disc(-78, -74, 2, G.frameAlong([0, 0, FZ], [1, 0, 0]), P))
    + T.box(-70, -52, 34, 18, 0, 16) + T.dots([[-66, -37, 16], [-40, -37, 16], [-66, -49, 16], [-40, -49, 16]]) + T.L(k.planOutline(plan(-66, -48, 26, 10, 2), 16, P), { tone: 'faint' })
    + T.can(0, 0, 24, 0, 5) + T.dots([[21, 0, 5], [0, 21, 5], [15, 15, 5]]) + T.can(0, 0, 17, 5, 4)
    + T.S(G.lathe(bowl, F, P), { tone: 'hi' }) + `<path class="inside" d="${k.ring(0, 0, 50, 28, P, 72)}"/>` + `<path class="inside2" d="${k.ring(0, 0, 36, 19, P, 60)}"/>`
    + T.L([[46, 26], [36, 19], [24, 14]].map(([r, z]) => k.ring(0, 0, r, z, P, 60)).join(''), { tone: 'faint' }) + T.L(k.ring(0, 0, 50, 28, P, 72), { tone: 'hi' }) + `<path class="bore" d="${k.ring(0, 0, 9, 13, P, 40)}"/>` + T.L(k.ring(0, 0, 9, 13, P, 40), { tone: 'mid' });
  const gate = T.box(-5, -50, 10, 40, IF, 4) + T.dots([[0, -44, IF + 4], [0, -20, IF + 4]]) + T.can(0, 0, 15, IF, 4, { tone: 'hi' }) + T.L(k.ring(0, 0, 11, IF + 4, P, 40), { tone: 'lo' }) + T.dots([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047) * 13, Math.sin(i * 1.047) * 13, IF + 4]), { size: 0.4 }) + `<path class="bore" d="${k.ring(0, 0, 5, IF + 4, P, 30)}"/>` + T.L(k.ring(0, 0, 5, IF + 4, P, 30), { tone: 'mid' });
  const front = T.post(104, 0, 0, 58) + T.can(104, 0, 9, 60, 26) + T.L(k.sideArc(104, 0, 9, 66, P, 24) + k.sideArc(104, 0, 9, 81, P, 24), { tone: 'faint' }) + T.S(G.ringBand(-96, -92, 3, 7, G.frameAlong([0, 0, FZ], [-1, 0, 0]), P)) + T.knob(104, 0, 3.6, 86, 4);
  const circ = (z, r) => Array.from({ length: 40 }, (_, i) => [Math.cos(i * DEG * 9) * r, Math.sin(i * DEG * 9) * r, z]);
  FIGS.source = {
    back: back, view: (s, r) => ({ laser: s.laser, plasma: r.plasma, atIF: r.atIF, gap: r.gap }),
    draw: v => {
      const c = T.at([0, 0, FZ]), g = clamp(5 + 20 * Math.sqrt(v.plasma / 2400), 4, 26) * 1.2, step = v.gap * 10, w = 1.2 + 4 * Math.sqrt(v.laser / 40), o = [];
      o.push(T.poly([[-w, w, 13], [w, -w, 13], [0.6, -0.6, FZ], [-0.6, 0.6, FZ]], 'laser', 0.8));
      const lit = 0.12 + 0.5 * Math.sqrt(v.atIF / 840);
      o.push(T.hull([...circ(28, 49), [0, 0, IF]], 'euv', lit * 0.5));
      for (let x = -step; x > -73; x -= step) o.push(T.S(G.sphereOf([x, 0, FZ], 2, P), { tone: 'hi' }));
      o.push(`<circle class="glow" cx="${c[0]}" cy="${c[1]}" r="${g.toFixed(1)}"/><circle class="core" cx="${c[0]}" cy="${c[1]}" r="${(g * 0.28).toFixed(1)}"/>`);
      const e = 2 + 9 * Math.sqrt(v.atIF / 840);
      o.push(gate, T.poly([[-1, 1, IF + 4], [1, -1, IF + 4], [e, -e, IF + 24], [-e, e, IF + 24]], 'euv', lit + 0.25));
      o.push(T.gauge(80, -52, 84, lg(v.atIF, 0, 3), 'euvbar', 3), front);
      return o.join('');
    },
  };
}

/* 2. A reflectometer: lamp and detector ride an arc over a layered mirror on a jack. */
{
  const TOP = 66, R = 98, T = bench([[0, -30, TOP + R + 12], [-95, -30, 120], [95, -30, 120]], plan(-126, -66, 252, 132), 62), { P } = T;
  const pt = (a, r, y) => [Math.sin(a * DEG) * r, y, TOP + Math.cos(a * DEG) * r];
  const arc = (r, y, a0, a1) => Array.from({ length: 41 }, (_, i) => pt(a0 + (a1 - a0) * i / 40, r, y));
  const rail = `<path class="iso-fill" d="${k.pathOf([...arc(R + 8, -40, -50, 50), ...arc(R + 8, -34, 50, -50)].map(p => k.iso(p, P)), true)}"/>` + T.poly([...arc(R + 8, -40, -50, 50), ...arc(R + 8, -34, 50, -50)], 'rimtop')
    + T.poly([...arc(R + 8, -34, -50, 50), ...arc(R - 6, -34, 50, -50)], 'railface') + T.L(k.pathOf([...arc(R + 8, -34, -50, 50), ...arc(R - 6, -34, 50, -50)].map(p => k.iso(p, P)), true) + k.pathOf([pt(-50, R + 8, -34), ...arc(R + 8, -40, -50, 50), pt(50, R + 8, -34)].map(p => k.iso(p, P))), { tone: 'mid' })
    + T.L(Array.from({ length: 41 }, (_, i) => i - 20).filter(i => i % 4).map(i => k.segment(pt(i * 2, R + 8, -34), pt(i * 2, R + 4.5, -34), P)).join(''), { tone: 'lo' }) + T.L(k.pathOf(arc(R + 1, -34, -50, 50).map(p => k.iso(p, P))), { tone: 'lo' }) + T.L([-40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40].map(i => k.segment(pt(i, R + 8, -34), pt(i, R + 1, -34), P)).join(''), { tone: 'mid' });
  const back = T.base + [-80, 80].map(x => T.box(x - 9, -47, 18, 18, 0, 8) + T.dots([[x - 6, -32, 8], [x + 6, -32, 8]]) + T.post(x, -38, 8, 118, 3.4) + T.box(x - 7, -44, 14, 12, 122, 14)).join('') + rail;
  const block = (a, r0, r1, half, y0, y1, o) => { const u = [Math.cos(a * DEG), 0, -Math.sin(a * DEG)], q = [Math.sin(a * DEG), 0, Math.cos(a * DEG)]; return T.S(G.prismOf(G.frameOf([0, 0, TOP], [0, 1, 0], u, q), [[-half, r0], [half, r0], [half, r1], [-half, r1]], y0, y1, P), { tone: 'mid', ...o }); };
  const head = a => block(a, R - 8, R + 12, 9, -34, -28) + block(a, R - 12, R + 8, 7, -28, 13, { tone: 'hi' }) + block(a, R - 17, R - 12, 4.5, -14, 12) + T.dots([pt(a - 3, R + 3, 13), pt(a + 3, R + 3, 13), pt(a - 3, R - 7, 13), pt(a + 3, R - 7, 13)], { size: 0.45 });
  FIGS.mirror = {
    back: back, view: (s, r) => ({ aoi: s.aoi, h: s.pairs * s.period * 0.14, pair: s.period * 0.14, real: r.real, rough: s.rough }),
    draw: v => {
      const a = v.aoi + 9, z0 = TOP - v.h, B = plan(-42, -28, 84, 56, 0.01), o = [];
      o.push(T.box(-54, -40, 108, 80, 0, 4), T.dog(-50, -36, 4), T.dog(50, -36, 4));
      const lift = z0 - 4; if (lift > 3) o.push(T.can(0, 0, 11, 4, lift - 3), T.L(k.knurl(0, 0, 11, 4, z0 - 3, 40, P), { tone: 'faint' }));
      o.push(T.box(-46, -32, 92, 64, Math.max(4, z0 - 3), 3));
      o.push(T.S(k.slabOf(B, z0, v.h, P, 1), { tone: 'hi' }));
      let mo = ''; for (let z = z0; z < TOP - 0.05; z += v.pair) { const t = Math.min(TOP, z + v.pair * 0.4); mo += [[[-42, 28, z], [42, 28, z], [42, 28, t], [-42, 28, t]], [[42, 28, z], [42, -28, z], [42, -28, t], [42, 28, t]]].map(q => k.pathOf(q.map(p => k.iso(p, P)), true)).join(''); }
      o.push(`<path class="moly" d="${mo}"/>`);
      const w = 10, m = w * v.real / 100;
      o.push(T.poly([[-1, -w, TOP], [-1, w, TOP], pt(-a, R - 14, w), pt(-a, R - 14, -w)], 'euv', 0.5), T.poly([[1, -m, TOP], [1, m, TOP], pt(a, R - 14, m), pt(a, R - 14, -m)], 'euv2', 0.75));
      const j = rnd(7); o.push(...Array.from({ length: 14 }, () => { const x = (j() - 0.5) * 70, y = (j() - 0.5) * 44, l = 26 * v.rough * (0.4 + j()); return l > 0.6 ? T.ray([x * 0.2, y * 0.3, TOP], [x * 0.2 + x * l / 30, y * 0.3 + y * l / 30, TOP + l], 'stray', 0.6) : ''; }));
      o.push(T.dog(-50, 36, 4), T.dog(50, 36, 4), head(-a), head(a));
      return o.join('') + T.gauge(92, 14, 70, v.real / 100, 'euvbar', 4);
    },
  };
}

/* 3. Light zigzags between two rows of mirrors and ends on a wafer. */
{
  const T = bench([[-140, -30, 62], [140, 0, 70]], plan(-158, -60, 316, 120), 58), { P } = T;
  const src = T.box(-150, 8, 26, 34, 0, 40, { tone: 'hi' }) + T.L(k.sideSeam(plan(-150, 8, 26, 34, 1.2), 32, P, 3), { tone: 'faint' }) + T.dots([[-147, 11, 40], [-127, 11, 40], [-147, 39, 40], [-127, 39, 40]]) + T.knob(-137, 25, 5, 40, 5) + T.L([14, 18, 22].map(z => k.pathOf([[-146, 42, z], [-130, 42, z], [-130, 42, z + 1.6], [-146, 42, z + 1.6]].map(p => k.iso(p, P)), true)).join(''), { tone: 'lo' });
  FIGS.train = {
    back: T.base + src, view: (s, r) => ({ power: s.power, count: s.count, refl: s.refl, film: s.pellicle ? 1 : 0, wafer: r.wafer }),
    draw: v => {
      const n = Math.max(2, Math.round(v.count)), dx = 226 / n, half = Math.min(9, dx * 0.42), Z = 26, mask = Math.floor(n / 2), o = [], R = v.refl / 100;
      const xs = i => -114 + (i + 0.5) * dx, ys = i => i % 2 ? 32 : -32;
      const strip = (a, b, p) => { const h = Math.max(0.35, 13 * p / 500); return T.poly([[a[0], a[1], a[2] - h], [b[0], b[1], b[2] - h], [b[0], b[1], b[2] + h], [a[0], a[1], a[2] + h]], 'euv', 0.62); };
      const stand = i => {
        const x = xs(i), y = ys(i), bk = i % 2 === 0, heat = v.power * R ** i * (1 - R), y0 = bk ? y - 5 : y, isMask = i === mask;
        let q = T.box(x - half, y - 7, half * 2, 14, 0, 4) + T.dots([[x - half + 2, y + 5, 4], [x + half - 2, y + 5, 4]], { size: 0.35 }) + T.can(x, y0 + 2.5, 2.2, 4, 7);
        q += T.box(x - half, y0, half * 2, 5, 11, 30, { tone: 'hi', lit: isMask }, 0.8);
        const f = bk ? y0 + 5 : y0 + 5; q += T.poly([[x - half + 0.8, f, 12], [x + half - 0.8, f, 12], [x + half - 0.8, f, 40], [x - half + 0.8, f, 40]], 'heat', clamp(heat / 160, 0, 0.8));
        q += T.dots([[x, y0 + 2.5, 41]], { size: 0.5 });
        return q;
      };
      const film = i => { const bk = i % 2 === 0, x = xs(i), y = ys(i) + (bk ? 6 : -7) + (bk ? 2 : 0); return T.poly([[x - half - 1, y, 10], [x + half + 1, y, 10], [x + half + 1, y, 42], [x - half - 1, y, 42]], 'film', v.film); };
      for (let i = 0; i < n; i += 2) o.push(stand(i));
      if (mask % 2 === 0) o.push(film(mask));
      let p = v.power, a = [-124, 16, Z];
      const end = [138, 0, 22];
      for (let i = 0; i < n; i++) { const b = [xs(i), ys(i) + (i % 2 ? 0 : 0.2), Z]; o.push(strip(a, b, p)); p *= R * (i === mask && v.film > 0.5 ? 0.85 : 1); a = b; }
      const waf = T.can(138, 0, 17, 0, 6) + T.can(138, 0, 10, 6, 11) + T.L(k.sideArc(138, 0, 10, 12, P, 24), { tone: 'faint' }) + T.can(138, 0, 16, 17, 2) + T.can(138, 0, 15, 19, 1.2, { tone: 'hi' }) + T.L(k.ring(138, 0, 12, 20.2, P, 40), { tone: 'faint' });
      o.push(waf, strip(a, end, p));
      if (mask % 2) o.push(film(mask));
      for (let i = 1; i < n; i += 2) o.push(stand(i));
      o.push(T.gauge(132, -44, 74, lg(v.wafer, -3, 3), 'euvbar', 6));
      return o.join('');
    },
  };
}

/* 4. Two cones of light meet on the mask. Angles are drawn three times too large. */
{
  const T = bench([[-70, -40, 150], [60, -40, 150]], plan(-118, -62, 250, 128), 62), { P } = T;
  const AX = -28, Z0 = 20, LEN = 96;
  const back = T.base + T.box(-112, -56, 168, 6, 0, 128, {}, 1) + T.L(k.sideSeam(plan(-112, -56, 168, 6, 1), 8, P, 3), { tone: 'faint' }) + T.dots([[-107, -50, 122], [51, -50, 122], [-107, -50, 14], [51, -50, 14]])
    + (() => { const q = (a, r) => [AX + Math.sin(a * DEG) * r, -50, 14 + Math.cos(a * DEG) * r], n = [...Array(31).keys()].map(i => (i - 15) * 3); return T.L(k.pathOf(Array.from({ length: 61 }, (_, i) => q(-45 + i * 1.5, 104)).map(p => k.iso(p, P))) + k.pathOf(Array.from({ length: 61 }, (_, i) => q(-45 + i * 1.5, 96)).map(p => k.iso(p, P))) + k.segment(q(-45, 104), q(-45, 96), P) + k.segment(q(45, 104), q(45, 96), P), { tone: 'mid' }) + T.L(n.map(a => k.segment(q(a, 104), q(a, a % 15 ? 100 : 96), P)).join(''), { tone: 'lo' }); })() + T.supply(66, -56)
    + T.box(-86, -34, 116, 68, 0, 6) + T.dots([[-82, 30, 6], [26, 30, 6], [-82, -30, 6], [26, -30, 6]]) + T.box(-68, -30, 80, 60, 6, 8, { tone: 'hi' }) + T.L(k.planOutline(plan(-60, -23, 64, 46, 1), 14, P), { tone: 'lo' })
    + T.L([-20, -16, -12, 12, 16, 20].map(y => k.lineOnTop([-60, y], [4, y], 14, P)).join(''), { tone: 'faint' })
    + [[-72, -8], [8, -8]].map(([x, y]) => T.box(x, y, 8, 16, 6, 11) + T.dots([[x + 4, 4, 17], [x + 4, -4, 17]], { size: 0.45 }) + T.knob(x + 4, 0, 2.6, 17, 3)).join('');
  const stand = T.box(66, -30, 58, 72, 0, 5) + T.dots([[69, 38, 5], [121, 38, 5], [121, -26, 5]]) + T.can(95, 6, 24, 5, 5) + T.can(95, 6, 27, 10, 2) + T.can(95, 6, 25, 12, 1.2, { tone: 'hi' });
  FIGS.cones = {
    back: back, view: (s, r) => ({ chief: s.chief, half: r.half, fx: r.fieldX, fy: r.fieldY }),
    draw: v => {
      const o = [], a = v.chief * 3, b = v.half * 3, apex = [AX, 0, 14];
      const cone = sg => { const ax = [sg * Math.sin(a * DEG), 0, Math.cos(a * DEG)], F = G.frameAlong(apex, ax), r = LEN * Math.tan(b * DEG); return { F, r, ring: Array.from({ length: 48 }, (_, i) => G.pointOf(F, LEN, r, i * 7.5 * DEG)), c: G.pointOf(F, LEN, 0, 0) }; };
      const A = cone(-1), B = cone(1);
      for (const c of [A, B]) o.push(T.box(c.c[0] - 5, -50, 10, Math.max(4, 48 - c.r), c.c[2] - 4, 8));
      const beam = (c, cls) => T.hull([apex, ...c.ring], cls, 0.42) + T.ray(apex, c.c, 'axis', 0.8), rim = (c, tone) => T.S(G.ringBand(LEN, LEN + 5, c.r, c.r + 5, c.F, P), { tone });
      o.push(beam(A, 'euv'), rim(A, 'mid'), beam(B, 'euv2'));
      const lap = clamp((v.half - v.chief) * 3, 0, 30);
      if (lap > 0) o.push(T.poly([apex, [AX + Math.sin(-lap * DEG) * LEN, 0, 14 + Math.cos(lap * DEG) * LEN], [AX + Math.sin(lap * DEG) * LEN, 0, 14 + Math.cos(lap * DEG) * LEN]], 'clash', 0.85));
      o.push(rim(B, 'hi'));
      o.push(T.dots([apex], { size: 1.4, tone: 'hi' }));
      const s = 1.05, w = v.fx * s, d = v.fy * s;
      o.push(stand, T.L(k.planOutline(plan(95 - 13 * s, 6 - 16.5 * s, 26 * s, 33 * s, 0.6), 13.2, P), { tone: 'mid' }), T.box(95 - w / 2, 6 - 16.5 * s, w, d, 13.2, 1.6, { lit: true, tone: 'hi' }, 0.6), T.poly([[95 - w / 2, 6 - 16.5 * s, 14.8], [95 + w / 2, 6 - 16.5 * s, 14.8], [95 + w / 2, 6 - 16.5 * s + d, 14.8], [95 - w / 2, 6 - 16.5 * s + d, 14.8]], 'euv', 0.35));
      return o.join('');
    },
  };
}

/* 5. One absorber strip on the mirror, with rays that clear it and rays it stops. */
{
  const ZB = 128, T = bench([[-92, 0, ZB + 14], [92, 0, ZB + 14]], plan(-116, -60, 232, 142), 60), { P } = T, TOP = 36;
  const back = T.base + T.box(-86, -42, 172, 84, 0, 6) + T.dots([[-82, 38, 6], [82, 38, 6], [82, -38, 6]]) + T.dog(-80.5, -20, 6) + T.dog(-80.5, 20, 6);
  const beam = T.box(-98, -8, 196, 16, ZB, 9, { tone: 'hi' }) + T.L(k.sideSeam(plan(-98, -8, 196, 16, 1.2), ZB + 5, P, 3), { tone: 'faint' }) + T.dots([-92, 92].map(x => [x, 0, ZB + 9])) + [-68, -34, 0, 34, 68].map(x => T.box(x - 9, -6, 18, 12, ZB + 9, 5) + T.knob(x, 0, 3.4, ZB + 14, 3.4)).join('');
  FIGS.shadow = {
    back: back, view: (s, r) => ({ h: s.height, t: Math.tan(s.angle * DEG), w: s.cd * s.mag }),
    draw: v => {
      const u = Math.min(50 / v.w, 78 / v.h), w = v.w * u, h = v.h * u, sh = h * v.t, half = 75, o = [], B = plan(-half, -34, 150, 68, 0.01);
      o.push(T.post(-92, 0, 0, ZB - 3, 3.6));
      o.push(T.S(k.slabOf(B, 6, TOP - 6, P, 1), { tone: 'hi' }));
      let mo = ''; for (let z = 7; z < TOP - 0.5; z += 2.4) mo += [[[-half, 34, z], [half, 34, z], [half, 34, z + 1], [-half, 34, z + 1]], [[half, 34, z], [half, -34, z], [half, -34, z + 1], [half, 34, z + 1]]].map(q => k.pathOf(q.map(p => k.iso(p, P)), true)).join('');
      o.push(`<path class="moly" d="${mo}"/>`);
      const band = (a, b) => T.poly([[a, -34, TOP], [b, -34, TOP], [b, 34, TOP], [a, 34, TOP]], 'dark', 0.55), lim = x => clamp(x, -half, half);
      if (sh > 0.05) o.push(band(lim(-w / 2 - sh), -w / 2), band(w / 2, lim(w / 2 + sh)));
      const front = [], behind = [];
      for (let i = 0; i < 11; i++) {
        const x = -66 + i * 13.2, up = z => (z - TOP) * v.t;
        let endIn = [x, 0, TOP], out = [x + up(ZB), 0, ZB], stop = false;
        if (Math.abs(x) <= w / 2) { endIn = [x - up(TOP + h), 0, TOP + h]; endIn[0] = Math.max(endIn[0], -w / 2); out = null; stop = true; }
        else if (x > w / 2 && x - w / 2 < sh) { endIn = [w / 2, 0, TOP + (x - w / 2) / Math.max(v.t, 1e-6)]; out = null; stop = true; }
        else if (x < -w / 2 && -w / 2 - x < sh) { out = [-w / 2, 0, TOP + (-w / 2 - x) / Math.max(v.t, 1e-6)]; stop = true; }
        const st = [x - up(ZB), 0, ZB], q = T.ray(st, endIn, stop ? 'raystop' : 'rayin') + (out ? T.ray([x, 0, TOP], out, stop ? 'raystop' : 'rayout') : '');
        (x >= -w / 2 ? front : behind).push(q);
      }
      const ridge = T.S(k.slabOf(plan(-w / 2, -34, w, 68, 0.01), TOP, h, P, 1, 0.6), { tone: 'hi', lit: true }) + T.poly([[-w / 2, 34, TOP], [w / 2, 34, TOP], [w / 2, 34, TOP + h], [-w / 2, 34, TOP + h]], 'dark', 0.55) + T.poly([[w / 2, 34, TOP], [w / 2, -34, TOP], [w / 2, -34, TOP + h], [w / 2, 34, TOP + h]], 'dark', 0.62) + T.poly([[-w / 2, -34, TOP + h], [w / 2, -34, TOP + h], [w / 2, 34, TOP + h], [-w / 2, 34, TOP + h]], 'dark', 0.35);
      o.push(behind.join(''), ridge, front.join(''));
      const pl = w + 2 * sh;
      o.push(T.dog(80.5, -20, 6), T.dog(80.5, 20, 6), T.post(92, 0, 0, ZB - 3, 3.6), beam);
      o.push(T.box(-76, 47, 152, 17, 0, 6), T.dots([[-73, 60, 6], [73, 60, 6]]), T.box(-pl / 2, 49, pl, 13, 6, 6, { tone: 'hi' }, 0.4), T.poly([[-pl / 2, 49, 12], [pl / 2, 49, 12], [pl / 2, 62, 12], [-pl / 2, 62, 12]], 'dark', 0.4), T.box(-w / 2, 49, w, 13, 12, 1.4, { lit: true, tone: 'hi' }, 0.3));
      return o.join('');
    },
  };
}

/* 6. A lens focuses on a wafer. A caliper opened to the depth of focus is tried on a gauge block. */
{
  const T = bench([[0, 0, 170], [-20, -50, 168]], plan(-112, -66, 236, 134), 50), { P } = T, FZ = 52, LZ = 122;
  const back = T.base + T.box(-34, -62, 40, 18, 0, 10) + T.dots([[-30, -47, 10], [2, -47, 10]]) + T.post(-14, -53, 10, 150, 4.4) + T.box(-24, -62, 20, 20, 128, 14) + T.knob(-14, -53, 5, 164, 4)
    + T.box(-52, -30, 76, 60, 0, 8) + T.L(k.planOutline(plan(-48, -26, 68, 52, 1), 8, P), { tone: 'faint' }) + T.dots([[-49, 27, 8], [21, 27, 8], [21, -27, 8]]) + T.can(-14, 0, 14, 8, 26) + T.L(k.knurl(-14, 0, 14, 22, 34, 50, P) , { tone: 'faint' }) + T.L(k.sideArc(-14, 0, 14, 22, P, 30), { tone: 'lo' }) + T.can(-14, 0, 29, 34, 4) + T.can(-14, 0, 32, 38, 3) + T.can(-14, 0, 30, FZ - 11, 11, { tone: 'hi' }) + T.L(k.ring(-14, 0, 26, FZ, P, 60), { tone: 'faint' });
  const lens = T.box(-20, -44, 12, 24, 130, 10) + T.can(-14, 0, 46, LZ, 6) + T.can(-14, 0, 42, LZ + 6, 14, { tone: 'hi' }) + T.L(k.knurl(-14, 0, 42, LZ + 11, LZ + 17, 90, P) + k.sideArc(-14, 0, 42, LZ + 11, P, 60) + k.sideArc(-14, 0, 42, LZ + 17, P, 60), { tone: 'lo' }) + T.can(-14, 0, 34, LZ + 20, 8) + T.can(-14, 0, 24, LZ + 28, 6) + T.L(k.ring(-14, 0, 18, LZ + 34, P, 50), { tone: 'lo' }) + `<path class="inside" d="${k.ring(-14, 0, 14, LZ + 34, P, 50)}"/>` + T.dots([0, 1, 2, 3, 4, 5, 6, 7].map(i => [-14 + Math.cos(i * 0.785) * 38, Math.sin(i * 0.785) * 38, LZ + 20]));
  const circ = (z, r) => Array.from({ length: 48 }, (_, i) => [-14 + Math.cos(i * 7.5 * DEG) * r, Math.sin(i * 7.5 * DEG) * r, z]);
  FIGS.image = {
    back: back, view: (s, r) => ({ na: s.na, dof: Math.min(r.dof, 400), need: s.wobble, pitch: Math.min(r.pitch, 160), on: r.formed ? 1 : 0 }),
    draw: v => {
      const o = [], u = 0.25, d = v.dof * u, r = Math.min(40, (LZ - FZ) * Math.tan(Math.asin(v.na)));
      o.push(T.hull([...circ(LZ, r), [-14, 0, FZ]], 'euv', 0.5), T.dots([[-14, 0, FZ]], { size: 1.4, tone: 'hi' }), lens);
      const x = 66, y = -36, z0 = 14, up = z0 + 4 + d, bad = v.need > v.dof, h = v.need * u;
      o.push(T.box(x - 6, y - 8, 54, 46, 0, 6), T.dots([[x - 3, y + 34, 6], [x + 44, y + 34, 6], [x + 44, y - 4, 6]]), T.box(x, y, 9, 7, 6, 116, {}, 0.8));
      o.push(T.L(Array.from({ length: 21 }, (_, i) => k.segment([x, y + 7, 18 + i * 5], [x + (i % 5 ? 2.6 : 5), y + 7, 18 + i * 5], P)).join(''), { tone: 'lo' }));
      o.push(T.box(x - 2, y - 2, 42, 30, z0, 4, { tone: 'hi' }));
      const block = T.box(x + 14, y + 7, 18, 14, z0 + 4, h, { lit: true, tone: 'hi' }, 0.8) + (bad ? T.poly([[x + 14, y + 21, z0 + 4], [x + 32, y + 21, z0 + 4], [x + 32, y + 21, z0 + 4 + h], [x + 14, y + 21, z0 + 4 + h]], 'heat', 0.5) : '');
      const jaw = T.box(x - 2, y - 2, 13, 30, up, 9) + T.box(x + 9, y - 2, 31, bad ? 7 : 30, up, 4, { tone: 'hi' }) + T.knob(x + 4.5, y + 20, 3.4, up + 9, 4);
      o.push(bad ? jaw + block : block + jaw);
      const L = 62, X = -78, Y = 40, p = v.pitch * 0.42;
      o.push(T.box(X - 4, Y - 1, L + 8, 14, 0, 5), T.box(X, Y, L, 12, 5, 1.5, { tone: 'hi' }));
      if (v.on > 0.5) for (let q = X; q + p / 2 <= X + L + 0.01; q += p) o.push(T.box(q, Y, p / 2, 12, 6.5, 5, { tone: 'hi' }, 0.2));
      return o.join('');
    },
  };
}

/* 7. A block of resist on a wafer. Colour is light still present, dots are photons caught. */
{
  const T = bench([[-24, 0, 162], [80, -40, 100]], plan(-116, -62, 236, 128), 52), { P } = T, Z = 21, X0 = -66, X1 = 18, Y = 30, CX = -24;
  const q = rnd(41), seeds = Array.from({ length: 420 }, () => [q(), q(), q()]);
  const back = T.base + T.box(-40, -60, 32, 14, 0, 9) + T.post(-24, -53, 9, 134, 4) + T.box(-32, -60, 16, 16, 128, 13) + T.box(-29, -46, 10, 30, 131, 7)
    + T.box(-76, -38, 104, 76, 0, 8) + T.dots([[-72, 34, 8], [24, 34, 8], [24, -34, 8]]) + T.box(-88, -14, 12, 28, 0, 7) + T.knob(-82, -7, 3.6, 7, 4) + T.knob(-82, 7, 3.6, 7, 4) + T.L(k.sideSeam(plan(-76, -38, 104, 76, 1.2), 4, P, 3), { tone: 'faint' }) + T.box(-72, -35, 96, 70, 8, 5) + T.box(-70, -33, 92, 66, 13, 8, { tone: 'hi' }) + T.L(k.sideSeam(plan(-70, -33, 92, 66, 1.2), 18, P, 3), { tone: 'lo' });
  const lamp = T.box(CX - 20, -18, 40, 36, 124, 12, { tone: 'hi' }) + T.L(k.sideSeam(plan(CX - 20, -18, 40, 36, 1.2), 130, P, 3), { tone: 'faint' }) + T.box(CX - 14, -12, 28, 24, 136, 6) + T.L([-8, -4, 0, 4, 8].map(y => k.planOutline(plan(CX - 10, y - 0.8, 20, 1.6, 0.6), 142, P)).join(''), { tone: 'lo' }) + T.dots([[CX - 17, 15, 136], [CX + 17, 15, 136], [CX + 17, -15, 136], [CX - 17, -15, 136]]);
  FIGS.resist = {
    back: back, view: (s, r) => ({ a: s.alpha, t: s.thick, dose: s.dose, bottom: r.bottom, used: r.used }),
    draw: v => {
      const h = v.t * 0.9, top = Z + h, o = [], N = 16, k0 = 0.25 + 0.5 * v.dose / 100;
      o.push(T.S(k.slabOf(plan(X0, -Y, X1 - X0, 2 * Y, 0.01), Z, h, P, 1), { tone: 'hi', lit: true }));
      for (let i = 0; i < N; i++) { const z1 = top - h * i / N, z0 = top - h * (i + 1) / N, I = Math.exp(-v.a * v.t * (i + 0.5) / N / 1000); o.push(T.poly([[X0, Y, z0], [X1, Y, z0], [X1, Y, z1], [X0, Y, z1]], 'euv', k0 * I), T.poly([[X1, Y, z0], [X1, -Y, z0], [X1, -Y, z1], [X1, Y, z1]], 'euv', k0 * I * 0.8)); }
      const n = Math.min(420, Math.round(v.used * 6)), b = v.bottom / 100;
      o.push(`<g class="hits">${seeds.slice(0, n).map(([a, s, f]) => { const dz = -Math.log(1 - s * (1 - b)) / (v.a / 1000) * 0.9, z = clamp(top - dz, Z + 0.8, top - 0.8), c = T.at(f < 0.58 ? [X0 + 1 + a * (X1 - X0 - 2), Y, z] : [X1, -Y + 1 + a * (2 * Y - 2), z]); return `<circle cx="${c[0]}" cy="${c[1]}" r="1.1"/>`; }).join('')}</g>`);
      o.push(T.poly([[X0, -Y, top], [X1, -Y, top], [X1, Y, top], [X0, Y, top]], 'euv', k0 * 0.6));
      o.push(T.hull([[CX - 14, -12, 124], [CX + 14, -12, 124], [CX + 14, 12, 124], [CX - 14, 12, 124], [X0 + 6, -Y + 4, top], [X1 - 6, -Y + 4, top], [X1 - 6, Y - 4, top], [X0 + 6, Y - 4, top]], 'euv', k0 * 0.45), lamp);
      o.push(T.gauge(62, -34, 92, 1 - b, 'euvbar', 4), T.gauge(92, -34, 92, b, 'euvbar2', 4), T.box(56, 8, 54, 20, 0, 4), T.knob(70, 18, 5, 4, 4), T.knob(94, 18, 5, 4, 4));
      return o.join('');
    },
  };
}

/* 8. One dish shows the photons that set one edge. The tray shows twenty holes printed alike. */
{
  const T = bench([[-62, 0, 140], [110, -40, 40]], plan(-122, -64, 250, 130), 48), { P } = T, CX = -58;
  const g = rnd(97), norm = () => { const a = Math.sqrt(-2 * Math.log(1 - g() * 0.9999)), b = 2 * Math.PI * g(); return a * Math.cos(b); };
  const z = Array.from({ length: 20 }, () => clamp(norm(), -2.2, 2.2)), m = z.reduce((a, b) => a + b) / 20, sd = Math.sqrt(z.reduce((a, b) => a + (b - m) ** 2, 0) / 20), Zs = z.map(q => (q - m) / sd);
  const seeds = Array.from({ length: 700 }, () => [Math.sqrt(g()), g() * 2 * Math.PI]), fall = Array.from({ length: 40 }, () => [Math.sqrt(g()), g() * 2 * Math.PI, g()]);
  const back = T.base + T.box(CX - 14, -60, 28, 12, 0, 8) + T.post(CX, -54, 8, 112, 3.8) + T.box(CX - 7, -60, 14, 14, 104, 12)
    + T.can(CX, 0, 51, 0, 5) + T.dots(Array.from({ length: 12 }, (_, i) => [CX + Math.cos(i * 30 * DEG) * 48.4, Math.sin(i * 30 * DEG) * 48.4, 5]), { size: 0.45 }) + T.box(CX - 60, -8, 11, 16, 0, 7) + T.knob(CX - 55, 0, 3.4, 7, 4) + T.can(CX, 0, 45, 5, 9, { tone: 'hi' }) + T.L(k.knurl(CX, 0, 45, 6, 10, 110, P) + k.sideArc(CX, 0, 45, 10, P, 60) + k.sideArc(CX, 0, 45, 6, P, 60), { tone: 'lo' }) + `<path class="inside" d="${k.ring(CX, 0, 40, 14, P, 72)}"/>` + T.L(k.ring(CX, 0, 40, 14, P, 72), { tone: 'hi' }) + (() => { const t = k.radialTicks(CX, 0, 44.5, 60, 5, 14, [2, 4.4], P); return T.L(t.minor, { tone: 'lo' }) + T.L(t.major, { tone: 'mid' }); })();
  const lamp = T.box(CX - 4, -48, 8, 34, 108, 5) + T.can(CX, 0, 18, 104, 5) + T.can(CX, 0, 15, 109, 12, { tone: 'hi' }) + T.L(k.sideArc(CX, 0, 15, 113, P, 40) + k.sideArc(CX, 0, 15, 117, P, 40), { tone: 'faint' }) + T.can(CX, 0, 9, 121, 5) + T.dots([0, 1, 2, 3, 4, 5].map(i => [CX + Math.cos(i * 1.047) * 12, Math.sin(i * 1.047) * 12, 121]));
  const tray = T.box(2, -58, 120, 100, 0, 6) + T.dog(6, -54, 6) + T.dog(118, -54, 6) + T.box(10, -50, 104, 84, 6, 8, { tone: 'hi' }) + T.L(k.sideSeam(plan(10, -50, 104, 84, 1.2), 10, P, 3), { tone: 'faint' }) + T.dog(6, 38, 6) + T.dog(118, 38, 6);
  FIGS.noise = {
    back: back, view: (s, r) => ({ edge: r.edge, size: r.size, dia: s.dia, dose: s.dose }),
    draw: v => {
      const n = Math.min(700, Math.round(v.edge)), o = [], c = 'hits';
      o.push(`<g class="${c}">${seeds.slice(0, n).map(([r, a]) => { const q = T.at([CX + Math.cos(a) * r * 38.6, Math.sin(a) * r * 38.6, 14]); return `<circle cx="${q[0]}" cy="${q[1]}" r="1.25"/>`; }).join('')}</g>`);
      o.push(T.hull([...Array.from({ length: 30 }, (_, i) => [CX + Math.cos(i * 12 * DEG) * 40, Math.sin(i * 12 * DEG) * 40, 14]), ...Array.from({ length: 20 }, (_, i) => [CX + Math.cos(i * 18 * DEG) * 14, Math.sin(i * 18 * DEG) * 14, 104])], 'euv', 0.1 + v.dose / 800));
      o.push(`<g class="${c}">${fall.slice(0, Math.max(3, Math.round(Math.min(40, n / 12)))).map(([r, a, f]) => { const z = 20 + f * 80, R = 14 + (104 - z) / 90 * 24, q = T.at([CX + Math.cos(a) * r * R, Math.sin(a) * r * R, z]); return `<circle cx="${q[0]}" cy="${q[1]}" r="1.25"/>`; }).join('')}</g>`, lamp, tray);
      const base = 4.4 + v.dia * 0.09;
      for (let i = 0; i < 20; i++) { const x = 22 + (i % 5) * 20, y = -39 + Math.floor(i / 5) * 20.6, r = clamp(base * (1 + Zs[i] * v.size / 100), 0, 9.8); if (r > 0.3) o.push(`<path class="hole" d="${k.ring(x, y, r, 14, P, 32)}"/>`); o.push(T.L(k.ring(x, y, base, 14, P, 32), { tone: 'lit' })); }
      return o.join('');
    },
  };
}

/* 9. The wafer steps and scans under a fixed slit of light. Printed wafers fill the rack. */
{
  const T = bench([[0, -66, 104], [-118, -50, 92], [118, -50, 96]], plan(-142, -78, 284, 156), 50), { P } = T, WZ = 20, RW = 31, FW = 5.2;
  const list = fl => { const a = []; const nx = Math.ceil(RW / fl), ny = Math.ceil(RW / FW); for (let j = -ny; j <= ny; j++) { const row = []; for (let i = -nx; i <= nx; i++) { const x = i * fl, y = j * FW; if (Math.hypot(Math.abs(x) + fl / 2, Math.abs(y) + FW / 2) <= RW + 0.6) row.push([x, y]); } a.push(...(j % 2 ? row.reverse() : row)); } return a; };
  const FULL = list(6.6), HALF = list(3.3);
  const rack = n => { let q = T.box(-136, -66, 44, 44, 0, 5) + T.dots([[-133, -25, 5], [-95, -25, 5], [-95, -63, 5]]) + T.post(-131, -61, 5, 78, 1.8) + T.post(-97, -61, 5, 78, 1.8); for (let i = 0; i < Math.floor(n); i++) q += T.S(k.cylinder(-114, -44, 17, 9 + i * 3.6, 1.3, P, 40), { tone: 'hi' }); return q + T.post(-131, -27, 5, 78, 1.8) + T.post(-97, -27, 5, 78, 1.8) + T.box(-136, -66, 44, 44, 85, 4) + T.L(k.planOutline(plan(-131, -61, 34, 34, 3), 89, P), { tone: 'faint' }); };
  const back = T.base + [-22, 16].map(y => T.box(-80, y, 160, 6, 0, 4, {}, 0.8) + T.dots([[-74, y + 3, 4], [74, y + 3, 4], [0, y + 3, 4]], { size: 0.4 })).join('') + [-84, 80].map(x => T.box(x, -26, 5, 52, 0, 8)).join('');
  const gantryB = T.box(-9, -72, 18, 12, 0, 6) + T.post(0, -66, 6, 72, 3.4);
  const gantryF = T.box(-9, 60, 18, 12, 0, 6) + T.dots([[-6, 69, 6], [6, 69, 6]]) + T.post(0, 66, 6, 72, 3.4) + T.box(-6, -72, 12, 144, 80, 8, { tone: 'hi' }) + T.L(k.sideSeam(plan(-6, -72, 12, 144, 1.2), 84, P, 3), { tone: 'faint' }) + T.dots([-66, -40, -20, 20, 40, 66].map(y => [0, y, 88])) + T.box(-10, -13, 20, 26, 78, 16, { tone: 'hi' }) + T.can(0, 0, 7, 94, 5) + T.L(k.ring(0, 0, 4.4, 99, P, 24), { tone: 'lo' });
  FIGS.scanner = {
    back: back, moving: true,
    view: (s, r) => ({ speed: r.speed, wph: r.wph, at: r.atWafer, half: s.tool === 'half' ? 1 : 0 }),
    // clock: seconds of scanning shown, already scaled by the wafer speed
    draw: (v, clock = 0) => {
      const L = v.half > 0.5 ? HALF : FULL, fl = v.half > 0.5 ? 3.3 : 6.6, per = 1.35, i = Math.floor(clock / per) % L.length, f = Math.min(1, clock / per % 1 * 1.35), n = L[(i + 1) % L.length], c = L[i], dir = i % 2 ? -1 : 1;
      const mv = clamp((clock / per % 1 - 0.74) / 0.26, 0, 1), e = mv * mv * (3 - 2 * mv);
      const px = q => q[0], ox = -(px(c) + (px(n) - px(c)) * e) + dir * (f - 0.5) * fl * (1 - 2 * e), oy = -(c[1] + (n[1] - c[1]) * e), o = [rack(v.wph / 10), T.gauge(104, -56, 78, clamp(v.at / 3.5, 0, 1), 'euvbar', 4), gantryB];
      o.push(T.box(ox - 44, -28, 88, 56, 4, 5), T.dots([[ox - 40, 24, 9], [ox + 40, 24, 9], [ox + 40, -24, 9]]), T.box(ox - 38, oy - 36, 76, 72, 9, 6), T.dots([[ox - 34, oy + 32, 15], [ox + 34, oy + 32, 15], [ox + 34, oy - 32, 15]]), T.can(ox, oy, 34, 15, 3), T.can(ox, oy, RW + 1.4, 18, WZ - 18, { tone: 'hi' }));
      let done = '', todo = ''; L.forEach((q, j) => { const x = ox + q[0], y = oy + q[1], d = k.pathOf([[x - fl / 2, y - FW / 2, WZ], [x + fl / 2, y - FW / 2, WZ], [x + fl / 2, y + FW / 2, WZ], [x - fl / 2, y + FW / 2, WZ]].map(p => k.iso(p, P)), true); if (j < i) done += d; todo += d; });
      o.push(`<path class="done" d="${done}"/>`, T.L(todo, { tone: 'lo' }));
      o.push(T.poly([[0, -FW / 2, WZ], [0, FW / 2, WZ], [0, 9, 78], [0, -9, 78]], 'euv', mv > 0 ? 0.12 : 0.3 + 0.5 * clamp(v.at / 3, 0, 1)), T.ray([0, -FW / 2, WZ], [0, FW / 2, WZ], 'slit', mv > 0 ? 0.2 : 1), gantryF);
      return o.join('');
    },
  };
}
export { FIGS };
export const SIZE = [W, HT];
export const frameSvg = (body, label) => k.figureSvg({ width: W, height: HT, label, body: `<defs><radialGradient id="glow"><stop offset="0" stop-color="#8a5cf0" stop-opacity=".95"/><stop offset=".45" stop-color="#8a5cf0" stop-opacity=".45"/><stop offset="1" stop-color="#8a5cf0" stop-opacity="0"/></radialGradient></defs><g>${body}</g><g data-live></g>` });
export const plate = k.plateHtml;
