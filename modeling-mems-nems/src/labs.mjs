// Controls, results and charts for each problem. No words here: those, with the worked steps, are in text.en.mjs.
export function makeLabs(M, T) {
  const nf = (d) => new Intl.NumberFormat(T.lang, { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const minus = (s) => String(s).replace("-", "−");
  const sci = (x, d = 1) => { let e = Math.floor(Math.log10(Math.abs(x))), m = +(x / 10 ** e).toFixed(d); if (Math.abs(m) >= 10) { m /= 10; e++; } return `${minus(m)} × 10<sup>${minus(e)}</sup>`; };
  const num = (x) => { if (x === 0) return "0"; const a = Math.abs(x); if (a >= 1e6 || a < 1e-3) return sci(x); const p = +x.toPrecision(3); return minus(nf(a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 4).format(p)); };
  const si = (unit, steps) => (x) => { if (x === 0) return `0 ${unit}`; const a = Math.abs(x) * (1 + 1e-9), s = steps.find(([lim]) => a >= lim) || steps[steps.length - 1]; return `${num(x / s[0])} ${s[1]}`; };
  const len = si("µm", [[1, "m"], [1e-3, "mm"], [1e-6, "µm"], [1e-9, "nm"]]);
  const force = si("N", [[1, "N"], [1e-3, "mN"], [1e-6, "µN"], [1e-9, "nN"], [1e-12, "pN"], [1e-15, "fN"]]);
  const press = si("Pa", [[1e9, "GPa"], [1e6, "MPa"], [1e3, "kPa"], [1, "Pa"]]);
  const field = si("T", [[1, "T"], [1e-3, "mT"], [1e-6, "µT"], [1e-9, "nT"]]);
  const cap = si("pF", [[1e-12, "pF"], [1e-15, "fF"], [1e-18, "aF"]]);
  const amp = si("mA", [[1, "A"], [1e-3, "mA"]]);
  const pct = (x) => `${nf(x > 0 && x < 0.1 ? 1 : 0).format(x * 100)}%`;
  const um = (x) => `${num(x)} µm`, degC = (k) => `${nf(0).format(k - 273.15)} °C`, times = (x) => `${num(x)}×`;
  const none = (f) => (x) => x === null || !Number.isFinite(x) ? T.ui.none : f(x);
  const fr = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`, B = (x) => `<b>${x}</b>`;
  const L10 = Math.log10, p10 = (x) => 10 ** x;
  const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
  const SUP = (e) => String(e).replace(/./g, (c) => ({ "-": "⁻" })[c] || "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
  const nice = (hi, n = 4) => { const raw = hi / n, m = 10 ** Math.floor(L10(raw)), s = [1, 2, 2.5, 5, 10].find((q) => q * m >= raw * 0.999) * m, out = []; for (let v = 0; v <= hi * 1.0001; v += s) out.push(+v.toPrecision(8)); return out; };
  const axis = (hi, unit, n) => nice(hi, n).map((v, i, a) => [v, minus(nf(4).format(v)) + (i === a.length - 1 && unit ? ` ${unit}` : "")]);
  const say = (id, key, n = "") => T.problems.find((p) => p.id === id).status[key].replace("{n}", n);

  // c: [min, max, step, start, show]; a list of keys instead of numbers makes a switch.
  // m: control values to model inputs. out: result name to [value, show]. msg: state line. plot: chart.
  const labs = {
    bubble: {
      c: { a: [L10(0.5e-6), -2, 0.01, L10(0.5e-6), (x) => len(p10(x))], c: [0.1, 1.9, 0.1, 1, num], liquid: [["water", "ethanol", "glycerine", "mercury"], "water"] },
      m: (r) => M.bubble({ a: p10(r.a), c: r.c, liquid: r.liquid }),
      presets: { a: (r) => ({ a: Math.min(-2, Math.ceil(L10(M.bubble({ a: 1, c: r.c, liquid: r.liquid }).critical) * 100) / 100) }), b: (r) => ({ a: Math.min(-2, r.a + 1) }) },
      out: { hold: [(o) => o.hold, force], lift: [(o) => o.lift, force], ratio: [(o) => o.ratio, num], critical: [(o) => o.critical, len], inside: [(o) => o.inside, (x) => `${num(x)} atm`] },
      msg: (o) => o.leaves ? ["warn", say("bubble", "go", num(1 / o.ratio))] : ["ok", say("bubble", "stay", num(o.ratio))],
      plot: (r, o) => { const g = (k) => span(L10(0.5e-6), -2, 40, (x) => [x, L10(M.bubble({ a: p10(x), c: r.c, liquid: r.liquid })[k])]); return { x: [L10(0.5e-6), -2], xt: [[-6, "1 µm"], [-5, "10 µm"], [-4, "100 µm"], [-3, "1 mm"], [-2, "10 mm"]], y: [-15, 0], yt: [[-15, "1 fN"], [-12, "1 pN"], [-9, "1 nN"], [-6, "1 µN"], [-3, "1 mN"], [0, "1 N"]], lines: [{ p: g("hold"), name: "a", at: 0.12, side: -1 }, { p: g("lift"), name: "b", cls: "two", at: 0.3, side: 1 }], at: [r.a, L10(o.hold)], also: [r.a, L10(o.lift)] }; },
    },
    heater: {
      c: { v: [0, 6, 0.05, 2, (x) => `${num(x)} V`], s0: [500, 5000, 20, 2120, (x) => `${num(x)} S/m`], delta: [0.1, 2, 0.02, 1, num] },
      m: (r) => M.heater(r),
      presets: { a: (r) => ({ v: Math.min(6, Math.floor(M.heater(r).vRun * 20) / 20) }), b: (r) => ({ v: Math.min(6, Math.floor(M.heater(r).vRun * 20 + 1) / 20) }), c: { delta: 0.14 } },
      out: { temp: [(o) => o.runaway ? null : o.temp, none(degC)], tip: [(o) => o.tip, none(degC)], vRun: [(o) => o.vRun, (x) => `${num(x)} V`], carry: [(o) => o.runaway ? null : o.carry, none(times)], time: [(o) => Number.isFinite(o.time) ? o.time : null, (x) => x === null ? T.ui.never : `${num(x)} <i>ρc<sub>p</sub>a/h</i>`] },
      msg: (o) => o.runaway ? ["warn", say("heater", "run")] : ["ok", say("heater", "ok", pct(o.share))],
      plot: (r, o) => { const X = (u) => 293 * (1 + u) - 273.15; return { x: [20, 800], xt: [[20, "20 °C"], [200, "200"], [400, "400"], [600, "600"], [800, "800 °C"]], y: [0, 6], yt: [[0, "0"], [2, "2"], [4, "4"], [6, "6"]], lines: [{ p: span(0, 2.7, 80, (u) => [X(u), o.drive * Math.exp(u)]), name: "a", at: o.drive > 1 ? 0.1 : 0.55, side: 1 }, { p: span(0, 2.7, 40, (u) => [X(u), 2 * u]), name: "b", cls: "two", at: 0.5, side: -1 }], v: [350, "350 °C"], at: o.runaway ? null : [X(o.u), 2 * o.u], open: o.tip && Number.isFinite(o.tip) ? [X(o.tip / 293 - 1), 2 * (o.tip / 293 - 1)] : null }; },
    },
    vbeam: {
      c: { t: [300, 1500, 1, 500, (x) => `${num(x)} K`], l: [200, 2000, 10, 1200, um], h: [1, 20, 0.5, 2, um], a: [0.5, 10, 0.1, 2.5, (x) => `${num(x)} ppm/K`] },
      m: (r) => M.vbeam({ t: r.t, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }),
      presets: { a: { t: 500 }, b: { t: 1000 }, c: { t: 1500 } },
      out: { bow: [(o) => o.bow, len], free: [(o) => o.free, len], gain: [(o) => o.gain, times], tc: [(o) => o.tc, (x) => `${num(+x.toFixed(1))} K`], stress: [(o) => o.stress, press] },
      msg: (o) => o.buckled ? ["ok", say("vbeam", "bent", num(o.gain))] : ["warn", say("vbeam", "flat", `${num(o.tc)} K`)],
      plot: (r, o) => { const f = (t) => M.vbeam({ t, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }), hi = Math.max(1, f(1500).bow * 1e6, f(1500).free * 1e6) * 1.08; return { x: [300, 1500], xt: [[300, "300 K"], [600, "600"], [900, "900"], [1200, "1,200"], [1500, "1,500 K"]], y: [0, hi], yt: axis(hi, "µm"), lines: [{ p: [...(o.tc < 1500 ? [[300, 0], [o.tc, 0], ...span(0, 1, 60, (s) => { const t = o.tc + (1500 - o.tc) * s * s; return [t, f(t).bow * 1e6]; })] : [[300, 0], [1500, 0]])], name: "a", at: 0.6, side: -1 }, { p: span(300, 1500, 40, (t) => [t, f(t).free * 1e6]), name: "b", cls: "two", at: 0.5, side: -1 }], at: [r.t, o.bow * 1e6] }; },
    },
    bimorph: {
      c: { dt: [0, 20, 0.01, 1, (x) => `${num(x)} K`], l: [200, 2000, 10, 1200, um], h: [0.5, 10, 0.1, 2, um], a: [0.5, 10, 0.1, 2.5, (x) => `${num(x)} ppm/K`] },
      m: (r) => M.bimorph({ dt: r.dt, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }),
      presets: { a: (r) => ({ dt: Math.min(20, Math.round(M.bimorph({ dt: 1, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }).perMicron * 100) / 100) }), b: (r) => ({ h: Math.max(0.5, +(r.h / 2).toFixed(1)) }), c: (r) => ({ l: Math.max(200, Math.round(r.l / 20) * 10) }) },
      out: { tip: [(o) => o.tip, len], need: [(o) => o.perMicron, (x) => `${num(x)} K`], radius: [(o) => Number.isFinite(o.radius) ? o.radius : null, none(len)], slope: [(o) => o.slope, (x) => `${num(x * 180 / Math.PI)}°`], grow: [(o) => o.grow, len] },
      msg: (o) => o.steep ? ["warn", say("bimorph", "steep", len(o.exact))] : o.tip === 0 ? ["ok", say("bimorph", "flat")] : ["ok", say("bimorph", "ok", num(o.tip / o.grow))],
      plot: (r, o) => { const f = (dt) => M.bimorph({ dt, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }).tip * 1e6, w = (dt) => M.vbeam({ t: 300 + dt, l: r.l * 1e-6, h: r.h * 1e-6, a: r.a * 1e-6 }).bow * 1e6, hi = Math.max(f(20), w(20)) * 1.08; return { x: [0, 20], xt: [[0, "0"], [5, "5"], [10, "10"], [15, "15"], [20, "20 K"]], y: [0, hi], yt: axis(hi, "µm"), lines: [{ p: span(0, 20, 40, (d) => [d, f(d)]), name: "a", at: 0.5, side: -1 }, { p: span(0, 20, 160, (d) => [d, w(d)]), name: "b", cls: "two", at: 0.62, side: 1 }], at: [r.dt, o.tip * 1e6] }; },
    },
    sensor: {
      c: { p: [0, 300, 1, 60, (x) => `${num(x)} kPa`], r: [50, 150, 1, 100, um], gap: [1, 4, 0.1, 2, um], film: [50, 300, 5, 150, (x) => `${num(x)} MPa`] },
      m: (r) => M.sensor({ p: r.p * 1e3, r: r.r * 1e-6, gap: r.gap * 1e-6, film: r.film * 1e6 }),
      presets: { a: { p: 101 }, b: (r) => ({ r: Math.max(50, r.r - 30) }), c: (r) => ({ p: Math.min(300, Math.ceil(4e-3 * r.film * r.gap / (r.r * r.r * 1e-6) ) - 1) }) },
      out: { sag: [(o, r) => o.sag * r.gap * 1e-6, len], c: [(o) => o.touching ? null : o.c, none(cap)], gain: [(o) => o.touching ? null : o.gain, none(times)], sens: [(o) => o.touching ? null : o.sens * 1e3, none(cap)], pTouch: [(o) => o.pTouch, press] },
      msg: (o) => o.touching ? ["warn", say("sensor", "touch")] : ["ok", say("sensor", "ok", pct(o.sag))],
      plot: (r, o) => { const hx = Math.min(300, o.pTouch / 1e3), f = (p) => M.sensor({ p: p * 1e3, r: r.r * 1e-6, gap: r.gap * 1e-6, film: r.film * 1e6 }).c * 1e15, hi = o.c0 * 1e15 * 4; return { x: [0, 300], xt: [[0, "0"], [100, "100"], [200, "200"], [300, "300 kPa"]], y: [0, hi], yt: axis(hi, "fF"), lines: [{ p: span(0, 1, 120, (s) => { const p = hx * (1 - (1 - s) ** 3) * 0.99999; return [p, f(p)]; }) }], v: o.pTouch < 3e5 ? [o.pTouch / 1e3, T.problems.find((p) => p.id === "sensor").lines.v] : null, at: o.touching ? null : [r.p, o.c * 1e15] }; },
    },
    pullin: {
      c: { v: [0, 40, 0.1, 8, (x) => `${num(x)} V`], k: [1, 50, 0.5, 10, (x) => `${num(x)} N/m`], g: [1, 4, 0.1, 2, um], r: [50, 200, 1, 100, um] },
      m: (r) => M.pullin({ v: r.v, k: r.k, g: r.g * 1e-6, r: r.r * 1e-6 }),
      presets: { a: (r) => ({ v: Math.min(40, Math.floor(M.pullin({ v: 1, k: r.k, g: r.g * 1e-6, r: r.r * 1e-6 }).vSnap * 10) / 10) }), b: (r) => ({ v: Math.min(40, Math.floor(M.pullin({ v: 1, k: r.k, g: r.g * 1e-6, r: r.r * 1e-6 }).vSnap * 10 + 1) / 10) }), c: { g: 4 } },
      out: { x: [(o) => o.x, pct], move: [(o) => o.move, len], force: [(o) => o.force, none(force)], c: [(o) => o.c, none(cap)], vSnap: [(o) => o.vSnap, (x) => `${num(x)} V`] },
      msg: (o) => o.snapped ? ["warn", say("pullin", "snap")] : ["ok", say("pullin", "ok", pct(1 - o.x * 3))],
      plot: (r, o) => { const V = (x) => Math.sqrt(x * (1 - x) ** 2 / M.LSNAP) * o.vSnap, hx = o.vSnap * 1.35; return { x: [0, hx], xt: axis(hx, "V"), y: [0, 1], yt: [[0, "0%"], [1 / 3, "33%"], [2 / 3, "67%"], [1, "100%"]], lines: [{ p: span(0, 1 / 3, 60, (x) => [V(x), x]), name: "a", at: 0.7, side: -1 }, { p: span(1 / 3, 1, 60, (x) => [V(x), x]), name: "b", cls: "dash", at: 0.55, side: 1 }], at: [r.v, o.x] }; },
    },
    series: {
      c: { x: [0, 8, 0.01, 1.5, times], q: [0, 3, 0.01, 1, num], kind: [["plate", "drum"], "plate"] },
      m: (r) => M.series({ x: r.x, q: r.q, drum: r.kind === "drum" }),
      presets: { a: { q: 0 }, b: { kind: "plate", q: 1, x: 2.75 }, c: { kind: "plate", q: 2, x: 5.19 } },
      out: { pos: [(o) => o.pos, pct], device: [(o) => o.device, none(times)], limit: [(o) => o.limit, pct], xSnap: [(o) => o.xSnap, times] },
      msg: (o) => o.snapped ? ["warn", say("series", "snap")] : o.landed ? ["ok", say("series", "land")] : ["ok", say("series", "ok", pct(o.limit))],
      plot: (r, o) => {
        const hx = Math.max(1.5, Math.min(8.5, o.xSnap * 1.35)), drum = r.kind === "drum"; let a, b;
        if (drum) { const f = M.drumFold(r.q), g = (s) => { const z = M.drumAt(s, r.q); return [Math.sqrt(z.lam / M.LDRUM), z.x]; }; a = span(0, f.s, 60, g); b = span(f.s, 29.9, 200, g); }
        else { const g = (v) => [Math.sqrt(v * (1 + r.q - v) ** 2 / M.LSNAP), v]; a = span(0, o.limit, 60, g); b = o.limit < 1 ? span(o.limit, 1, 60, g) : null; }
        return { x: [0, hx], xt: axis(hx, "×"), y: [0, 1], yt: [[0, "0%"], [1 / 3, "33%"], [2 / 3, "67%"], [1, "100%"]], lines: [{ p: a, name: "a", at: 0.6, side: -1 }, ...(b ? [{ p: b, name: b.length > 2 && o.limit < 0.85 ? "b" : null, cls: "dash", at: drum ? 0.12 : 0.5, side: 1 }] : [])], at: [r.x, o.pos] };
      },
    },
    magnet: {
      c: { i: [-300, 300, 1, 100, (x) => amp(x * 1e-3)], kind: [["wires", "sheets"], "wires"], k: [0.02, 0.2, 0.005, 0.1, (x) => `${num(x)} N/m`], d: [5, 20, 0.5, 10, um] },
      range: (r) => ({ i: r.kind === "sheets" ? 2600 : 320 }),
      m: (r) => M.magnet({ i: r.i * 1e-3, k: r.k, d: r.d * 1e-6, sheets: r.kind === "sheets" }),
      presets: { a: (r) => ({ i: Math.floor(M.magnet({ i: 0, k: r.k, d: r.d * 1e-6, sheets: r.kind === "sheets" }).iClose * 1e3) }), b: (r) => ({ i: -r.i }), c: (r) => ({ kind: r.kind === "wires" ? "sheets" : "wires" }) },
      out: { y: [(o) => o.y, pct], gap: [(o) => o.gap, len], force: [(o) => o.force === null ? null : Math.abs(o.force), none(force)], field: [(o) => o.field, none(field)], iClose: [(o) => o.iClose, amp] },
      msg: (o, r) => o.closed ? ["warn", say("magnet", r.kind === "sheets" ? "touch" : "snap")] : ["ok", say("magnet", r.i === 0 ? "zero" : r.i < 0 ? "push" : "ok")],
      plot: (r, o) => {
        const c = o.iClose * 1e3, W = r.kind === "sheets", lo = -c * 1.2, hi = c * 1.35, st = (v) => amp(v * 1e-3), g = (i) => M.magnet({ i: i * 1e-3, k: r.k, d: r.d * 1e-6, sheets: W }).y;
        const low = span(0, 1, 50, (s) => { const y = 0.5 * (1 - s); return [c * Math.sqrt(4 * y * (1 - y)), y]; });
        return { x: [lo, hi], xt: [[-c, `−${st(c)}`], [0, "0"], [c, st(c)]], y: [0, W ? 2.6 : 1.4], yt: [[0, "0%"], [0.5, "50%"], [1, "100%"], ...(W ? [[2, "200%"]] : [])], lines: [{ p: [...span(lo, 0, 40, (i) => [i, g(i)]), ...span(0, 1, 60, (s) => { const i = c * (1 - (1 - s) ** 2); return [i, g(i * 0.9999999)]; })], name: "a", at: 0.2, side: 1 }, ...(W ? [] : [{ p: low, name: "b", cls: "dash", at: 0.6, side: 1 }])], at: [r.i, o.y] };
      },
    },
    film: {
      c: { gap: [-1, 1, 0.01, -1, (x) => um(p10(x))], side: [L10(5), 2, 0.01, 1, (x) => um(p10(x))], k: [L10(0.05), L10(5000), 0.01, L10(5000), (x) => `${num(p10(x))} N/m`] },
      m: (r) => M.film({ gap: p10(r.gap) * 1e-6, side: p10(r.side) * 1e-6, k: p10(r.k) }),
      presets: { a: (r) => ({ gap: Math.min(1, r.gap + 1) }), b: { k: 0 }, c: { k: L10(0.05), gap: L10(2), side: 1 } },
      out: { a: [(o) => o.a, (x) => `${num(x)} N·s/m`], qSimple: [(o) => o.qSimple, num], qFull: [(o) => o.qFull, num], spring: [(o) => o.spring, (x) => `${num(x * 100)}%`], kn: [(o) => o.kn, num] },
      msg: (o, r) => { const f = o.escape > 10 ? "ok" : o.escape < 1 ? "trap" : "mid", bits = [say("film", f)]; if (o.kn >= 0.1 - 1e-9) bits.push(say("film", "thin", `path ÷ gap ${num(o.kn)}`)); else if (o.kn >= 0.01 + 1e-9) bits.push(say("film", "slip", `path ÷ gap ${num(o.kn)}`)); if (p10(r.gap - r.side) > 0.2) bits.push(say("film", "wide")); return [f === "ok" && o.kn < 0.1 ? "ok" : "warn", bits.join(" ")]; },
      plot: (r, o) => { const f = (g) => M.film({ gap: p10(g) * 1e-6, side: p10(r.side) * 1e-6, k: p10(r.k) }), both = span(-1, 1, 50, (g) => [g, f(g)]), all = both.flatMap(([, z]) => [L10(z.qSimple), L10(z.qFull)]), lo = Math.floor(Math.min(...all)), hi = Math.ceil(Math.max(...all)), st = Math.max(1, Math.ceil((hi - lo) / 5)), yt = []; for (let e = lo; e <= hi; e += st) yt.push([e, e === 0 ? "1" : "10" + SUP(e)]); return { x: [-1, 1], xt: [[-1, "0.1 µm"], [0, "1 µm"], [1, "10 µm"]], y: [lo, hi], yt, lines: [{ p: both.map(([g, z]) => [g, L10(z.qSimple)]), name: "a", at: 0.1, side: 1 }, { p: both.map(([g, z]) => [g, L10(z.qFull)]), name: "b", cls: "two", at: 0.1, side: -1 }], at: [r.gap, L10(o.qFull)], also: [r.gap, L10(o.qSimple)] }; },
    },
  };
  const steps = T.steps({ num, sci, len, force, press, field, cap, amp, pct, times, degC, nf, fr, B }, M);
  for (const id in labs) labs[id].work = steps[id];
  return labs;
}
