// Joins the modules into one self-contained page: node build.mjs
import { readFileSync as rd, writeFileSync as wr } from "node:fs";
import { body, L } from "./lesson.mjs";
const kit = rd(new URL("kit/iso-kit.mjs", import.meta.url), "utf8"), names = [...kit.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]);
const kitJs = `// --- drawing kit (Anatomy, MIT, see src/kit/LICENSE)\nconst k = (() => {\n${kit.replace(/^export /gm, "")}\nreturn { ${names.join(", ")} };\n})();\n`;
// The kit has separate light and dark colours. Here they follow the reader's system setting.
const iso = rd(new URL("kit/iso.css", import.meta.url), "utf8"), tok = (re) => Object.fromEntries([...iso.match(re)[1].matchAll(/(--anatomy-[\w-]+):([^;]+);/g)].map((m) => [m[1], m[2]]));
const dk = tok(/^\.iso\{([\s\S]*?)\n\}/m), lt = tok(/\.iso\[data-theme="light"\]\{([\s\S]*?)\n\}/), both = Object.keys(dk).filter((q) => lt[q] && /^#/.test(dk[q])).map((q) => `${q}:light-dark(${lt[q]},${dk[q]})`).join(";");
const isoCss = `.iso{${both};--anatomy-weight:.8px;--anatomy-mono:ui-monospace,Consolas,monospace;--anatomy-halo-opacity:.4}\n` + iso.split("\n").filter((q) => /^(\.iso-(svg|fill|solid|shade|top|halo|line|wire|dots|face)|@keyframes iso-flow)/.test(q)).join("\n");
const js = kitJs + ["model", "spec", "text", "lesson", "figs", "live"].map((n) => n === "figs" ? `const { FIGS, drawFig, W: FW, H: FH } = (() => {\n${rd(new URL("figs.mjs", import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "")}\nreturn { FIGS, drawFig, W, H };\n})();` : `// --- ${n}\n` + (n === "live" ? "" : "") + rd(new URL(`${n}.mjs`, import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "")).map((s, i) => i === 5 ? `{\n${s}\n}` : s).join("\n");
wr(new URL("../index.html", import.meta.url), `<!DOCTYPE html>
<html lang="${L.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${L.title}</title>
<style>\n${isoCss}\n${rd(new URL("page.css", import.meta.url), "utf8")}</style></head>
<body>${body()}
<script type="module">\n${js.replace(/<\/script/g, "<\\/script")}</script></body></html>\n`);
console.log("built", L.title);
