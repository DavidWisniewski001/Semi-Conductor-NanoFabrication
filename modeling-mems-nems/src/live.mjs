// What happens in the browser: controls, results, steps, charts, questions.
export function start(M, T, LABS, FIGS) {
  const $ = (id) => document.getElementById(id), U = T.ui, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const plain = (s) => String(s).replace(/<sup>(.*?)<\/sup>/g, "^$1").replace(/<[^>]+>/g, "");

  function chart(box, s, first, names, title) {
    const W = Math.max(280, box.clientWidth), H = 250, l = 62, r = 16, t = 16, b = 30;
    const X = (x) => l + (x - s.x[0]) / (s.x[1] - s.x[0]) * (W - l - r), Y = (y) => t + (1 - (y - s.y[0]) / (s.y[1] - s.y[0])) * (H - t - b), f1 = (v) => clamp(v, -2000, 4000).toFixed(1);
    let o = `<clipPath id="${box.id}-c"><rect x="${l}" y="${t - 4}" width="${W - l - r + 2}" height="${H - t - b + 6}"/></clipPath>`;
    for (const [y, n] of s.yt) o += `<path class="grid" d="M${l} ${f1(Y(y))}H${W - r}"/><text x="${l - 8}" y="${f1(Y(y) + 5)}" text-anchor="end">${n}</text>`;
    s.xt.forEach(([x, n], i) => { const p = X(x); o += `<path class="grid" d="M${f1(p)} ${H - b}v5"/><text x="${f1(p)}" y="${H - 8}" text-anchor="${p > W - r - 24 ? "end" : "middle"}">${n}</text>`; });
    if (s.v) o += `<path class="mark" d="M${f1(X(s.v[0]))} ${t}V${H - b}"/><text class="tag" x="${f1(X(s.v[0]) - 6)}" y="${t + 12}" text-anchor="end">${s.v[1]}</text>`;
    let tags = "";
    for (const q of s.lines) {
      o += `<path clip-path="url(#${box.id}-c)" class="line ${q.cls || ""}" d="M${q.p.map(([x, y]) => `${f1(X(x))} ${f1(Y(y))}`).join("L")}"/>`;
      const name = q.name && names[q.name]; if (!name) continue;
      // label at the point a given share of the way across the visible part of the line
      const seen = q.p.map(([x, y]) => [X(x), Y(y)]).filter(([x, y]) => x >= l - 1 && x <= W - r + 1 && y >= t - 1 && y <= H - b + 1); if (seen.length < 2) { continue; }
      const i = q.at * (seen.length - 1), j = Math.min(seen.length - 2, Math.floor(i)), u = i - j, x = seen[j][0] + (seen[j + 1][0] - seen[j][0]) * u, y = seen[j][1] + (seen[j + 1][1] - seen[j][1]) * u, wide = name.length * 7.4;
      const rise = seen[j + 1][1] < seen[j][1] - 0.01, left = q.side < 0 && rise;
      tags += `<text class="tag" x="${f1(clamp(left ? x - 8 : x + 8, left ? l + wide + 4 : l + 4, left ? W - r : W - r - wide))}" y="${f1(clamp(y + (q.side < 0 ? -9 : 20), t + 12, H - b - 6))}" text-anchor="${left ? "end" : "start"}">${name}</text>`;
    }
    const dot = (p, cls, rad) => p && p[0] >= s.x[0] - 1e-9 && p[0] <= s.x[1] + 1e-9 ? `<circle class="${cls}" cx="${f1(X(p[0]))}" cy="${f1(clamp(Y(p[1]), t, H - b))}" r="${rad}"/>` : "";
    o += tags + dot(first.at, "begin", 5) + dot(s.open, "begin tipping", 5) + dot(s.also, "here", 5) + dot(s.at, "here", 7);
    if (s.at && (s.at[0] < s.x[0] || s.at[0] > s.x[1])) o += `<text class="tag" x="${W - r}" y="${H - b - 10}" text-anchor="end">${U.you}: ${U.off}</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${title}">${o}</svg>`;
  }

  for (const t of T.problems) {
    const id = t.id, lab = LABS[id], keys = Object.keys(lab.c), pick = (k) => Array.isArray(lab.c[k][0]);
    const begin = Object.fromEntries(keys.map((k) => [k, pick(k) ? lab.c[k][1] : lab.c[k][3]])), raw = { ...begin };
    const input = (k) => pick(k) ? document.querySelectorAll(`input[name="${id}-${k}"]`) : $(`${id}-${k}`);
    const first = lab.m(begin), say = $(`${id}-say`), msg = $(`${id}-msg`), box = $(`${id}-plot`), svg = document.querySelector(`#${id} .fig svg`);
    const move = FIGS[id].mount(svg, t);
    let ref = { ...raw }, active = null;

    function put() {
      if (lab.range) for (const [k, m] of Object.entries(lab.range(raw))) { const el = $(`${id}-${k}`); el.min = -m; el.max = m; raw[k] = clamp(raw[k], -m, m); }
      for (const k of keys) if (pick(k)) input(k).forEach((e) => { e.checked = e.value === raw[k]; }); else input(k).value = raw[k];
    }
    function compare() {
      const a = lab.m(ref), b = lab.m(raw), up = [], down = [], same = [];
      for (const k in lab.out) {
        const p = lab.out[k][0](a, ref), q = lab.out[k][0](b, raw), row = $(`${id}-now-${k}`).parentElement, both = Number.isFinite(p) && Number.isFinite(q);
        const moved = both ? Math.abs(q - p) > Math.abs(p) * 1e-6 : p !== q;
        row.dataset.dir = both && moved ? (q > p ? "up" : "down") : "";
        if (both) (moved ? q > p ? up : down : same).push(plain(t.out[k]).replace(/^(?!Q)./, (c) => c.toLowerCase()));
      }
      const list = (x) => new Intl.ListFormat(T.lang).format(x);
      return [[up, U.up], [down, U.down], [same, U.same]].filter(([x]) => x.length).map(([x, w]) => `${list(x)} ${w}`).join("; ");
    }
    function show(cause) {
      const o = lab.m(raw);
      for (const k of keys) if (!pick(k)) { const v = lab.c[k][4](raw[k]); $(`${id}-${k}-v`).innerHTML = v; input(k).setAttribute("aria-valuetext", plain(v)); }
      for (const k in lab.out) $(`${id}-now-${k}`).innerHTML = lab.out[k][1](lab.out[k][0](o, raw));
      const [kind, words] = lab.msg(o, raw); msg.innerHTML = words; msg.dataset.kind = kind;
      const diff = compare(); if (cause !== undefined) say.textContent = `${cause}${diff}.`;
      $(`${id}-work`).innerHTML = lab.work(o, raw).map((x) => `<li>${x}</li>`).join("");
      draw(); move({ ...raw }, o);
    }
    const draw = () => chart(box, lab.plot(raw, lab.m(raw)), lab.plot(begin, first), t.lines, t.plot);
    const label = (k) => plain(t.controls[k]).replace(/, [^,]*$/, "");
    for (const k of keys) {
      if (pick(k)) input(k).forEach((e) => e.addEventListener("change", () => { ref = { ...raw }; active = null; raw[k] = e.value; put(); show(`${t.choices[k][raw[k]]}: `); }));
      else {
        input(k).addEventListener("input", () => { if (active !== k) { ref = { ...raw }; active = k; } raw[k] = +input(k).value; const d = raw[k] - ref[k]; show(d ? `${label(k)} ${d > 0 ? U.up : U.down}: ` : `${label(k)}: `); });
        input(k).addEventListener("change", () => { active = null; });
      }
    }
    const jump = (to, words) => { ref = { ...raw }; active = null; Object.assign(raw, to); put(); show(words); };
    $(`${id}-reset`).addEventListener("click", () => jump(begin, `${U.back} `));
    document.querySelectorAll(`#${id} [data-preset]`).forEach((b) => b.addEventListener("click", () => { const p = lab.presets[b.dataset.preset]; jump(typeof p === "function" ? p(raw) : p, `${b.textContent}: `); }));
    for (const kind of ["predict", "check"]) document.querySelectorAll(`input[name="${id}-${kind}"]`).forEach((e) => e.addEventListener("change", () => { const a = t[kind].options[+e.value], out = $(`${id}-${kind}-a`); out.innerHTML = `<b>${a.right ? U.right : U.wrong}</b> ${a.why}`; out.dataset.right = !!a.right; }));
    let wide = 0; new ResizeObserver(() => { if (box.clientWidth !== wide) { wide = box.clientWidth; draw(); } }).observe(box);
    put(); show();
  }
}
