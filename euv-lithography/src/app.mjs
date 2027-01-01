import { TEXT } from './text.mjs';
import { FIGS, frameSvg } from './figs.mjs';
import { PROBLEMS, ORDER, start, run } from './problems.mjs';
import { FIELDS } from './model.mjs';
const T = TEXT.en, U = T.ui, H = T.h;
document.documentElement.lang = T.lang;
const $ = (s, r = document) => r.querySelector(s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const num = (v, dp) => { const f = Math.abs(v) < 0.5 * 10 ** -dp ? 0 : v; return f.toLocaleString('en', { minimumFractionDigits: dp, maximumFractionDigits: dp }).replace('-', '−'); };
const unit = (s, u) => u ? s + (/^[%°×]/.test(u) ? '' : '\u00a0') + u : s;
const plain = s => s.replace(/<[^>]+>/g, '');
const low = s => /^(EUV|NILS|NA)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);

$('#top').innerHTML = `<h1>${T.title}</h1><p class="lead">${T.intro}</p>`;
$('#why').innerHTML = `<div><h2>${T.whyH}</h2><p>${T.why}</p></div><p class="note">${T.about}</p>`;
$('#nav').setAttribute('aria-label', U.nav || T.nav);
$('#nav').innerHTML = `<ol>${ORDER.map(id => `<li><a href="#${id}">${T.problems[id].nav}</a></li>`).join('')}</ol>`;
$('#skip').textContent = T.skip;

for (const id of ORDER) build(id);
$('#end').innerHTML = `<div><h2>${H.recap}</h2><ul>${T.recap.map(r => `<li>${r}</li>`).join('')}</ul></div><div><h2>${H.left}</h2><p>${T.notCovered}</p></div>`;
$('#foot').textContent = T.foot;

