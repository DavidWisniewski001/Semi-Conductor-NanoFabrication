const F = makeFigs(kit, T.figs), $ = (id) => document.getElementById(id), U = T.ui;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const { nf, big, nm, pc, LABS } = makeLabs(M, T);
const saved = {};

function plot(box, s, begin) {
  const W = Math.max(260, box.clientWidth), H = 236, l = 72, r = 14, t = 14, b = 44;
  const X = (x) => l + ((x - s.x[0]) / (s.x[1] - s.x[0])) * (W - l - r), Y = (y) => t + (1 - (y - s.y[0]) / (s.y[1] - s.y[0])) * (H - t - b), q = (v) => v.toFixed(1), inY = (y) => Math.min(s.y[1], Math.max(s.y[0], y));
  let o = "";
  for (const z of s.bands || []) { const p = Array.from({ length: 41 }, (_, i) => s.x[0] + ((s.x[1] - s.x[0]) * i) / 40); o += `<path class="area" d="M${[...p.map((x) => `${q(X(x))} ${q(Y(inY(Math.max(z[0](x), z[1](x)))))}`), ...p.reverse().map((x) => `${q(X(x))} ${q(Y(inY(z[0](x))))}`)].join("L")}Z"/>`; }
  for (const [y, n] of s.yt) o += `<path class="grid" d="M${l} ${q(Y(y))}H${W - r}"/><text x="${l - 8}" y="${q(Y(y) + 4)}" text-anchor="end">${n}</text>`;
  s.xt.forEach(([x, n], i) => { o += `<text x="${q(X(x))}" y="${H - 26}" text-anchor="${i === s.xt.length - 1 ? "end" : i ? "middle" : "start"}">${n}</text>`; });
  o += `<text class="axis" x="${W - r}" y="${H - 6}" text-anchor="end">${s.xl}</text>`;
  for (const [y, n] of s.h || []) if (y >= s.y[0] && y <= s.y[1]) o += `<path class="ref" d="M${l} ${q(Y(y))}H${W - r}"/><text class="tag" x="${l + 6}" y="${q(Y(y) - 6)}">${n}</text>`;
  for (const c of s.lines) {
    let d = "", pen = false;
    for (let i = 0; i <= 160; i++) { const x = s.x[0] + ((s.x[1] - s.x[0]) * i) / 160, y = c.f(x); if (y == null || y < s.y[0] - 1e-9 || y > s.y[1] + 1e-9) { pen = false; continue; } d += `${pen ? "L" : "M"}${q(X(x))} ${q(Y(y))}`; pen = true; }
    o += `<path class="line${c.dim ? " dim" : ""}" d="${d}"/>`;
    if (c.label) o += `<text class="tag" x="${q(X(c.at[0]))}" y="${q(Y(c.at[1]))}" text-anchor="${c.anchor || "start"}">${c.label}</text>`;
  }
  for (const [x, y] of s.dots || []) o += `<circle class="seen" cx="${q(X(x))}" cy="${q(Y(y))}" r="4"/>`;
  const dot = (p, cls, rad) => `<circle class="${cls}" cx="${q(X(p[0]))}" cy="${q(Y(inY(p[1])))}" r="${rad}"/>`;
  if (begin.at && Math.hypot(X(begin.at[0]) - X(s.at?.[0] ?? -99), Y(begin.at[1]) - Y(s.at?.[1] ?? -99)) > 1) o += dot(begin.at, "begin", 5);
  if (s.at) o += dot(s.at, "here", 6);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${box.dataset.label}">${o}</svg>`;
}

