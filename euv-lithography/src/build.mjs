// Joins the sources into one self-contained ../index.html. Run: node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const strip = s => s.replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '').replace(/^export /gm, '');
const namesOf = f => [...read(f).matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
// The drawing kit keeps its own scope, so its short names cannot clash with the lesson's.
const kit = `const { k, G } = (() => {\n${strip(read('kit/iso-kit.mjs')).replace(/^const PAGE_CSS = `[\s\S]*?^`;$/m, "const PAGE_CSS = '';").replace(/^const ISO_CSS = `[\s\S]*?^`;$/m, "const ISO_CSS = '';")}
const k = { ${namesOf('kit/iso-kit.mjs').join(', ')} };
const G = (() => {\n${strip(read('kit/lathe.mjs'))}\nreturn { ${namesOf('kit/lathe.mjs').join(', ')} }; })();
return { k, G }; })();`;
const names = [...read('model.mjs').matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]);
const js = ['model.mjs', 'text.mjs', 'figs.mjs', 'problems.mjs', 'app.mjs'].map(f => {
  let s = strip(read(f));
  // A number stays on one line with its unit, and p. with its page number.
  if (f === 'text.mjs') s = s.replace(/([\d}]) (?=(?:kW|W|nm|mm|kHz|eV|mJ|J|s|m\/s)\b)/g, '$1\u00a0').replace(/\b(pp?\.|Ch\.) (?=\d)/g, '$1\u00a0');
  return f === 'model.mjs' ? `${s}\nconst M = { ${names.join(', ')} };` : s;
}).join('\n');
const html = read('page.html').replace('/*CSS*/', () => read('kit/iso.css') + read('page.css')).replace('/*JS*/', () => `(() => {\n${kit}\n${js}\n})();`.replace(/<\/script/gi, '<\\/script'));
writeFileSync(new URL('../index.html', import.meta.url), html);
console.log('index.html', Math.round(html.length / 1024), 'KB');
