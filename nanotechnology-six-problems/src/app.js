const F = makeFigs(kit, M, T.figs), $ = (id) => document.getElementById(id), U = T.ui;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const nf = (d) => new Intl.NumberFormat(T.lang, { maximumFractionDigits: d });
const sci = (x, d = 1) => { let e = Math.floor(Math.log10(x)), m = +(x / 10 ** e).toFixed(d); if (m >= 10) { m = 1; e++; } return (m === 1 ? "" : m + " × ") + "10<sup>" + String(e).replace("-", "−") + "</sup>"; };
const num = (x) => x === 0 ? "0" : x >= 1e7 || x < 1e-3 ? sci(x) : x >= 100 ? nf(0).format(x) : nf(x >= 10 ? 1 : x >= 1 ? 2 : 4).format(+x.toPrecision(3));
const exact = (x) => x < 1e10 ? nf(0).format(Math.round(x)) : sci(x);
const len = (m) => { const nm = m * 1e9; return nm < 1000 ? num(+nm.toPrecision(3)) + " nm" : nm < 1e6 ? num(nm / 1e3) + " µm" : nm < 1e7 ? num(nm / 1e6) + " mm" : nm < 1e9 ? num(nm / 1e7) + " cm" : num(nm / 1e9) + " m"; };
const pct = (x) => x < 1e-4 ? sci(x * 100) + "%" : nf(x < 0.01 ? 2 : x < 0.1 ? 1 : 0).format(x * 100) + "%";
const ohm = (r) => r >= 1e6 ? num(r / 1e6) + " MΩ" : r >= 1e3 ? num(r / 1e3) + " kΩ" : num(r) + " Ω";
const amp = (i) => i >= 1 ? num(i) + " A" : i >= 1e-3 ? num(i * 1e3) + " mA" : i >= 1e-6 ? num(i * 1e6) + " µA" : num(i * 1e9) + " nA";
const time = (s) => { const y = s / M.YEAR; return s < 1e-3 ? num(s) + " s" : s < 120 ? num(s) + " s" : s < 7200 ? num(s / 60) + " min" : s < 172800 ? num(s / 3600) + " hours" : y < 2 ? num(s / 86400) + " days" : y < 1e6 ? num(y) + " years" : y < 1e9 ? num(y / 1e6) + " million years" : y < 1e13 ? nf(1).format(y / 1e9) + " billion years" : sci(y) + " years"; };
const money = (b) => "$" + nf(b < 10 ? 1 : 0).format(b) + " billion";
const L10 = Math.log10, p10 = (x) => 10 ** x, tens = (a, b, f = (e) => "10" + sup(e), step = 1) => { const r = []; for (let e = a; e <= b; e += step) r.push([e, f(e)]); return r; };
const sup = (e) => String(e).replace(/./g, (c) => ({ "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" })[c]);
const D0 = L10(0.29), D1 = L10(130), A9 = L10(0.9144);
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;

