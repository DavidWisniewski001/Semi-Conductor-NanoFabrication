// Builds ../index.html. Run: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { EXTRA } from "./css.mjs";
import T from "./text.en.mjs";
process.chdir(import.meta.dirname);
const A = import.meta.dirname, kitSrc = readFileSync(A + "/kit/iso-kit.mjs", "utf8"), k = await import(A + "/kit/iso-kit.mjs");
const U = T.ui, wrap = async (f, name) => { const s = readFileSync(f, "utf8"), names = Object.keys(await import(f.startsWith("/") ? f : "./" + f)).filter((n) => !/ISO_CSS|pageHtml|plateHtml|figureSvg/.test(n)); return `const ${name} = (() => {\n${s.replace(/^export /gm, "").replace(/const (PAGE_CSS|ISO_CSS) = `[\s\S]*?`;/g, "")}\nreturn { ${names.join(", ")} };\n})();`; };
const LABS = readFileSync("app.js", "utf8");

const opts = (id, kind, q) => `<fieldset><legend><h3>${U[kind]}</h3>${q.q}</legend>${q.options.map((x, i) => `<label class="opt"><input type="radio" name="${id}-${kind}" id="${id}-${kind}-${i}" value="${i}">${x.label}</label>`).join("")}<p class="ans" id="${id}-${kind}-a" aria-live="polite"></p></fieldset>`;
// slider ranges come from app.js so they are stated once
const cfg = new Function("M", "makeFigs", "kit", "T", "matchMedia", LABS.slice(0, LABS.indexOf("const saved")).replace(/^const F = .*?, \$ =/, "const $ =") + ";return LABS;")(await import("./model.mjs"), null, null, T, () => ({}));
const section = (t, i) => {
  const c = cfg[t.id].c;
  return `<section id="${t.id}"><div class="in"><h2>${t.title}</h2><p class="ref">${t.ref}</p>
<div class="top"><p>${t.problem}</p>${opts(t.id, "predict", t.predict)}</div>
<div class="lab"><div class="iso fig"><svg class="iso-svg" viewBox="0 0 640 430" role="img" aria-label="${t.key.join(" ").replace(/<[^>]+>/g, "")}"><g class="base"></g><g class="live"></g></svg></div>
<div class="side">${Object.keys(c).map((n) => `<div class="ctl"><label for="${t.id}-${n}"><span>${t.controls[n]}</span><output id="${t.id}-${n}-v" for="${t.id}-${n}"></output></label><input type="range" id="${t.id}-${n}" min="${c[n][0]}" max="${c[n][1]}" step="${c[n][2]}" value="${c[n][3]}"></div>`).join("")}
<div class="btns">${Object.entries(t.presets).map(([p, label]) => `<button type="button" data-preset="${p}" id="${t.id}-p-${p}">${label}</button>`).join("")}<button type="button" id="${t.id}-reset">${U.reset}</button></div></div></div>
<p class="say" id="${t.id}-say" aria-live="polite">${U.start}</p>
<div class="under"><table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${U.book}</th></tr></thead><tbody>${Object.keys(cfg[t.id].out).map((n) => `<tr><td>${t.out[n]}</td><td class="now" id="${t.id}-n-${n}"></td><td class="start" id="${t.id}-b-${n}"></td></tr>`).join("")}</tbody></table>
<div class="key"><h3>${U.figKey}</h3><ul>${t.key.map((x) => `<li>${x}</li>`).join("")}</ul></div></div>
<div class="why"><div><h3>${U.why}</h3>${t.law}</div><div><h3>${U.work}</h3><ol class="work" id="${t.id}-work"></ol><h3>${t.plot}</h3><div class="plot" id="${t.id}-plot" data-label="${t.plot}"></div></div></div>
<div class="caveats"><div><h3>${U.limits}</h3><p>${t.limits}</p></div><div><h3>${U.note}</h3><p>${t.note}</p></div></div>
${opts(t.id, "check", t.check)}<p class="recap">${t.recap}${T.problems[i + 1] ? ` <a href="#${T.problems[i + 1].id}" style="color:var(--accent)">${T.problems[i + 1].nav}</a>` : ""}</p></div></section>`;
};
const pos = (nm) => (Math.log10(nm) + 1) / 6 * 100;
const html = `<!DOCTYPE html><html lang="${T.lang}"><head><meta charset="utf-8"><title>${T.title}</title><meta name="claude:search" content="${T.search}"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya:ital,wght@0,400;0,700;1,400&family=Alegreya+Sans:ital,wght@0,400;0,700;1,400&display=swap">
<style>${readFileSync("page.css", "utf8")}${k.ISO_CSS.split("\n").filter((l) => !/iso-(plate|legend|key|swatch|figure|pulse)|data-pulse/.test(l)).join("\n")}${EXTRA(k.ISO_CSS)}.fig .iso-halo{filter:blur(7px)}</style></head><body>
<header><div class="in"><div><h1>${T.title}</h1><p>${T.lead}</p><p class="src">${T.sourceNote}</p></div>
<div class="scale"><h2>${T.scaleTitle}</h2><div class="rows"><div class="zone">${T.scaleBand}</div>${T.scale.map(([n, v, s]) => { const p = pos(v), right = p > 45; return `<div class="row"><i style="left:${p}%"></i><span style="${right ? `right:calc(${100 - p}% + 13px)` : `left:calc(${p}% + 13px)`}">${n}, <b>${s}</b></span></div>`; }).join("")}</div><p class="foot">${T.scaleFoot}</p></div></div></header>
<nav aria-label="${U ? T.nav : ""}"><ol class="in">${T.problems.map((t) => `<li><a href="#${t.id}">${t.nav}</a></li>`).join("")}</ol></nav>
<main>${T.problems.map(section).join("\n")}</main>
<script type="module">
/* Drawing kit: Anatomy, github.com/wheresryan22/anatomy
${readFileSync("kit/LICENSE", "utf8")}*/
${await wrap(A + "/kit/iso-kit.mjs", "kit")}
${await wrap("model.mjs", "M")}
${readFileSync("figs.mjs", "utf8").replace(/^export /gm, "")}
const T = ${JSON.stringify(T).replace(/</g, "\\u003c")};
${LABS}
</script></body></html>`;
 const [head, ...js] = html.split('<script type="module">\n'), body = js.join(""), end = body.lastIndexOf("</script></body>");
writeFileSync("../index.html", head + '<script type="module">\n' + body.slice(0, end).replace(/<\/(script|body|html|style)/g, "<\\/$1") + body.slice(end)); console.log(html.length);
