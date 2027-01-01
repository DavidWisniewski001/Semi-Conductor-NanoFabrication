// Joins the source files into one self-contained ../index.html. No packages needed.
import { readFileSync, writeFileSync } from 'node:fs';
import { T } from './text.en.mjs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
// Each module becomes a function that returns its exports, so names cannot collide.
const files = ['fmt', 'model', 'kit/iso-kit', 'text.en', 'figs', 'lesson', 'live'];
const id = f => `m_${f.replace(/\W/g, '_')}`;
const js = files.map(f => {
  let s = read(`./${f}.mjs`); const names = new Set();
  s = s.replace(/^import \* as (\w+) from '\.\/(.+)\.mjs';$/gm, (_, a, m) => `const ${a} = ${id(m)};`)
    .replace(/^import (\{.+\}) from '\.\/(.+)\.mjs';$/gm, (_, a, m) => `const ${a} = ${id(m)};`)
    .replace(/^export (const|function|let) (\w+)/gm, (_, k, n) => { names.add(n); return `${k} ${n}`; })
    .replace(/^export \{ (.+) \};$/gm, (_, l) => { l.split(', ').forEach(n => names.add(n)); return ''; });
  if (/^(import|export) /m.test(s)) throw new Error(`unhandled import or export in ${f}`);
  return `const ${id(f)} = (() => {\n${s}\nreturn { ${[...names].join(', ')} };\n})();`;
}).join('\n').replace(/<\/script/g, '<\\/script');
const html = `<!doctype html>
<html lang="${T.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${T.title}</title>
<link rel="icon" href="data:,">
<style>
${read('./kit/iso.css')}
${read('./page.css')}</style>
</head>
<body>
<a class="skip" href="#main">${T.ui.skip}</a>
<div class="page">
<header>
<h1>${T.title}</h1>
<p>${T.sub}</p>
<p class="src">${T.source}</p>
<p class="src">${T.added} ${T.learning}</p>
</header>
<nav aria-label="${T.nav}"><div></div></nav>
<main id="main"></main>
</div>
<script>
${js}
</script>
</body>
</html>
`;
writeFileSync(new URL('../index.html', import.meta.url), html);
console.log(`index.html: ${(html.length / 1024).toFixed(0)} KB`);
