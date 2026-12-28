import { readFileSync as rd, writeFileSync as wr } from "node:fs";
import { L, ORDER, chapter, heroInner } from "./lesson.mjs";
import { W, H } from "./figs.mjs";
const strip = (f) => rd(f, "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const wrap = (f, name) => { const s = rd(f, "utf8"), ns = [...s.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]); return `const ${name} = (() => {\n${strip(f)}\nreturn { ${ns.join(", ")} };\n})();`; };
const js = [`// Atomic layer deposition lesson. Sections below: iso kit, models, figures, strings, lesson, page wiring.`, wrap("kit/iso-kit.mjs", "k"), wrap("model.mjs", "M"),
  `const F = (() => {\nconst { growthAt, wallView, reachOf, SWING } = M;\n${strip("figs.mjs")}\nreturn { W, H, cycleFig, doseFig, packFig, windowFig, trenchFig, spatialFig, stackFig, mixFig, slowFig, islandFig, swingFig, galliumFig, mldFig, opticFig };\n})();`, strip("text.mjs"), strip("lesson.mjs"), rd("live.mjs", "utf8")].join("\n");
const css = rd("page.css", "utf8"), iso = rd("kit/iso.css", "utf8").replace(/\.iso\[data-theme="light"\]\{[\s\S]*?\n\}/, "").replace(/\.iso-(figure|plate|legend|key|swatch|caption)[^{]*\{[^}]*\}/g, "").replace(/@media \(max-width:560px\)\{[^\n]*\n/, "");
const li = (a) => a.map((x) => `<li>${x}</li>`).join("");
const hero = `<header class="band top"><div class="intro"><h1>${L.title}</h1><p>${L.lead}</p>
<ol id="phases">${L.phases.map((x, i) => `<li${i === 1 ? " aria-current" : ""}>${x}</li>`).join("")}</ol><p id="ptext" role="status">${L.phaseText[1]}</p>
<div class="go"><button type="button" id="step">${L.next}</button><span>${L.layers}: <b id="nlayers">1</b></span></div></div>
<figure class="iso" id="cycle"><svg class="iso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L.phases.join(", ")}">${heroInner({ phase: 1, layers: 1 })}</svg></figure></header>
<section class="band two"><div><h3>${L.cvdH}</h3><p>${L.cvd}</p></div><div><p class="how">${L.how}</p></div></section>`;
const recap = `<section class="band end"><h2>${L.recapH}</h2><dl class="recap">${L.recap.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><p>${L.nextUp}</p></section>
<section class="band"><h3>${L.srcH}</h3><ul class="src">${li(L.src)}</ul></section>`;
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${L.title}</title>
<meta name="claude:search" content="Interactive textbook lesson on atomic layer deposition (ALD), the thin-film coating method, in eight chapters. Thirteen problems with isometric machine figures and sliders: dosing, growth per cycle, temperature window, trenches, spatial ALD, high-k gate stacks, mixed oxides, slow nitrides, metal islands, silicon, gallium arsenide, molecular layers and optical coatings. Predict, change variables, read worked steps and check answers.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700&family=Barlow:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">
<style>${iso}
${css}</style></head><body>
<nav class="scroll" aria-label="${L.nav}">${ORDER.map((n) => `<a href="#ch${n}">${L.ch[n].nav}</a>`).join("")}</nav>
<main>${ORDER.map((n) => (n === 1 ? chapter(1, hero, recap) : chapter(n))).join("\n")}</main>
<footer class="band"><p class="small">${L.cite}</p></footer>
<script type="module">
${js.replace(/<\/script/gi, "<\\/script")}
</script></body></html>`;
wr("../index.html", html); console.log((html.length / 1024).toFixed(0), "KB");
