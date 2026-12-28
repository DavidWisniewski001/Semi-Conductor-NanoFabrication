const still = matchMedia("(prefers-reduced-motion: reduce)");
function optionList(i, s) { return typeof i.o === "function" ? i.o(s) : i.o; }
function control(p, i) {
  const id = `${p.id}-${i.k}`;
  if (i.wedge) return `<fieldset data-k="${i.k}" class="wide"><legend>${i.l}: click the left tile, or toggle here</legend><div class="wed"></div></fieldset>`;
  if (i.act) return `<div class="f"><button type="button" class="b" data-act="${i.k}" id="${id}">${i.act}</button></div>`;
  if (i.acts) return `<div class="f wide"><span class="l">${i.l}</span><div class="seg">${i.acts.map(([n], j) => `<button type="button" data-act="${i.k}" data-j="${j}">${n}</button>`).join("")}</div></div>`;
  if (i.select) return `<fieldset data-k="${i.k}" class="wide"><legend>${i.l}</legend><div class="seg ch"></div></fieldset>`;
  if (i.o) return `<fieldset data-k="${i.k}"><legend>${i.l}</legend><div class="seg ch"></div></fieldset>`;
  return `<div class="f" data-k="${i.k}"><label for="${id}">${i.l}</label><output for="${id}"></output><input type="range" id="${id}" min="${i.min}" max="${i.max}" step="${i.step}"></div>`;
}
const quiz = (id, kind, q, opts) => `<fieldset class="quiz" data-q="${kind}"><legend>${q}</legend>${opts.map((o, j) => `<button type="button" data-j="${j}">${o}</button>`).join("")}<div class="say" role="status"></div></fieldset>`;

$("#lessons").innerHTML = PROBLEMS.map((p, i) => { const t = T[p.id], nx = PROBLEMS[i + 1];
  return `<section id="${p.id}"><div class="in">
  <header><h2>${t.title}</h2><p class="ref">Problem ${i + 1}. ${t.ref}</p></header>
  <div class="two"><div><p>${t.problem}</p>${t.note ? `<p class="small">${t.note}</p>` : ""}</div><div><h3>${T.ui.predict}</h3>${quiz(p.id, "predict", t.predict, t.options)}</div></div>
  <div class="rig"><figure class="iso"><div class="stage"><svg class="iso-svg" viewBox="0 0 ${FW} ${p.fig.h}" role="img" aria-label="${t.fig.replace(/<[^>]+>/g, "").replace(/"/g, "&quot;")}"></svg></div><p class="live" role="status"></p><figcaption>Fig. ${i + 1}. ${t.fig}</figcaption></figure>
  <div class="panel"><div class="ctl">${p.inputs.map((x) => control(p, x)).join("")}</div>
  <table class="res"><thead><tr><th>${T.ui.quantity}</th><th>${T.ui.book}</th><th>${T.ui.yours}</th></tr></thead><tbody></tbody></table>
  <button type="button" class="b" data-reset>${T.ui.reset}</button></div></div>
  <div class="two"><div class="theory">${t.theory}</div><div><h3>${T.ui.work}</h3><div class="work"></div></div></div>
  ${t.warn ? `<p class="warn">${t.warn}</p>` : ""}
  <div class="chk"><h3>${T.ui.check}</h3>${quiz(p.id, "check", t.check, t.copts)}</div>
  </div></section>`; }).join("");
$("#nav").innerHTML = PROBLEMS.map((p, i) => `<a href="#${p.id}">${T[p.id].nav}</a>`).join("");