// c: slider -> [min, max, step, start, format]. m: slider values -> model inputs. d: -> drawing inputs.
const LABS = {
  cube: {
    c: { n: [0, 29, 1, 2, (x) => x], a0: [-1, A9, "any", A9, (x) => len(p10(x))] },
    m: (r) => M.cube({ n: r.n, a0: p10(r.a0) }), d: (r) => r,
    fix: (r) => ({ n: M.maxCuts(p10(r.a0)) }),
    presets: { a: { n: 2, a0: A9 }, b: (r) => ({ n: Math.ceil(Math.log2(p10(r.a0) * 1e7)) }), c: (r) => ({ n: M.maxCuts(p10(r.a0)) }) },
    out: { edge: [(o) => o.edge, len], pieces: [(o) => o.pieces, exact], area: [(o) => o.area, (x) => num(x) + " m²"], surface: [(o) => o.surface, pct], mass: [(o, r) => 19300 * p10(r.a0) ** 3, (x) => num(x) + " kg"] },
    work: (o, r) => [`<i>a</i> = ${frac(len(p10(r.a0)), "2<sup>" + r.n + "</sup>")} = <b>${len(o.edge)}</b>`, `pieces = 8<sup>${r.n}</sup> = <b>${exact(o.pieces)}</b>`, `<i>S</i> = 6 × (${num(p10(r.a0))} m)² × 2<sup>${r.n}</sup> = <b>${num(o.area)} m²</b>`, `atoms along one side = ${len(o.edge)} ÷ 0.257 nm = <b>${num(o.across)}</b>`, `share on the surface = 1 − ${frac("(" + num(o.across) + " − 2)³", "(" + num(o.across) + ")³")} = <b>${pct(o.surface)}</b>`],
    plot: (r, o) => ({ x: [0, 4], xt: [[0, "1 nm"], [1, "10 nm"], [2, "100 nm"], [3, "1 µm"], [4, "10 µm"]], y: [0, 1], yt: [[0, "0%"], [0.5, "50%"], [1, "100%"]], lines: [{ f: (x) => M.cube({ n: 0, a0: p10(x - 9) }).surface }], at: [L10(o.nm), o.surface], off: o.nm > 1e4 }),
  },
  moore: {
    c: { t: [0, 18, 0.5, 15, (x) => nf(1).format(x) + " years"], p: [18, 36, 1, 18, (x) => x + " months"] },
    m: (r) => M.moore(r), d: (r) => r, presets: { a: { t: 15, p: 18 }, b: { t: 15, p: 32 } },
    out: { count: [(o) => o.count, exact], feature: [(o) => o.feature, (x) => num(x) + " nm"], cost: [(o) => o.cost, money], year: [(o) => o.year, (x) => Math.floor(x)] },
    work: (o, r) => [`halvings = 12 × ${r.t} ÷ ${r.p} = <b>${num(o.gens)}</b>`, `<i>N</i> = 2<sup>${num(o.gens)}</sup> = <b>${exact(o.count)}</b>`, `<i>L</i> = ${frac("350 nm", "√" + exact(o.count))} = <b>${num(o.feature)} nm</b>`, `<i>C</i> = $2 billion × √${exact(o.count)} = <b>${money(o.cost)}</b>`],
    plot: (r) => ({ x: [1995, 2013], xt: [[1995, "1995"], [2001, "2001"], [2007, "2007"], [2013, "2013"]], y: [L10(4), L10(400)], yt: [[1, "10 nm"], [2, "100 nm"]], lines: [{ f: (x) => L10(M.moore({ t: x - 1995, p: r.p }).feature) }], dots: [[1995, 350], [2003, 100], [2010, 50]].map(([a, b]) => [a, L10(b)]), at: [1995 + r.t, L10(M.moore(r).feature)] }),
  },
  wire: {
    c: { d: [D0, D1, "any", D1, (x) => num(p10(x)) + " nm"], l: [0, 3, "any", 3, (x) => len(p10(x) * 1e-9)], v: [1, 100, 1, 10, (x) => x + " mV"] },
    m: (r) => M.wire({ v: r.v / 1000, d: p10(r.d), l: p10(r.l) }), d: (r) => ({ v: r.v / 1000, d: p10(r.d), l: p10(r.l) }),
    presets: { a: { d: D1, l: 3, v: 10 }, b: { d: D0, l: 0, v: 10 } },
    out: { r: [(o) => o.r, ohm], ohm: [(o) => o.bulk, ohm], share: [(o) => o.share, pct], lanes: [(o) => o.lanes, exact], i: [(o) => o.i, amp], perSecond: [(o) => o.perSecond, num] },
    work: (o, r) => [`everyday part = ${frac("24.4 Ω·nm × " + num(p10(r.l)) + " nm", "(" + num(p10(r.d)) + " nm)²")} = <b>${ohm(o.bulk)}</b>`, `lanes <i>M</i> ≈ 144 × ${num(o.area)} ÷ 4π = <b>${exact(o.lanes)}</b>`, `ends = 12.9 kΩ ÷ ${exact(o.lanes)} = <b>${ohm(o.contact)}</b>`, `<i>R</i> = ${ohm(o.bulk)} + ${ohm(o.contact)} = <b>${ohm(o.r)}</b>`, `<i>I</i> = ${r.v} mV ÷ ${ohm(o.r)} = <b>${amp(o.i)}</b>`],
    plot: (r, o) => { const g = (l) => M.wire({ v: 0.01, d: p10(r.d), l: p10(l) }), lo = Math.floor(L10(g(0).bulk)), hi = Math.ceil(L10(g(3).r)); return { x: [0, 3], xt: [[0, "1 nm"], [1, "10 nm"], [2, "100 nm"], [3, "1 µm"]], y: [lo, hi], yt: tens(lo, hi, (e) => ohm(p10(e))), lines: [{ f: (l) => L10(g(l).bulk), dim: true, label: "everyday formula" }, { f: (l) => L10(g(l).r), label: "with the ends", up: true }], at: [r.l, L10(o.r)] }; },
  },
  dot: {
    c: { d: [2, 7, 0.1, 4, (x) => nf(1).format(x) + " nm"], lamp: [365, 650, 5, 400, (x) => x + " nm"] },
    m: (r) => M.dot(r), d: (r) => r, presets: { a: { d: 4, lamp: 400 }, b: { lamp: 530 } },
    out: { wave: [(o) => o.wave, (x) => nf(0).format(x) + " nm"], energy: [(o) => o.energy, (x) => x.toFixed(2) + " eV"], extra: [(o) => o.extra, (x) => x.toFixed(2) + " eV"], lampE: [(o) => o.lampE, (x) => x.toFixed(2) + " eV"], glows: [(o) => +o.glows, (x, t) => x ? t.yes : t.no, true] },
    work: (o, r) => [`measured curve at ${nf(1).format(r.d)} nm: λ = <b>${nf(0).format(o.wave)} nm</b>`, `<i>E</i> = 1240 ÷ ${nf(0).format(o.wave)} = <b>${o.energy.toFixed(2)} eV</b>`, `from size = ${o.energy.toFixed(2)} − 1.74 = <b>${o.extra.toFixed(2)} eV</b>`, `lamp photon = 1240 ÷ ${r.lamp} = <b>${o.lampE.toFixed(2)} eV</b>`, `${o.lampE.toFixed(2)} ${o.glows ? "&gt;" : "≤"} ${o.energy.toFixed(2)}, so the dot ${o.glows ? "<b>glows</b>" : "<b>stays dark</b>"}`],
    plot: (r, o) => ({ x: [2, 7], xt: [2, 3, 4, 5, 6, 7].map((d) => [d, d + " nm"]), y: [350, 700], yt: [[400, "400 nm"], [500, "500"], [600, "600"], [700, "700"]], lines: [{ f: (d) => M.dot({ d, lamp: 400 }).wave }], h: [r.lamp, "lamp"], at: [r.d, o.wave] }),
  },
  build: {
    c: { rate: [0, 15, 1, 6, (x) => exact(p10(x))], machines: [0, 15, 0.1, 0, (x) => exact(p10(x))], moles: [-15, 2, 1, 0, (x) => sci(M.NA * p10(x))] },
    m: (r) => M.build({ moles: p10(r.moles), rate: p10(r.rate), machines: p10(r.machines) }), d: (r) => r,
    presets: { a: { rate: 6, machines: 0, moles: 0 }, b: { rate: 9, machines: 0, moles: 0 }, c: { rate: 6, machines: 12.9, moles: 0 } },
    out: { seconds: [(o) => o.seconds, time], age: [(o) => o.years / 13.8e9, (x) => (x >= 1e-3 ? num(x) : sci(x)) + " times"], atoms: [(o) => o.atoms, (x) => sci(x)], forADay: [(o) => Math.max(1, o.forADay), exact] },
    work: (o, r) => [`together = ${sci(p10(r.rate))} × ${exact(p10(r.machines))} = <b>${sci(p10(r.rate + r.machines))} atoms a second</b>`, `<i>t</i> = ${sci(o.atoms)} ÷ ${sci(p10(r.rate + r.machines))} = <b>${o.seconds >= 1e4 || o.seconds < 1e-3 ? sci(o.seconds) : num(o.seconds)} s</b>`, `÷ 3.16 × 10<sup>7</sup> s a year = <b>${o.years < 1 ? sci(o.years) + " years" : time(o.seconds)}</b>`, `for one day = ${frac(sci(o.atoms), sci(p10(r.rate)) + " × 86,400")} = <b>${exact(Math.max(1, Math.ceil(o.forADay)))} machine${o.forADay <= 1 ? "" : "s"}</b>`],
    plot: (r, o) => { const g = (m) => L10(M.build({ moles: p10(r.moles), rate: p10(r.rate), machines: p10(m) }).seconds), hi = Math.max(6, Math.ceil(g(0))), lo = Math.min(4, Math.floor(g(15))), st = Math.ceil((hi - lo) / 5); return { x: [0, 15], xt: tens(0, 15, (e) => e ? "10" + sup(e) : "1", 5), y: [lo, hi], yt: tens(Math.ceil(lo / st) * st, hi, (e) => "10" + sup(e) + " s", st), lines: [{ f: g }], h: [L10(86400), "one day"], at: [r.machines, g(r.machines)] }; },
  },
  probe: {
    c: { n: [1, 15, 1, 6, (x) => x + (x === 1 ? " letter" : " letters")], tested: [0, 10, 1, 0, (x) => exact(p10(x))], wrong: [0, 3, 1, 0, (x) => x] },
    m: (r) => M.probe({ n: Math.round(r.n), wrong: Math.round(r.wrong), tested: p10(r.tested) }), d: (r) => r, snap: ["n", "wrong"],
    presets: { a: { n: 6, tested: 0, wrong: 0 }, b: { n: 15, tested: 0, wrong: 0 }, c: { n: 7, tested: 0, wrong: 0 } },
    out: { combos: [(o) => o.combos, exact], chance: [(o) => 1 / o.combos, (x) => "1 in " + exact(1 / x)], expected: [(o) => o.expected, num], mass: [(o) => o.mass, (x) => sci(x) + " g"], binds: [(o) => +o.binds, (x, t) => x ? t.yes : t.no, true] },
    work: (o, r) => [`strand ${o.strand}, probe ${o.probe}`, `<i>W</i> = 4<sup>${r.n}</sup> = <b>${exact(o.combos)}</b>`, `<i>F</i> = ${frac(exact(p10(r.tested)), exact(o.combos))} = <b>${num(o.expected)}</b>`, `chance of at least one = 1 − e<sup>−<i>F</i></sup> = <b>${pct(o.any)}</b>`, `mass = ${r.n} × 1.08 × 10<sup>−21</sup> g = <b>${sci(o.mass)} g</b>`],
    plot: (r) => { const g = (n) => r.tested - n * L10(4), hi = Math.ceil(g(1) + 0.5), lo = Math.floor(g(15)), st = 3; return { x: [1, 15], xt: [1, 3, 6, 9, 12, 15].map((n) => [n, String(n)]), y: [lo, hi], yt: tens(Math.ceil(lo / st) * st, hi, (e) => e ? "10" + sup(e) : "1", st), lines: [{ f: g }], h: hi > 0.4 ? [0, "one false match"] : null, at: [r.n, g(r.n)] }; },
  },
};

