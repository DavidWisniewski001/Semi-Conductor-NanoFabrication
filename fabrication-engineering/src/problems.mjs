// What each problem lets the learner change, what it reports and what it plots. No words (text.en.mjs) and no figures (figs.mjs).
import * as m from "./model.mjs";
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const sci = (v, d = 1) => { let [a, e] = v.toExponential(d).split("e"); return `${a} × 10${[...String(+e)].map((c) => SUP[c]).join("")}`; };
export const sig = (v, d = 3) => {
  if (v === 0) return "0";
  if (v >= 1e6 || v < 1e-3) return sci(v, d - 1);
  const dec = Math.max(0, d - 1 - Math.floor(Math.log10(v)));
  return (+v.toFixed(dec)).toLocaleString("en-US", { maximumFractionDigits: dec, minimumFractionDigits: Math.min(dec, 1) && v < 100 ? Math.min(dec, 2) : 0 });
};
const pts = (f, a, b, n = 120) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });
const lin = (id, min, max, step, book, show) => ({ id, min, max, step, book, show });
const pow = (id, min, max, book) => ({ id, min, max, step: 0.05, book, show: (v) => sci(10 ** v) }); // slider holds log10
const pick = (id, options, book) => ({ id, options, book });
const u = (unit, d) => (v) => `${d === undefined ? v : v.toFixed(d)}${unit}`;

