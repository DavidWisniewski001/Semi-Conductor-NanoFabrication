import { problems, bookState, fmt } from './problems.js';
import { text as T } from './text.en.js';
import { figures, FW, FH } from './figs.js';

const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const plain = (h) => h.replace(/<[^>]+>/g, '');
const num = (c, v) => { const d = (String(c.step).split('.')[1] || '').length; return v.toFixed(d); };

// ---------- plots ----------
function plot(P, book, label) {
  const W = 560, H = 270, L = 52, B = 44, top = 12, rt = 14;
  const X = (v) => L + (v - P.x[0]) / (P.x[1] - P.x[0]) * (W - L - rt);
  const Y = (v) => top + (P.y[1] - v) / (P.y[1] - P.y[0]) * (H - top - B);
  const cy = (v) => Math.max(P.y[0], Math.min(P.y[1], v));
  const step = (a, b) => { const r = (b - a) / 5, m = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map((q) => q * m).find((q) => q >= r); };
  const ticks = (a, b) => { const s = step(a, b), o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) o.push(Math.abs(v) < s * 1e-6 ? 0 : v); return o; };
  const lab = (v) => String(+v.toPrecision(4)).replace('-', '−');
  const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(cy(y)).toFixed(1)}`).join('');
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">`;
  for (const v of ticks(...P.y)) s += `<line class="grid" x1="${L}" x2="${W - rt}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tick" x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${P.log ? `10<tspan dy="-5" font-size="9">${lab(v)}</tspan>` : lab(v)}</text>`;
  for (const v of ticks(...P.x)) s += `<text class="tick" x="${X(v)}" y="${H - B + 17}" text-anchor="middle">${lab(v)}</text>`;
  s += `<line class="axis" x1="${L}" x2="${W - rt}" y1="${H - B}" y2="${H - B}"/><text class="axl" x="${(L + W - rt) / 2}" y="${H - 6}" text-anchor="middle">${T.axes[P.xk]}</text>`;
  if (P.rule != null && P.rule > P.x[0] && P.rule < P.x[1]) s += `<line class="rule" x1="${X(P.rule)}" x2="${X(P.rule)}" y1="${top}" y2="${H - B}"/><text class="tick" x="${X(P.rule) - 5}" y="${P.ruleK === 'critical' ? H - B - 8 : top + 11}" text-anchor="end">${T.series[P.ruleK]}</text>`;
  if (P.ruleY != null) s += `<line class="rule" x1="${L}" x2="${W - rt}" y1="${Y(P.ruleY)}" y2="${Y(P.ruleY)}"/><text class="tick" x="${W - rt - 4}" y="${Y(P.ruleY) - 5}" text-anchor="end">${T.series[P.ruleK].replace('_', '')}</text>`;
  if (book) for (const l of book.lines) s += `<path class="start" d="${path(l.pts)}"/>`;
  P.lines.forEach((l, i) => { s += `<path class="ln c${i}${l.dash ? ' dash' : ''}" d="${path(l.pts)}"/>`; });
  if (P.at != null) for (const [i, l] of P.lines.entries()) { const a = l.pts, j = a.findIndex(([x]) => x >= P.at); if (j < 0) continue; const [x1, y1] = a[j], [x0, y0] = a[Math.max(0, j - 1)], q = x1 > x0 ? (P.at - x0) / (x1 - x0) : 0; const y = y0 + (y1 - y0) * q; if (y >= P.y[0] && y <= P.y[1]) s += `<circle class="dot c${i}" cx="${X(P.at)}" cy="${Y(y)}" r="5"/>`; }
  if (P.dots) for (const [x, y] of P.dots.pts) s += `<path class="cross" d="M${X(x) - 5} ${Y(y) - 5}l10 10m0 -10l-10 10"/>`;
  s += '</svg>';
  let key = P.lines.length > 1 ? P.lines.map((l, i) => `<span><svg viewBox="0 0 26 8" aria-hidden="true"><path class="ln c${i}${l.dash ? ' dash' : ''}" d="M1 4H25"/></svg>${T.series[l.k]}</span>`).join('') : '';
  if (P.dots) key += `<span><svg viewBox="0 0 26 10" aria-hidden="true"><path class="cross" d="M9 1l8 8m0 -8l-8 8"/></svg>${T.series[P.dots.k]}</span>`;
  if (book) key += `<span><svg viewBox="0 0 26 8" aria-hidden="true"><path class="start" d="M1 4H25"/></svg>${T.ui.startLine.split(': ')[1]}</span>`;
  return `<figcaption>${T.axes[P.yk].replace('k_B', 'k<sub>B</sub>')}</figcaption>${s}<div class="key">${key}</div>`;
}

