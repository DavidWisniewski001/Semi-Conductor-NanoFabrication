// What each problem has on screen: controls with ranges, results, plot. Words live in text.mjs.
const c = (k, sym, unit, min, max, step, src, x = {}) => ({ k, sym, unit, min, max, step, src, ...x });
const sw = (k, options, src) => ({ k, options, src });
const r = (k, sym, unit, x = {}) => ({ k, sym, unit, ...x });
const line = (key, dep) => (x, s, f) => f({ ...s, [key]: x })[dep];
export const SPEC = {
  pit: { book: { w: 200, t: 1, etchant: "KOH" }, tryIt: { t: 4 },
    controls: [c("w", "w", "µm", 20, 500, 10, "added"), c("t", "t", "h", .25, 8, .25, "added"), sw("etchant", ["KOH", "EDP", "TMAH"], "book")],
    outs: [r("depth", "z", "µm"), r("floor", "b", "µm"), r("under", "u", "µm"), r("top", "", "µm")],
    plot: { x: { k: "t", min: 0, max: 8, unit: "h" }, y: { min: 0, unit: "µm" }, series: [{ k: "depth", y: line("t", "depth") }, { k: "free", y: line("t", "free"), dash: 1 }] } },
  membrane: { book: { H: 380, dH: 5, d: 20, method: "time" }, tryIt: { d: 10 },
    controls: [c("d", "d", "µm", 5, 60, 1, "added"), c("dH", "ΔH", "µm", 0, 10, .5, "added"), c("H", "H", "µm", 300, 500, 5, "added"), sw("method", ["time", "stop"], "book")],
    outs: [r("thin", "d_min", "µm"), r("thick", "d_max", "µm"), r("spread", "", "×"), r("sens", "S", "×"), r("time", "t", "h")],
    plot: { x: { k: "d", min: 5, max: 70, unit: "µm" }, y: { min: 0, unit: "×" }, series: [{ k: "sens", y: line("d", "sens") }], marks: (s, o) => [["thin", o.thin], ["thick", o.thick]].filter((q) => q[1] >= 5).map(([k, x]) => ({ k, x, y: (20 / x) ** 2 })) } },
  porous: { book: { a: 76, b: 41, A: 50 }, tryIt: { a: 152, b: 82 },
    controls: [c("a", "a", "mg", 1, 200, 1, "added"), c("b", "b", "mg", 1, 200, 1, "added"), c("A", "A", "cm²", 5, 80, 1, "added")],
    outs: [r("P", "P", "%"), r("layer", "h", "µm"), r("voids", "", "mm³"), r("innerLo", "", "m²"), r("innerHi", "", "m²")],
    plot: { x: { k: "a", min: 0, max: 200, unit: "mg" }, y: { min: 0, max: 100, unit: "%" }, band: [50, 80], series: [{ k: "P", y: line("a", "P") }] } },
  bend: { book: { t1: 100, t2: 550, l: 101, dT: 1 }, tryIt: { t1: 217, t2: 433 },
    controls: [c("t1", "t₁", "nm", 20, 600, 1, "book"), c("t2", "t₂", "nm", 100, 1000, 1, "book"), c("l", "l", "µm", 20, 200, 1, "book"), c("dT", "ΔT", "K", .1, 10, .1, "book")],
    outs: [r("per", "Δz/ΔT", "nm/K"), r("z", "Δz", "nm"), r("R", "R", "mm"), r("total", "t₁+t₂", "nm")],
    plot: { x: { k: "t1", min: 20, max: 600, unit: "nm" }, y: { min: 0, unit: "nm/K" }, series: [{ k: "per", y: line("t1", "per") }] } },
  heat: { book: { li: 30, tl: 250, leg: "nitride", pack: "vacuum", P: 10 }, tryIt: { li: 60 },
    controls: [c("li", "lᵢ", "µm", 5, 100, 1, "book"), c("tl", "t₃", "nm", 50, 550, 10, "book"), c("P", "P₀", "nW", 1, 100, 1, "added"), sw("leg", ["nitride", "oxide"], "book"), sw("pack", ["vacuum", "air"], "book")],
    outs: [r("G", "G", "µW/K"), r("dT", "ΔT", "mK"), r("tau", "τ", "ms"), r("z", "Δz", "nm"), r("z30", "Δz(30 Hz)", "nm")],
    plot: { x: { k: "f", min: 1, max: 1000, log: 1, unit: "Hz" }, y: { log: 1, unit: "nm" }, at: 30, series: [{ k: "at", y: (x, s, f) => f(s).at(x) }] } },
  beam: { book: { l: 180, t: .6, dm: 5, dk: 0 }, tryIt: { dk: 1 },
    controls: [c("dm", "Δm", "pg", 0, 50, 1, "added"), c("dk", "Δk", "%", 0, 2, .05, "added"), c("l", "l", "µm", 50, 300, 5, "book"), c("t", "t", "µm", .3, 2, .05, "book")],
    outs: [r("shift", "Δf", "Hz", { signed: 1 }), r("f1", "f₁", "kHz"), r("f0", "f₀", "kHz"), r("k", "k", "N/m"), r("m", "m", "ng")],
    plot: { x: { k: "dm", min: 0, max: 50, unit: "pg" }, y: { zero: 1, unit: "Hz" }, series: [{ k: "shift", y: line("dm", "shift") }] } },
  quartz: { book: { h: 5, F: 9, rho: 1.2, G: 1.6 }, tryIt: { h: 20 },
    controls: [c("h", "h", "µm", .1, 25, .1, "book"), c("F", "F", "MHz", 5, 10, .1, "book"), c("rho", "ρ", "g/cm³", .9, 3, .05, "book"), c("G", "G", "GPa", .1, 10, .1, "book", { log: 1 })],
    outs: [r("simple", "ΔF", "kHz"), r("full", "ΔF", "kHz"), r("phase", "φ", "%"), r("ratio", "", "%"), r("tq", "t", "µm")],
    plot: { x: { k: "h", min: 0, max: 25, unit: "µm" }, y: { min: 0, unit: "kHz", cap: 1200 }, series: [{ k: "full", y: line("h", "full") }, { k: "simple", y: line("h", "simple"), dash: 1 }] } },
  hall: { book: { L: 10, V: 5, B: 10, mat: "Si" }, tryIt: { L: 5 },
    controls: [c("L", "L", "µm", .5, 100, .1, "added", { log: 1 }), c("V", "V", "V", 1, 10, .5, "book"), c("B", "B", "mT", 1, 100, 1, "added"), sw("mat", ["Si", "GaAs"], "book")],
    outs: [r("S", "S", "V/T"), r("VH", "V_H", "mV"), r("E", "E", "kV/cm"), r("v", "v", "km/s"), r("need", "", "V"), r("noise", "", "×")],
    plot: { x: { k: "L", min: .5, max: 100, log: 1, unit: "µm" }, y: { log: 1, unit: "V/T" }, series: [{ k: "S", y: line("L", "S") }] } },
  count: { book: { fx: 10, T0: 1, f0: 1e6 }, tryIt: { fx: 1e4 },
    controls: [c("fx", "fₓ", "Hz", 1, 1e5, 1, "book", { log: 1 }), c("T0", "T₀", "s", .01, 10, .01, "book", { log: 1 }), c("f0", "f₀", "Hz", 1e5, 1e7, 1e5, "book", { log: 1 })],
    outs: [r("direct", "", "%"), r("period", "", "%"), r("ratio", "", "%"), r("cross", "", "Hz"), r("pulses", "Nₓ", ""), r("tPeriod", "", "s")],
    plot: { x: { k: "fx", min: 1, max: 1e5, log: 1, unit: "Hz" }, y: { log: 1, unit: "%" }, series: [{ k: "direct", y: line("fx", "direct") }, { k: "period", y: line("fx", "period") }, { k: "ratio", y: line("fx", "ratio") }] } },
};
export const PARTS = [["make", ["pit", "membrane", "porous"]], ["sense", ["bend", "heat", "beam", "quartz", "hall"]], ["read", ["count"]]];
