const $ = (id) => document.getElementById(id), U = T.ui, SVG = "http://www.w3.org/2000/svg";
const el = (tag, at, host, text) => { const n = document.createElementNS(SVG, tag); for (const k in at) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; host.append(n); return n; };
const tick = new Intl.NumberFormat(T.lang, { maximumFractionDigits: 2 });

function drawPlot(t, lab, r, o) {
  const host = $(t.id + "-plot"), W = Math.max(260, host.clientWidth), H = 270, L = 48, R = 14, top = 14, B = 42;
  const p = lab.plot(r, o), lg = (v) => p.log ? Math.log(v) : v, [x0, x1] = p.x.map(lg), [y0, y1] = p.y;
  const X = (v) => L + (lg(v) - x0) / (x1 - x0) * (W - L - R), Y = (v) => H - B - (Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0) * (H - B - top);
  const step = 10 ** Math.floor(Math.log10(y1 / 3)), nice = [1, 2, 5, 10].map((m) => m * step).find((s) => y1 / s <= 5.5);
  const yt = p.yt || Array.from({ length: Math.floor(y1 / nice) + 1 }, (_, i) => i * nice), fx = p.xf || ((v) => tick.format(v)), fy = p.yf || ((v) => tick.format(v));
  host.replaceChildren();
  const s = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": t.plot }, host);
  for (const v of yt) { el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: "grid" }, s); el("text", { x: L - 7, y: Y(v) + 4, "text-anchor": "end" }, s, fy(v)); }
  for (const v of p.xt) el("text", { x: X(v), y: H - B + 18, "text-anchor": v === p.xt.at(-1) ? "end" : "middle" }, s, fx(v));
  el("text", { x: (L + W - R) / 2, y: H - 4, "text-anchor": "middle" }, s, t.px);
  if (p.h != null && p.h <= y1) { el("line", { x1: L, x2: W - R, y1: Y(p.h), y2: Y(p.h), class: "limit" }, s); }
  const N = p.n || 120, f = p.lines[0].f, at = (i) => p.log ? Math.exp(x0 + (x1 - x0) * i / N) : p.x[0] + (p.x[1] - p.x[0]) * i / N;
  let d = "", pen = false;
  for (let i = 0; i <= N; i++) { const v = f(at(i)), ok = v <= y1 && v >= y0; d += ok ? `${pen ? "L" : "M"}${X(at(i)).toFixed(1)} ${Y(v).toFixed(1)}` : ""; pen = ok; }
  el("path", { d, class: "line" }, s);
  for (const [a, b] of p.dots || []) if (b <= y1) el("circle", { cx: X(a), cy: Y(b), r: 4.5, class: "dot" }, s);
  if (p.h != null && p.h <= y1) { const gap = (x) => Math.abs(Y(f(x)) - Y(p.h)), left = gap(p.x[0]) > gap(p.x[1]); el("text", { x: left ? L + 6 : W - R, y: Y(p.h) < 34 ? Y(p.h) + 16 : Y(p.h) - 6, "text-anchor": left ? "start" : "end", class: "tag" }, s, `${t.h} ${tick.format(+p.h.toPrecision(3))}`); }
  if (p.at[1] <= y1) el("circle", { cx: X(p.at[0]), cy: Y(p.at[1]), r: 7, class: "here" }, s);
  const hair = el("line", { y1: top, y2: H - B, class: "hair", visibility: "hidden" }, s), tip = $(t.id + "-tip");
  s.onpointermove = (e) => { const px = Math.min(W - R, Math.max(L, e.clientX - s.getBoundingClientRect().left)), q = (px - L) / (W - L - R), a = p.log ? Math.exp(x0 + (x1 - x0) * q) : p.x[0] + (p.x[1] - p.x[0]) * q; hair.setAttribute("x1", px); hair.setAttribute("x2", px); hair.setAttribute("visibility", "visible"); tip.textContent = `${t.px}: ${fx(+a.toPrecision(3))}. ${t.py}: ${fy(+f(a).toPrecision(3))}.`; };
  s.onpointerleave = () => { hair.setAttribute("visibility", "hidden"); tip.textContent = " "; };
  $(t.id + "-tab").innerHTML = `<thead><tr><th scope="col">${t.px}</th><th scope="col">${U.line}</th>${p.dots?.length ? `<th scope="col">${U.dots}</th>` : ""}</tr></thead><tbody>${(p.dots?.length ? p.dots.map(([a, b]) => [a, f(a), b]) : p.xt.map((a) => [a, f(a)])).map(([a, ...v]) => `<tr><td>${fx(a)}</td>${v.map((z) => `<td>${fy(+z.toPrecision(3))}</td>`).join("")}</tr>`).join("")}</tbody>`;
  $(t.id + "-dotkey").hidden = !p.dots?.length;
}