for (const t of T.problems) {
  const id = t.id, lab = LABS[id], keys = Object.keys(lab.c), pick = (key) => Array.isArray(lab.c[key][0]);
  const start = Object.fromEntries(keys.map((key) => [key, lab.c[key].at(pick(key) ? 1 : 3)])), raw = { ...start }, eased = { ...start };
  const live = document.querySelector(`#${id} .live`), say = $(`${id}-say`), work = $(`${id}-work`), chart = $(`${id}-plot`);
  const first = lab.m(start), input = (key) => $(`${id}-${key}`);
  let ref = { ...raw }, refKey = null, frame = 0, last = 0, clock = 0, seen = false;
  live.closest("svg").querySelector(".base").innerHTML = F[id].base;
  for (const key in lab.out) $(`${id}-b-${key}`).innerHTML = lab.out[key][1](lab.out[key][0](first, start), t);

  function tick(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    let moving = false;
    for (const key of keys) {
      if (pick(key) || calm.matches || lab.snap?.includes(key)) { eased[key] = raw[key]; continue; }
      const gap = raw[key] - eased[key], span = lab.c[key][1] - lab.c[key][0];
      if (Math.abs(gap) < span * 1e-3) eased[key] = raw[key]; else { eased[key] += gap * (1 - Math.exp(-dt / 0.13)); moving = true; }
    }
    const o = lab.m(eased);
    if (F[id].alive && !calm.matches && seen && o.count) { clock += dt; moving = true; }
    live.innerHTML = F[id].draw(lab.d ? lab.d(eased) : eased, o, clock);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };

  function compare(o) {
    const before = lab.m(ref), up = [], down = [], same = [];
    for (const key in lab.out) {
      const get = lab.out[key][0], a = get(before, ref), b = get(o, raw), moved = a !== b && !(Math.abs(b - a) <= Math.abs(a) * 1e-6), cell = $(`${id}-n-${key}`);
      cell.parentElement.dataset.dir = moved ? (b > a ? "up" : "down") : "";
      (moved ? (b > a ? up : down) : same).push(t.out[key].replace(/<sub>.*?<\/sub>|<[^>]+>/g, ""));
    }
    const list = (a) => new Intl.ListFormat(T.lang).format(a.map((x) => x[0].toLowerCase() + x.slice(1)).map((x) => x.replace(/^q\b/, "Q")));
    return [[up, U.up], [down, U.down], [same, U.same]].filter(([a]) => a.length).map(([a, w]) => `${list(a)} ${w}`).join("; ");
  }
  function show(changed) {
    const o = lab.m(raw);
    for (const key of keys) {
      if (pick(key)) { for (const el of document.querySelectorAll(`input[name="${id}-${key}"]`)) el.checked = el.value === raw[key]; continue; }
      const v = lab.c[key][4](raw[key]); $(`${id}-${key}-v`).innerHTML = v; input(key).setAttribute("aria-valuetext", v); input(key).value = raw[key];
    }
    for (const key in lab.out) $(`${id}-n-${key}`).innerHTML = lab.out[key][1](lab.out[key][0](o, raw), t);
    if (changed) { const name = t.controls[changed].replace(/<sub>.*?<\/sub>|<[^>]+>/g, "").split(",")[0], text = compare(o), move = pick(changed) ? `${name}: ${t.options[changed][raw[changed]]}` : `${name} ${raw[changed] > ref[changed] ? U.up : raw[changed] < ref[changed] ? U.down : U.same}`; say.textContent = `${move}. ${text[0].toUpperCase()}${text.slice(1)}. ${lab.tell?.(o, raw, t) || ""}`; }
    work.innerHTML = lab.work(o, raw).map((x) => `<li>${x}</li>`).join("");
    plot(chart, lab.plot(raw, o), lab.plot(start, first));
    saved[id] = { ...raw }; run();
  }
  for (const key of keys) {
    if (pick(key)) { for (const el of document.querySelectorAll(`input[name="${id}-${key}"]`)) el.addEventListener("change", () => { ref = { ...raw }; refKey = null; raw[key] = el.value; show(key); }); continue; }
    input(key).addEventListener("input", () => { if (refKey !== key) { ref = { ...raw }; refKey = key; } raw[key] = +input(key).value; show(key); });
    input(key).addEventListener("change", () => { refKey = null; });
  }
  const jump = (to) => { ref = { ...raw }; refKey = null; Object.assign(raw, to); show(); const text = compare(lab.m(raw)); say.textContent = `${text[0].toUpperCase()}${text.slice(1)}. ${lab.tell?.(lab.m(raw), raw, t) || ""}`; };
  $(`${id}-reset`).addEventListener("click", () => jump(start));
  for (const b of document.querySelectorAll(`#${id} [data-preset]`)) b.addEventListener("click", () => { const p = lab.presets[b.dataset.preset]; jump(typeof p === "function" ? p(raw) : p); });
  for (const kind of ["predict", "check"]) for (const box of document.querySelectorAll(`input[name="${id}-${kind}"]`)) box.addEventListener("change", () => { const a = t[kind].options[+box.value], out = $(`${id}-${kind}-a`); out.innerHTML = `<b>${a.right ? U.right : U.wrong}</b> ${a.why}`; out.dataset.right = a.right; });
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) run(); }).observe(live.closest(".fig"));
  new ResizeObserver(() => plot(chart, lab.plot(raw, lab.m(raw)), lab.plot(start, first))).observe(chart);
  show();
}
