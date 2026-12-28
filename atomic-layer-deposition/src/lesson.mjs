import * as M from "./model.mjs";
import * as F from "./figs.mjs";
import { T } from "./text.mjs";
export const L = T.en;
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const num = (x, d = 3) => {
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) { let e = Math.floor(Math.log10(a) + 1e-12), q = (x / 10 ** e).toPrecision(2); if (+q >= 10) { q = "1.0"; e++; } return `${q.replace(/\.0$/, "")} × 10${[...String(e)].map((c) => SUP[c]).join("")}`; }
  if (a >= 100) return Math.round(x).toLocaleString("en-US");
  return String(+x.toPrecision(d));
};
const dur = (s) => (s < 1 ? `${num(s * 1000)} ms` : s < 120 ? `${num(s)} s` : s < 7200 ? `${num(s / 60)} min` : `${num(s / 3600)} h`);
const pct = (x) => (x >= 0.9995 ? "100%" : x > 0 && x < 0.001 ? "under 0.1%" : `${num(x * 100)}%`);
const pct2 = (x) => `${(x * 100).toFixed(x < 0.001 || (x > 0.999 && x < 1) ? 2 : 1)}%`;
const U = (u, d) => (x) => `${num(x, d)}${u ? (u === "×" ? "" : " ") + u : ""}`;
const deg = (x) => (x === null ? L.p.win.closed : `${Math.round(x)} °C`);
const eq = (s) => `<div class="eq">${s}</div>`, fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
const line = (f, a, b, log, n = 90) => [...Array(n + 1)].map((_, i) => { const x = log ? 10 ** (a + ((b - a) * i) / n) : a + ((b - a) * i) / n; return [x, f(x)]; });