for (const t of T.problems) {
  const lab = LABS[t.id], names = Object.keys(lab.c), outs = Object.entries(lab.out);
  const start = Object.fromEntries(names.map((n) => [n, lab.c[n].start]));
  let r = { ...start }, last = null;
  const show = (f, o, q) => { const v = f.get(o, q); return typeof v === "string" ? v : f.f(v, q); };
  const raw = (f, o, q) => f.get(o, q), first = lab.model(start);
  for (const [k, f] of outs) $(`${t.id}-b-${k}`).textContent = show(f, first, start);

  // The drawing eases toward the settings; the numbers change at once.
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), host = $(t.id + "-fig");
  let seen = null, frame = 0, then = 0;
  const paint = () => { host.innerHTML = FIGS[t.id](seen, lab.model(seen)); };
  const ease = (now) => {
    const f = 1 - Math.exp(-Math.min(50, now - then) / 90); then = now;
    let busy = false;
    for (const n of names) { const c = lab.c[n], d = r[n] - seen[n]; if (Math.abs(d) < (c.choices ? 0.02 : (c.max - c.min) / 500)) seen[n] = r[n]; else { seen[n] += d * f; busy = true; } }
    paint(); frame = busy ? requestAnimationFrame(ease) : 0;
  };
  const aim = () => {
    if (!seen || calm.matches) { cancelAnimationFrame(frame); frame = 0; seen = { ...r }; paint(); }
    else if (!frame) { then = performance.now(); frame = requestAnimationFrame(ease); }
  };

  const render = (moved) => {
    const o = lab.model(r);
    for (const n of names) { const text = lab.c[n].fmt(r[n]); if ($(`${t.id}-${n}-v`)) { $(`${t.id}-${n}-v`).textContent = text; $(`${t.id}-${n}`).setAttribute("aria-valuetext", text); } }
    const moves = [], still = [];
    for (const [k, f] of outs) {
      const cell = $(`${t.id}-n-${k}`), a = raw(f, first, start), b = raw(f, o, r), text = show(f, o, r);
      cell.textContent = text;
      cell.dataset.dir = typeof a === "number" && typeof b === "number" && text !== show(f, first, start) ? (b > a ? "up" : "down") : "";
      if (last) { const c = raw(f, last.o, last.r); if (text === show(f, last.o, last.r)) still.push(t.out[k]); else moves.push(typeof c === "number" && typeof b === "number" ? `${t.out[k]} ${b > c ? U.up : U.down}` : `${t.out[k]}: ${text}`); }
    }
    if (moved && last) {
      const c = lab.c[moved], dir = c.choices ? `: ${c.fmt(r[moved])}` : r[moved] === last.r[moved] ? "" : ` ${r[moved] > last.r[moved] ? U.up : U.down}`;
      if (dir) $(t.id + "-say").textContent = `${t.controls[moved]}${dir}. ${moves.length ? moves.join(", ") + "." : ""} ${still.length && moves.length ? `${U.same[0].toUpperCase() + U.same.slice(1)}: ${still.join(", ")}.` : !moves.length ? U.nothing[0].toUpperCase() + U.nothing.slice(1) + "." : ""}`;
    }
    const w = lab.warn?.(o, r), box = $(t.id + "-warn"); box.textContent = w ? t.warn[w] : ""; box.hidden = !w;
    $(t.id + "-work").innerHTML = lab.work(o, r).map((x) => `<li>${x}</li>`).join("");
    drawPlot(t, lab, r, o);
    aim();
    return o;
  };
  let base = null; // one drag is described as one change, from where it began
  const set = (n, v) => { if (!base) base = { r: { ...r }, o: lab.model(r) }; last = base; r = { ...r, [n]: v }; render(n); };
  for (const n of names) {
    const c = lab.c[n];
    if (c.choices) document.querySelectorAll(`[name="${t.id}-${n}"]`).forEach((i) => i.addEventListener("change", () => { base = null; set(n, +i.value); base = null; }));
    else { const i = $(`${t.id}-${n}`); i.addEventListener("input", () => set(n, +i.value)); i.addEventListener("change", () => { base = null; }); }
  }
  $(t.id + "-reset").addEventListener("click", () => {
    r = { ...start }; last = base = null;
    for (const n of names) if (lab.c[n].choices) document.querySelector(`[name="${t.id}-${n}"][value="${start[n]}"]`).checked = true; else $(`${t.id}-${n}`).value = start[n];
    render(); $(t.id + "-say").textContent = U.back;
  });
  for (const kind of ["predict", "check"]) document.querySelectorAll(`[name="${t.id}-${kind}"]`).forEach((i) => i.addEventListener("change", () => {
    const right = +i.value === t[kind].right, a = $(`${t.id}-${kind}-a`);
    a.innerHTML = `<b>${right ? U.right : U.wrong}</b> ${t[kind].options[i.value][1]}`; a.dataset.right = right;
  }));
  render();
  let w = $(t.id + "-plot").clientWidth;
  new ResizeObserver(() => { const now = $(t.id + "-plot").clientWidth; if (now !== w) { w = now; render(); } }).observe($(t.id + "-plot"));
}
