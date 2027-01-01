// Writes ../index.html as one self-contained file. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import T from "./text.en.mjs";
import { LABS } from "./labs.mjs";
import { FIG_CSS } from "./figs.mjs";
process.chdir(import.meta.dirname);
const U = T.ui, read = (f) => readFileSync(f, "utf8");
const quiz = (t, kind) => `<fieldset><legend><h3>${U[kind]}</h3>${t[kind].q}</legend>${t[kind].options.map(([x], i) => `<label class="opt"><input type="radio" name="${t.id}-${kind}" value="${i}">${x}</label>`).join("")}<p class="ans" id="${t.id}-${kind}-a" aria-live="polite"></p></fieldset>`;
const control = (t, n, c) => c.choices
  ? `<fieldset class="ctl"><legend>${t.controls[n]}</legend>${c.choices.map(([v, x]) => `<label class="opt" style="justify-content:flex-start"><input type="radio" name="${t.id}-${n}" value="${v}"${v === c.start ? " checked" : ""}>${x}</label>`).join("")}</fieldset>`
  : `<div class="ctl"><label for="${t.id}-${n}"><span>${t.controls[n]}</span><output id="${t.id}-${n}-v" for="${t.id}-${n}"></output></label><input type="range" id="${t.id}-${n}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.start}"></div>`;
const section = (t, i) => { const lab = LABS[t.id], next = T.problems[i + 1]; return `<section id="${t.id}"><div class="in"><h2>${t.title}</h2><p class="ref">${t.ref}</p>
<div class="two"><p>${t.problem}</p>${quiz(t, "predict")}</div>
<div class="lab"><div class="figure"><svg class="iso fig iso-svg" id="${t.id}-fig" viewBox="0 0 640 420" role="img" aria-label="${t.fig.caption}"></svg>
<p class="cap">${t.fig.caption} ${t.fig.scale}</p><ul class="key">${t.fig.keys.map(([c, x]) => `<li class="m-${c}">${x}</li>`).join("")}</ul></div>
<div>${Object.entries(lab.c).map(([n, c]) => control(t, n, c)).join("")}<button type="button" id="${t.id}-reset">${U.reset}</button></div>
<div><table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${Object.keys(lab.out).map((k) => `<tr><td>${t.out[k]}</td><td class="now" id="${t.id}-n-${k}"></td><td class="start" id="${t.id}-b-${k}"></td></tr>`).join("")}</tbody></table></div>
<p class="warn" id="${t.id}-warn" role="status" hidden></p><p class="say" id="${t.id}-say" aria-live="polite">${U.start}</p></div>
<div class="two" style="margin-top:28px"><div><h3>${U.why}</h3><div class="eq">${t.eq.map((e) => `<span>${e}</span>`).join("")}</div>${t.law}</div>
<div><h3>${U.work}</h3><ol class="work" id="${t.id}-work"></ol><h3>${t.plot}</h3><p class="legend"><span class="k1">${U.line}</span><span class="k2" id="${t.id}-dotkey">${U.dots}</span><span class="k3">${U.you}</span></p><div class="plot" id="${t.id}-plot"></div><p class="tip" id="${t.id}-tip">&nbsp;</p>${t.dotNote ? `<p class="dotnote">${t.dotNote}</p>` : ""}<details><summary>${U.table}</summary><table id="${t.id}-tab"></table></details></div></div>
<div class="two"><div><h3>${U.limits}</h3><p>${t.limits}</p></div><div><h3>${U.note}</h3><p>${t.note}</p></div></div>
${quiz(t, "check")}<p class="recap">${t.recap}</p>${next ? `<p>${U.next} <a href="#${next.id}">${next.nav}</a></p>` : ""}</div></section>`; };
const strip = (f) => read(f).replace(/^import .*$/gm, "").replace(/^export default /m, "return ").replace(/^export /gm, "");
const html = `<!DOCTYPE html><html lang="${T.lang}"><head><meta charset="utf-8"><title>${T.title}</title><meta name="description" content="${T.search}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${read("page.css")}${FIG_CSS}</style></head><body>
<header><div class="in"><h1>${T.title}</h1><p>${T.lead}</p><p class="source">${T.source}</p></div></header>
<nav aria-label="${T.nav}"><div class="in">${Object.entries(T.parts).map(([k, n]) => `<div><h2>${n}</h2><ul>${T.problems.filter((t) => t.part === k).map((t) => `<li><a href="#${t.id}">${t.nav}</a></li>`).join("")}</ul></div>`).join("")}</div></nav>
<main>${T.problems.map(section).join("\n")}</main>
<footer><div class="in"><h2>${T.end.title}</h2><p>${T.end.text}</p><p>${T.end.todo}</p><p>${T.end.safe}</p></div></footer>
<script type="module">
const T = (() => { ${strip("text.en.mjs")} })();
const M = (() => { ${strip("model.mjs")}\nreturn { ${Object.keys(await import("./model.mjs")).join(", ")} }; })();
const LABS = (() => { ${strip("labs.mjs")}\nreturn LABS; })();
/* Drawing kit: Anatomy, github.com/wheresryan22/anatomy
${read("kit/LICENSE")}*/
const k = (() => { ${strip("kit/iso-kit.mjs").replace(/const ISO_CSS = `[\s\S]*?`;/, "").replace(/^function pageHtml[\s\S]*?^}/m, "").replace(/const PAGE_CSS = `[\s\S]*?`;/, "")}\nreturn { ${Object.keys(await import("./kit/iso-kit.mjs")).filter((n) => !/ISO_CSS|pageHtml|plateHtml/.test(n)).join(", ")} }; })();
const FIGS = (() => { const depthAt = M.trenchDepth; ${strip("figs.mjs").replace(/const FIG_CSS = [\s\S]*$/, "")}\nreturn FIGS; })();
${read("app.js")}
</script></body></html>`;
writeFileSync("../index.html", html);
console.log("wrote index.html", (html.length / 1024).toFixed(0) + " KB");
