import * as m from "./model.mjs";
import { FIGS, LAYERS, draw, pinSpots, figHtml } from "./figs.mjs";
import { STR } from "./strings.mjs";
/* Controls: range [low, high, step or "log"], start = the book's value. opts = a switch. */
export const CTL = {
  vac: { p: [1e-6, 100, "log", 1e-4], d0: [0.2, 0.6, 0.01, 0.4], T: [200, 600, 5, 295], L: [0.1, 1, 0.05, 0.5] },
  cvd: { T: [800, 1600, 10, 1500], src: { opts: ["SiCl2", "SiCl4"], start: "SiCl2" }, pS: [0.001, 1, "log", 1], pH: [0.01, 1, "log", 1], pC: [0.001, 1, "log", 1] },
  pit: { W: [50, 800, 10, 300], H: [200, 700, 10, 300], rate: [0.1, 1.5, 0.05, 1], t: [0, 900, 5, 300] },
  ox: { X: [0.05, 2, 0.01, 1], C: [800, 1200, 10, 1000], wet: { opts: [true, false], start: true } },
  aligner: { z: [0.5, 2000, "log", 1000], s: [0, 100, 1, 0], lam: { opts: [435, 410, 365], start: 365 } },
  step: { nac: [0, 0.9, 0.01, 0.06], nap: [0.1, 0.9, 0.01, 0.6], demag: [1, 10, 1, 5], lam: { opts: [365, 248, 193], start: 365 } },
};
export const RUN = { vac: m.vacuum, cvd: m.gibbs, pit: (v) => ({ ...m.etch(v), bond: m.BOND, wall: m.WALL }), ox: (v) => { const o = m.oxide(v); return { ...o, step: o.up }; }, aligner: m.shadow, step: m.projection };
const KIND = { hit: "pct", mfp: "m", n: "perm3", tc: "s", cover: "pct", gC: "kJ", gS: "kJ", dG0: "kJ", mix: "kJ", dG: "kJ", K: "", bond: "deg", wall: "deg", depth: "um", floor: "um", vStop: "um", tEnd: "min", up: "um", used: "um", step: "um", t: "h", b: "umS", period: "um", reach: "um", aspect: "to1", sigma: "", phi: "deg", psi: "deg", maskB: "umS", dof: "umS" };
const S = STR.en;
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).replace(/./g, (c) => SUP[c]);
function num(x) {
  if (x === 0) return "0";
  const a = Math.abs(x), sign = x < 0 ? "−" : "";
  if (a >= 1e5 || a < 1e-3) { let e = Math.floor(Math.log10(a)), k = Number((a / 10 ** e).toFixed(2)); if (k >= 10) { k = 1; e++; } return `${sign}${k === 1 ? "" : k + " × "}10${sup(e)}`; }
  const r = Number(a.toPrecision(a >= 100 ? 4 : 3));
  return sign + (a >= 1000 ? r.toLocaleString("en-US") : String(r));
}
const STEP = { m: [[1e3, "km"], [1, "m"], [0.01, "cm"], [1e-3, "mm"], [1e-6, "µm"], [1e-9, "nm"]], s: [[31557600, "years"], [86400, "days"], [3600, "h"], [60, "min"], [1, "s"], [1e-3, "ms"], [1e-6, "µs"], [1e-9, "ns"]] };
export function f(x, unit) {
  if (!unit) return num(x);
  if (x === 0) return `0 ${unit}`;
  const [k, u] = STEP[unit].find(([q]) => Math.abs(x) >= q * (unit === "s" ? 1 : 0.9995)) || STEP[unit].at(-1);
  return `${num(x / k)} ${u}`;
}
export function show(key, x) {
  switch (KIND[key]) {
    case "pct": return `${num(x * 100)} %`; case "m": return f(x, "m"); case "s": return f(x, "s"); case "h": return f(x * 3600, "s"); case "min": return f(x * 60, "s");
    case "perm3": return `${num(x)} per m³`; case "kJ": return `${num(Math.round(x * 10) / 10)} kJ/mol`; case "deg": return `${x === m.BOND || x === m.WALL ? x.toFixed(2) : num(x)}°`;
    case "um": case "umS": return Math.abs(x) < 1 && KIND[key] === "umS" ? `${num(x * 1000)} nm` : `${num(x)} µm`; case "to1": return `${num(x)} to 1`; default: return num(x);
  }
}
export const startOf = (id) => Object.fromEntries(Object.entries(CTL[id]).map(([k, c]) => [k, c.opts ? c.start : c[3]]));
export const moved = (a, b) => (Math.abs(a - b) <= 1.5e-3 * Math.max(Math.abs(a), Math.abs(b), 1e-300) ? 0 : a > b ? 1 : -1);
export const ctlText = (id, k, x) => { const c = S.lessons[id].c[k]; return c[3] ? c[3][CTL[id][k].opts.indexOf(x)] : `${num(x)}${c[2] ? " " + c[2] : ""}`; };
export const rowsHtml = (id, v, o, b) => Object.entries(S.lessons[id].parts).map(([k, [pin, name]]) => { const d = moved(o[k], b[k]); return `<tr><td class="q"><i class="pin in">${pin}</i>${name}</td><td class="v">${show(k, o[k])}</td><td class="v dim">${show(k, b[k])}</td><td class="c" data-d="${d}">${d > 0 ? "▲ " + S.up : d < 0 ? "▼ " + S.down : S.same}</td></tr>`; }).join("");
export const stepsHtml = (id, v, o) => S.lessons[id].s(v, o, f).map(([a, b, c]) => `<li><b>${a}</b><span>${b}</span><strong>${c}</strong></li>`).join("");
export const pinsHtml = (id, v, o) => pinSpots(FIGS[id], v, o).map(([x, y], i) => `<i class="pin" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${i + 1}</i>`).join("");
export { S, STR, FIGS, figHtml };

