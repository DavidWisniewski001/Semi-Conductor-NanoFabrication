// Turns the spec and the text into page sections. No drawing of the systems and no physics here.
import { SPEC, PARTS } from "./spec.mjs";
import { T } from "./text.mjs";
export const L = T.en;
export const f = (x) => {
  if (x === null || x === undefined) return L.none;
  if (x === 0) return "0"; const a = Math.abs(x);
  if (a >= 1e6) return `${+(a / 1e6).toPrecision(3)} million`.replace(/^/, x < 0 ? "−" : "");
  if (a < 1e-3) { const e = Math.floor(Math.log10(a)), m = +(a / 10 ** e).toPrecision(2); return `${x < 0 ? "−" : ""}${m}×10${String(e).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])}`; }
  const n = a >= 1000 ? Math.round(a).toLocaleString("en-US") : String(+a.toPrecision(3)); return (x < 0 ? "−" : "") + n;
};
export const fu = (x, u) => x === null ? L.none : u === "Hz" && Math.abs(x) >= 1e6 ? `${f(x / 1e6)} MHz` : `${f(x)}${u === "%" || u === "×" ? "" : " "}${u}`.trim();
const sub = (t) => t.replace(/_(\w+)/g, "<sub>$1</sub>");
const li = (a) => a.map((x) => `<li>${x}</li>`).join("");
export const pos = (c, v) => c.log ? 1000 * Math.log(v / c.min) / Math.log(c.max / c.min) : v;
export const val = (c, p) => { if (!c.log) return +p; const v = c.min * (c.max / c.min) ** (p / 1000), q = +v.toPrecision(3); return Math.min(c.max, Math.max(c.min, q)); };
const control = (id, c) => {
  const p = L.p[id], b = SPEC[id].book[c.k];
  if (c.options) return `<fieldset class="sw"><legend>${p.names[c.k]}</legend>${c.options.map((o) => `<label><input type="radio" name="${id}-${c.k}" value="${o}" data-k="${c.k}"${o === b ? " checked" : ""}><span>${p.opts[o]}</span></label>`).join("")}</fieldset>`;
  const a = c.log ? `min="0" max="1000" step="1"` : `min="${c.min}" max="${c.max}" step="${c.step}"`;
  return `<div class="ct"><label for="${id}-${c.k}"><i>${sub(c.sym)}</i> ${p.names[c.k]}</label><output id="${id}-${c.k}-v" for="${id}-${c.k}">${fu(b, c.unit)}</output><input type="range" id="${id}-${c.k}" data-k="${c.k}" ${a} value="${pos(c, b)}" aria-valuetext="${fu(b, c.unit)}"></div>`;
};
const quiz = (id, kind, q, a) => `<div class="quiz" data-kind="${kind}"><p class="q">${q}</p><div class="ans">${a.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false">${x}</button>`).join("")}</div><p class="fb" role="status"></p>${kind === "predict" ? `<button type="button" class="go" hidden>${L.tryIt}</button>` : ""}</div>`;
export const problem = (id, n) => { const p = L.p[id], S = SPEC[id];
  return `<section class="pr" id="${id}" aria-labelledby="${id}-title"><header><h3 id="${id}-title"><span class="n">${n}</span>${p.title}</h3><p class="ref">${L.ref}: ${p.ref}</p></header>
<div class="lead"><p>${p.story}</p><div><h4>${L.predict}</h4>${quiz(id, "predict", p.q, p.a)}</div></div>
<div class="lab"><div class="set"><h4>${L.set}</h4>${S.controls.map((c) => control(id, c)).join("")}<button type="button" class="reset">${L.reset}</button></div>
<div class="see"><figure class="main"><svg class="iso-svg iso" role="img" aria-label="${p.alt}" preserveAspectRatio="xMidYMid meet"><g></g><g></g><g></g><g class="labels"></g></svg><figcaption>${p.cap}</figcaption></figure><p class="effect" role="status">${L.atStart}</p><p class="note" role="status" hidden></p>
<table><caption>${L.results}</caption><thead><tr><th scope="col"></th><th scope="col">${L.now}</th><th scope="col">${L.base}</th><th scope="col">${L.change}</th></tr></thead><tbody>${S.outs.map((r) => `<tr data-k="${r.k}"><th scope="row">${p.names[r.k]}</th><td class="now"></td><td class="base"></td><td class="chg"></td></tr>`).join("")}</tbody></table>
<figure class="plot"><figcaption>${p.plotT} <span>(${p.yU || S.plot.y.unit})</span></figcaption><div class="svg"></div><div class="tip" hidden></div></figure></div></div>
<div class="think"><div><h4>${L.theory}</h4>${p.theory.map((x) => `<p>${x}</p>`).join("")}</div><div><p class="eq">${p.eq}</p><dl>${p.sym.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div>
<div><h4>${L.steps}</h4><ol class="steps"></ol></div><div><h4>${L.check}</h4>${quiz(id, "check", p.cq, p.ca)}</div></div>
<details><summary>${L.origin}</summary><div class="src"><div><h5>${L.fromBook}</h5><ul>${li(p.src)}</ul></div><div><h5>${L.added}</h5><ul>${li(p.add)}</ul></div></div></details>
${p.next ? `<p class="next">${p.next}</p>` : ""}</section>`; };
export const body = () => { let n = 0; const ids = PARTS.flatMap((p) => p[1]);
  return `<header class="top"><h1>${L.title}</h1><p class="big">${L.lead}</p><p>${L.how}</p><p class="warn">${L.safe}</p></header>
<nav aria-label="${L.nav}"><ol>${ids.map((id) => `<li><a href="#${id}">${L.p[id].nav}</a></li>`).join("")}</ol></nav>
<main>${PARTS.map(([k, a]) => `<div class="part"><h2>${L.parts[k][0]}</h2><p>${L.parts[k][1]}</p></div>${a.map((id) => problem(id, ++n)).join("")}`).join("")}
<section class="end"><h2>${L.recapH}</h2><dl class="recap">${L.recap.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
<h4>${L.diffH}</h4><ul>${li(L.diff)}</ul><h4>${L.covH}</h4><ul>${li(L.cov)}</ul><h4>${L.srcH}</h4><p>${L.src}</p></section></main>`; };
