// Joins the files in this folder into ../index.html. Needs only Node. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = (n) => readFileSync(new URL(n, import.meta.url), 'utf8');
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export (?=const|function|let)/gm, '');
const names = (s) => [...s.matchAll(/^export (?:const|function|let) (\w+)/gm)].map((m) => m[1]);
const wrap = (file, name, needs = '') => { const s = read(file); return `const ${name} = (() => {\n${needs}${strip(s)}\nreturn { ${names(s).join(', ')} };\n})();`; };
const js = [
  wrap('kit/iso-kit.mjs', 'k'), wrap('kit/lathe.mjs', 'G', 'const { cameraOf, iso, pathOf } = k;\n'), wrap('model.js', 'M'),
  strip(read('text.en.js')).replace('const text =', 'const T ='), wrap('figs.js', 'FIG'), 'const { figures, FW, FH } = FIG;', strip(read('problems.js')), strip(read('app.js')),
].join('\n');
// The kit's light tokens become the default for body[data-theme=light]; card styles from the kit are not used.
const iso = read('kit/iso.css').replace('.iso[data-theme="light"]{', '[data-theme="light"] .iso{').replace(/^\.iso-(figure|plate|legend|key|swatch).*$/gm, '').replace(/^@media \(max-width:560px\).*$/m, '').replace(/\n+/g, '\n');
writeFileSync(new URL('../index.html', import.meta.url), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Light smaller than its wavelength</title>
<style>
${iso}${read('page.css')}</style>
</head>
<body>
<main></main>
<script type="module">
${js.replace(/<\/script/gi, '<\\/script')}
</script>
</body>
</html>
`);
console.log('wrote index.html');
