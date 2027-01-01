// The page in the browser: controls, results, plots and questions.
import { T } from './text.en.mjs';
import { PROBLEMS, FIGS } from './lesson.mjs';
import { WIDTH, HEIGHT } from './figs.mjs';
import { plateHtml } from './kit/iso-kit.mjs';
import { sig } from './fmt.mjs';

const $ = (q, r = document) => r.querySelector(q);
const plain = h => String(h).replace(/<[^>]+>/g, '');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const U = T.ui, S = T.sections;
let uid = 0;

function question(q, name, buttonText) {
  const id = `q${++uid}`, box = el('div', 'prose q');
  box.innerHTML = `<h4>${name}</h4><fieldset><legend>${q.q}</legend>${q.opts.map((o, i) => `<label class="opt"><input type="radio" name="${id}" value="${i}"><span>${o}</span></label>`).join('')}</fieldset><button type="button">${buttonText}</button><p class="fb" role="status"></p>`;
  $('button', box).onclick = () => {
    const c = $('input:checked', box), fb = $('.fb', box);
    if (!c) { fb.textContent = U.pick; return; }
    const i = +c.value, ok = i === q.right;
    fb.innerHTML = `<b class="${ok ? 'r' : 'w'}">${ok ? U.right : U.wrong}</b> ${q.why[i]}`;
  };
  for (const r of box.querySelectorAll('input')) r.onchange = () => { $('.fb', box).textContent = ''; };
  return box;
}