function quiz(q, name) {
  return `<fieldset class="quiz"><legend>${q.q}</legend>${q.o.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="false">${o}</button>`).join('')}<p class="answer" role="status" data-q="${name}"></p></fieldset>`;
}
function build(id) {
  const t = T.problems[id], p = PROBLEMS[id], el = document.createElement('section');
  el.id = id; el.className = 'prob';
  const next = ORDER[ORDER.indexOf(id) + 1];
  const ctl = Object.entries(p.controls).map(([k, c]) => {
    const [sym, name, u] = t.controls[k];
    if (c.opts) return `<div class="ctl sw" role="group" aria-label="${name}"><span class="lab">${sym ? `<i>${sym}</i> ` : ''}${name}</span><span class="seg">${c.opts.map(o => `<button type="button" data-k="${k}" data-v="${o}">${T.options[o]}</button>`).join('')}</span></div>`;
    return `<div class="ctl"><label for="${id}-${k}"><i>${sym}</i> ${name}</label><output id="${id}-${k}-o"></output><input type="range" id="${id}-${k}" data-k="${k}" min="${c.min}" max="${c.max}" step="${c.step}"></div>`;
  }).join('');
  el.innerHTML = `<header><h2>${t.title}</h2><p class="ref">${t.ref}</p></header>
  <div class="two"><div><h3>${H.problem}</h3><p>${t.problem}</p></div><div><h3>${H.predict}</h3>${quiz(t.predict, 'p')}</div></div>
  <div class="bench"><div class="stage"><div class="fig" id="${id}-fig"></div><figure class="plot"><figcaption>${t.plot}</figcaption><p class="legend"><span class="k now"></span>${U.legendNow}<span class="k was"></span>${U.legendStart}</p><div class="chart"></div><p class="tip" aria-hidden="true"></p><details><summary>${U.table}</summary><div class="tbl"></div></details></figure></div>
  <div class="panel">${ctl}<p class="effect" role="status">${U.idle}</p><div class="limits" role="status"></div><table><thead><tr><th scope="col">${U.result}</th><th scope="col">${U.now}</th><th scope="col">${U.start}</th></tr></thead><tbody></tbody></table><button type="button" class="reset">${U.reset}</button></div></div>
  <div class="two"><div class="theory"><h3>${t.theoryH}</h3><p>${t.theory[0]}</p><p class="eq">${t.eq}</p><p>${t.theory[1]}</p><p>${t.theory[2] || ''}</p>${t.eq2 ? `<p class="eq">${t.eq2}</p>` : ''}<dl>${t.sym.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>
  <div><h3>${H.work}</h3><p class="ref">${H.live}</p><ol class="steps"></ol><p class="note"><b>${H.book}</b> ${t.book}</p></div></div>
  <div class="two last"><div><h3>${H.check}</h3>${quiz(t.check, 'c')}</div>${next ? `<p class="next">${H.next}<a href="#${next}">${T.problems[next].title}</a></p>` : ''}</div>`;
  $('#problems').append(el);

  const s0 = start(id), r0 = run(id, s0);
  let s = { ...s0 };
  el.querySelectorAll('.quiz').forEach((f, i) => {
    const q = i ? t.check : t.predict, a = $('.answer', f);
    f.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      f.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', x === b); x.className = x === b ? (+b.dataset.i === q.a ? 'ok' : 'no') : ''; });
      a.textContent = `${+b.dataset.i === q.a ? U.right : U.wrong} ${q.why}`;
    });
  });
  const yOf = p.y || (q => run(id, q)[p.plot[1]]);     // p.y is a quick path for slow models
  const val = (k, v) => p.controls[k].opts ? T.options[v] : unit(num(v, p.controls[k].dp), t.controls[k][2]);
  const out = (k, r) => {
    const [u, dp] = t.outs[k] ? [t.outs[k][1], p.dp[k]] : p.extra[k];
    if (k === 'space' && r.closed) return '0 nm';
    return unit(num(r[k], dp), u);
  };
  const change = (k, v) => {
    const old = s; s = { ...s, [k]: v };
    paint();
    const a = run(id, old), b = run(id, s);
    if (old[k] === v) return;
    const moves = [], still = [];
    for (const o of Object.keys(p.dp)) {
      const x = out(o, a), y = out(o, b), n = low(t.outs[o][0]);
      if (x === y) still.push(n); else moves.push(`${n} ${b[o] > a[o] ? '↑' : '↓'}`);
    }
    const c = p.controls[k], name = t.controls[k][1];
    const head = c.opts ? `${name}: ${T.options[v]}. ` : `${name} ${v > old[k] ? '↑' : '↓'} `;
    $('.effect', el).textContent = head + (moves.length ? (c.opts ? '' : '→ ') + moves.join(', ') + '. ' : U.nothing + ' ') + (still.length ? U.same + still.join(', ') + '.' : '');
  };
  el.addEventListener('input', e => { if (e.target.dataset.k) change(e.target.dataset.k, +e.target.value); });
  $('.panel', el).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.className === 'reset') { s = { ...s0 }; paint(); $('.effect', el).textContent = U.back; return; }
    const o = p.controls[b.dataset.k].opts.find(x => String(x) === b.dataset.v); change(b.dataset.k, o);
  });
  const fig = $('.fig', el), F = FIGS[id], still = matchMedia('(prefers-reduced-motion: reduce)');
  fig.innerHTML = `<figure class="iso" data-theme="light"><div class="card"><p class="fighead"><span>${U.fig} ${ORDER.indexOf(id) + 1}</span><span>${t.fig.title}</span></p>${frameSvg(F.back, t.fig.title + '. ' + t.fig.caption)}<p class="figread"></p></div><figcaption><p class="keys">${t.fig.keys.map(([c, n]) => `<span><i class="sw-${c}"></i>${n}</span>`).join('')}</p><p>${t.fig.caption}</p>${F.moving ? `<button type="button" class="play">${U.pause}</button>` : ''}</figcaption></figure>`;
  const live = $('[data-live]', fig);
  let shown = null, goal = null, frame = 0, last = 0, clock = 0.5, seen = false, playing = !still.matches;
  const render = () => { live.innerHTML = F.draw(shown, clock); };
  // Parts ease to the new values, so the eye can follow what moved. The stage also keeps scanning.
  const tick = now => {
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60; last = now;
    let busy = false;
    for (const q in goal) { const gap = goal[q] - shown[q]; if (Math.abs(gap) > Math.abs(goal[q]) * 0.002 + 1e-4 && !still.matches) { shown[q] += gap * (1 - Math.exp(-dt / 0.09)); busy = true; } else shown[q] = goal[q]; }
    if (F.moving && playing) { clock += dt * shown.speed / 183; busy = true; }
    render();
    frame = busy && seen ? requestAnimationFrame(tick) : 0;
  };
  const go = () => { if (!frame && seen) { last = 0; frame = requestAnimationFrame(tick); } };
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '120px 0px' }).observe(fig);
  const play = $('.play', fig);
  if (play) { play.textContent = playing ? U.pause : U.play; play.onclick = () => { playing = !playing; play.textContent = playing ? U.pause : U.play; go(); }; }

  function paint() {
    const r = run(id, s), v = {};
    for (const k in p.controls) {
      const c = p.controls[k];
      v[k] = c.opts ? String(s[k]) : num(s[k], c.dp);
      if (c.opts) el.querySelectorAll(`[data-k="${k}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(s[k])));
      else { const i = $(`#${id}-${k}`, el); i.value = s[k]; i.style.setProperty('--p', (s[k] - c.min) / (c.max - c.min) * 100 + '%'); i.setAttribute('aria-valuetext', val(k, s[k])); $(`#${id}-${k}-o`, el).textContent = val(k, s[k]); }
    }
    for (const k of [...Object.keys(p.dp), ...Object.keys(p.extra || {})]) v[k] = `<b>${out(k, r)}</b>`;
    v.wavev = String(s.wave); v.fieldsn = Math.round(s.tool === 'half' ? 2 * FIELDS : FIELDS);
    $('.steps', el).innerHTML = t.steps.map(x => `<li>${fill(x, v)}</li>`).join('');
    $('.panel tbody', el).innerHTML = Object.keys(p.dp).map(k => { const a = out(k, r), b = out(k, r0); return `<tr class="${a === b ? '' : 'moved'}"><th scope="row">${t.outs[k][0]}</th><td>${a}</td><td>${b}</td></tr>`; }).join('');
    $('.limits', el).innerHTML = p.limits ? p.limits(r, s).filter(Boolean).map(k => `<p>${t.limits[k]}</p>`).join('') : '';
    goal = F.view(s, r); if (!shown) { shown = { ...goal }; render(); } go();
    $('.figread', fig).textContent = `${t.outs[p.plot[1]][0]}: ${out(p.plot[1], r)}`;
    plot();
  }
  function plot() {
    const [xk, yk, cap] = p.plot, c = p.controls[xk], n = xk === 'wave' ? 160 : 80;
    const curve = st => Array.from({ length: n + 1 }, (_, i) => { const x = c.min + (c.max - c.min) * i / n; return [x, yOf({ ...st, [xk]: x })]; });
    const now = curve(s), was = curve(s0), y = run(id, s)[yk];
    const all = [...now, ...was].map(q => q[1]), ys = nice(Math.min(0, ...all), cap || Math.max(...all));
    const W = Math.max(280, $('.chart', el).clientWidth || 560), Ht = 260, L = 54, R = 14, Tp = 12, B = 46;
    const X = x => L + (x - c.min) / (c.max - c.min) * (W - L - R), Y = q => Ht - B - (q - ys.lo) / (ys.hi - ys.lo) * (Ht - B - Tp);
    const path = a => a.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');
    const yt = []; for (let q = ys.lo; q <= ys.hi + ys.st / 9; q += ys.st) yt.push(q);
    const dpY = Math.max(0, -Math.floor(Math.log10(ys.st) + 1e-9)), xt = nice(c.min, c.max), xs = [];
    for (let q = xt.lo; q <= c.max + xt.st / 9; q += xt.st) if (q >= c.min - xt.st / 9) xs.push(q);
    const xl = `${plain(t.controls[xk][1])}${t.controls[xk][2] ? ', ' + t.controls[xk][2] : ''}`, yl = `${t.outs[yk][0]}${t.outs[yk][1] ? ', ' + t.outs[yk][1] : ''}`;
    const dx = [0, 1, 2, 3].find(d => Math.abs(xt.st * 10 ** d - Math.round(xt.st * 10 ** d)) < 1e-6);
    $('.chart', el).innerHTML = `<p class="yl">${yl}</p><svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="${t.plot}. ${val(xk, s[xk])}: ${out(yk, run(id, s))}">
    ${yt.map(q => `<line class="${Math.abs(q) < 1e-9 ? 'base' : 'grid'}" x1="${L}" x2="${W - R}" y1="${Y(q)}" y2="${Y(q)}"/><text x="${L - 8}" y="${Y(q) + 4}" text-anchor="end">${num(q, dpY)}</text>`).join('')}
    ${xs.map(x => `<text x="${X(x)}" y="${Ht - B + 18}" text-anchor="middle">${num(x, dx)}</text>`).join('')}
    <text x="${(L + W - R) / 2}" y="${Ht - 4}" text-anchor="middle">${xl}</text>
    <path class="was" d="${path(was)}"/><path class="now" d="${path(now)}"/><line class="cross" y1="${Tp}" y2="${Ht - B}" x1="-9" x2="-9"/><circle class="dot" cx="${X(s[xk])}" cy="${Y(y)}" r="6"/></svg>`;
    const svg = $('.chart svg', el), tip = $('.tip', el), cross = $('.cross', el);
    tip.textContent = '';
    svg.onpointermove = e => { const b = svg.getBoundingClientRect(), x = Math.min(c.max, Math.max(c.min, c.min + ((e.clientX - b.left) / b.width * W - L) / (W - L - R) * (c.max - c.min)));
      const f = st => out(yk, { [yk]: yOf({ ...st, [xk]: x }) }); cross.setAttribute('x1', X(x)); cross.setAttribute('x2', X(x)); tip.textContent = `${val(xk, x)}: ${f(s)} (${low(U.legendStart)}: ${f(s0)})`; };
    svg.onpointerleave = () => { tip.textContent = ''; cross.setAttribute('x1', -9); cross.setAttribute('x2', -9); };
    $('.tbl', el).innerHTML = `<table><thead><tr><th scope="col">${xl}</th><th scope="col">${U.now}</th><th scope="col">${U.start}</th></tr></thead><tbody>${Array.from({ length: 9 }, (_, i) => c.min + (c.max - c.min) * i / 8).map(x => `<tr><th scope="row">${num(x, Math.max(1, c.dp))}</th><td>${out(yk, { [yk]: yOf({ ...s, [xk]: x }) })}</td><td>${out(yk, { [yk]: yOf({ ...s0, [xk]: x }) })}</td></tr>`).join('')}</tbody></table>`;
  }
  paint();
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; plot(); } });
}
function nice(lo, hi) {
  if (hi - lo < 1e-9) hi = lo + 1;
  const raw = (hi - lo) / 4, m = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find(k => k * m >= raw * 0.999) * m;
  return { lo: Math.floor(lo / st + 1e-9) * st, hi: Math.ceil(hi / st - 1e-9) * st, st };
}
