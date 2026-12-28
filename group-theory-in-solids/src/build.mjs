/* Joins the parts into one self-contained page, ../index.html */
import {readFileSync as r,writeFileSync as w} from "node:fs";
const here=p=>new URL(p,import.meta.url), K0=r(here("./kit/iso-kit.mjs"),"utf8"),G0=r(here("./kit/lathe.mjs"),"utf8");
const names=s=>[...s.matchAll(/^export (?:const|function) (\w+)/gm)].map(m=>m[1]);
const strip=s=>s.replace(/^import .*$/gm,"").replace(/^export /gm,"");
let k=K0.slice(0,K0.indexOf("export const ISO_CSS")), kn=names(k).filter(n=>n!=="pageHtml"&&n!=="plateHtml");
const cut=(s,a,b)=>{const i=s.indexOf("export function "+a);const j=s.indexOf(b,i+10);return s.slice(0,i)+(j<0?"":s.slice(j))};
k=cut(k,"pageHtml","\nexport const ISO_CSS");
const js=`/* anatomy kit: iso-kit and lathe, MIT License, (c) 2026 Ryan */\nconst K = (() => {\n${strip(k)}\nreturn { ${kn.join(", ")} };\n})();\nconst G = (() => {\nconst { cameraOf, iso, pathOf } = K;\n${strip(G0)}\nreturn { ${names(G0).join(", ")} };\n})();\n`+["model-1-8","model-9-16","figs-1-8","figs-9-16","text-1-8.en","text-9-16.en","problems-1-8","problems-9-16","lesson"].map(f=>r(here(`./${f}.js`),"utf8")).join("\n");
const css=r(here("./kit/iso.css"),"utf8"); const a=css.indexOf(".iso-svg{"),b=css.indexOf(".tb-body");
w(here("../index.html"),r(here("./page.html"),"utf8").replace("/*ISO*/",()=>css.slice(a,b)).replace("/*CODE*/",()=>js.replace(/<\/script/g,"<\\/script")));