const saved = {}, answers = {};
function plot(box, s, begin) {
  const W = Math.max(260, box.clientWidth), H = 230, l = 58, r = 14, t = 14, b = 30;
  const X = (x) => l + (x - s.x[0]) / (s.x[1] - s.x[0]) * (W - l - r), Y = (y) => t + (1 - (y - s.y[0]) / (s.y[1] - s.y[0])) * (H - t - b);
  let o = "";
  for (const [y, n] of s.yt) o += `<path class="grid" d="M${l} ${Y(y).toFixed(1)}H${W - r}"/><text x="${l - 8}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end">${n}</text>`;
  s.xt.forEach(([x, n], i) => { o += `<text x="${X(x).toFixed(1)}" y="${H - 8}" text-anchor="${i === s.xt.length - 1 ? "end" : i ? "middle" : "start"}">${n}</text>`; });
  if (s.h && s.h[0] >= s.y[0] && s.h[0] <= s.y[1]) o += `<path class="ref" d="M${l} ${Y(s.h[0]).toFixed(1)}H${W - r}"/><text class="tag" x="${W - r}" y="${(Y(s.h[0]) - 6).toFixed(1)}" text-anchor="end">${s.h[1]}</text>`;
  for (const q of s.lines) {
    const pts = Array.from({ length: 81 }, (_, i) => s.x[0] + (s.x[1] - s.x[0]) * i / 80).map((x) => `${X(x).toFixed(1)} ${Y(q.f(x)).toFixed(1)}`);
    o += `<path class="line${q.dim ? " dim" : ""}" d="M${pts.join("L")}"/>`;
    if (q.label) { const x = s.x[0] + (s.x[1] - s.x[0]) * (q.up ? 0.04 : 0.42), y = Y(q.f(x)); o += `<text class="tag" x="${X(x).toFixed(1)}" y="${(q.up ? y - 9 : y + 20).toFixed(1)}">${q.label}</text>`; }
  }
  for (const [x, y] of s.dots || []) o += `<circle class="seen" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4"/>`;
  if (begin && !begin.off) o += `<circle class="begin" cx="${X(begin.at[0]).toFixed(1)}" cy="${Math.min(H - b, Math.max(t, Y(begin.at[1]))).toFixed(1)}" r="5"/>` + (Math.hypot(X(begin.at[0]) - X(s.at[0]), Y(begin.at[1]) - Y(s.at[1])) > 40 || s.off ? `<text class="tag" x="${(X(begin.at[0]) - 9).toFixed(1)}" y="${(Math.min(H - b, Math.max(t, Y(begin.at[1]))) + 18).toFixed(1)}" text-anchor="${X(begin.at[0]) > l + 60 ? "end" : "start"}">${U.begin}</text>` : "");
  if (s.off) o += `<text class="tag" x="${W - r}" y="${t + 16}" text-anchor="end">${U.off}</text>`; else o += `<circle class="here" cx="${X(s.at[0]).toFixed(1)}" cy="${Y(s.at[1]).toFixed(1)}" r="6"/>`;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${box.dataset.label}">${o}</svg>`;
}