/* Graphs: x and y as [low, high, isLog], lines as functions of x, dot at the current state. */
const PLOT = {
  vac: (v, o) => ({ x: [1e-6, 100, 1], y: [1e-8, 1e5, 1], lines: [(p) => m.vacuum({ ...v, p }).mfp, (p) => m.vacuum({ ...v, p }).tc], dots: [[v.p, o.mfp], [v.p, o.tc]] }),
  cvd: (v, o) => { const g = (T) => m.gibbs({ ...v, T }), e = [800, 1600].flatMap((T) => [g(T).dG, g(T).dG0, 0]); return { x: [800, 1600, 0], y: [Math.floor((Math.min(...e) - 10) / 20) * 20, Math.ceil((Math.max(...e) + 10) / 20) * 20, 0], lines: [(T) => g(T).dG, (T) => g(T).dG0], dots: [[v.T, o.dG]], zero: 1 }; },
  pit: (v, o) => ({ x: [0, 900, 0], y: [0, 800, 0], lines: [(t) => m.etch({ ...v, t }).depth, (t) => Math.min(v.H, v.rate * t)], dots: [[v.t, o.depth]] }),
  ox: (v, o) => ({ x: [0.05, 2, 0], y: [1e-3, 1e5, 1], lines: [(X) => Math.max(1e-3, m.oxide({ ...v, X }).t), (X) => Math.max(1e-3, m.oxide({ ...v, X, wet: !v.wet }).t)], dots: [[v.X, Math.max(1e-3, o.t)]] }),
  aligner: (v, o) => ({ x: [0.5, 2000, 1], y: [0.3, 100, 1], lines: [(z) => m.shadow({ ...v, z }).b, (z) => m.shadow({ ...v, z, s: 0 }).b], dots: [[v.z, o.b]] }),
  step: (v, o) => ({ x: [0, 1.5, 0], y: [0, Math.max(2, Math.ceil(2.1 * v.nap / (v.lam / 1000))), 0], lines: [(s) => ((1 + Math.min(1, s)) * v.nap) / (v.lam / 1000), () => o.nuCoh], dots: [[Math.min(1.5, o.sigma), o.nu]] }),
};
function ticksOf([a, b, log], n) {
  if (log) { const lo = Math.ceil(Math.log10(a) - 1e-9), hi = Math.floor(Math.log10(b) + 1e-9), st = Math.max(1, Math.ceil((hi - lo) / n)); return Array.from({ length: Math.floor((hi - lo) / st) + 1 }, (_, i) => 10 ** (lo + i * st)); }
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find((q) => q * p >= raw) * p, out = [];
  for (let x = Math.ceil(a / st - 1e-9) * st; x <= b + 1e-9; x += st) out.push(Math.abs(x) < 1e-9 ? 0 : x);
  return out;
}
export function plotSvg(id, v, o, W) {
  const q = PLOT[id](v, o), H = 270, L = 58, R = 24, T = 12, B = 46, at = ([a, b, log], x) => (log ? Math.log(x / a) / Math.log(b / a) : (x - a) / (b - a));
  const X = (x) => L + (W - L - R) * at(q.x, x), Y = (y) => H - B - (H - T - B) * at(q.y, y), tx = ticksOf(q.x, W < 420 ? 4 : 7), ty = ticksOf(q.y, 5), clip = `cl-${id}`;
  const line = (g, c) => { let d = ""; for (let i = 0; i <= 160; i++) { const t = i / 160, x = q.x[2] ? q.x[0] * (q.x[1] / q.x[0]) ** t : q.x[0] + (q.x[1] - q.x[0]) * t; d += `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(g(x)).toFixed(1)}`; } return `<path class="${c}" d="${d}"/>`; };
  const [xn, yn] = S.lessons[id].plot;
  return `<clipPath id="${clip}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath>${ty.map((y) => `<path class="grid" d="M${L} ${Y(y).toFixed(1)}H${W - R}"/><text x="${L - 7}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end">${num(y)}</text>`).join("")}${tx.map((x) => `<text x="${X(x).toFixed(1)}" y="${H - B + 19}" text-anchor="middle">${num(x)}</text>`).join("")}<path class="axis" d="M${L} ${H - B}H${W - R}"/>${q.zero ? `<path class="axis" d="M${L} ${Y(0).toFixed(1)}H${W - R}"/>` : ""}<g clip-path="url(#${clip})">${line(q.lines[1], "l2")}${line(q.lines[0], "l1")}</g>${q.dots.map(([x, y]) => `<circle class="dot" cx="${X(x).toFixed(1)}" cy="${Y(Math.min(q.y[1], Math.max(q.y[0], y))).toFixed(1)}" r="5.5"/>`).join("")}<text class="ax" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${xn}</text>`;
}