export const PR = [
  { id: "dose", fig: F.doseFig, model: M.dose, start: { P: 1e-3, t: 0.01, T: 300, s: 1, gas: "N2" },
    par: { P: { s: "P", min: 1e-7, max: 1, log: 1, f: U("torr") }, t: { s: "t", min: 1e-3, max: 10, log: 1, f: dur }, T: { s: "T", min: 200, max: 800, step: 5, f: U("K") }, s: { s: "s", min: 1e-4, max: 1, log: 1, f: U("") }, gas: { opts: [["N2", "N₂"], ["H2O", "H₂O"], ["O2", "O₂"], ["TMA", "TMA"]] } },
    out: { layers: [U("layers/s"), "gas"], speed: [(x) => U("m/s")(x / 100), "gas"], exposure: [U("L"), "timer"], arrived: [U("layers"), "gas"], cover: [pct, "surface"], wasted: [pct, ""] },
    more: (v, m) => ({ n: num(m.n), flux: num(m.flux), arr: num(m.arrived) }), keys: ["A", "lit"],
    eqs: [eq(`Φ = ${fr("n v̄", "4")}`), eq(`${fr("dθ", "dt")} = ${fr("s Φ", "N")} (1 − θ) &nbsp; so &nbsp; θ = 1 − e<sup>−sΦt/N</sup>`)],
    plot: (v, m) => { const kk = m.exposure ? (v.s * m.arrived) / m.exposure : 0; return { x: [-3, 7, 1], y: [0, 1, 0], xt: [-3, -1, 1, 3, 5, 7], yt: [0, 0.5, 1], yf: pct, series: [["a", line((x) => 1 - Math.exp(-kk * x), -3, 7, 1)]], marks: [[m.exposure, m.cover, "m"]] }; } },
  { id: "pack", fig: F.packFig, model: M.growth, start: { M: 72, rho: 0.752, N: 100, tc: 1.5 },
    par: { M: { s: "M", min: 50, max: 300, step: 1, f: U("") }, rho: { s: "ρ", min: 0.5, max: 1.6, step: 0.002, f: U("g/cm³") }, N: { s: "N", min: 10, max: 600, step: 1, f: U("") }, tc: { s: "t<sub>c</sub>", min: 0.5, max: 10, step: 0.1, f: U("s") } },
    out: { mol: [U(""), "molecules"], need: [U(""), "board"], frac: [U("", 2), "molecules"], gpc: [U("Å", 2), ""], nm: [U("nm"), "film gauge"], time: [dur, "clock"] }, keys: ["A", "film"],
    eqs: [eq(`N<sub>A</sub> = (${fr("ρ", "M u")})<sup>2/3</sup>`), eq(`growth per cycle = ${fr("N<sub>A</sub>", "N<sub>Al</sub>")} × h`)],
    plot: (v, m) => ({ x: [50, 300, 0], y: [0, 1.6, 0], xt: [50, 100, 150, 200, 250, 300], yt: [0, 0.5, 1, 1.5], series: [["a", line((x) => M.growth({ ...v, M: x }).gpc, 50, 300)]], marks: [[v.M, m.gpc, "m"]] }) },
  { id: "win", fig: F.windowFig, model: M.windowT, start: { T: 200, Ea: 75, Eb: 157, cold: "slow", hot: "decompose" },
    par: { T: { s: "T", min: 0, max: 500, step: 1, f: deg }, Ea: { s: "E<sub>a</sub>", min: 40, max: 200, step: 1, f: U("kJ/mol") }, cold: { opts: ["slow", "condense"] }, hot: { opts: ["decompose", "desorb"] }, Eb: { s: "E<sub>b</sub>", min: 10, max: 200, step: 1, f: U("kJ/mol"), when: (v) => v.hot === "desorb" } },
    out: { g: [U("×", 2), "carriage"], lo: [deg, "gateLo"], hi: [deg, "gateHi"], span: [(x) => (x ? deg(x) : L.p.win.closed), ""], purge: [dur, "purge"] }, keys: ["film", "bad"],
    more: (v) => ({ TK: `${Math.round(v.T + 273.15)} K`, k: num(M.NU * Math.exp((-v.Ea * 1000) / (M.R * (v.T + 273.15)))) }),
    eqs: [eq(`k = ν e<sup>−E/RT</sup>`)],
    plot: (v, m) => ({ x: [0, 500, 0], y: [-3, 4, 1], xt: [0, 100, 200, 300, 400, 500], yt: [-3, -1, 1, 3], series: [["b", line((x) => M.purgeAt(x), 0, 500)]], marks: [[33, 180, "b"], [v.T, m.purge, "m"]] }) },
  { id: "trench", fig: F.trenchFig, model: M.trench, start: { AR: 12, D: 100, t: 17.8, w: 100 },
    par: { AR: { s: "a", min: 1, max: 40, step: 0.5, f: U(": 1") }, D: { s: "D", min: 1, max: 1000, log: 1, f: U("") }, t: { s: "t", min: 1, max: 40, step: 0.1, f: U("nm") }, w: { s: "w", min: 50, max: 150, step: 1, f: U("nm") } },
    out: { need: [U(""), ""], coated: [pct, "ald"], floor: [U("nm"), "ald"], pvd: [U("nm", 2), "pvd"], open: [U("nm"), "tops"], depth: [U("nm"), "mid rightblock"] }, keys: ["film", "pvd"],
    more: (v) => ({ a: num(v.AR), view: num(M.floorView(v.AR), 2) }),
    eqs: ["", eq(`D = 1 + ${fr("19", "4")} · ${fr("a", "2")} + ${fr("3", "2")} · (${fr("a", "2")})<sup>2</sup>`)],
    plot: (v, m) => { const top = v.t <= 10 ? 10 : v.t <= 20 ? 20 : 40; const al = m.full ? [[0, m.inside], [1, m.inside]] : [[0, m.inside], [m.coated, m.inside], [m.coated, 0], [1, 0]]; return { x: [0, 1, 0], y: [0, top, 0], xt: [0, 0.25, 0.5, 0.75, 1], xf: pct, yt: [0, top / 2, top], series: [["f", al, "a"], ["p", line((x) => Math.min(v.w / 2, v.t * M.wallView(x * v.AR)), 0, 1), "b"]], marks: [] }; } },
  { id: "spatial", fig: F.spatialFig, model: M.spatial, start: { v: 2, L: 20, ts: 2, gpc: 0.9, nm: 10, gap: 50 },
    par: { v: { s: "v", min: 0.05, max: 10, log: 1, f: U("m/s") }, L: { s: "L", min: 16, max: 80, step: 1, f: U("mm") }, ts: { s: "t<sub>s</sub>", min: 0.1, max: 50, log: 1, f: U("ms") }, gpc: { s: "g₀", min: 0.5, max: 1.5, step: 0.05, f: U("Å") }, nm: { s: "", min: 2, max: 50, step: 1, f: U("nm") }, gap: { s: "", min: 20, max: 300, step: 5, f: U("µm") } },
    out: { cycle: [dur, "wafer"], dwell: [dur, "wafer"], eff: [U("Å", 2), ""], cycles: [U(""), ""], time: [dur, "clock"], gain: [U("×", 2), ""] }, keys: ["A", "B"],
    more: (v, m) => ({ batch: dur(m.batch) }),
    eqs: [eq(`t<sub>c</sub> = ${fr("L", "v")}`), eq(`g = g₀ (1 − e<sup>−3 (t<sub>c</sub>/4) / t<sub>s</sub></sup>)`)],
    plot: (v, m) => { const f = (x) => M.spatial({ ...v, v: x }).time; return { x: [Math.log10(0.05), 1, 1], y: [-2, 4, 1], xt: [-1, 0, 1], yt: [-2, 0, 2, 4], series: [["a", line(f, Math.log10(0.05), 1, 1), "a"], ["p", line(() => m.batch, Math.log10(0.05), 1, 1), "b"]], marks: [[v.v, m.time, "m"]] }; } },
];
export const ORDER = [1, 4, 5, 6, 2, 3, 7, 8];
const yes = (x) => (x ? L.yes : L.no);
PR.forEach((p) => (p.ch = 1));
PR.push(
  { id: "stack", ch: 4, fig: F.stackFig, model: M.stack, start: { t: 100, k: 12, ti: 0, V: 1 },
    par: { t: { s: "t", min: 20, max: 300, step: 5, f: U("Å") }, k: { s: "k", min: 4, max: 50, step: 0.5, f: U("") }, ti: { s: "t<sub>i</sub>", min: 0, max: 20, step: 1, f: U("Å") }, V: { s: "V", min: 0, max: 5, step: 0.1, f: U("V") } },
    out: { eot: [U("Å"), "equiv"], cap: [U("µF"), "charge"], gain: [U("×", 2), ""], Ek: [U("MV/cm", 2), "film"], Eox: [(x) => (x === null ? L.p.stack.none : U("MV/cm", 2)(x)), "silicon"] }, keys: ["film", "pvd"],
    more: (v, m) => ({ film: U("Å")(m.film), cap: U("µF/cm²")(m.cap) }),
    eqs: [eq(`EOT = t × ${fr("3.9", "k")} + t<sub>i</sub>`), eq(`E<sub>film</sub> = ${fr("V", "t + t<sub>i</sub> k / 3.9")} &nbsp;&nbsp; E<sub>interface</sub> = E<sub>film</sub> × ${fr("k", "3.9")}`)],
    plot: (v, m) => { const top = v.t <= 100 ? 120 : 320; return { x: [4, 50, 0], y: [0, top, 0], xt: [4, 10, 20, 30, 40, 50], yt: [0, top / 4, top / 2, (3 * top) / 4, top], series: [["f", line((x) => M.stack({ ...v, k: x }).eot, 4, 50)]], marks: [[v.k, m.eot, "m"]] }; } },
  { id: "mix", ch: 4, fig: F.mixFig, model: M.mix, start: { a: 5, b: 6, m: 1, r: 1.2, N: 330 },
    par: { a: { s: "n<sub>Sr</sub>", min: 1, max: 12, step: 1, f: U("") }, b: { s: "n<sub>Ti</sub>", min: 1, max: 12, step: 1, f: U("") }, m: { s: "m", min: 1, max: 20, step: 1, f: U("") }, r: { s: "r", min: 0.5, max: 2, step: 0.05, f: U("") }, N: { s: "N", min: 50, max: 1000, step: 10, f: U("") } },
    out: { cyc: [U(""), ""], ratio: [U(""), "balance"], off: [(x) => `${Math.abs(x) < 0.05 ? 0 : num(x, 2)}%`, "balance"], pair: [U("nm"), "film"], supers: [U(""), ""], nm: [U("nm"), ""] }, keys: ["A", "B"],
    eqs: [eq(`${fr("Sr", "Ti")} = r × ${fr("n<sub>Sr</sub>", "n<sub>Ti</sub>")}`), eq(`pair = m (n<sub>Sr</sub> + n<sub>Ti</sub>) g`)],
    plot: (v, m) => ({ x: [0, 2, 0], y: [0, 3, 0], xt: [0, 0.5, 1, 1.5, 2], yt: [0, 1, 2, 3], series: [["a", line((x) => v.r * x, 0, 2)]], marks: [[5 / 6, 1, "b"], ...(m.cyc <= 2 ? [[m.cyc, m.ratio, Math.abs(m.cyc - 5 / 6) < 0.01 && Math.abs(m.ratio - 1) < 0.02 ? "" : "m"]] : [])] }) },
  { id: "slow", ch: 5, fig: F.slowFig, model: M.slow, start: { p: 0.1, X: 7.2e7, o: 77, d: 200, g: 2.3, B: 1 },
    par: { p: { s: "p", min: 0.01, max: 10, log: 1, f: U("torr") }, X: { s: "X", min: 1e4, max: 1e10, log: 1, f: U("L") }, o: { s: "t<sub>o</sub>", min: 5, max: 300, step: 1, f: U("s") }, d: { s: "d", min: 20, max: 500, step: 10, f: U("Å") }, g: { s: "g", min: 0.5, max: 2.5, step: 0.05, f: U("Å") }, B: { s: "", min: 1, max: 150, step: 1, f: U("") } },
    out: { wait: [dur, "bar"], cycle: [dur, "bar"], share: [pct, "bar"], rate: [U("Å/min"), ""], n: [U(""), ""], total: [dur, ""], each: [dur, "boat"] }, keys: ["B", "film"],
    eqs: [eq(`wait = ${fr("X × 10<sup>−6</sup>", "p")}`), eq(`time = ${fr("d", "g")} × (wait + t<sub>o</sub>)`)],
    plot: (v, m) => ({ x: [-2, 1, 1], y: [-1, 4, 1], xt: [-2, -1, 0, 1], yt: [-1, 0, 1, 2, 3, 4], series: [["b", line((x) => M.slow({ ...v, p: x }).total / 3600, -2, 1, 1)]], marks: [[v.p, m.total / 3600, "m"]] }) },
  { id: "island", ch: 6, fig: F.islandFig, model: M.island, start: { Nd: 2e13, g: 0.34, N: 80, delay: 0 },
    par: { Nd: { s: "N<sub>d</sub>", min: 2e12, max: 1e14, log: 1, f: U("") }, g: { s: "g", min: 0.1, max: 1, step: 0.01, f: U("Å") }, N: { s: "N", min: 0, max: 300, step: 1, f: U("") }, delay: { s: "", min: 0, max: 100, step: 1, f: U("") } },
    out: { r: [U("nm"), "islands"], cover: [pct, "islands meter"], mean: [U("nm"), "islands"], wired: [yes, "wires"], close: [(x) => num(Math.round(x)), ""], closeNm: [U("nm", 2), ""] }, keys: ["metal", "lit"],
    eqs: [eq(`θ = 1 − e<sup>−π N<sub>d</sub> r²</sup>`), eq(`r = √( ${fr("4.6", "π N<sub>d</sub>")} )`)],
    plot: (v, m) => ({ x: [0, 300, 0], y: [0, 1, 0], xt: [0, 50, 100, 150, 200, 250, 300], yt: [0, 0.25, 0.5, 0.75, 1], yf: pct, series: [["m", line((x) => M.island({ ...v, N: x }).cover, 0, 300)]], marks: [[v.N, m.cover, "m"]] }) },
  { id: "swing", ch: 2, fig: F.swingFig, model: M.swing, start: { TL: 344, TH: 555, hold: 5, gas: "tri" },
    par: { TL: { s: "", min: 200, max: 550, step: 1, f: deg }, TH: { s: "", min: 350, max: 700, step: 1, f: deg }, hold: { s: "t", min: 1, max: 60, step: 1, f: U("s") }, gas: { opts: ["tri", "di"] } },
    out: { left: [pct, "hot"], ald: [U("Å", 2), "hot"], cvd: [U("Å", 2), "cold"], gpc: [U("Å", 2), "hot"], ml: [U("", 2), "hot"], time: [dur, ""] }, keys: ["B", "film"],
    more: (v, m) => ({ k: num(m.k), g0: U("Å")(M.SWING[v.gas].top), n: num(m.n), cycle: dur(m.cycle) }),
    eqs: [eq(`f = e<sup>−k t</sup>`), eq(`growth = g₀ (1 − f)`)],
    plot: (v, m) => ({ x: [350, 700, 0], y: [0, 3, 0], xt: [350, 400, 450, 500, 550, 600, 650, 700], yt: [0, 1, 2, 3], series: [["f", line((x) => M.swing({ ...v, TH: x }).gpc, 350, 700)]], marks: [[v.TH, m.gpc, "m"]] }) },
  { id: "gallium", ch: 3, fig: F.galliumFig, model: M.gallium, start: { gas: "TMGa", T: 485, F: 2, tp: 4 },
    par: { gas: { opts: ["TMGa", "TEGa", "amine"] }, T: { s: "", min: 400, max: 550, step: 1, f: deg }, F: { s: "F", min: 0.2, max: 5, step: 0.1, f: U("layers/s") }, tp: { s: "t", min: 0.5, max: 20, step: 0.5, f: U("s") } },
    out: { tau: [dur, ""], sent: [U(""), ""], ml: [U(""), "layers gauge"], A: [U("Å"), "layers gauge"], blocked: [pct, "layers"], extra: [U("", 2), "layers"] }, keys: ["film", "bad"],
    more: (v, m) => ({ rule: num(1 + v.tp / m.tau) }),
    eqs: [eq(`${fr("dx", "dt")} = −F x + ${fr("1 − x", "τ")}`), eq(`layers ≈ 1 + ${fr("t", "τ")}`)],
    plot: (v, m) => { const top = m.ml > 20 ? 100 : m.ml > 4 ? 20 : 5; return { x: [0, 20, 0], y: [0, top, 0], xt: [0, 5, 10, 15, 20], yt: [0, 1, 2, 3, 4, 5].map((q) => (q * top) / 5), series: [["a", line((x) => M.gallium({ ...v, tp: x }).ml, 0, 20).filter((q) => q[1] <= top)]], marks: [[v.tp, m.ml, "m"]] }; } },
  { id: "mld", ch: 7, fig: F.mldFig, model: M.mld, start: { q: 2, len: 5, N: 100, ends: "same" },
    par: { ends: { opts: ["same", "diff"] }, q: { s: "p", min: 0.2, max: 10, step: 0.1, f: U("%"), when: (v) => v.ends === "same" }, len: { s: "ℓ", min: 3, max: 15, step: 0.5, f: U("Å") }, N: { s: "n", min: 10, max: 200, step: 1, f: U("") } },
    out: { alive: [pct, "chains meter"], links: [U(""), "chains"], nm: [U("nm"), "film gauge"], ideal: [U("nm"), ""], last: [U("Å", 2), ""], kept: [pct, "film"] }, keys: ["B", "bad"],
    more: (v, m) => ({ pp: num(m.p) }),
    eqs: [eq(`alive = (1 − p)<sup>n</sup>`), eq(`thickness = ℓ × ${fr("1 − (1 − p)<sup>n</sup>", "p")}`)],
    plot: (v, m) => { const top = m.ideal * (200 / v.N) > 150 ? 300 : 120; return { x: [0, 200, 0], y: [0, top, 0], xt: [0, 50, 100, 150, 200], yt: [0, top / 3, (2 * top) / 3, top], series: [["p", line((x) => (x * v.len) / 10, 0, 200), "a"], ["f", line((x) => M.mld({ ...v, N: x }).nm, 0, 200)]], marks: [[v.N, m.nm, "m"]] }; } },
  { id: "optic", ch: 8, fig: F.opticFig, model: M.optic, start: { d1: 19.6, d2: 111.1, lam: 532, n1: 2.4, n2: 1.65 },
    par: { d1: { s: "d₁", min: 0, max: 60, step: 0.1, f: U("nm") }, d2: { s: "d₂", min: 0, max: 200, step: 0.1, f: (x) => `${x} nm` }, lam: { s: "λ", min: 400, max: 800, step: 1, f: U("nm") }, n1: { s: "n₁", min: 2, max: 2.7, step: 0.01, f: U("") }, n2: { s: "n₂", min: 1.5, max: 1.8, step: 0.01, f: U("") } },
    out: { R: [pct2, "beamR meter"], R0: [pct2, ""], T: [pct2, "beamT"], T0: [pct2, ""], cyc: [U(""), "coat2"] }, keys: ["film", "B"],
    more: (v, m) => ({ f1: num(m.f1), f2: num(m.f2) }),
    eqs: [eq(`waves in a layer = ${fr("n d", "λ")}`), eq(`R = | r |<sup>2</sup> &nbsp; from &nbsp; M = M<sub>oxide</sub> × M<sub>titania</sub>`)],
    plot: (v, m) => { const f = (x) => M.optic({ ...v, lam: x }).R, top = Math.max(...line(f, 400, 800).map((q) => q[1])) > 0.1 ? 0.4 : 0.1; return { x: [400, 800, 0], y: [0, top, 0], xt: [400, 500, 600, 700, 800], yt: [0, top / 4, top / 2, (3 * top) / 4, top], yf: pct, series: [["p", line(() => m.R0, 400, 800), "b"], ["f", line(f, 400, 800)]], marks: [[v.lam, m.R, "m"]] }; } },
);
export const ctx = (p, v, m) => { const c = {}; for (const [k, d] of Object.entries(p.par)) if (d.f) c[k] = d.f(v[k]); for (const [k, [f]] of Object.entries(p.out)) c[k] = f(m[k]); return Object.assign(c, p.more ? p.more(v, m) : {}); };
export const fill = (s, c) => s.replace(/\{(\w+)\}/g, (_, k) => `<b>${c[k]}</b>`);
export const figInner = (p, v, m, t = 0, hot = []) => {
  const an = p.fig.anim ? p.fig.anim(v, m, t) : {};
  return p.fig.draw(v, m).map(([id, s]) => `<g data-p="${id}"${hot.includes(id) ? ' class="chg"' : ""}>${an[id] ?? s}</g>`).join("");
};
export function plotSvg(p, v, m, w = 460) {
  const o = p.plot(v, m), s = L.p[p.id].plot, h = 250, l = 62, r = 14, t = 14, b = 46;
  const X = (x) => l + ((o.x[2] ? Math.log10(x) : x) - o.x[0]) / (o.x[1] - o.x[0]) * (w - l - r), Y = (y) => t + (1 - (Math.min(o.y[1], Math.max(o.y[0], o.y[2] ? Math.log10(y) : y)) - o.y[0]) / (o.y[1] - o.y[0])) * (h - t - b);
  const lab = (q, log, f) => (f ? f(q) : num(log ? 10 ** q : q));
  let g = o.yt.map((q) => { const y = Y(o.y[2] ? 10 ** q : q); return `<path class="gr" d="M${l} ${y.toFixed(1)}H${w - r}"/><text x="${l - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end">${lab(q, o.y[2], o.yf)}</text>`; }).join("");
  g += o.xt.map((q, i) => { const x = X(o.x[2] ? 10 ** q : q); return `<path class="tk" d="M${x.toFixed(1)} ${h - b}v5"/><text x="${x.toFixed(1)}" y="${h - b + 19}" text-anchor="${i === o.xt.length - 1 ? "end" : "middle"}"${i === o.xt.length - 1 ? ` dx="8"` : ""}>${lab(q, o.x[2], o.xf)}</text>`; }).join("");
  for (const [c, pts, key] of o.series) {
    g += `<path class="sr s-${c}" d="${pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("")}"/>`;
    if (key && s[key]) { const q = key === "a" && p.id === "trench" ? [0.03, pts[0][1]] : key === "b" && p.id === "trench" ? pts[14] : p.id === "mld" ? pts[45] : p.id === "optic" ? pts[62] : key === "a" ? pts[8] : pts[60]; g += `<text class="sl" x="${(X(q[0]) + 8).toFixed(1)}" y="${(Y(q[1]) + (p.id === "trench" && key === "a" ? 17 : -8)).toFixed(1)}">${s[key]}</text>`; }
  }
  for (const [x, y, key] of o.marks) { const a = X(x), c = Y(y), end = a > w * 0.62; g += `<circle class="mk ${key}" cx="${a.toFixed(1)}" cy="${c.toFixed(1)}" r="6"/>` + (s[key] ? `<text class="sl" x="${(a + (end ? -11 : 11)).toFixed(1)}" y="${(c + (c < 30 ? 18 : -9)).toFixed(1)}" text-anchor="${end ? "end" : "start"}">${s[key]}</text>` : ""); }
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${s.t}">${g}<text x="${(l + w - r) / 2}" y="${h - 6}" text-anchor="middle">${s.x}</text></svg>`;
}
export const toPos = (d, x) => (d.log ? (1000 * Math.log(x / d.min)) / Math.log(d.max / d.min) : x);
export const fromPos = (d, q) => (d.log ? (q <= 0 ? d.min : q >= 1000 ? d.max : +(d.min * Math.pow(d.max / d.min, q / 1000)).toPrecision(3)) : q);

