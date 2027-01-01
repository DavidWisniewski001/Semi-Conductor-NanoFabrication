// Controls, outputs, worked steps and plot for each problem. Words come from text.en.mjs.
import * as M from "./model.mjs";
import T from "./text.en.mjs";
const made = {}, nf = (d) => made[d] ??= new Intl.NumberFormat(T.lang, { maximumFractionDigits: d });
export const num = (x) => { const a = Math.abs(x); return nf(a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a >= 0.1 ? 3 : 5).format(a ? +x.toPrecision(3) : 0); };
const whole = (x) => nf(0).format(x), one = (x) => nf(1).format(x);
const u = (unit, f = num) => (x) => f(x) + "\u00a0" + unit;
const pct = (x) => nf(Math.abs(x) < 0.1 ? 1 : 0).format(x * 100) + "%";
const pf = (x) => num(x * 1e12) + "\u00a0pF";
const ohm = (r) => r === null ? T.ui.open : r >= 1 ? num(r) + "\u00a0Ω" : num(r * 1e3) + "\u00a0mΩ";
const yes = (x) => x ? T.ui.yes : T.ui.no;
const v = (x) => `<b>${x}</b>`;
const S = (min, max, step, start, fmt) => ({ min, max, step, start, fmt });
const C = (start, choices) => ({ start, choices, fmt: (x) => choices.find((c) => c[0] === x)[1] });
const W = T.work;

