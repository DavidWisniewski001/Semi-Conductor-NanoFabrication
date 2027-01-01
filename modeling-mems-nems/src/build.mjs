// Writes ../index.html. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import * as M from "./model.mjs";
import T from "./text.en.mjs";
import { makeLabs } from "./labs.mjs";
import { ISO_CSS } from "./kit/iso-kit.mjs";
process.chdir(import.meta.dirname);
const U = T.ui, LABS = makeLabs(M, T), read = (f) => readFileSync(f, "utf8"), strip = (f) => read(f).replace(/^export /gm, "");
const ask = (id, kind, q) => `<fieldset><legend><h3>${U[kind]}</h3>${q.q}</legend>${q.options.map((x, i) => `<label class="opt"><input type="radio" name="${id}-${kind}" value="${i}"><span>${x.label}</span></label>`).join("")}<p class="ans" id="${id}-${kind}-a" aria-live="polite"></p></fieldset>`;
const control = (t, k, c) => Array.isArray(c[0])
  ? `<fieldset class="pick"><legend>${t.controls[k]}</legend>${c[0].map((v) => `<label><input type="radio" name="${t.id}-${k}" value="${v}"${v === c[1] ? " checked" : ""}>${t.choices[k][v]}</label>`).join("")}</fieldset>`
  : `<div class="ctl"><label for="${t.id}-${k}"><span>${t.controls[k]}</span><output id="${t.id}-${k}-v" for="${t.id}-${k}"></output></label><input type="range" id="${t.id}-${k}" min="${c[0]}" max="${c[1]}" step="${c[2]}" value="${c[3]}"></div>`;
const section = (t, i) => {
  const lab = LABS[t.id], begin = Object.fromEntries(Object.entries(lab.c).map(([k, c]) => [k, Array.isArray(c[0]) ? c[1] : c[3]])), o = lab.m(begin), next = T.problems[i + 1];
  return `<section id="${t.id}"><div class="in"><h2>${t.title}</h2><p class="ref">${t.ref}</p>
<div class="pair top"><p>${t.problem}</p>${ask(t.id, "predict", t.predict)}</div>
<div class="lab"><div class="bench"><div class="fig iso"><svg class="iso-svg" viewBox="0 0 640 430" role="img" aria-label="${t.fig.label}"></svg><ol>${t.fig.parts.map((x) => `<li>${x}</li>`).join("")}</ol><p>${t.fig.scale}</p></div>
<div class="side">${Object.entries(lab.c).map(([k, c]) => control(t, k, c)).join("")}<div class="btns">${Object.entries(t.presets).map(([k, w]) => `<button type="button" data-preset="${k}">${w}</button>`).join("")}<button type="button" id="${t.id}-reset">${U.reset}</button></div></div></div>
<p class="msg" id="${t.id}-msg"></p><p class="say" id="${t.id}-say" aria-live="polite">${U.idle}</p></div>
<div class="pair low"><table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.start}</th></tr></thead><tbody>${Object.entries(lab.out).map(([k, [get, f]]) => `<tr><th scope="row">${t.out[k]}</th><td class="now" id="${t.id}-now-${k}"></td><td class="first">${f(get(o, begin))}</td></tr>`).join("")}</tbody></table>
<div><h3>${t.plot}</h3><div class="plot" id="${t.id}-plot"></div><p class="key">${T.chartKey}${t.chartKey ? " " + t.chartKey : ""}</p></div></div>
<div class="pair low"><div><h3>${U.why}</h3>${t.law}</div><div><h3>${U.work}</h3><ol class="work" id="${t.id}-work"></ol></div></div>
<div class="pair low fine"><div><h3>${U.limits}</h3><p>${t.limits}</p></div><div><h3>${U.note}</h3><p>${t.note}</p></div></div>
<div class="low">${ask(t.id, "check", t.check)}</div><p class="recap">${t.recap}${next ? ` ${U.next} <a href="#${next.id}">${next.nav}</a>.` : ""}</p></div></section>`;
};
const names = Object.keys(M).join(", ");
const pack = (name, file, needs = "") => { const src = read(file); return `const ${name} = (() => {\n${needs}${src.replace(/^import .*\n/gm, "").replace(/^export /gm, "")}\nreturn { ${[...src.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1]).join(", ")} };\n})();\n`; };
const kit = pack("k", "kit/iso-kit.mjs") + pack("G", "kit/lathe.mjs", "const { cameraOf, iso, pathOf } = k;\n");
const js = `const M = (() => {\n${strip("model.mjs")}\nreturn { ${names} };\n})();\nconst T = (() => {\n${read("text.en.mjs").replace("export default", "return")}\n})();\n${strip("labs.mjs")}\n${kit}${strip("figs.mjs").replace(/^import .*\n/gm, "")}\n${strip("live.mjs")}\nstart(M, T, makeLabs(M, T), FIGS);`.replace(/<\/(script)/gi, "<\\/$1");
const html = `<!DOCTYPE html>
<html lang="${T.lang}"><head><meta charset="utf-8"><title>${T.title}</title><meta name="description" content="${T.search}"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${ISO_CSS.split(".iso-figure{")[0]}${read("page.css")}</style></head><body>
<header><div class="in"><div><h1>${T.title}</h1><p>${T.lead}</p><p class="src">${T.source}</p></div><nav aria-labelledby="nav"><h2 id="nav">${T.nav}</h2><ol>${T.problems.map((t) => `<li><a href="#${t.id}">${t.nav}</a></li>`).join("")}</ol></nav></div></header>
<main>${T.problems.map(section).join("\n")}</main>
<script type="module">\n${js}\n</script></body></html>`;
writeFileSync("../index.html", html); console.log("index.html", html.length);
