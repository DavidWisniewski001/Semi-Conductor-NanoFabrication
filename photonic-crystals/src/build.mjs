// Builds ../index.html. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import * as kit from "./kit/iso-kit.mjs";
import * as M from "./model.mjs";
import { makeLabs } from "./labs.mjs";
import { facts } from "./facts.mjs";
import raw from "./text.en.mjs";
process.chdir(import.meta.dirname);
const read = (f) => readFileSync(f, "utf8"), bare = (s) => s.replace(/^import .*$/gm, "").replace(/^export /gm, "");
// numbers quoted in the text come from the model, so they cannot drift from it
const say = facts(M), T = JSON.parse(JSON.stringify(raw).replace(/\{\{(\w+)\}\}/g, (_, n) => { if (!(n in say)) throw new Error("no value for " + n); return say[n]; }).replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0"));
const U = T.ui, { LABS } = makeLabs(M, T);
const opts = (id, kind, q) => `<fieldset><legend><h3>${U[kind]}</h3>${q.q}</legend>${q.options.map((x, i) => `<label class="opt"><input type="radio" name="${id}-${kind}" value="${i}"><span>${x.label}</span></label>`).join("")}<p class="ans" id="${id}-${kind}-a" aria-live="polite"></p></fieldset>`;
const control = (t, n, c) => Array.isArray(c[0])
  ? `<fieldset class="ctl seg"><legend>${t.controls[n]}</legend>${c[0].map((v) => `<label><input type="radio" name="${t.id}-${n}" value="${v}"${v === c[1] ? " checked" : ""}>${t.options[n][v]}</label>`).join("")}</fieldset>`
  : `<div class="ctl"><label class="name" for="${t.id}-${n}"><span>${t.controls[n]}</span><output id="${t.id}-${n}-v" for="${t.id}-${n}"></output></label><input type="range" id="${t.id}-${n}" min="${c[0]}" max="${c[1]}" step="${c[2]}" value="${c[3]}"></div>`;
const section = (t, i) => {
  const lab = LABS[t.id], next = T.problems[i + 1];
  return `<section id="${t.id}"><div class="in"><h2>${t.title}</h2><p class="ref">${t.ref}</p>
<div class="top"><p>${t.problem}</p>${opts(t.id, "predict", t.predict)}</div>
<div class="lab"><div class="iso fig"><svg class="iso-svg" viewBox="0 0 640 430" role="img" aria-label="${t.key.join(" ").replace(/<[^>]+>/g, "")}"><g class="base"></g><g class="live"></g></svg></div>
<div class="side">${Object.entries(lab.c).map(([n, c]) => control(t, n, c)).join("")}<div class="btns">${Object.entries(t.presets).map(([p, label]) => `<button type="button" data-preset="${p}">${label}</button>`).join("")}<button type="button" id="${t.id}-reset">${U.reset}</button></div></div></div>
<p class="say" id="${t.id}-say" aria-live="polite">${U.start}</p>
<div class="under"><table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${Object.keys(lab.out).map((n) => `<tr><th scope="row">${t.out[n]}</th><td class="now" id="${t.id}-n-${n}"></td><td class="start" id="${t.id}-b-${n}"></td></tr>`).join("")}</tbody></table>
<div class="key"><h3>${U.figKey}</h3><ul>${t.key.map((x) => `<li>${x}</li>`).join("")}</ul></div></div>
<div class="why"><div><h3>${U.why}</h3>${t.law}</div><div><h3>${U.work}</h3><ol class="work" id="${t.id}-work"></ol><h3>${t.plot}</h3><div class="plot" id="${t.id}-plot" data-label="${t.plot}"></div></div></div>
<div class="caveats"><div><h3>${U.limits}</h3><p>${t.limits}</p></div><div><h3>${U.note}</h3><p>${t.note}</p></div></div>
${opts(t.id, "check", t.check)}<p class="recap">${t.recap}${next ? ` <a href="#${next.id}">${next.nav}</a>` : ""}</p></div></section>`;
};
const names = Object.keys(kit).filter((n) => !/^(ISO_CSS|pageHtml|plateHtml|figureSvg|kitScript)$/.test(n));
const kitSrc = `const kit = (() => {\n${bare(read("kit/iso-kit.mjs")).replace(/const (PAGE_CSS|ISO_CSS) = `[\s\S]*?`;/g, "")}\nreturn { ${names.join(", ")} };\n})();`;
const modelSrc = `const M = (() => {\n${bare(read("data.mjs"))}\n${bare(read("model.mjs"))}\nreturn { ${Object.keys(M).join(", ")} };\n})();`;
const iso = kit.ISO_CSS.split("\n"), from = iso.findIndex((l) => l.startsWith(".iso-svg{")), css = iso.slice(from).filter((l) => /^\.iso-(svg|fill|solid|shade|top|edge|crease|bevel|halo|line|dots|face-text)/.test(l) && !/pulse/.test(l)).join("\n");
const js = [`/* Drawing kit: Anatomy, github.com/wheresryan22/anatomy\n${read("kit/LICENSE")}*/`, kitSrc, modelSrc, bare(read("labs.mjs")), bare(read("figs.mjs")), `const T = ${JSON.stringify(T).replace(/</g, "\\u003c")};`, read("app.js")].join("\n").replace(/<\/(script)/g, "<\\/$1");
const html = `<!DOCTYPE html><html lang="${T.lang}"><head><meta charset="utf-8"><title>${T.title}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}\n${read("page.css")}</style></head><body>
<header><div class="in"><div><h1>${T.title}</h1><p class="lead">${T.lead}</p><p class="src">${T.sourceNote}</p></div><div class="units"><h2>${T.unitsTitle}</h2>${T.units}</div></div></header>
<nav aria-label="${T.nav}"><ol class="in">${T.problems.map((t) => `<li><a href="#${t.id}">${t.nav}</a></li>`).join("")}</ol></nav>
<main>${T.problems.map(section).join("\n")}</main>
<script type="module">\n${js}\n</script></body></html>`;
writeFileSync("../index.html", html); console.log("index.html", html.length);