// track: the numbers followed in the cause-and-effect line. Keys match T.problems[id].results.
export const problems = [
  { id: "boule", controls: [pick("dopant", ["B", "P", "As", "Sb"], "B"), lin("C0", 0.1, 10, 0.1, 1, u(" ppm", 1)), lin("X", 0, 0.95, 0.01, 0, u("", 2)), lin("film", 0, 3, 0.1, 0, u("", 1))],
    model: m.boule,
    track: (r) => ({ top: r.top, here: r.here, melt: r.melt, xMelt: r.xMelt }),
    view: (s, r) => ({ k: r.k, ke: sig(r.ke), C0: s.C0.toFixed(1), X: s.X.toFixed(2), film: s.film.toFixed(1), top: `${sig(r.top)} ppm`, here: `${sig(r.here)} ppm`, hereCm3: `${sig(r.hereCm3)} cm⁻³`, melt: `${sig(r.melt)} ppm`, xMelt: sig(r.xMelt), ratio: sig(r.ratio), pow: (r.ke - 1).toFixed(3).replace("-", "−") }),
    plot: (s, r) => ({ log: true, x: [0, 0.95], series: [["solid", pts(r.at, 0, 0.95)], ["melt", pts((x) => r.at(x) / r.ke, 0, 0.95)]], mark: [s.X, r.here] }) },

  { id: "drive", controls: [lin("T1", 950, 1150, 10, 1100, u(" °C")), lin("t1", 1, 60, 1, 5, u(" min")), lin("T2", 1000, 1200, 10, 1200, u(" °C")), lin("t2", 0.5, 24, 0.5, 6, u(" h", 1)), pow("CB", 14, 18, 15)],
    model: (s) => m.drive({ ...s, Cs: 2e21, CB: 10 ** s.CB }),
    track: (r) => ({ Q: r.Q, surf: r.surf, xj: r.xjUm ?? 0 }),
    view: (s, r, W) => ({ ...s, CB: `${sci(10 ** s.CB)} cm⁻³`, D1: sci(r.D1), D2: sci(r.D2), L1: `${sig(r.L1um)} µm`, L2: `${sig(r.L2um)} µm`, Q: `${sci(r.Q)} cm⁻²`, surf: `${sci(r.surf)} cm⁻³`, xj: r.xjUm === null ? W.noJunction : `${sig(r.xjUm)} µm`, ok: r.ok }),
    plot: (s, r) => { const w = r.xjUm ? r.xjUm * 1.25 : r.L2um * 5; return { log: true, floor: 10 ** s.CB / 10, x: [0, w], series: [["dopant", pts(r.at, 0, w)], ["background", [[0, 10 ** s.CB], [w, 10 ** s.CB]]]], mark: r.xjUm && [r.xjUm, 10 ** s.CB] }; } },

  { id: "oxide", controls: [lin("T", 920, 1200, 10, 920, u(" °C")), lin("t", 0, 480, 10, 120, u(" min")), lin("t0", 0, 1, 0.01, 0.1, u(" µm", 2))],
    model: m.oxide,
    track: (r) => ({ tox: r.tox, grown: r.grown, rate: r.rate, tau: r.tau }),
    view: (s, r) => ({ T: s.T, t: s.t, th: sig(s.t / 60), t0: s.t0.toFixed(2), A: sig(r.A), B: sig(r.B), tau: `${sig(r.tau)} h`, tox: `${sig(r.tox)} µm`, grown: `${sig(r.grown)} µm`, rate: `${sig(r.rate * 1000)} nm/h`, wrong: `${sig(r.wrongSum)} µm`, total: sig(s.t / 60 + r.tau) }),
    plot: (s, r) => ({ x: [0, 480], series: [["oxide", pts(r.at, 0, 480)]], mark: [s.t, r.tox] }) },

  { id: "implant", controls: [pick("ion", ["B", "P", "As"], "P"), lin("E", 25, 200, 5, 150, u(" keV")), pow("dose", 11, 16, 15), pow("CB", 14, 18, 16)],
    model: (s) => m.implant({ ...s, dose: 10 ** s.dose, CB: 10 ** s.CB }),
    track: (r) => ({ Rp: r.Rp, dRp: r.dRp, peak: r.peak, deep: r.deep ?? 0 }),
    view: (s, r, W) => ({ E: s.E, dose: sci(10 ** s.dose), CB: sci(10 ** s.CB), Rp: `${sig(r.Rp / 10)} nm`, dRp: `${sig(r.dRp / 10)} nm`, peak: `${sci(r.peak)} cm⁻³`, deep: r.deep === null ? W.noJunction : `${sig(r.deep / 10)} nm`, shallow: r.deep === null ? W.noJunction : r.shallow === null ? W.reachesSurface : `${sig(r.shallow / 10)} nm`, two: r.shallow !== null, any: r.deep !== null }),
    plot: (s, r) => { const w = (r.Rp + 6 * r.dRp) / 10; return { log: true, floor: 10 ** s.CB / 10, x: [0, w], series: [["dopant", pts((x) => r.at(x * 10), 0, w)], ["background", [[0, 10 ** s.CB], [w, 10 ** s.CB]]]], mark: r.deep && [r.deep / 10, 10 ** s.CB] }; } },

  { id: "anneal", controls: [lin("T", 850, 1100, 10, 1000, u(" °C")), pow("t", 0, 2.5, 1), pow("dose", 13, 16, 15), pow("CB", 15, 18, 17)].map((c) => (c.id === "t" ? { ...c, show: (v) => `${sig(10 ** v, 2)} s` } : c)),
    model: (s) => m.anneal({ T: s.T, t: 10 ** s.t, dose: 10 ** s.dose, CB: 10 ** s.CB }),
    track: (r) => ({ xj: r.xjNm ?? 0, surf: r.surf, L: r.Lnm }),
    view: (s, r, W) => ({ T: s.T, t: sig(10 ** s.t, 2), dose: sci(10 ** s.dose), CB: sci(10 ** s.CB), D: sci(r.D), L: `${sig(r.Lnm)} nm`, surf: `${sci(r.surf)} cm⁻³`, xj: r.xjNm === null ? W.noJunction : `${sig(r.xjNm)} nm`, crowded: r.crowded }),
    plot: (s, r) => { const w = r.xjNm ? r.xjNm * 1.25 : r.Lnm * 5; return { log: true, floor: 10 ** s.CB / 10, x: [0, w], series: [["dopant", pts(r.at, 0, w)], ["background", [[0, 10 ** s.CB], [w, 10 ** s.CB]]]], mark: r.xjNm && [r.xjNm, 10 ** s.CB] }; } },

  { id: "rtp", controls: [lin("T", 400, 1200, 10, 950, u(" °C")), lin("eps", 0.3, 1, 0.05, 0.7, u("", 2)), lin("ramp", 0, 300, 10, 100, u(" °C/s")), lin("D", 100, 300, 50, 200, u(" mm")), pick("faces", [1, 2], 1)],
    model: (s) => m.rtp({ ...s, h: 700 }),
    track: (r) => ({ hold: r.hold, extra: r.extra, total: r.total, cool: r.cool }),
    view: (s, r) => ({ T: s.T, K: Math.round(s.T + 273), eps: s.eps.toFixed(2), ramp: s.ramp, D: s.D, faces: s.faces, area: sig(r.area), loss: sig(r.lossPer), cap: sig(r.heatCap), hold: `${sig(r.hold / 1000)} kW`, extra: `${sig(r.extra / 1000)} kW`, total: `${sig(r.total / 1000)} kW`, cool: `${sig(r.cool)} °C/s` }),
    plot: (s, r) => { const f = (T) => m.rtp({ ...s, T, h: 700 }); return { x: [400, 1200], series: [["hold", pts((T) => f(T).hold / 1000, 400, 1200)], ["total", pts((T) => f(T).total / 1000, 400, 1200)]], mark: [s.T, r.total / 1000] }; } },

  { id: "etch", controls: [lin("n", 1, 6, 1, 2, u("")), lin("R0", 100, 800, 10, 400, u(" Å/min")), lin("kA", 0, 1, 0.01, 0.33, u("", 2)), lin("film", 1000, 10000, 500, 5000, u(" Å"))],
    model: (s) => m.etch({ ...s, kA: s.kA === 0.33 ? 1 / 3 : s.kA }),
    track: (r) => ({ rate: r.rate, clear: r.clear, left: r.left, removed: r.removed }),
    view: (s, r) => ({ n: s.n, R0: s.R0, kA: s.kA.toFixed(2), film: s.film.toLocaleString("en-US"), denom: (s.R0 / r.rate).toFixed(2), rate: `${sig(r.rate)} Å/min`, clear: `${sig(r.clear)} min`, planned: `${sig(r.planned)} min`, left: `${sig(r.left)} Å`, removed: `${sig(r.removed)} Å/min`, stuck: r.left > 1 }),
    plot: (s, r) => ({ x: [1, 6], y0: true, series: [["rate", pts(r.at, 1, 6, 50)]], mark: [s.n, r.rate] }) },

  { id: "evap", controls: [lin("T", 1000, 1300, 10, 1100, u(" °C")), lin("r", 20, 80, 5, 40, u(" cm")), lin("d", 1, 10, 0.5, 5, u(" cm", 1)), pow("pw", -9, -5, -6)],
    model: (s) => m.evap({ ...s, pw: 10 ** s.pw }),
    track: (r) => ({ rate: r.rateA, al: r.al, water: r.water, ratio: r.ratio }),
    view: (s, r) => ({ T: s.T, r: s.r, d: s.d.toFixed(1), pw: sci(10 ** s.pw), P: `${sci(r.P)} torr`, leave: sci(r.leave), geo: sci((Math.PI * (s.d / 2) ** 2) / (4 * Math.PI * s.r ** 2)), al: sci(r.al), water: sci(r.water), rate: `${sig(r.rateA)} Å/min`, ratio: sig(r.ratio), dirty: r.ratio < 100 }),
    plot: (s, r) => ({ log: true, x: [1000, 1300], series: [["al", pts((T) => m.evap({ ...s, T, pw: 10 ** s.pw }).al, 1000, 1300)], ["water", [[1000, r.water], [1300, r.water]]]], mark: [s.T, r.al] }) },

  { id: "cvd", controls: [lin("T", 550, 950, 10, 700, u(" °C")), lin("Ea", 0.5, 3, 0.1, 2, u(" eV", 1)), pow("supply", 3, 7, 7)].map((c) => (c.id === "supply" ? { ...c, show: (v) => `${sci(10 ** v)} Å/min` } : c)),
    model: (s) => m.cvd({ ...s, supply: 10 ** s.supply }),
    track: (r) => ({ rate: r.rate, react: r.react, sens: r.sens }),
    view: (s, r) => ({ T: s.T, K: Math.round(s.T + 273), Ea: s.Ea.toFixed(1), supply: sci(10 ** s.supply), react: `${sig(r.react)} Å/min`, rate: `${sig(r.rate)} Å/min`, sens: `${sig(r.sens)}%`, limit: r.limit }),
    plot: (s, r) => ({ log: true, x: [550, 950], series: [["rate", pts(r.at, 550, 950)], ["react", pts(r.reactAt, 550, 950)]], mark: [s.T, r.rate] }) },
];

export const start = (p) => Object.fromEntries(p.controls.map((c) => [c.id, c.book]));
export function read(p, T, s) { // everything the page prints for one state
  const t = T.problems[p.id], r = p.model(s), v = p.view(s, r, T.words);
  return { r, results: Object.entries(t.results).map(([k, label]) => ({ k, label, value: String(v[k]) })), steps: t.steps(v), note: t.note(v) };
}