const saved = {};
function start(data = {}) {
  for (const p of PROBLEMS) {
    const root = document.getElementById(p.id), t = T[p.id], svg = $("svg", root);
    let s = { ...structuredClone(p.book), ...(data[p.id] || {}) }, frame = 0, last = 0, seen = false, dirty = true;
    const bookOut = p.model(p.book), cell = (f, o, st) => String(f(o, st));
    p.v = p.ease(s); if (p.id === "paint") p.v.flip = 0;
    let out = p.model(s), prev = p.out.map(([, f]) => cell(f, out, s));
    const paintFig = () => { svg.innerHTML = p.fig.draw(p.v, s, out); dirty = false; };
    const tick = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now; const goal = p.ease(s); let busy = false;
      for (const k in goal) { if (p.loop && s[p.loop.k] && k === p.loop.v && !still.matches) continue; const d = goal[k] - (p.v[k] ?? goal[k]); if (still.matches || (p.snap || []).includes(k) || Math.abs(d) < 0.004 * Math.max(1, Math.abs(goal[k]) / 10)) p.v[k] = goal[k]; else { p.v[k] = goal[k] - d * Math.exp(-dt / 0.2); busy = true; } }
      if (p.loop && s[p.loop.k] && !still.matches) { p.v[p.loop.v] = (p.v[p.loop.v] + p.loop.rate * dt) % 360; s[p.loop.v] = Math.round(p.v[p.loop.v] / 10) * 10; const r = $(`#${p.id}-${p.loop.v}`, root); r.value = s[p.loop.v]; r.style.setProperty("--p", s[p.loop.v] / 3.6 + "%"); $(`[data-k="${p.loop.v}"] output`, root).textContent = s[p.loop.v] + "°"; busy = true; }
      paintFig(); frame = busy && seen ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { dirty = true; if (seen && !frame) { last = 0; frame = requestAnimationFrame(tick); } };
    const isBook = () => p.inputs.every((i) => i.wedge ? JSON.stringify(s.paint) === JSON.stringify(p.book.paint) : !(i.k in p.book) || String(s[i.k]) === String(p.book[i.k]));
    const sync = () => {
      for (const i of p.inputs) {
        const box = $(`[data-k="${i.k}"]`, root);
        if (i.wedge) { const w = $(".wed", box); if (w.children.length !== 2 * s.n) w.innerHTML = Array.from({ length: 2 * s.n }, (_, j) => `<button type="button" data-wed="${j}" aria-label="Wedge ${j + 1}">${j + 1}</button>`).join(""); $$("button", w).forEach((b, j) => b.setAttribute("aria-pressed", s.paint.includes(j))); continue; }
        if (!box) { if (i.acts) $$(`[data-act="${i.k}"]`, root).forEach((b, j) => b.setAttribute("aria-pressed", p.lit ? p.lit(i, s)[j] : String(i.acts[j][1]) === String([s.kx, s.ky, s.kz]))); continue; }
        if (i.when) box.hidden = !i.when(s);
        if (i.o) { const list = optionList(i, s), html = list.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join(""), g = $(".ch", box); if (g.dataset.h !== html) { g.innerHTML = html; g.dataset.h = html; } $$("button", g).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(s[i.k]))); }
        else { const r = $("input", box); r.value = s[i.k]; const tx = (i.f ? i.f(s[i.k]) : num(s[i.k])) + i.u; $("output", box).innerHTML = tx; r.setAttribute("aria-valuetext", tx); r.style.setProperty("--p", ((s[i.k] - i.min) / (i.max - i.min)) * 100 + "%"); }
      }
      $("tbody", root).innerHTML = p.out.map(([l, f]) => { const a = cell(f, bookOut, p.book), b = cell(f, out, s); return `<tr class="${a === b ? "" : "df"}"><th>${l}</th><td>${a}</td><td>${b}</td></tr>`; }).join("");
      $(".work", root).innerHTML = p.work(s, out);
    };
    const update = (say = true) => {
      out = p.model(s); const now = p.out.map(([, f]) => cell(f, out, s)), ch = [], held = [];
      now.forEach((v, j) => (v !== prev[j] ? ch.push(`${p.out[j][0]} ${prev[j]} → <b>${v}</b>`) : held.push(p.out[j][0])));
      if (say) $(".live", root).innerHTML = ch.length ? `${T.ui.moved}: ${ch.join("; ")}.${held.length ? ` ${T.ui.held}: ${held.join(", ")}.` : ""}` : T.ui.nothing;
      prev = now; sync(); run(); saved[p.id] = s; window.claude?.hot?.snapshot?.(() => saved);
    };
    const apply = (k, val) => { if (k in p.book) s[k] = val; p.on?.(s, k, val); update(); };
    const jump = (part) => { const phiWas = p.v.flip; Object.assign(s, structuredClone(part)); if ("preset" in part && part.preset) s.paint = [...TILE_PRESETS[s.n][part.preset]]; if (p.id === "pegs") p.v.go = 0; if (p.id === "paint") p.v.flip = 0; update(); };
    root.addEventListener("input", (e) => { if (e.target.type === "range") { const i = p.inputs.find((x) => `${p.id}-${x.k}` === e.target.id); apply(i.k, +e.target.value); } });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"), w = e.target.closest("[data-w]");
      const wedge = w ? +w.dataset.w : b?.dataset.wed !== undefined ? +b.dataset.wed : null;
      if (wedge !== null) { s.paint = s.paint.includes(wedge) ? s.paint.filter((x) => x !== wedge) : [...s.paint, wedge].sort((x, y) => x - y); s.preset = Object.keys(TILE_PRESETS[s.n]).find((k) => String(TILE_PRESETS[s.n][k]) === String(s.paint)) || ""; update(); return; }
      if (!b) return;
      if ("reset" in b.dataset) { s = structuredClone(p.book); if (p.id === "paint") p.v.flip = 0; update(); $(".live", root).textContent = T.ui.back; return; }
      if ("show" in b.dataset) { jump({ ...p.book, ...p[b.dataset.show] }); $(".rig", root).scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); return; }
      const field = b.closest("[data-k]"), i = p.inputs.find((x) => x.k === (field?.dataset.k ?? b.dataset.act));
      const q = b.closest("[data-q]");
      if (q) { const pre = q.dataset.q === "predict", j = +b.dataset.j, good = j === (pre ? t.answer : t.cans), sh = pre ? p.show : p.cshow;
        $$("button[data-j]", q).forEach((x) => { x.removeAttribute("data-r"); x.setAttribute("aria-pressed", x === b); }); b.dataset.r = good ? "y" : "n";
        $(".say", q).innerHTML = `<p><b>${good ? T.ui.right : T.ui.wrong}</b> ${pre ? t.why : good ? t.cwhy : "Try another answer."}</p>${sh && (pre || good) ? `<button type="button" class="b" data-show="${pre ? "show" : "cshow"}">${T.ui.show}</button>` : ""}`; return; }
      if (!i) return;
      if (i.acts) apply(i.k, i.acts[+b.dataset.j][1]); else if (i.act) apply(i.k); else { const v = b.dataset.v; apply(i.k, typeof p.book[i.k] === "number" ? +v : v); }
    });
    $(".live", root).textContent = T.ui.start; sync(); paintFig();
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen && dirty) run(); else if (!seen && frame) { cancelAnimationFrame(frame); frame = 0; dirty = true; } }, { rootMargin: "150px" }).observe(svg);
  }
  /* the menu marks the problem on screen and scrolls to it */
  const nav = $("#nav"), mark = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { $$("a", nav).forEach((l) => l.removeAttribute("aria-current")); const l = $(`a[href="#${e.target.id}"]`, nav); l.setAttribute("aria-current", "true"); nav.scrollLeft = l.offsetLeft - nav.clientWidth / 2 + l.offsetWidth / 2; } }, { rootMargin: "-45% 0px -50% 0px" });
  $$("section").forEach((e) => mark.observe(e));
  /* title picture: the (9, 4) tube rolling up once, drawn by the same model as problem 6 */
  const hero = $("#hero svg"), s = { n: 9, m: 4 }, o = tubeModel(s); hero.setAttribute("viewBox", "36 8 410 290");
  const show = (r) => (hero.innerHTML = F6.draw({ roll: r }, s, o, true));
  if (still.matches) show(1); else { let t0; const go = (t) => { t0 ??= t; const u = Math.min(1, (t - t0) / 2600), e = u * u * (3 - 2 * u); show(0.12 + 0.88 * e); if (u < 1) requestAnimationFrame(go); }; show(0.12); requestAnimationFrame(go); setTimeout(() => show(1), 3500); }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