// ---------- question with feedback ----------
function quiz(id, q, options, answer, why) {
  const f = el('fieldset', 'quiz'), out = el('p', 'fb'); f.append(el('legend', '', q)); out.setAttribute('role', 'status');
  options.forEach((o, i) => {
    const l = el('label'), r = el('input'); r.type = 'radio'; r.name = id; l.append(r, el('span', '', o)); f.append(l);
    r.addEventListener('change', () => { f.querySelectorAll('label').forEach((n, j) => n.classList.toggle('good', j === answer)); out.innerHTML = `<strong>${i === answer ? T.ui.right : T.ui.wrong}</strong> ${why}`; });
  });
  f.append(out); return f;
}

// ---------- one problem ----------
function build(p, i) {
  const t = T.problems[p.id], sec = el('section', 'problem'); sec.id = p.id;
  sec.append(el('h2', '', `<span class="no">${i + 1}</span> ${t.name}`));
  sec.append(el('p', 'ref', `${t.ref}<br>${t.added ? T.ui.added : T.ui.fromBook}`), el('p', '', t.problem));
  sec.append(el('h3', '', T.ui.predict), quiz(`${p.id}-a`, t.ask, t.options, t.answer, t.why));

  const book = bookState(p), bookOut = p.model(book); let st = { ...book }, prev = bookOut;
  const box = el('div', 'lab'), ctl = el('div', 'ctl'), res = el('div', 'res');
  ctl.append(el('h3', '', T.ui.controls));
  const setters = [];
  for (const c of p.controls) {
    if (c.options) {
      const f = el('fieldset', 'sw'); f.append(el('legend', '', t.controls[c.k]));
      const rs = c.options.map((o) => { const l = el('label'), r = el('input'); r.type = 'radio'; r.name = `${p.id}-${c.k}`; r.value = o; l.append(r, el('span', '', t.options_[c.k][o])); f.append(l); r.addEventListener('change', () => change(c, o)); return r; });
      setters.push(() => rs.forEach((r) => { r.checked = r.value === st[c.k]; })); ctl.append(f);
    } else {
      const id = `${p.id}-${c.k}`, d = el('div', 'sl'), unit = c.unit ? ` ${c.unit}` : '';
      const lb = el('label', '', `${t.controls[c.k]} <i>${c.sym}</i>`), v = el('output'), r = el('input'); lb.htmlFor = id; r.id = id; r.type = 'range';
      Object.assign(r, { min: c.min, max: c.max, step: c.step }); r.addEventListener('input', () => change(c, +r.value));
      const head = el('div', 'slh'); head.append(lb, v); d.append(head, r);
      setters.push(() => { r.value = st[c.k]; v.textContent = (c.sym === '×' ? '× ' + num(c, st[c.k]) : num(c, st[c.k]) + (c.unit === '°' ? '°' : unit)); r.setAttribute('aria-valuetext', v.textContent); }); ctl.append(d);
    }
  }
  const reset = el('button', 'reset', T.ui.reset); reset.type = 'button'; reset.addEventListener('click', () => { st = { ...book }; prev = bookOut; draw(T.ui.back); }); ctl.append(reset);

  const table = el('table'); table.innerHTML = `<caption>${T.ui.results}</caption><thead><tr><th scope="col"><span class="vh">${T.ui.results}</span></th><th scope="col">${T.ui.now}</th><th scope="col">${T.ui.book}</th></tr></thead>`;
  const body = el('tbody'); table.append(body);
  const cells = p.outs.map((o) => { const tr = el('tr'), a = el('td'), u = o.unit === '°' ? '°' : o.unit ? ` ${o.unit}` : ''; tr.append(el('th', '', `${t.outs[o.k]}${o.sym ? ` <i>${o.sym}</i>` : ''}`), a, el('td', 'was', fmt(bookOut[o.k]) + (bookOut[o.k] === Infinity ? '' : u))); tr.firstChild.scope = 'row'; body.append(tr); return { o, a, u, tr }; });
  const cause = el('p', 'cause'), lim = el('p', 'limit'); cause.setAttribute('role', 'status');
  res.append(table, cause, lim);
  const fig = el('figure', 'machine iso'), art = el('div'), seen = new Map(); let timer = 0;
  fig.append(art, el('figcaption', '', t.fig)); fig.querySelector('figcaption').id = `${p.id}-cap`; box.append(fig);
  art.innerHTML = `<svg class="iso-svg" viewBox="0 0 ${FW} ${FH}" role="img" aria-label="${plain(t.name)}" aria-describedby="${p.id}-cap"></svg>`;
  // Draw the machine. Parts whose drawing changed are outlined for a moment.
  const paint = (o, mark) => {
    const parts = figures[p.id].draw(st, o);
    art.firstChild.innerHTML = parts.map(([k, g]) => { const hot = mark && seen.has(k) && seen.get(k) !== g; seen.set(k, g); return `<g data-part="${k}"${hot ? ' class="chg"' : ''}>${g}</g>`; }).join('');
    clearTimeout(timer); if (mark) timer = setTimeout(() => art.querySelectorAll('.chg').forEach((g) => g.classList.remove('chg')), 1200);
  };
  const plots = el('div', 'plots'), figs = p.plots.map(() => { const f = el('figure'); plots.append(f); return f; });
  box.append(ctl, res, plots); sec.append(box);

  sec.append(el('h3', '', T.ui.theory)); t.theory.forEach((x) => sec.append(el('p', '', x)));
  sec.append(el('p', 'eq', t.eq));
  const dl = el('dl', 'sym'); t.symbols.forEach(([a, b]) => { const r = el('div'); r.append(el('dt', '', a), el('dd', '', b)); dl.append(r); }); sec.append(dl);
  sec.append(el('h3', '', T.ui.steps)); const ol = el('ol', 'steps'); sec.append(ol);
  sec.append(el('p', '', t.book), el('p', 'model', `<strong>${T.ui.limits}.</strong> ${t.model}`));
  sec.append(el('h3', '', T.ui.check), quiz(`${p.id}-b`, t.check, t.checkOptions, t.checkAnswer, t.checkWhy));
  if (t.next) sec.append(el('p', 'next', `${t.next} <a href="#${problems[i + 1].id}">${T.ui.next}: ${T.problems[problems[i + 1].id].name}</a>`));

  function change(c, v) {
    const old = st[c.k]; if (old === v) return; st = { ...st, [c.k]: v };
    const o = p.model(st), up = [], down = [], same = [];
    for (const q of p.outs) { const a = prev[q.k], b = o[q.k], n = plain(t.outs[q.k]).replace(/^./, (m) => m.toLowerCase()); if (a === b || Math.abs(a - b) <= 1e-9 * (Math.abs(a) + Math.abs(b))) same.push(n); else (b > a ? up : down).push(n); }
    const how = c.options ? `${T.ui.set} ${plain(t.options_[c.k][v]).split(':')[0].toLowerCase()}` : v > old ? T.ui.up : T.ui.down;
    const parts = [`<strong>${plain(t.controls[c.k])} ${how}.</strong>`];
    if (up.length) parts.push(`↑ ${up.join(', ')}.`); if (down.length) parts.push(`↓ ${down.join(', ')}.`); if (same.length) parts.push(`${T.ui.same}: ${same.join(', ')}.`);
    prev = o; draw(parts.join(' '), o);
  }
  const cache = new Map();
  const getPlots = (s, o) => { if (!p.plotKey) return p.plots.map((g) => g(s, o)); const k = p.plotKey(s); if (!cache.has(k)) cache.set(k, p.plots.map((g) => g(s, o))); return cache.get(k).map((g) => ({ ...g, at: s.z })); };
  const bookPlots = getPlots(book, bookOut);
  function draw(msg, o = p.model(st)) {
    setters.forEach((f) => f());
    for (const { o: q, a, u, tr } of cells) { const b = bookOut[q.k], v = o[q.k], moved = v !== b && Math.abs(v - b) > 5e-4 * (Math.abs(v) + Math.abs(b)); a.innerHTML = fmt(v) + (v === Infinity ? '' : u) + (moved ? `<span class="ar" aria-hidden="true">${v > b ? '↑' : '↓'}</span>` : ''); tr.classList.toggle('moved', moved); }
    cause.innerHTML = msg; const k = p.limit(st, o); lim.innerHTML = k ? t.limits[k] : ''; lim.hidden = !k;
    const changed = p.controls.some((c) => st[c.k] !== book[c.k]);
    getPlots(st, o).forEach((g, j) => { figs[j].innerHTML = plot(g, changed ? bookPlots[j] : null, `${T.axes[g.yk]} / ${T.axes[g.xk]}`); });
    const vars = p.vars(st, o), steps = p.stepKey ? t[p.stepKey(st) === 'metal' ? 'stepsMetal' : 'stepsGlass'] : t.steps; ol.innerHTML = steps.map((x) => `<li>${fill(x, vars)}</li>`).join('');
    reset.disabled = !changed; paint(o, msg !== T.ui.start);
  }
  draw(T.ui.start, bookOut); return sec;
}

const night = matchMedia('(prefers-color-scheme: dark)'), theme = () => { document.body.dataset.theme = night.matches ? 'dark' : 'light'; };
night.addEventListener('change', theme); theme();
document.documentElement.lang = T.lang; document.title = T.title;
const main = document.querySelector('main');
const head = el('header'); head.append(el('h1', '', T.title), el('p', 'lead', T.intro), el('p', '', T.need), el('p', 'src', `${T.source} ${T.learning}`));
const nav = el('nav'); nav.setAttribute('aria-label', T.contents); nav.append(el('h2', '', T.contents)); const list = el('ol'); problems.forEach((p) => list.append(el('li', '', `<a href="#${p.id}">${T.problems[p.id].name}</a>`))); nav.append(list);
main.append(head, nav); problems.forEach((p, i) => main.append(build(p, i)));
const rec = el('section', 'recap'); rec.append(el('h2', '', T.recap.title)); const ul = el('ul'); T.recap.items.forEach((x) => ul.append(el('li', '', x))); rec.append(ul, el('p', '', T.recap.next), el('p', '', T.notCovered)); main.append(rec);
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
