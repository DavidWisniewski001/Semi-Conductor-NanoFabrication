// Page behaviour. The physics is in model.mjs, the words in text.en.mjs.
import { problems, start, read, sig, sci } from "./problems.mjs";
import { figure, SIZE } from "./figs.mjs";
import { plateHtml, figureSvg } from "./kit/iso-kit.mjs";
import { en as T } from "./text.en.mjs";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const rich = (e, text) => { text.split(/(\^\((?:[^()]|\([^()]*\))*\)|_B)/).forEach((x) => e.append(x === "_B" ? el("sub", "", "B") : x.startsWith("^(") ? el("sup", "", x.slice(2, -1)) : x)); return e; }; // ^(...) becomes a superscript, _B a subscript
const NS = "http://www.w3.org/2000/svg";
const svg = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
const tickText = (v, log) => (log && (v >= 1e4 || v < 1e-2) ? sci(v, 0).replace("1 × ", "") : String(+v.toPrecision(3)));

function ticks(a, b, n = 4) {
  const raw = (b - a) / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw);
  const out = []; for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-6; v += step) out.push(+v.toPrecision(10)); return out;
}

function draw(box, p, s, r, t) {
  const g = p.plot(s, r), W = Math.max(280, box.clientWidth || 480), H = 250, L = 64, R = 14, TP = 12, B = 44;
  const all = g.series.flatMap(([, d]) => d.map((q) => q[1]));
  let lo = g.log ? Math.max(g.floor ?? 0, Math.min(...all.filter((v) => v > 0))) : 0, hi = Math.max(...all);
  if (g.log) { const top = Math.log10(hi), low = Math.log10(lo); lo = 10 ** Math.max(Math.floor(low), Math.floor(top) - 9); hi = 10 ** Math.ceil(top + 1e-9); } else hi *= 1.08;
  const X = (v) => L + ((v - g.x[0]) / (g.x[1] - g.x[0])) * (W - L - R);
  const Yv = (v) => (g.log ? (Math.log10(Math.max(v, lo)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) : (v - lo) / (hi - lo));
  const Y = (v) => H - B - Yv(v) * (H - B - TP);
  const c = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": `${t.plot.y} / ${t.plot.x}` });
  let ys; if (g.log) { const a = Math.round(Math.log10(lo)), b = Math.round(Math.log10(hi)), k = Math.max(1, Math.ceil((b - a) / 5)); ys = []; for (let e = a; e <= b; e += k) ys.push(10 ** e); } else ys = ticks(lo, hi);
  for (const v of ys) { c.append(svg("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "grid" }), svg("text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end" }, tickText(v, g.log))); }
  for (const v of ticks(...g.x, W < 380 ? 3 : 5)) c.append(svg("text", { x: X(v), y: H - B + 18, "text-anchor": "middle" }, tickText(v)));
  c.append(svg("text", { x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle" }, t.plot.x));
  g.series.forEach(([, d], i) => { let path = "", pen = false;
    for (const [x, y] of d) { if (g.log && y < lo) { pen = false; continue; } path += `${pen ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; pen = true; }
    c.append(svg("path", { d: path, class: `s${i + 1}` })); });
  if (g.mark) c.append(svg("circle", { cx: X(g.mark[0]), cy: Y(g.mark[1]), r: 5, class: "mark" }));
  const hair = svg("line", { y1: TP, y2: H - B, class: "hair", visibility: "hidden" }); c.append(hair);
  const tip = el("p", "tip"); tip.textContent = t.plot.y;
  c.addEventListener("pointermove", (e) => {
    const q = c.getBoundingClientRect(), px = ((e.clientX - q.left) / q.width) * W, x = g.x[0] + ((px - L) / (W - L - R)) * (g.x[1] - g.x[0]);
    if (x < g.x[0] || x > g.x[1]) return;
    hair.setAttribute("x1", X(x)); hair.setAttribute("x2", X(x)); hair.setAttribute("visibility", "visible");
    tip.textContent = `${t.plot.x}: ${sig(Math.max(x, 0))}.  ` + g.series.map(([k, d]) => { let i = 1; while (i < d.length - 1 && d[i][0] < x) i++; const [a, b] = [d[i - 1], d[i]], f = (x - a[0]) / (b[0] - a[0]); return `${t.plot[k]}: ${sig(a[1] + f * (b[1] - a[1]))}`; }).join(".  "); });
  c.addEventListener("pointerleave", () => { hair.setAttribute("visibility", "hidden"); tip.textContent = t.plot.y; });
  const key = el("p", "key");
  g.series.forEach(([k], i) => { const sp = el("span"); sp.append(el("i", `k${i + 1}`), t.plot[k]); key.append(sp); });
  box.replaceChildren(tip, c, ...(g.series.length > 1 ? [key] : []));
}

const calm = matchMedia("(prefers-reduced-motion: reduce)"), light = matchMedia("(prefers-color-scheme: light)");
const theme = () => { document.body.dataset.theme = light.matches ? "light" : "dark"; };
light.addEventListener("change", theme); theme();

// Builds one card. set(s) glides the machine to new settings: the numbers ease, and the model is run on them each frame.
function mount(box, p, t, n) {
  const f = figure(p), q = t.figure, book = start(p), base = p.model(book);
  box.innerHTML = plateHtml({ fig: `${T.ui.figure} ${n}`, title: q.title, hint: n === 1 ? T.ui.hint : "", readout: "", keys: q.keys.map(([mark, label]) => ({ mark, label })), caption: q.caption,
    body: figureSvg({ width: SIZE[0], height: SIZE[1], label: q.label, body: f.layers.map(() => "<g></g>").join("") }) });
  const svgEl = box.querySelector(".iso-svg"), groups = [...svgEl.children].filter((x) => x.tagName === "g"), say = box.querySelector("[data-readout]");
  let now = { ...book }, aim = { ...book }, moving = true, frame = 0, last = 0, clock = 3, seen = false;
  const paint = (kinds) => { const r = p.model(now); f.layers.forEach(([kind, fn], i) => { if (kinds.includes(kind)) groups[i].innerHTML = fn(now, r, base, clock); }); };
  const step = (dt) => { moving = false; for (const c of p.controls) { const d = aim[c.id] - now[c.id]; if (c.options || calm.matches || Math.abs(d) < (c.max - c.min) * 5e-4) now[c.id] = aim[c.id]; else { now[c.id] += d * (1 - Math.exp(-dt / 0.16)); moving = true; } } };
  function tick(ms) { const dt = last ? Math.min((ms - last) / 1000, 1 / 30) : 1 / 60; last = ms; const was = moving; clock += dt; step(dt); paint(was || moving ? ["state", "clock"] : ["clock"]); frame = seen && !calm.matches ? requestAnimationFrame(tick) : 0; }
  const run = () => { if (calm.matches) { step(1); paint(["state", "clock"]); } else if (seen && !frame) { last = 0; frame = requestAnimationFrame(tick); } };
  paint(["still", "state", "clock"]);
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) run(); }, { rootMargin: "120px 0px" }).observe(box);
  return { set(s, text) { aim = { ...s }; moving = true; say.textContent = text; run(); } };
}

function question(q, id, shift) { // answers are stored first-is-right, so turn them by a fixed amount for display
  const f = el("fieldset"), n = q.options.length, out = el("p", "feedback"); out.setAttribute("role", "status");
  f.append(el("legend", "", q.q));
  for (let i = 0; i < n; i++) { const j = (i + shift) % n, lab = el("label"), inp = el("input");
    inp.type = "radio"; inp.name = id; inp.value = j;
    inp.addEventListener("change", () => { const ok = j === q.answer; out.textContent = `${ok ? T.ui.right : T.ui.wrong} ${Array.isArray(q.why) ? q.why[j].replace(/^Yes\. /, "") : q.why}`; });
    lab.append(inp, " " + q.options[j]); f.append(lab); }
  f.append(out); return f;
}

function build(p, i) {
  const t = T.problems[p.id], book = start(p), base = p.model(book), b0 = p.track(base); let s = { ...book };
  const sec = el("section", "problem"); sec.id = p.id; const h = (txt) => el("h3", "", txt);
  sec.append(el("h2", "", `${i + 1}. ${t.name}`), el("p", "source", t.source), el("p", "", t.problem));
  sec.append(h(T.ui.predict), question(t.predict, p.id + "-predict", (i % 3) + 1));
  const lab = el("div", "lab"), left = el("div", "side"), right = el("div", "main"), fig = el("div", "figure"), form = el("div", "controls");
  const inputs = {};
  for (const c of p.controls) {
    const id = `${p.id}-${c.id}`;
    if (c.options) { const f = el("fieldset", "pick"); f.append(el("legend", "", t.controls[c.id]));
      c.options.forEach((o) => { const l = el("label"), inp = el("input"); inp.type = "radio"; inp.name = id; inp.value = o; inp.checked = o === c.book; inp.addEventListener("change", () => { s[c.id] = o; update(); }); l.append(inp, " " + (t.options?.[c.id]?.[o] ?? o)); f.append(l); });
      inputs[c.id] = { set: (v) => f.querySelectorAll("input").forEach((x) => { x.checked = x.value === String(v); }) }; form.append(f);
    } else { const row = el("div", "row"), l = rich(el("label"), t.controls[c.id]), out = el("output"), inp = el("input");
      l.htmlFor = id; inp.id = id; inp.type = "range"; Object.assign(inp, { min: c.min, max: c.max, step: c.step }); inp.value = c.book; out.htmlFor = id;
      const show = () => { out.textContent = c.show(+inp.value); inp.setAttribute("aria-valuetext", out.textContent); };
      inp.addEventListener("input", () => { s[c.id] = +inp.value; show(); update(); }); show();
      inputs[c.id] = { set: (v) => { inp.value = v; show(); } }; row.append(l, out, inp); form.append(row); }
  }
  const reset = el("button", "", T.ui.reset); reset.type = "button";
  reset.addEventListener("click", () => { s = { ...book }; for (const c of p.controls) inputs[c.id].set(c.book); update(); });
  left.append(h(T.ui.controls), form, reset);
  const cause = el("p", "cause"); cause.setAttribute("aria-live", "polite");
  const table = el("table"), body = el("tbody"), head = el("tr"); head.append(el("th", "", T.ui.results), el("th", "", T.ui.now), el("th", "", T.ui.book)); head.querySelectorAll("th").forEach((x) => { x.scope = "col"; });
  const th = el("thead"); th.append(head); table.append(th, body);
  const plot = el("div", "plot"), steps = el("ol", "steps"), note = el("p", "note");
  right.append(fig, cause, table, plot); lab.append(left, right);
  const machine = mount(fig, p, t, i + 1), first = read(p, T, book).results;
  sec.append(lab, h(T.ui.theory), rich(el("p", "eq"), t.theory.eq), rich(el("p"), t.theory.text), h(T.ui.steps), steps, note, h(T.ui.bookSays), el("p", "", t.book), h(T.ui.limits), el("p", "", t.limits), h(T.ui.check), question(t.check, p.id + "-check", ((i + 1) % 3) + 1));
  function update() {
    const q = read(p, T, s), now = p.track(q.r), groups = { up: [], down: [], same: [] };
    for (const k in b0) { const d = now[k] - b0[k]; groups[Math.abs(d) <= 1e-9 * Math.abs(b0[k]) ? "same" : d > 0 ? "up" : "down"].push(t.results[k]); }
    const moved = groups.up.length + groups.down.length;
    cause.textContent = !moved ? T.ui.atBook : `${T.ui.changed}: ${[...groups.up.map((x) => `${x} ${T.ui.up}`), ...groups.down.map((x) => `${x} ${T.ui.down}`)].join("; ")}.${groups.same.length ? ` ${T.ui.same}: ${groups.same.join("; ")}.` : ""}`;
    body.replaceChildren(...q.results.map((x, j) => { const tr = el("tr"), a = el("th", "", x.label); a.scope = "row"; tr.append(a, el("td", x.value === first[j].value ? "" : "moved", x.value), el("td", "", first[j].value)); return tr; }));
    steps.replaceChildren(...q.steps.map((x) => rich(el("li"), x))); note.textContent = q.note;
    machine.set(s, t.figure.readout(p.view(s, q.r, T.words)));
    draw(plot, p, s, q.r, t);
  }
  sec.redraw = update; return sec;
}
document.title = T.title;
const top = el("header"); top.append(el("h1", "", T.title), el("p", "", T.lead), el("p", "", T.how), el("p", "safety", T.safety));
const nav = el("nav"); nav.setAttribute("aria-label", T.ui.problems); const list = el("ol");
problems.forEach((p) => { const li = el("li"), a = el("a", "", T.problems[p.id].name); a.href = "#" + p.id; li.append(a); list.append(li); }); nav.append(list);
const main = el("main"), secs = problems.map(build); main.append(...secs);
const end = el("section"); end.append(el("h2", "", T.ui.recap)); const ul = el("ul"); T.recap.forEach((x) => ul.append(el("li", "", x))); end.append(ul); main.append(end);
document.body.append(top, nav, main, el("footer", "", T.source));
const all = () => secs.forEach((x) => x.redraw()); all();
let w = innerWidth; addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; all(); } });