const optLabel = (p, o) => (Array.isArray(o) ? o : [o, L.p[p.id].opt[o]]);
const quiz = (id, kind, q, opts, extra = "") => `<div class="quiz" data-quiz="${id}-${kind}"><p class="q">${q}</p><div class="opts">${opts.map((o, i) => `<button type="button" data-i="${i}">${o}</button>`).join("")}</div><p class="fb" role="status"></p>${extra}</div>`;
export function section(p, i) {
  const s = L.p[p.id], v = p.start, m = p.model(v), c = ctx(p, v, m);
  const ctl = Object.entries(p.par).map(([k, d]) => d.opts
    ? `<fieldset class="ctl seg"><legend>${s.par[k]}</legend><div>${d.opts.map((o) => { const [val, lab] = optLabel(p, o); return `<label><input type="radio" id="${p.id}-${k}-${val}" name="${p.id}-${k}" value="${val}"${v[k] === val ? " checked" : ""}><span>${lab}</span></label>`; }).join("")}</div></fieldset>`
    : `<div class="ctl" data-ctl="${k}"${d.when && !d.when(v) ? " hidden" : ""}><label for="${p.id}-${k}">${d.s ? `<i>${d.s}</i> ` : ""}${s.par[k]}</label><output for="${p.id}-${k}">${d.f(v[k])}</output><input type="range" id="${p.id}-${k}" min="${d.log ? 0 : d.min}" max="${d.log ? 1000 : d.max}" step="${d.log ? 1 : d.step}" value="${toPos(d, v[k])}" aria-valuetext="${d.f(v[k])}"></div>`).join("");
  const th = s.th.map((t, j) => `<p>${t}</p>${p.eqs[j] || ""}`).join("");
  return `<section class="band pr" id="${p.id}" data-pr="${p.id}"><header><h2>${s.title}</h2><p class="ref">${s.ref}</p></header>
<div class="two"><div><h3>${L.problem}</h3><p>${s.problem}</p></div><div><h3>${L.predict}</h3>${quiz(p.id, "p", s.q, s.o)}</div></div>
<div class="lab"><figure class="iso"><svg class="iso-svg fig" viewBox="0 0 ${F.W} ${p.fig.h || F.H}" role="img" aria-label="${s.alt}">${p.ch === 1 ? figInner(p, v, m) : ""}</svg><figcaption><span class="keys">${s.keys.map((t, j) => `<span><i class="sw sw-${p.keys[j]}"></i>${t}</span>`).join("")}</span>${s.note}</figcaption></figure>
<div class="side"><div class="ctls">${ctl}</div><p class="cause" role="status">${L.hintCause}</p>${s.mix ? `<p class="warn" hidden>${s.mix}</p>` : ""}
<table><thead><tr><th scope="col">${L.result}</th><th scope="col">${L.now}</th><th scope="col">${L.start}</th></tr></thead><tbody>${Object.entries(p.out).map(([k]) => `<tr data-o="${k}"><th scope="row">${s.out[k]}</th><td class="now">${c[k]}</td><td>${c[k]}</td></tr>`).join("")}</tbody></table>
<button type="button" class="reset">${L.reset}</button></div></div>
<div class="two"><div><h3>${s.thH}</h3>${th}<dl>${s.terms.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div>
<div><h3>${L.work}</h3><p class="small">${L.workNote}</p><ol class="steps">${s.steps.map((t) => `<li>${fill(t, c)}</li>`).join("")}</ol><p class="book">${s.book}</p></div></div>
<div class="two"><div><h3>${s.plot.t}</h3><p class="ylab">${s.plot.y}</p><div class="plot">${plotSvg(p, v, m)}</div></div>
<div><h3>${L.check}</h3>${quiz(p.id, "c", s.cq, s.co)}<h3>${L.limits}</h3><p>${s.lim}</p></div></div></section>`;
}
export function chapter(n, first = "", last = "") {
  const c = L.ch[n], list = PR.filter((p) => p.ch === n), next = ORDER[ORDER.indexOf(n) + 1];
  const head = n === 1 ? "" : `<header class="band chead"><h1>${c.name}</h1><p>${c.intro}</p></header>`;
  const links = list.length > 1 ? `<p class="band inch">${L.inChap}: ${list.map((p) => `<a href="#${p.id}">${L.p[p.id].nav || L.p[p.id].title}</a>`).join("")}</p>` : "";
  const end = n === 1 ? last : `<section class="band end"><h2>${L.takeaway}</h2>${c.take.map((t) => `<p class="tk1">${t}</p>`).join("")}</section>`;
  const err = c.err ? `<section class="band"><h3>${L.errH}</h3>${c.err.map((t) => `<p>${t}</p>`).join("")}</section>` : "";
  return `<div class="chap" id="ch${n}">${head}${first}${links}${list.map(section).join("\n")}${end}${err}${next ? `<p class="band go2"><a href="#ch${next}">${L.nextChap} ${L.ch[next].name}</a></p>` : ""}</div>`;
}
export const heroInner = (st) => F.cycleFig.draw(st).map(([, s]) => s).join("");