for (const t of T.problems) {
  const id = t.id, lab = LABS[id], keys = Object.keys(lab.c), input = Object.fromEntries(keys.map((k) => [k, $(`${id}-${k}`)]));
  const start = Object.fromEntries(keys.map((k) => [k, lab.c[k][3]])), raw = { ...start }, eased = { ...start };
  const live = document.querySelector(`#${id} .live`), say = $(`${id}-say`), work = $(`${id}-work`), chart = $(`${id}-plot`), stage = document.querySelector(`#${id} .fig`);
  const first = lab.m(start);
  let ref = { ...raw }, refKey = null, frame = 0, last = 0, clock = 0, open = 0, seen = false;
  live.closest("svg").querySelector(".base").innerHTML = F[id].base;
  for (const k in lab.out) $(`${id}-b-${k}`).innerHTML = lab.out[k][1](lab.out[k][0](first, start), t);

  function paint() { const o = lab.m(eased); live.innerHTML = F[id].draw({ ...lab.d(eased), open }, o, clock); }
  function tick(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
    let moving = false;
    for (const k of keys) {
      const gap = raw[k] - eased[k], span = lab.c[k][1] - lab.c[k][0];
      if (calm.matches || lab.snap?.includes(k) || Math.abs(gap) < span * 1e-3) eased[k] = raw[k]; else { eased[k] += gap * (1 - Math.exp(-dt / 0.14)); moving = true; }
    }
    if (open > 0.05 && !calm.matches) { open *= Math.exp(-dt / 0.16); moving = true; } else open = 0;
    const idle = F[id].alive && !calm.matches && seen;
    if (idle) { clock += dt; moving = true; }
    paint();
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };

  function words(o) {
    const before = lab.m(ref), up = [], down = [], same = [];
    for (const k in lab.out) {
      const [get, , flag] = lab.out[k], a = get(before, ref), b = get(o, raw), name = t.out[k], moved = Math.abs(b - a) > Math.abs(a) * 1e-9, cell = $(`${id}-n-${k}`);
      cell.parentElement.dataset.dir = moved ? b > a ? "up" : "down" : "";
      if (flag) continue;
      (moved ? b > a ? up : down : same).push(name.toLowerCase());
    }
    const list = (a) => new Intl.ListFormat(T.lang).format(a), bits = [];
    if (up.length) bits.push(`${list(up)} ${U.up}`); if (down.length) bits.push(`${list(down)} ${U.down}`); if (same.length) bits.push(`${list(same)} ${U.same}`);
    return bits.join("; ");
  }
  function show(changed) {
    if (lab.fix) for (const [k, max] of Object.entries(lab.fix(raw))) { input[k].max = max; raw[k] = Math.min(raw[k], max); input[k].value = raw[k]; }
    const o = lab.m(raw);
    for (const k of keys) { const v = lab.c[k][4](raw[k]); $(`${id}-${k}-v`).innerHTML = v; input[k].setAttribute("aria-valuetext", String(v).replace(/<sup>(.*?)<\/sup>/g, " to the power $1")); }
    for (const k in lab.out) $(`${id}-n-${k}`).innerHTML = lab.out[k][1](lab.out[k][0](o, raw), t);
    if (changed) { const dir = raw[changed] - ref[changed], text = words(o); if (dir) say.textContent = `${t.controls[changed].replace(/<[^>]+>|,.*$/g, "")} ${dir > 0 ? U.up : U.down}: ${text}.`; }
    work.innerHTML = lab.work(o, raw).map((x) => `<li>${x}</li>`).join("");
    plot(chart, lab.plot(raw, o), lab.plot(start, first));
    saved[id] = { ...raw };
    run();
  }
  for (const k of keys) {
    input[k].addEventListener("input", () => { if (refKey !== k) { ref = { ...raw }; refKey = k; } if (lab.snap?.includes(k)) open = 22; raw[k] = +input[k].value; show(k); });
    input[k].addEventListener("change", () => { refKey = null; });
  }
  const jump = (to) => { ref = { ...raw }; refKey = null; Object.assign(raw, to); if (lab.snap?.some((k) => ref[k] !== raw[k])) open = 22; for (const k of keys) input[k].value = raw[k]; show(); const text = words(lab.m(raw)); say.textContent = text ? text[0].toUpperCase() + text.slice(1) + "." : U.start; };
  $(`${id}-reset`).addEventListener("click", () => { jump(start); });
  for (const b of document.querySelectorAll(`#${id} [data-preset]`)) b.addEventListener("click", () => { const p = lab.presets[b.dataset.preset]; jump(typeof p === "function" ? p(raw) : p); });

  for (const kind of ["predict", "check"]) for (const box of document.querySelectorAll(`input[name="${id}-${kind}"]`)) {
    const answer = () => { const a = t[kind].options[+box.value], out = $(`${id}-${kind}-a`); out.innerHTML = `<b>${a.right ? U.right : U.wrong}</b> ${a.why}`; out.dataset.right = a.right; answers[box.name] = box.value; };
    box.addEventListener("change", answer); box.answer = answer;
  }
  const watch = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen) run(); }); watch.observe(stage);
  const wide = new ResizeObserver(() => plot(chart, lab.plot(raw, lab.m(raw)), lab.plot(start, first))); wide.observe(chart);
  t.restore = (v) => { for (const k of keys) if (Number.isFinite(v?.[k])) raw[k] = eased[k] = v[k]; for (const k of keys) input[k].value = raw[k]; ref = { ...raw }; show(); };
  t.restore();
}
window.claude?.hot?.snapshot(() => ({ saved, answers }));
window.claude?.hot?.ready?.((d) => { for (const t of T.problems) if (d.saved?.[t.id]) t.restore(d.saved[t.id]); for (const [n, v] of Object.entries(d.answers || {})) { const b = document.querySelector(`input[name="${n}"][value="${v}"]`); if (b) { b.checked = true; b.answer(); } } });
