import { readFileSync, writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import { S, CTL, RUN, FIGS, figHtml, startOf, rowsHtml, stepsHtml, pinsHtml, ctlText, plotSvg } from "./app.mjs";
/* MathML, shared by every language */
const i = (x) => `<mi>${x}</mi>`, o = (x) => `<mo>${x}</mo>`, n = (x) => `<mn>${x}</mn>`, r = (...x) => `<mrow>${x.join("")}</mrow>`, fr = (a, b) => `<mfrac>${a}${b}</mfrac>`, sq = (x) => `<msqrt>${x}</msqrt>`, sb = (a, b) => `<msub>${a}${b}</msub>`, sp = (a, b) => `<msup>${a}${b}</msup>`, ss = (a, b, c) => `<msubsup>${a}${b}${c}</msubsup>`, tx = (x) => `<mtext>${x}</mtext>`;
const lam = i("λ"), NAp = sb(i("NA"), i("p")), NAc = sb(i("NA"), i("c")), Xo = i("X");
const EQ = {
  vac: [[r(lam, o("="), fr(n(1), r(sq(n(2)), i("π"), ss(i("d"), n(0), n(2)), i("n")))), "2.12"], [r(i("t"), o("="), fr(sb(i("n"), tx("layer")), i("Φ")), o("="), fr(sb(i("n"), tx("layer")), r(sb(i("N"), i("A")), i("p"))), sq(r(n(2), i("π"), i("M"), i("R"), i("T")))), "2.28"]],
  cvd: [[r(i("Δ"), sp(i("G"), n(0)), o("="), n(2), sb(i("G"), tx("HCl")), o("−"), sb(i("G"), tx("SiCl₂"))), "3.118"], [r(i("Δ"), i("G"), o("="), i("Δ"), sp(i("G"), n(0)), o("+"), i("R"), i("T"), o("ln"), fr(sp(sb(i("p"), n(3)), n(2)), r(sb(i("p"), n(1)), sb(i("p"), n(2))))), "3.117"]],
  pit: [[r(o("cos"), i("θ"), o("="), fr(r(o("−"), n(1)), n(3)), o("⇒"), i("θ"), o("="), n("109.47°")), ""], [r(sb(i("h"), tx("max")), o("="), fr(i("W"), n(2)), o("tan"), n("54.74°"), o("="), fr(i("W"), sq(n(2)))), "slope from page 225"]],
  ox: [[r(tx("rise"), o("="), Xo, o("−"), n(0.46), Xo, o("="), n(0.54), Xo), "figure 5.23"], [r(sp(Xo, n(2)), o("+"), i("A"), Xo, o("="), i("B"), o("("), i("t"), o("+"), i("τ"), o(")")), "5.33"]],
  aligner: [[r(n(2), i("b"), o("="), n(3), sq(r(lam, o("("), i("s"), o("+"), fr(i("z"), n(2)), o(")")))), "6.1"]],
  step: [[r(i("σ"), o("="), fr(NAc, NAp)), "6.27"], [r(sb(i("ν"), tx("max")), o("="), fr(r(o("("), n(1), o("+"), i("σ"), o(")"), NAp), lam)), "from 6.29"]],
};
const eq = ([body, tag]) => `<div class="eq"><math display="block">${body}</math>${tag ? `<span>${/^\d/.test(tag) ? "Eq. " + tag : tag}</span>` : ""}</div>`;
const pick = (w, a, q, opts) => `<div class="pick" data-w="${w}" data-a="${a}"><p>${q}</p><div class="opts">${opts.map((t) => `<button type="button" aria-pressed="false">${t}</button>`).join("")}</div><p class="fb" hidden aria-live="polite"></p></div>`;
const ids = Object.keys(S.lessons);
function control(id, key) {
  const c = CTL[id][key], [sym, name, , labels] = S.lessons[id].c[key], b = startOf(id)[key], label = `${name}${sym ? ` <i>${sym}</i>` : ""}`;
  if (c.opts) return `<fieldset class="ctl"><legend>${label}</legend><div class="sw">${c.opts.map((x, j) => `<label><input type="radio" id="${id}-${key}-${j}" name="${id}-${key}" data-k="${key}" value="${j}"${x === b ? " checked" : ""}><span>${labels[j]}</span></label>`).join("")}</div></fieldset>`;
  const log = c[2] === "log", at = log ? (1000 * Math.log(b / c[0])) / Math.log(c[1] / c[0]) : b;
  return `<div class="ctl"><label for="${id}-${key}">${label}</label><output data-out="${key}">${ctlText(id, key, b)}</output><input type="range" id="${id}-${key}" data-k="${key}" min="${log ? 0 : c[0]}" max="${log ? 1000 : c[1]}" step="${log ? 1 : c[2]}" value="${at}"></div>`;
}
const lesson = (id, j) => {
  const T = S.lessons[id], v = startOf(id), out = RUN[id](v), nx = ids[j + 1];
  return `<section class="lesson" id="${id}"><div class="wrap">
<header><h2>${T.title}</h2><p class="ref">${T.ref}</p></header>
<div class="ask"><p class="prob">${T.problem}</p><div class="guess"><h3>${S.predict}</h3>${pick("guess", T.ans, T.q, T.opts)}</div></div>
<div class="bench"><figure><div class="stage iso" data-theme="light">${figHtml(FIGS[id], v, out, T.label)}<div class="pins" aria-hidden="true">${pinsHtml(id, v, out)}</div></div><figcaption><ol class="names">${T.names.map((x, q) => `<li><i class="pin in">${q + 1}</i>${x}</li>`).join("")}</ol>${T.note}</figcaption></figure>
<div class="side"><h3>${S.controls}</h3>${Object.keys(CTL[id]).map((q) => control(id, q)).join("")}<button type="button" class="reset" disabled>${S.atBook}</button><p class="say">${S.start}</p><p class="live" aria-live="polite"></p></div></div>
<div class="data"><table><thead><tr><th>${S.part}</th><th>${S.now}</th><th>${S.book}</th><th>${S.change}</th></tr></thead><tbody>${rowsHtml(id, v, out, out)}</tbody></table>
<div class="graph"><p class="keys"><b>${T.plot[1]}</b>${T.plot[2].map((t, q) => `<span><svg width="26" height="8" aria-hidden="true"><path class="l${q + 1}" d="M1 4H25"/></svg>${t}</span>`).join("")}</p><svg class="plot" viewBox="0 0 560 270" role="img" aria-label="${S.graph}: ${T.plot[1]}, ${T.plot[0]}">${plotSvg(id, v, out, 560)}</svg></div></div>
<div class="why"><div class="theory"><h3>${S.theory}</h3>${T.theory.map((p, q) => `<p>${p}</p>${EQ[id][q] ? eq(EQ[id][q]) : ""}`).join("")}</div><div><h3>${S.steps}</h3><ol class="steps">${stepsHtml(id, v, out)}</ol></div></div>
<div class="last"><div><h3>${S.check}</h3>${pick("check", T.ca, T.cq, T.co)}</div><div class="fine"><h3>${S.limits}</h3><p>${T.limit}</p>${T.err ? `<h3>${S.errata}</h3><p>${T.err}</p>` : ""}</div></div>
<p class="recap">${T.recap}${nx ? ` <a href="#${nx}">${S.next}: ${S.lessons[nx].title}</a>` : ""}</p>
</div></section>`;
};
const mod = (file, imports) => readFileSync(file, "utf8").replace(/^import .*$/gm, "").replace(/^export \{[^}]*\};?\s*$/gm, "").replace(/^export /gm, "");
const names = (file) => [...readFileSync(file, "utf8").matchAll(/^export (?:const|function) (\w+)/gm)].map((x) => x[1]);
const wrap = (nm, file, pre = "") => `const ${nm} = (() => { ${pre}\n${mod(file)}\nreturn { ${names(file).join(", ")} }; })();\n`;
const KIT = "kit/iso-kit.mjs", LAT = "kit/lathe.mjs";
const kit = wrap("k", KIT).replace(/export const ISO_CSS|const ISO_CSS = `[\s\S]*?`;/, "const ISO_CSS = '';");
const script = kit + wrap("G", LAT, "const { cameraOf, iso, pathOf } = k;") + wrap("m", "model.mjs") + wrap("F", "figs.mjs") + wrap("Q", "strings.mjs") + `{ const { FIGS, LAYERS, draw, pinSpots, figHtml } = F, { STR } = Q;\n${mod("app.mjs")}\nboot(); }`;
const hv = { nap: 0.75, nac: 0.45, lam: 365, demag: 5 };
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${S.title}</title><meta name="claude:search" content="${S.search}"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;600&family=Barlow+Semi+Condensed:wght@600&display=swap">
<style>${readFileSync("page.css", "utf8")}
${k.ISO_CSS}
${readFileSync("fig.css", "utf8")}</style></head><body>
<div class="hero"><div class="wrap"><div><h1>${S.hero}</h1><p class="lead">${S.lead}</p><nav aria-label="${S.navLabel}">${ids.map((d) => `<a href="#${d}">${S.lessons[d].nav}</a>`).join("")}</nav><p class="src">${S.source}</p></div><div class="iso sun" data-theme="light">${figHtml(FIGS.step, hv, RUN.step(hv), S.heroAlt)}</div></div></div>
<main>${ids.map(lesson).join("\n")}</main>
<footer><div class="wrap"><div><h2>${S.end}</h2><p>${S.endText}</p></div><p class="safe">${S.safety}</p></div></footer>
<script type="module">
${script.replace(/<\/(script)/gi, "<\\/$1")}
</script></body></html>`;
writeFileSync("../index.html", html); console.log("index.html", (html.length / 1024).toFixed(0), "KB");
