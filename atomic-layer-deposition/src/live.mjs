{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const low = (t) => (/^[A-Z][a-z]{2}/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
  const state = {}; // everything worth keeping if the page reloads
  // cycle at the top
  const hero = { phase: 1, layers: 1 };
  const showHero = () => {
    $("#cycle svg").innerHTML = heroInner(hero);
    $$("#phases li").forEach((e, i) => e.toggleAttribute("aria-current", i === hero.phase));
    $("#ptext").textContent = L.phaseText[hero.phase];
    $("#nlayers").textContent = hero.layers;
    $("#step").textContent = hero.layers >= 6 && hero.phase === 4 ? L.again : L.next;
  };
  $("#step").onclick = () => {
    if (hero.layers >= 6 && hero.phase === 4) { hero.phase = 0; hero.layers = 0; }
    else { hero.phase = hero.phase === 4 ? 1 : hero.phase + 1; if (hero.phase === 4) hero.layers++; }
    showHero();
  };
  // problems
  const labs = PR.map((p) => {
    const el = $("#" + p.id), s = L.p[p.id], v = { ...p.start }, m0 = p.model(p.start), c0 = ctx(p, p.start, m0);
    const lab = { p, el, v, m: m0, seen: false, dirty: false, timer: 0, svg: $(".fig", el) };
    state[p.id] = v;
    const paint = (hot = []) => { lab.svg.innerHTML = figInner(p, v, lab.m, lab.clock || 0, hot); };
    const update = (key, was) => {
      const old = lab.m; lab.m = p.model(v); const c = ctx(p, v, lab.m), hot = new Set(), moved = [], same = [];
      for (const [k, [, parts]] of Object.entries(p.out)) {
        const a = old[k], b = lab.m[k], ch = a !== b && (a === null || b === null || Math.abs(b - a) > 1e-3 * Math.max(Math.abs(a), Math.abs(b)));
        const row = $(`[data-o="${k}"]`, el), cell = $(".now", row); cell.textContent = c[k];
        const d = a === null || b === null ? "" : b > a ? "▲" : "▼";
        const vs = c[k] !== c0[k]; row.classList.toggle("vs", vs);
        if (key) row.dataset.d = ch ? d || "•" : "";
        if (ch) { parts.split(" ").forEach((q) => q && hot.add(q)); moved.push(`${low(s.out[k])} ${a === null || b === null ? c[k] : b > a ? L.up : L.down}`); } else same.push(low(s.out[k]));
      }
      if (key) {
        const d = p.par[key], head = d.opts ? `${s.par[key]}: ${(d.opts.find((o) => (o[0] === v[key] && Array.isArray(o))) || [0, s.opt?.[v[key]]])[1]}` : `${s.par[key]} ${v[key] > was ? L.up : L.down}`;
        $(".cause", el).textContent = `${head}${moved.length ? " → " + moved.join("; ") : ""}.${same.length ? ` ${L.same} ${same.join("; ")}.` : ""}`;
      }
      const w = $(".warn", el); if (w) w.hidden = !lab.m.mixing;
      for (const [k, d] of Object.entries(p.par)) if (d.when) $(`[data-ctl="${k}"]`, el).hidden = !d.when(v);
      $$(".steps li", el).forEach((li, i) => (li.innerHTML = fill(s.steps[i], c)));
      $(".plot", el).innerHTML = plotSvg(p, v, lab.m, lab.pw || 460);
      paint([...hot]); clearTimeout(lab.timer); lab.timer = setTimeout(() => $$(".chg", lab.svg).forEach((g) => g.classList.remove("chg")), 900);
    };
    const sync = () => { for (const [k, d] of Object.entries(p.par)) { if (d.opts) { const r = $(`#${p.id}-${k}-${v[k]}`); if (r) r.checked = true; } else { const r = $(`#${p.id}-${k}`); r.value = toPos(d, v[k]); r.setAttribute("aria-valuetext", d.f(v[k])); r.previousElementSibling.textContent = d.f(v[k]); } } };
    let from = {}, raf = 0;
    for (const [k, d] of Object.entries(p.par)) {
      if (d.opts) $$(`[name="${p.id}-${k}"]`).forEach((r) => (r.onchange = () => { const was = v[k]; v[k] = r.value; update(k, was); }));
      else {
        const r = $(`#${p.id}-${k}`);
        const go = () => { raf = 0; const x = fromPos(d, +r.value), was = v[k]; if (x === was) return; v[k] = x; r.setAttribute("aria-valuetext", d.f(x)); r.previousElementSibling.textContent = d.f(x); update(k, was); };
        r.oninput = () => { if (!raf) raf = requestAnimationFrame(go); };
        r.onchange = go;
      }
    }
    $(".reset", el).onclick = () => { Object.assign(v, p.start); sync(); update(); $$("[data-o]", el).forEach((r) => (r.dataset.d = "")); $(".cause", el).textContent = L.atStart; };
    new ResizeObserver(([e]) => { if (!e.contentRect.width) return; const w = Math.round(Math.min(620, Math.max(280, e.contentRect.width))); if (w !== lab.pw) { lab.pw = w; $(".plot", el).innerHTML = plotSvg(p, v, lab.m, w); } }).observe($(".plot", el));
    lab.load = (o) => { Object.assign(v, o); sync(); update(); };
    return lab;
  });
  labs.forEach((l) => { if (l.p.ch !== 1) l.svg.innerHTML = figInner(l.p, l.v, l.m); });
  // one chapter at a time; the address names a chapter (#ch4) or a problem (#mix)
  const route = (jump) => {
    const id = location.hash.slice(1), p = PR.find((q) => q.id === id), n = p ? p.ch : ORDER.find((q) => "ch" + q === id) || 1;
    ORDER.forEach((q) => ($("#ch" + q).hidden = q !== n));
    $$("nav a").forEach((a) => { const on = a.hash === "#ch" + n; a.toggleAttribute("aria-current", on); if (on) a.parentNode.scrollLeft = a.offsetLeft - 60; });
    if (jump) p ? $("#" + id).scrollIntoView() : scrollTo(0, 0);
  };
  addEventListener("hashchange", () => route(true)); route(!!location.hash);
  // questions
  const ans = {}; state.ans = ans;
  const mark = (id, i) => {
    const [pid, kind] = id.split("-"), s = L.p[pid], good = kind === "p" ? s.a : s.ca, box = $(`[data-quiz="${id}"]`);
    ans[id] = i;
    $$("button", box).forEach((b, j) => { b.setAttribute("aria-pressed", j === i); b.dataset.r = j === good ? "good" : j === i ? "bad" : ""; });
    $(".fb", box).innerHTML = `<b>${i === good ? L.right : L.wrong}</b> ${kind === "p" ? s.why : s.cw}`;
  };
  $$("[data-quiz]").forEach((q) => $$("button", q).forEach((b) => (b.onclick = () => mark(q.dataset.quiz, +b.dataset.i))));
  // motion, only while a moving figure is on screen
  let last = 0, on = 0;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; let any = false;
    for (const l of labs) if (l.seen && l.p.fig.anim) { any = true; l.clock = (l.clock || 0) + dt; const a = l.p.fig.anim(l.v, l.m, l.clock); for (const k in a) { const g = $(`[data-p="${k}"]`, l.svg); if (g) g.innerHTML = a[k]; } }
    on = any && !still.matches ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!on && !still.matches) { last = 0; on = requestAnimationFrame(tick); } };
  const eye = new IntersectionObserver((es) => { for (const e of es) labs.find((l) => l.svg === e.target).seen = e.isIntersecting; wake(); });
  labs.forEach((l) => eye.observe(l.svg));
  still.addEventListener("change", wake);
  // keep settings when a new version loads
  const start = (d) => { if (!d) return; for (const l of labs) if (d[l.p.id]) l.load(d[l.p.id]); for (const [k, i] of Object.entries(d.ans || {})) mark(k, i); };
  const hot = window.claude?.hot; hot?.snapshot?.(() => JSON.parse(JSON.stringify(state)));
  if (hot?.ready) hot.ready(start);
}