/* Browser */
export function boot() {
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), saved = {};
  const theme = () => { const t = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); document.querySelectorAll(".iso").forEach((e) => (e.dataset.theme = e.classList.contains("sun") ? "light" : t)); };
  theme(); new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", theme);
  const units = {};
  for (const el of document.querySelectorAll(".lesson")) {
    const id = el.id, C = CTL[id], T = S.lessons[id], book = startOf(id), bookOut = RUN[id](book), $ = (s) => el.querySelector(s);
    const layers = Object.fromEntries([...el.querySelectorAll("[data-l]")].map((g) => [g.dataset.l, g])), pinBox = $(".pins"), plot = $(".plot");
    let v = { ...book }, seen = { ...book }, from = null, anim = 0, base = null, baseKey = "";
    const pos = (k, x) => (C[k][2] === "log" ? (1000 * Math.log(x / C[k][0])) / Math.log(C[k][1] / C[k][0]) : x);
    const val = (k, r) => (C[k][2] === "log" ? Number((C[k][0] * (C[k][1] / C[k][0]) ** (r / 1000)).toPrecision(2)) : Number(r));
    const paint = (s) => { const o = RUN[id](s); for (const n of LAYERS) if (n[0] === "d" && layers[n]) layers[n].innerHTML = draw(FIGS[id], n, s, o); pinBox.innerHTML = pinsHtml(id, s, o); };
    const chart = () => { const w = Math.round(plot.clientWidth); if (w > 50) { plot.setAttribute("viewBox", `0 0 ${w} 270`); plot.innerHTML = plotSvg(id, v, RUN[id](v), w); } };
    const words = () => { const o = RUN[id](v); $("tbody").innerHTML = rowsHtml(id, v, o, bookOut); $(".steps").innerHTML = stepsHtml(id, v, o); for (const k of Object.keys(C)) { const out = $(`[data-out="${k}"]`); if (out) out.textContent = ctlText(id, k, v[k]); } const at = Object.keys(C).every((k) => v[k] === book[k]); $(".reset").disabled = at; $(".reset").textContent = at ? S.atBook : S.reset; chart(); };
    const go = () => { words(); if (calm.matches) { seen = { ...v }; return paint(seen); } from = { ...seen }; const t0 = performance.now(); cancelAnimationFrame(anim);
      const tick = (now) => { const u = Math.min(1, Math.max(0, (now - t0) / 260)), e = 1 - (1 - u) ** 3; for (const k of Object.keys(C)) seen[k] = C[k].opts && typeof v[k] !== "number" ? v[k] : u === 1 ? v[k] : C[k][2] === "log" ? from[k] * (v[k] / from[k]) ** e : from[k] + (v[k] - from[k]) * e; paint(seen); if (u < 1) anim = requestAnimationFrame(tick); }; anim = requestAnimationFrame(tick); };
    const tell = (k, done) => {
      if (baseKey !== k || !base) { base = { ...before }; baseKey = k; }
      const a = RUN[id](base), b = RUN[id](v), names = T.parts, up = [], down = [], same = [];
      for (const q of Object.keys(names)) (moved(b[q], a[q]) > 0 ? up : moved(b[q], a[q]) < 0 ? down : same).push(names[q][1]);
      const lead = `${T.c[k][1]} ${C[k].opts ? S.switched : moved(v[k], base[k]) >= 0 ? S.went.up : S.went.down}`;
      const text = moved(+v[k], +base[k]) === 0 && !C[k].opts ? S.start : `<b>${lead}.</b> ${up.map((n) => `<span>▲ ${n}</span>`).join("")}${down.map((n) => `<span>▼ ${n}</span>`).join("")}${up.length + down.length ? "" : `<span>${S.nothing}</span>`}${same.length ? `<span class="dim">${S.stays}: ${same.join("; ")}</span>` : ""}`;
      $(".say").innerHTML = text; if (done) $(".live").textContent = $(".say").textContent;
    };
    let before = { ...v };
    const set = (k, x, done) => { before = { ...v }; v = { ...v, [k]: x }; tell(k, done); go(); };
    for (const inp of el.querySelectorAll("[data-k]")) {
      const k = inp.dataset.k;
      if (inp.type === "range") { const fresh = () => { base = null; }; inp.addEventListener("pointerdown", fresh); inp.addEventListener("input", () => { set(k, val(k, inp.value)); inp.setAttribute("aria-valuetext", ctlText(id, k, v[k])); }); inp.addEventListener("change", () => { if (base) $(".live").textContent = $(".say").textContent; }); }
      else inp.addEventListener("change", () => { base = null; set(k, C[k].opts[+inp.value], true); });
    }
    const sync = () => { for (const inp of el.querySelectorAll("[data-k]")) { const k = inp.dataset.k; if (inp.type === "range") { inp.value = pos(k, v[k]); inp.setAttribute("aria-valuetext", ctlText(id, k, v[k])); } else inp.checked = C[k].opts[+inp.value] === v[k]; } };
    $(".reset").addEventListener("click", () => { v = { ...book }; base = null; $(".say").textContent = S.start; sync(); go(); });
    const picks = {};
    const answer = (box, i) => { const w = box.dataset.w, right = +box.dataset.a; picks[w] = i; box.querySelectorAll("button").forEach((b, j) => { b.setAttribute("aria-pressed", j === i); b.dataset.r = j === right ? "y" : j === i ? "n" : ""; }); const out = box.querySelector(".fb"); out.hidden = false; out.innerHTML = `<b>${i === right ? S.right : S.wrong}</b> ${w === "guess" ? T.why : T.cw}`; };
    el.querySelectorAll(".pick").forEach((box) => box.querySelectorAll("button").forEach((b, i) => b.addEventListener("click", () => answer(box, i))));
    new ResizeObserver(chart).observe(plot);
    sync(); words();
    units[id] = { get: () => ({ v, picks }), put: (d) => { if (d.v) for (const k of Object.keys(C)) if (k in d.v && (C[k].opts ? C[k].opts.includes(d.v[k]) : d.v[k] >= C[k][0] && d.v[k] <= C[k][1])) v[k] = d.v[k]; seen = { ...v }; sync(); words(); paint(v); for (const w of ["guess", "check"]) if (d.picks && w in d.picks) answer(el.querySelector(`[data-w="${w}"]`), d.picks[w]); } };
  }
  const hot = self.claude?.hot; hot?.snapshot?.(() => Object.fromEntries(Object.entries(units).map(([k, u]) => [k, u.get()])));
  hot?.ready?.((d) => { for (const k of Object.keys(units)) if (d?.[k]) units[k].put(d[k]); });
}