// ---------- plots ----------
const ticks = (a, b, n) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw * 0.999), out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v); return { out, dec: Math.max(0, -Math.floor(Math.log10(st) + 1e-9) + (Math.abs(st / p - 2.5) < 1e-6 ? 1 : 0)) }; };
const logTicks = (a, b, n) => { const lo = Math.ceil(Math.log10(a) - 1e-9), hi = Math.floor(Math.log10(b) + 1e-9), st = Math.max(1, Math.ceil((hi - lo) / n)), out = []; for (let e = lo; e <= hi; e += st) out.push(10 ** e); return out; };
const at = (pts, x) => { if (x < pts[0][0] || x > pts.at(-1)[0]) return null; let i = pts.findIndex(p => p[0] >= x); if (i < 1) i = 1; const [a, b] = [pts[i - 1], pts[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };

function makePlot(label) {
  const fig = el('figure', 'plot');
  fig.innerHTML = `<figcaption>${label.title}</figcaption><div class="leg"></div><p class="ax">${label.y}</p><svg height="240" tabindex="0" role="img"></svg><p class="ax x">${label.x}</p><p class="tip" role="status"></p><details><summary>${U.table}</summary><div></div></details>`;
  const svg = $('svg', fig), tip = $('.tip', fig), det = $('details', fig);
  let g = null, w = 0, cur = null, X, Y, box;
  const inv = px => { const f = (px - box.l) / (box.r - box.l); return g.x.log ? g.x.min * (g.x.max / g.x.min) ** f : g.x.min + f * (g.x.max - g.x.min); };
  const fx = v => plain(g.x.show ? g.x.show(v) : sig(v)), fy = v => plain(g.y.show ? g.y.show(v) : sig(v));
  const read = () => {
    $('.cross', svg)?.remove();
    if (cur == null) { tip.textContent = ''; return; }
    svg.insertAdjacentHTML('beforeend', `<line class="vl cross" x1="${X(cur)}" x2="${X(cur)}" y1="${box.t}" y2="${box.b}"/>`);
    tip.textContent = `${fx(cur)}: ` + g.series.map(s => { const v = at(s.pts, cur); return v == null ? null : (s.name ? `${s.name} ` : '') + fy(v); }).filter(Boolean).join(', ');
  };
  const table = () => { if (!det.open || !g) return; const xs = Array.from({ length: 11 }, (_, i) => inv(box.l + (box.r - box.l) * i / 10));
    det.lastElementChild.innerHTML = `<table><thead><tr><th scope="col">${label.x}</th>${g.series.map(s => `<th scope="col">${s.name || label.y}</th>`).join('')}</tr></thead><tbody>${xs.map(x => `<tr><th scope="row">${fx(x)}</th>${g.series.map(s => { const v = at(s.pts, x); return `<td>${v == null ? '' : fy(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`; };
  function draw() {
    if (!g || !w) return;
    const xt = g.x.log ? { out: logTicks(g.x.min, g.x.max, w < 420 ? 4 : 6) } : ticks(g.x.min, g.x.max, w < 420 ? 4 : 6), yt = g.y.log ? { out: logTicks(g.y.min, g.y.max, 5) } : ticks(g.y.min, g.y.max, 5);
    const name = (a, t) => v => a.log ? plain(a.show ? a.show(v) : sig(v)) : v.toFixed(t.dec).replace('-', '−'), nx = name(g.x, xt), ny = name(g.y, yt);
    box = { l: 12 + 7.4 * Math.max(...yt.out.map(v => ny(v).length)), r: w - 14, t: 10, b: 214 };
    const pos = (a, p, q) => v => { const f = a.log ? Math.log(v / a.min) / Math.log(a.max / a.min) : (v - a.min) / (a.max - a.min); return p + (q - p) * f; };
    X = pos(g.x, box.l, box.r); const Yr = pos(g.y, box.b, box.t); Y = v => Math.min(box.b + 400, Math.max(-400, Yr(g.y.log ? Math.max(v, g.y.min / 1e3) : v)));
    const id = `c${++uid}`; let h = `<clipPath id="${id}"><rect x="${box.l}" y="${box.t - 3}" width="${box.r - box.l}" height="${box.b - box.t + 4}"/></clipPath>`;
    for (const v of yt.out) h += `<line class="grid" x1="${box.l}" x2="${box.r}" y1="${Yr(v)}" y2="${Yr(v)}"/><text x="${box.l - 6}" y="${Yr(v) + 4}" text-anchor="end">${ny(v)}</text>`;
    for (const v of xt.out) { const px = X(v), a = px > w - 26 ? 'end' : 'middle'; h += `<line class="axis" x1="${px}" x2="${px}" y1="${box.b}" y2="${box.b + 4}"/><text x="${a === 'end' ? box.r + 6 : px}" y="${box.b + 19}" text-anchor="${a}">${nx(v)}</text>`; }
    h += `<line class="axis" x1="${box.l}" x2="${box.r}" y1="${box.b}" y2="${box.b}"/>`;
    if (g.vline) { const px = X(g.vline.x), left = px > w / 2; h += `<line class="vl" x1="${px}" x2="${px}" y1="${box.t}" y2="${box.b}"/>`; if (g.vline.name) h += `<text x="${px + (left ? -5 : 5)}" y="${box.t + 12}" text-anchor="${left ? 'end' : 'start'}">${g.vline.name}</text>`; }
    for (const s of g.series) h += `<path class="ln c${s.c}" clip-path="url(#${id})" d="M${s.pts.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('L')}"/>`;
    if (g.dot && Number.isFinite(g.dot[1])) h += `<circle class="dot" cx="${X(g.dot[0])}" cy="${Math.min(box.b, Math.max(box.t, Y(g.dot[1])))}" r="6"/>`;
    svg.setAttribute('viewBox', `0 0 ${w} 240`); svg.innerHTML = h;
    $('.leg', fig).innerHTML = g.series.length > 1 ? g.series.map(s => `<span><svg viewBox="0 0 26 10" aria-hidden="true"><path class="ln c${s.c}" d="M0 5H26"/></svg>${s.name}</span>`).join('') : '';
    svg.setAttribute('aria-label', `${label.title}. ${plain(label.y)} / ${plain(label.x)}.` + (g.dot ? ` ${U.now}: ${fx(g.dot[0])}, ${fy(g.dot[1])}.` : ''));
    read(); table();
  }
  svg.onpointermove = e => { if (!g) return; const r = svg.getBoundingClientRect(); cur = inv(Math.min(box.r, Math.max(box.l, (e.clientX - r.left) * w / r.width))); read(); };
  svg.onpointerleave = () => { if (document.activeElement !== svg) { cur = null; read(); } };
  svg.onblur = () => { cur = null; read(); };
  svg.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const p = cur == null ? (box.l + box.r) / 2 : X(cur) + d * (box.r - box.l) / 40; cur = inv(Math.min(box.r, Math.max(box.l, p))); read(); };
  det.ontoggle = table;
  new ResizeObserver(() => { const n = Math.round(svg.clientWidth); if (n && n !== w) { w = n; draw(); } }).observe(svg);
  return { fig, set: d => { g = d; draw(); } };
}

// ---------- machines ----------
const still = matchMedia('(prefers-reduced-motion: reduce)'), light = matchMedia('(prefers-color-scheme: light)'), machines = [];
let paused = still.matches;
function setPaused(v) { paused = v; for (const m of machines) { m.button.textContent = v ? U.play : U.pause; m.run(); } }
still.addEventListener('change', () => setPaused(still.matches));
light.addEventListener('change', () => { for (const m of machines) m.box.dataset.theme = light.matches ? 'light' : 'dark'; });
function makeMachine(p, n, state, out) {
  const f = FIGS[p.id], t = T.p[p.id].fig, box = el('div', 'iso fig'), main = p.outputs.find(o => o.main); box.dataset.theme = light.matches ? 'light' : 'dark';
  box.innerHTML = plateHtml({ fig: `${U.fig} ${n}`, title: t.title, hint: U.figHint, keys: [{ mark: 'lit', label: t.keys[0] }, { mark: 'raised', label: t.keys[1] }, { mark: 'dim', label: U.figBook }], caption: t.caption,
    body: `<div class="iso-stage"><svg class="iso-svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${t.alt}"><g></g><g></g><g></g></svg></div>` });
  const button = el('button', 'motion', paused ? U.play : U.pause); button.type = 'button'; button.onclick = () => setPaused(!paused); box.append(button);
  const [back, mid, front] = box.querySelectorAll('.iso-stage svg > g'), say = $('[data-readout]', box);
  const book = f.pose(state, out); let now = book, goal = book, phase = 1.1, frame = 0, last = 0, visible = false, moving = false;
  const scene = () => { const s = f.scene(now, book); back.innerHTML = s.back; front.innerHTML = s.front; }, live = () => { mid.innerHTML = f.live(now, phase); };
  function tick(time) {
    const dt = last ? Math.min((time - last) / 1000, 1 / 30) : 1 / 60; last = time;
    if (moving) {
      const next = { ...goal }, u = 1 - Math.exp(-dt / 0.13); moving = false;
      for (const key in goal) if (typeof goal[key] === 'number' && Math.abs(goal[key] - now[key]) > 1e-3 * (1 + Math.abs(goal[key]))) { next[key] = now[key] + (goal[key] - now[key]) * u; moving = true; }
      now = next; scene();
    }
    if (!paused) phase += dt * 3.2 * now.rate;
    live(); frame = visible && (moving || !paused) ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
  new IntersectionObserver(es => { visible = es.at(-1).isIntersecting; run(); }, { rootMargin: '120px 0px' }).observe(box);
  const m = { box, button, run, set(s, o) { goal = f.pose(s, o); say.textContent = plain(main.show(o, s)); if (still.matches) { now = goal; scene(); live(); } else { moving = true; run(); } } };
  scene(); live(); machines.push(m); return m;
}

// ---------- one problem ----------
function build(p, n) {
  const t = T.p[p.id], sec = el('section', 'prob'); sec.id = p.id; sec.setAttribute('aria-labelledby', `${p.id}-h`);
  const def = Object.fromEntries(p.controls.map(c => [c.k, c.def])), bookOut = p.calc(def);
  let state = { ...def }, before = null, lastKey = null, lastOut = bookOut;

  const head = el('div', 'prose', `<h3 id="${p.id}-h">${n}. ${t.title}</h3><p class="idea">${t.idea}</p><p>${t.situation}</p><p class="ref">${U.ref}: ${t.ref}.</p>`);
  const lab = el('div', 'lab'), left = el('div'), right = el('div'), inputs = {};
  for (const c of p.controls) {
    const box = el('div', 'ctl'), id = `${p.id}-${c.k}`, sym = t.sym[c.k] ? ` <i class="v">${t.sym[c.k]}</i>` : '';
    if (c.options) {
      const names = t.opts[c.k];
      if (c.options.length > 3) { box.innerHTML = `<label for="${id}">${t.controls[c.k]}${sym}</label><select id="${id}">${c.options.map(o => `<option value="${o}">${names[o]}</option>`).join('')}</select>`; const s = $('select', box); s.onchange = () => change(c.k, s.value, true); inputs[c.k] = v => { s.value = v; }; }
      else { box.innerHTML = `<fieldset><legend>${t.controls[c.k]}${sym}</legend><div class="seg">${c.options.map(o => `<label class="opt"><input type="radio" name="${id}" value="${o}"><span>${names[o]}</span></label>`).join('')}</div></fieldset>`; const rs = [...box.querySelectorAll('input')]; for (const r of rs) r.onchange = () => change(c.k, r.value, true); inputs[c.k] = v => { for (const r of rs) r.checked = r.value === v; }; }
    } else {
      const lg = c.log, to = v => lg ? 1000 * Math.log(v / c.min) / Math.log(c.max / c.min) : v, from = x => lg ? (x <= 0 ? c.min : x >= 1000 ? c.max : c.min * (c.max / c.min) ** (x / 1000)) : x;
      box.innerHTML = `<div class="top"><label for="${id}">${t.controls[c.k]}${sym}</label><output for="${id}"></output></div><input type="range" id="${id}" min="${lg ? 0 : c.min}" max="${lg ? 1000 : c.max}" step="${lg ? 1 : c.step}">`;
      const r = $('input', box), out = $('output', box);
      r.oninput = () => change(c.k, from(+r.value)); r.onchange = () => { lastKey = null; };
      inputs[c.k] = (v, drag) => { if (!drag) r.value = to(v); out.innerHTML = c.show(v); r.setAttribute('aria-valuetext', plain(c.show(v))); };
    }
    left.append(box);
  }
  const reset = el('button', '', U.reset); reset.type = 'button'; left.append(reset);
  const why = el('p', 'why'); why.setAttribute('role', 'status'); left.append(why);
  const warn = el('p', 'warn'); warn.hidden = true; left.append(warn);
  const tab = el('table', '', `<caption class="note" style="text-align:left">${U.values}</caption><thead><tr><th scope="col">${U.result}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${p.outputs.map(o => `<tr${o.main ? ' class="main"' : ''}><th scope="row">${t.outs[o.k]}</th><td></td><td>${o.show(bookOut, def)}</td></tr>`).join('')}</tbody>`);
  left.append(tab); const cells = [...tab.querySelectorAll('tbody tr td:nth-child(2)')];
  const machine = makeMachine(p, n, def, bookOut); right.append(machine.box);
  const plots = p.plots.map(d => { const m = makePlot(t.plots[d.k]); right.append(m.fig); return { d, m }; });
  lab.append(left, right);
  const theory = el('div', 'prose', `<h4>${S.theory}</h4>${t.theory}<dl>${t.symbols.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`);
  const steps = el('div', 'prose', `<h4>${S.steps}</h4><ol class="steps"></ol>`), limits = el('div', 'prose', `<h4>${S.limits}</h4><p>${t.limits}</p>`);
  sec.append(head, question(t.predict, S.predict, U.check), el('h4', '', S.interact), lab, theory, steps, limits, question(t.check, S.check, U.check));

  // One line of cause and effect, comparing with the state before this control was moved.
  function explain(key, a, oa, b, ob) {
    const c = p.controls.find(q => q.k === key), name = t.controls[key].replace(/ \(added\)$/, '');
    if (a[key] === b[key]) return '';
    const cause = c.options ? `${name} ${U.to} “${t.opts[key][b[key]]}”` : `${name} ${b[key] > a[key] ? U.up : U.down}`, moved = [], still = [];
    for (const q of p.outputs) {
      const sa = q.show(oa, a), sb = q.show(ob, b), label = t.outs[q.k], lead = label;
      if (sa === sb) { still.push(lead); continue; }
      const va = q.val ? q.val(oa) : num(sa), vb = q.val ? q.val(ob) : num(sb);
      moved.push(typeof va === 'number' && typeof vb === 'number' && Number.isFinite(va) && Number.isFinite(vb) && va !== vb ? `${lead} ${vb > va ? U.up : U.down}` : `${lead} ${U.becomes} ${sb}`);
    }
    return `<b>${cause}</b>${moved.length ? `, ${U.then}: ${moved.join('; ')}.` : '.'}${still.length ? ` ${U.noChange}: ${still.join('; ')}.` : ''}`;
  }
  function render(drag) {
    const out = p.calc(state);
    for (const c of p.controls) inputs[c.k](state[c.k], drag === c.k);
    p.outputs.forEach((o, i) => { cells[i].innerHTML = o.show(out, state); });
    const w = p.warn?.(out); warn.hidden = !w; warn.textContent = w || '';
    $('.steps', steps).innerHTML = t.steps(state, out, p.extra?.(state)).map(s => `<li>${s}</li>`).join('');
    for (const { d, m } of plots) m.set(d.data(state, out));
    machine.set(state, out);
    lastOut = out; return out;
  }
  let queued = false;
  function change(k, v, once) {
    if (k !== lastKey || once) { before = { s: { ...state }, o: lastOut }; lastKey = k; }
    state = { ...state, [k]: v };
    if (queued) return; queued = true;
    requestAnimationFrame(() => { queued = false; const o = render(k); why.innerHTML = p.controls.every(c => state[c.k] === def[c.k]) ? U.same : explain(k, before.s, before.o, state, o); });
  }
  reset.onclick = () => { state = { ...def }; lastKey = null; render(); why.textContent = U.same; };
  why.textContent = U.same; render();
  return sec;
}
// Reads a displayed value back as a number so the arrow follows what the reader sees.
function num(h) {
  const m = String(h).replace(/−/g, '-').replace(/,/g, '').match(/^(-?[\d.]+)(?: × 10<sup>(-?\d+)<\/sup>)?(?: ([GMkmµnpf])?(?:Hz|m|s|Pa|g|W|V|Ω)\b)?/u);
  if (!m) return NaN;
  const e = { G: 9, M: 6, k: 3, m: -3, 'µ': -6, n: -9, p: -12, f: -15 }[m[3]] ?? 0;
  return +m[1] * 10 ** (+(m[2] || 0) + e);
}

// ---------- page ----------
const main = $('main'), nav = $('nav > div');
let n = 0;
T.groups.forEach((g, gi) => {
  const box = el('div', 'group', `<h2>${g.title}</h2>`); nav.append(el('p', '', g.title)); const ol = el('ol'); nav.append(ol);
  for (const p of PROBLEMS.filter(q => q.group === gi)) { n++; box.append(build(p, n)); ol.append(el('li', '', `<a href="#${p.id}">${n}. ${T.p[p.id].title}</a>`)); }
  box.append(el('div', 'recap', `<p>${g.recap}</p>${g.next ? `<p>${g.next}</p>` : ''}`)); main.append(box);
});
const links = [...nav.querySelectorAll('a')], seen = new Set();
const spy = new IntersectionObserver(es => {
  for (const e of es) e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id);
  const cur = PROBLEMS.find(p => seen.has(p.id))?.id;
  for (const a of links) a.hash === `#${cur}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}, { rootMargin: '-20% 0px -60% 0px' });
for (const p of PROBLEMS) spy.observe(document.getElementById(p.id));
