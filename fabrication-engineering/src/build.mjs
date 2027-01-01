// Joins the source files into one self-contained page. Run: node build.mjs [output path]
import { readFileSync as read, writeFileSync } from "node:fs";
const here = (f) => new URL(f, import.meta.url);
const js = ["kit/iso-kit.mjs", "model.mjs", "problems.mjs", "figs.mjs", "text.en.mjs", "app.mjs"].map((f) => {
  let t = read(here(f), "utf8");
  if (f === "model.mjs") t = `const m = (() => {\n${t.replace(/^export /gm, "")}\nreturn { boule, drive, oxide, implant, anneal, rtp, etch, evap, cvd };\n})();`;
  if (f.startsWith("kit/")) { const names = [...t.matchAll(/^export (?:const|function) (\w+)/gm)].map((x) => x[1]); t = `const k = (() => {\n${t.replace(/^export /gm, "")}\nreturn { ${names.join(", ")} };\n})();\nconst { plateHtml, figureSvg } = k;`; }
  if (f === "figs.mjs") t = `const { figure, SIZE } = (() => {\n${t.replace(/^import .*$/gm, "").replace(/^export /gm, "")}\nreturn { figure, SIZE };\n})();`;
  return t.replace(/^import .*$/gm, "").replace(/^export /gm, "");
}).join("\n");
const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fabrication engineering</title>
<style>
${read(here("kit/iso-kit.mjs"), "utf8").match(/ISO_CSS = `([\s\S]*?)`;/)[1]}${read(here("page.css"), "utf8")}</style>
</head>
<body class="iso">
<script type="module">
${js.replace("const NS =", "const T = en;\nconst NS =").replace(/<\/script/g, "<\\/script")}
</script>
</body>
</html>
`;
const out = process.argv[2] ?? here("../index.html");
writeFileSync(out, page);
console.log("wrote", String(out), Math.round(page.length / 1024) + " KB");
