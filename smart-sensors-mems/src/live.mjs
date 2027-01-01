// What happens in the browser: controls, results, cause and effect line, plots, quizzes.
import { MODEL, ETCH, HALL } from "./model.mjs";
import { SPEC } from "./spec.mjs";
import { L, f, fu, pos, val } from "./lesson.mjs";
import { drawFig, FIGS, W as FW, H as FH } from "./figs.mjs";
const low = (t) => /^Hall/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
const near = (a, b) => a === b || (a !== null && b !== null && Math.abs(a - b) <= 1e-3 * Math.max(Math.abs(a), Math.abs(b)));
const tick = (a, b, log) => { if (log) { const t = []; for (let e = Math.ceil(Math.log10(a) - 1e-9); e <= Math.log10(b) + 1e-9; e++) t.push(10 ** e); const k = Math.ceil(t.length / 6); return t.filter((_, i) => i % k === 0); }
  const raw = (b - a) / 4, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map((q) => q * m).find((q) => q >= raw), t = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-9; v += s) t.push(Math.abs(v) < s * 1e-9 ? 0 : +v.toPrecision(12)); return t; };
function plot(id, s, o, box) {
  const S = SPEC[id], P = S.plot, p = L.p[id], fn = MODEL[id], W = Math.max(280, Math.min(720, box.clientWidth || 600)), H = 250, l = 58, rt = 12, t = 14, b = 44;
  const X = P.x, lg = Math.log, xs = Array.from({ length: 121 }, (_, i) => X.log ? X.min * (X.max / X.min) ** (i / 120) : X.min + (i / 120) * (X.max - X.min));
  const data = P.series.map((q) => xs.map((x) => { const y = q.y(x, s, fn); return y === null || !Number.isFinite(y) ? null : y; }));
  const here = X.k === "f" ? P.at : s[X.k], dots = P.marks ? P.marks(s, o) : P.series.map((q) => ({ k: q.k, x: here, y: q.y(here, s, fn) })).filter((d) => d.y !== null);
  const all = [...data.flat().filter((y) => y !== null), ...dots.map((d) => d.y)];
  let y0 = P.y.min ?? Math.min(...all), y1 = P.y.max ?? Math.max(...all); if (P.y.zero) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); if (y1 - y0 < 1) y1 = y0 + 1; }
  if (P.y.cap) y1 = Math.min(y1, P.y.cap); if (P.y.log) { y0 = 10 ** Math.floor(Math.log10(y0)); y1 = 10 ** Math.ceil(Math.log10(y1) + 1e-9); } else if (!P.y.max) y1 += (y1 - y0) * .06;
  const sx = (x) => l + (W - l - rt) * (X.log ? lg(x / X.min) / lg(X.max / X.min) : (x - X.min) / (X.max - X.min));
  const sy = (y) => H - b - (H - b - t) * (P.y.log ? lg(y / y0) / lg(y1 / y0) : (y - y0) / (y1 - y0));
  const path = (d) => { let r = "", on = 0; d.forEach((y, i) => { if (y === null || y > y1 * 1.0001 || y < y0 - 1e-9) { on = 0; return; } r += `${on ? "L" : "M"}${sx(xs[i]).toFixed(1)} ${sy(y).toFixed(1)}`; on = 1; }); return r; };
  let g = P.band ? `<rect class="band" x="${l}" width="${W - l - rt}" y="${sy(P.band[1])}" height="${sy(P.band[0]) - sy(P.band[1])}"/>` : "";
  for (const v of tick(y0, y1, P.y.log)) g += `<path class="grid" d="M${l} ${sy(v)}H${W - rt}"/><text x="${l - 8}" y="${sy(v) + 4}" text-anchor="end">${f(v)}</text>`;
  const xt = tick(X.min, X.max, X.log); for (const v of xt) g += `<text x="${sx(v)}" y="${H - b + 18}" text-anchor="${sx(v) > W - rt - 20 ? "end" : "middle"}">${f(v)}</text>`;
  g += `<path class="axis" d="M${l} ${H - b}H${W - rt}"/><text x="${(l + W - rt) / 2}" y="${H - 6}" text-anchor="middle">${p.names[X.k] || L.fl}, ${X.unit}</text>`;
  data.forEach((d, i) => g += `<path class="ln s${i + 1}${P.series[i].dash ? " dash" : ""}" d="${path(d)}"/>`);
  for (const d of dots) if (d.y <= y1 && d.y >= y0 - 1e-9) g += `<circle class="dot s${P.marks ? 1 : P.series.findIndex((q) => q.k === d.k) + 1}" cx="${sx(d.x)}" cy="${sy(d.y)}" r="5.5"/>${P.marks ? `<text class="lab" x="${Math.min(sx(d.x) + 9, W - 130)}" y="${sy(d.y) - 7}">${p.names[d.k]}</text>` : ""}`;
  g += `<path class="cross" d="" />`;
  const key = P.series.length > 1 ? `<ul class="key">${P.series.map((q, i) => `<li><svg width="22" height="8" aria-hidden="true"><path class="ln s${i + 1}${q.dash ? " dash" : ""}" d="M0 4H22"/></svg>${p.names[q.k]}</li>`).join("")}</ul>` : "";
  box.innerHTML = `${key}<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${L.plotAlt(p.plotT, p.names[X.k] || L.fl)}">${g}</svg>`;
  const el = box.querySelector(":scope > svg"), tip = box.parentNode.querySelector(".tip"), cr = el.querySelector(".cross");
  el.onpointermove = (e) => { const r = el.getBoundingClientRect(), q = Math.min(1, Math.max(0, ((e.clientX - r.left) * W / r.width - l) / (W - l - rt))), i = Math.round(q * 120); cr.setAttribute("d", `M${sx(xs[i])} ${t}V${H - b}`);
    tip.innerHTML = `<b>${fu(xs[i], X.unit)}</b>` + P.series.map((z, j) => `<br>${p.names[z.k]}: ${fu(data[j][i], P.y.unit)}`).join(""); tip.hidden = false; const left = sx(xs[i]) * r.width / W; tip.style.left = `${left > r.width / 2 ? Math.max(0, left - tip.offsetWidth - 10) : left + 10}px`; };
  el.onpointerleave = () => { tip.hidden = true; cr.setAttribute("d", ""); };
}
for (const [id, S] of Object.entries(SPEC)) {
  const root = document.getElementById(id), $ = (q) => root.querySelector(q), p = L.p[id], base = MODEL[id](S.book);
  let s = { ...S.book }, o = base; const names = p.names, C = Object.fromEntries(S.controls.map((c) => [c.k, c]));
  const show = (was) => {
    for (const c of S.controls) if (c.options) root.querySelectorAll(`[data-k="${c.k}"]`).forEach((e) => { if (e.type === "radio") e.checked = e.value === s[c.k]; });
      else { const e = $(`#${id}-${c.k}`), v = fu(s[c.k], c.unit); e.value = pos(c, s[c.k]); e.setAttribute("aria-valuetext", v); $(`#${id}-${c.k}-v`).textContent = v; }
    for (const r of S.outs) { const tr = $(`tr[data-k="${r.k}"]`), a = o[r.k], b = base[r.k], u = (v) => fu(v, r.unit);
      tr.querySelector(".now").textContent = u(a); tr.querySelector(".base").textContent = u(b); const eq = near(a, b), way = eq ? "" : a === null ? "" : a > (b ?? -Infinity) ? "up" : "down";
      const c = tr.querySelector(".chg"); c.className = `chg ${way}`; c.textContent = eq ? L.same : a === null ? L.none : `${way === "up" ? "▲" : "▼"} ${L[way]}`; }
    if (was) { const ch = Object.keys(s).filter((k) => s[k] !== was.s[k]);
      if (ch.length) { const up = [], down = [], same = []; for (const r of S.outs) { const a = o[r.k], b = was.o[r.k]; if (near(a, b)) same.push(low(names[r.k])); else if (a === null) down.push(`${low(names[r.k])} (${L.none})`); else (a > (b ?? -Infinity) ? up : down).push(low(names[r.k])); }
        const k = ch[0], cause = ch.length > 1 ? L.causeMany : C[k].options ? L.causeSet(names[k], p.opts[s[k]]) : (s[k] > was.s[k] ? L.causeUp : L.causeDown)(names[k]);
        $(".effect").textContent = Object.keys(s).every((q) => s[q] === S.book[q]) ? L.backStart : L.effect(cause, up, down, same); } }
    const n = p.note(s, o), ne = $(".note"); ne.hidden = !n; if (ne.textContent !== n) ne.textContent = n;
    $(".steps").innerHTML = p.steps(s, o, f, ETCH[s.etchant] || HALL[s.mat]).map((x) => `<li>${x}</li>`).join("");
    ease();
    plot(id, s, o, $(".svg"));
  };
  let from = { s, o };
  // Main figure: the machine glides from the settings it shows to the settings asked for. Labels always show the real values.
  const fg = FIGS[id], svg = $(".main svg"), layers = [...svg.children], still = matchMedia("(prefers-reduced-motion: reduce)"), was = ["", "", ""];
  let shown = { ...s }, frame = 0, last = 0, t = still.matches ? .25 : 0, seen = false;
  const paint = () => { const L3 = drawFig(id, shown, MODEL[id](shown), t); L3.forEach((x, i) => { if (x !== was[i]) layers[i].innerHTML = was[i] = x; }); labels(); };
  const labels = () => { const w = svg.clientWidth || 700, u = FW / w, fs = 14 * u, band = fs * 3.1; svg.setAttribute("viewBox", `0 ${-band} ${FW} ${FH + 2 * band}`);
    layers[3].innerHTML = fg.labels.map(([c, k]) => { const r = S.outs.find((q) => q.k === k), v = r ? o[k] : s[k], b = r ? base[k] : S.book[k], ctl = C[k], tx = ctl?.options ? p.opts[v] : fu(v, (r || ctl).unit);
      const arrow = typeof v !== "number" || near(v, b) ? "" : v > b ? " ▲" : " ▼", R = c[1] === "r", x = R ? FW - 2 : 2, up = c[0] === "t", y = up ? -band + fs * 1.05 : FH + band - fs * 1.75, [px, py] = fg.B.at(fg.on[k]), wy = up ? y + fs * 1.65 : y - fs * 1.05, wx = R ? FW - 40 : 40;
      return `<path class="wire" d="M${wx} ${wy}L${px.toFixed(1)} ${py.toFixed(1)}"/><circle class="end" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(2.6 * u).toFixed(1)}"/><text x="${x}" y="${y}" font-size="${fs}" text-anchor="${R ? "end" : "start"}">${names[k]}<tspan x="${x}" dy="1.25em" class="val">${tx}${arrow}</tspan></text>`; }).join(""); };
  const step = (now) => { frame = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; let busy = false; const q = still.matches ? 1 : 1 - Math.exp(-dt / .09);
    for (const c of S.controls) { const a = shown[c.k], b = s[c.k]; if (a === b) continue; if (c.options) { shown[c.k] = b; continue; } const n = c.log ? a * (b / a) ** q : a + (b - a) * q; shown[c.k] = Math.abs(pos(c, n) - pos(c, b)) < .002 * Math.abs(pos(c, c.max) - pos(c, c.min)) ? b : n; if (shown[c.k] !== b) busy = true; }
    if (fg.live && !still.matches) { t = (t + dt * fg.rate(o)) % 1; busy = true; }
    paint(); if (busy && seen) run(); else last = 0; };
  const run = () => { if (!frame) frame = requestAnimationFrame(step); };
  const ease = () => { if (still.matches || !seen) { shown = { ...s }; paint(); } else run(); };
  fg.rate = id === "hall" ? (r) => .1 + r.v / 80 : () => .55;
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) run(); }, { rootMargin: "80px" }).observe(svg);
  new ResizeObserver(() => labels()).observe(svg);
  const set = (n, hold) => { s = { ...s, ...n }; o = MODEL[id](s); show(from); if (!hold) from = { s, o }; };
  root.addEventListener("input", (e) => { const k = e.target.dataset.k; if (!k) return; const c = C[k]; set({ [k]: c.options ? e.target.value : val(c, e.target.value) }, !c.options); });
  root.addEventListener("change", (e) => { if (e.target.dataset.k) from = { s, o }; }); // a slider drag counts as one change
  $(".reset").onclick = () => set(S.book);
  root.querySelectorAll(".quiz").forEach((q) => q.querySelectorAll(".ans button").forEach((b) => b.onclick = () => { const i = +b.dataset.i, pre = q.dataset.kind === "predict", ok = i === (pre ? p.ok : p.cok);
    q.querySelectorAll(".ans button").forEach((z) => { z.setAttribute("aria-pressed", z === b); z.className = ""; }); b.className = ok ? "yes" : "no";
    q.querySelector(".fb").textContent = `${ok ? L.right : L.wrong} ${(pre ? p.fb : p.cfb)[i]}`; if (pre) q.querySelector(".go").hidden = false; }));
  $(".go").onclick = () => { set(S.book); set(S.tryIt); $(".lab").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
  show(); let w = 0; new ResizeObserver(() => { const n = $(".plot").clientWidth; if (n !== w) { w = n; plot(id, s, o, $(".svg")); } }).observe($(".plot"));
}