export const LABS = {
  etch: {
    c: { time: S(0, 90, 0.1, 77.6, u("min", one)), wafer: S(200, 525, 1, 334, u("µm", whole)), gap: S(1, 20, 0.5, 3, u("µm", one)), ratio: S(5, 50, 1, 17, (x) => x + " : 1") },
    model: M.etch,
    out: { depth: { get: (o) => o.depth, f: u("µm") }, left: { get: (o) => o.left, f: u("µm") }, front: { get: (o) => o.front, f: u("min") }, reach: { get: (o) => o.reach, f: u("µm") }, through: { get: (o) => yes(o.through) } },
    work: (o, r) => [`${W.depth} = 3.66 × ${one(r.time)} = ${v(num(M.DRIE_RATE * r.time) + " µm")}${o.gone ? " " + W.throughWafer : ""}`, `${W.left} = ${r.wafer} − ${num(o.depth)} = ${v(num(o.left) + " µm")}`, `${W.reach} = ${one(r.gap)} × ${r.ratio} = ${v(num(o.reach) + " µm")}`, `${W.front} = ${num(o.left)} ÷ 3.66 = ${v(num(o.front) + " min")}`],
    warn: (o) => o.gone ? "gone" : !o.through ? "tooDeep" : null,
    plot: (r, o) => ({ x: [0, 90], y: [0, 525], xt: [0, 30, 60, 90], yt: [0, 150, 300, 450], lines: [{ f: (t) => M.etch({ ...r, time: t }).left }], h: o.reach <= 525 ? o.reach : null, at: [r.time, o.left], dots: [[77.6, 50]] }),
  },
  release: {
    c: { side: S(0, 80, 1, 50, u("µm", whole)), straight: S(0, 60, 1, 0, u("µm", whole)), width: S(4, 160, 2, 40, u("µm", whole)), margin: S(10, 100, 1, 60, u("µm", whole)) },
    model: M.release,
    out: { free: { get: (o) => yes(o.free) }, ridge: { get: (o) => o.ridge, f: u("µm") }, clearance: { get: (o) => o.clearance, f: u("µm") }, spare: { get: (o) => Math.max(0, o.spare), f: u("µm") }, safe: { get: (o) => yes(o.safe) } },
    work: (o, r) => [`${W.need} = ${r.width} ÷ 2 = ${v(num(o.need) + " µm")}`, `${W.ridge} = ${o.free ? `0, ${W.because} 2 × ${r.side} ≥ ${r.width}` : `${r.width} − 2 × ${r.side} = ${v(num(o.ridge) + " µm")}`}`, `${W.down} = ${r.side} × 3 ÷ 5 = ${v(num(o.down) + " µm")}`, `${W.clearance} = ${r.straight} + ${num(o.down)} = ${v(num(o.clearance) + " µm")}`, `${W.spare} = ${r.margin} − ${r.side} = ${v((o.spare < 0 ? "−" : "") + num(Math.abs(o.spare)) + " µm")}`],
    warn: (o) => !o.safe ? "circuit" : !o.free ? "stuck" : null,
    plot: (r, o) => ({ x: [0, 80], y: [0, 110], xt: [0, 20, 40, 60, 80], yt: [0, 30, 60, 90], lines: [{ f: (s) => M.release({ ...r, side: s }).clearance }], h: 30, at: [r.side, o.clearance], dots: [[50, 30]] }),
  },
  laser: {
    c: { passes: S(1, 10, 1, 1, whole), focal: S(25, 200, 5, 75, u("mm", whole)), beam: S(2, 12, 0.5, 5, u("mm", one)), quality: S(1, 3, 0.1, 1.3, one) },
    model: M.laser,
    out: { depth: { get: (o) => o.depth, f: u("µm", whole) }, step: { get: (o) => o.step, f: u("µm") }, down: { get: (o) => o.down, f: u("µm", whole) }, left: { get: (o) => o.left, f: u("µm", whole) }, spot: { get: (o) => o.spot, f: u("µm") } },
    work: (o, r) => [`<i>d</i> = 4 × 0.349 µm × ${one(r.quality)} × ${r.focal} ÷ (π × ${one(r.beam)}) = ${v(num(o.spot) + " µm")}`, `${W.cut} = ${whole(M.FIT.limit)} − ${whole(M.FIT.span)} × ${M.FIT.keep.toFixed(3)}<sup>${r.passes - 1}</sup> = ${v(whole(o.depth) + " µm")}`, `${W.down45} = ${whole(o.depth)} × 0.707 = ${v(whole(o.down) + " µm")}`, `${W.wall} = 420 − ${whole(o.down)} = ${v(whole(o.left) + " µm")}`],
    plot: (r, o) => ({ x: [1, 10], y: [180, 420], xt: [1, 4, 7, 10], yt: [200, 260, 320, 380], lines: [{ f: M.trenchDepth }], h: M.FIT.limit, at: [r.passes, o.depth], dots: M.TRENCH[45] }),
  },
  led: {
    c: { wall: S(40, 90, 1, 90, (x) => x + "°"), ray: S(-85, 85, 1, 40, (x) => String(x).replace("-", "−") + "°"), outside: C(1, [[1, T.media.air], [1.33, T.media.water], [1.5, T.media.epoxy]]) },
    model: M.led,
    out: { th: { get: (o) => o.th, f: (x) => one(x) + "°" }, first: { get: (o) => o.first, f: (x) => one(x) + "°" }, out: { get: (o) => o.out ? T.ui.after(o.hits) : T.ui.trapped }, fan: { get: (o) => o.fan, f: pct }, five: { get: (o) => 5 * o.coneShare, f: pct } },
    work: (o, r) => [`θ<sub>c</sub> = arcsin(${r.outside} ÷ 2.585) = ${v(one(o.th) + "°")}`, ...o.path.slice(1).map((p, i) => `${W.hit} ${i + 1}, ${T.faces[p.face]}: ${one(p.angle)}° ${p.out ? "&lt;" : "≥"} ${one(o.th)}°, ${v(p.out ? W.leaves : W.bounces)}`)],
    plot: (r, o) => ({ x: [40, 90], y: [0, 1], xt: [40, 50, 60, 70, 80, 90], yt: [0, 0.25, 0.5, 0.75, 1], yf: pct, lines: [{ f: (w) => M.led({ ...r, wall: Math.round(w) }).fan }], at: [r.wall, o.fan], dots: M.LED_BOOK.map(([a, b]) => [a, b / 100]), n: 50 }),
  },
  sensor: {
    c: { eps: C(80.4, [[1, T.media.airGap], [47, T.media.glycerin], [80.4, T.media.diwater]]), press: S(0, 60, 1, 20, u("µm", whole)), gap: S(80, 200, 5, 100, u("µm", whole)), air: S(0, 20, 0.5, 0, u("µm", one)) },
    model: M.sensor,
    out: { rest: { get: (o) => o.rest, f: pf }, now: { get: (o) => o.now, f: pf }, gain: { get: (o) => o.gain, f: pf }, rel: { get: (o) => o.rel, f: pct }, times: { get: (o, r) => r.press ? o.gain / o.plain : 0, f: (x, r) => x ? num(x) + " ×" : T.ui.none } },
    work: (o, r) => { const g = (d) => `${W.liquid} ${num(d - r.air)} ÷ ${r.eps} + ${W.air} ${one(r.air)} = ${num((d - r.air) / r.eps + r.air)} µm`; return [`${W.atRest}: ${g(r.gap)}`, `<i>C</i> = 8.85 ÷ ${num((r.gap - r.air) / r.eps + r.air)} = ${v(pf(o.rest))}`, `${W.pressed}: ${g(r.gap - r.press)}`, `<i>C</i> = 8.85 ÷ ${num((r.gap - r.press - r.air) / r.eps + r.air)} = ${v(pf(o.now))}`, `Δ<i>C</i> = ${v(pf(o.gain))}`]; },
    warn: (o, r) => r.air > 0 && r.eps > 1 ? "airFilm" : null,
    plot: (r, o) => ({ x: [0, 60], y: [0, Math.max(1, o.now * 1e12, M.sensor({ ...r, press: 60 }).now * 1e12) * 1.08], xt: [0, 20, 40, 60], lines: [{ f: (p) => M.sensor({ ...r, press: p }).now * 1e12 }], at: [r.press, o.now * 1e12] }),
  },
  pull: {
    c: { V: S(0, 40, 0.1, 6, u("V", one)), L: S(20, 60, 1, 40, u("µm", whole)), t: S(200, 500, 10, 340, u("nm", whole)), extra: S(0, 6, 0.5, 0, u("µm", one)), E: S(80, 180, 1, 169, u("GPa", whole)) },
    model: (r) => M.cantilever({ ...r, g: 1019 }),
    out: { vpi: { get: (o) => o.vpi, f: u("V") }, sag: { get: (o) => o.sag, f: u("nm", whole) }, left: { get: (o) => o.left, f: u("nm", whole) }, snapped: { get: (o) => yes(o.snapped) }, readE: { get: (o, r) => M.readE(r.E, r.L, r.extra), f: u("GPa", whole) } },
    work: (o, r) => [`${W.length} = ${r.L} + ${one(r.extra)} = ${v(one(r.L + r.extra) + " µm")}`, `<i>E t</i>³<i>g</i>³ = ${r.E} GPa × (${r.t} nm)³ × (1019 nm)³`, `<i>V</i><sub>PI</sub> = √(0.28 <i>E t</i>³<i>g</i>³ ÷ (ε₀ <i>L</i>⁴ × 1.053)) = ${v(num(o.vpi) + " V")}`, `${one(r.V)} V ${o.snapped ? "≥" : "&lt;"} ${num(o.vpi)} V, ${v(o.snapped ? W.snaps : W.holds)}`],
    warn: (o) => o.snapped ? "snapped" : null,
    plot: (r, o) => { const hi = Math.max(26, M.cantilever({ ...r, L: 20, g: 1019 }).vpi * 1.05); return { x: [20, 60], y: [0, hi], xt: [20, 30, 40, 50, 60], lines: [{ f: (L) => M.cantilever({ ...r, L, g: 1019 }).vpi }], h: r.V, at: [r.L, o.vpi], dots: r.t === 340 ? M.PULL_BOOK[340] : [] }; },
  },
  skins: {
    c: { t: S(20, 1020, 1, 40, u("nm", whole)), ox: S(0, 5, 0.1, 5, u("nm", one)), Eox: S(50, 75, 1, 50, u("GPa", whole)), hole: S(0, 0.15, 0.005, 0, pct) },
    model: M.skins,
    out: { si: { get: (o) => o.si, f: u("nm") }, total: { get: (o) => o.total, f: u("nm") }, core: { get: (o) => o.core, f: pct }, stiff: { get: (o) => o.stiff, f: u("GPa", whole) }, final: { get: (o) => o.final, f: u("GPa", whole) } },
    work: (o, r) => [`${W.silicon} = ${r.t} − 2 × 0.44 × ${one(r.ox)} = ${v(num(o.si) + " nm")}`, `${W.whole} = ${num(o.si)} + 2 × ${one(r.ox)} = ${v(num(o.total) + " nm")}`, `${W.coreShare} = (${num(o.si)} ÷ ${num(o.total)})³ = ${v(pct(o.core))}`, `${W.stiffSkins} ≈ 169 × ${num(o.core)} + ${r.Eox} × ${num(1 - o.core)} = ${v(num(o.stiff) + " GPa")}`, `${W.withHoles} = ${num(o.stiff)} × (1 − ${num(r.hole)}) ÷ (1 + 2 × ${num(r.hole)}) = ${v(num(o.final) + " GPa")}`],
    plot: (r, o) => ({ log: true, x: [20, 1020], y: [40, 180], xt: [20, 50, 100, 300, 1000], yt: [60, 90, 120, 150, 180], lines: [{ f: (t) => M.skins({ ...r, t }).final }], h: 169, at: [r.t, o.final], dots: M.STIFF_BOOK }),
  },
  feed: {
    c: { iridium: S(0, 1, 0.01, 0.4, pct), dia: S(20, 400, 10, 200, u("nm", whole)), thick: S(10, 100, 5, 60, u("µm", whole)), pad: S(10, 200, 5, 100, u("µm", whole)), open: S(0.1, 0.5, 0.01, 0.4, pct), filled: S(0, 1, 0.05, 0.8, pct) },
    model: (r) => { const o = M.feed(r); return { ...o, all: o.live ? o.all : null }; },
    out: { rho: { get: (o) => o.rho, f: u("nΩ·m") }, one: { get: (o) => o.one, f: ohm }, live: { get: (o) => o.live, f: whole }, all: { get: (o) => o.all, f: ohm }, solid: { get: (o) => o.solid, f: ohm } },
    work: (o, r) => [`ρ = 105 × ${num(1 - r.iridium)} + 47.1 × ${num(r.iridium)} = ${v(num(o.rho) + " nΩ·m")}`, `${W.oneWire} = ρ × ${r.thick} µm ÷ (π/4 × (${r.dia} nm)²) = ${v(ohm(o.one))}`, `${W.wires} = ${num(r.open)} × (${r.pad} µm ÷ ${r.dia} nm)² × ${num(r.filled)} = ${v(whole(o.live))}`, `${W.together} = ${o.live ? `${ohm(o.one)} ÷ ${whole(o.live)} = ${v(ohm(o.all))}` : v(T.ui.open)}`],
    warn: (o) => o.live ? null : "empty",
    plot: (r, o) => ({ x: [0, 1], y: [0, 120], xt: [0, 0.25, 0.5, 0.75, 1], xf: pct, yt: [0, 30, 60, 90, 120], lines: [{ f: (i) => M.feed({ ...r, iridium: i }).rho }], at: [r.iridium, o.rho], dots: [[0, 105], [1, 47.1]] }),
  },
};
