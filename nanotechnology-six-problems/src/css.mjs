// Turns the kit's dark and light token sets into light-dark() pairs, and adds the lesson's materials.
export function EXTRA(iso) {
  const grab = (re) => Object.fromEntries([...iso.match(re)[1].matchAll(/(--anatomy-[\w-]+):(#[0-9a-f]+)/g)].map((m) => [m[1], m[2]]));
  const dark = grab(/\.iso\{([\s\S]*?)\n\}/), light = grab(/\.iso\[data-theme="light"\]\{([\s\S]*?)\n\}/);
  const over = { "--anatomy-paper": "var(--fig)", "--anatomy-card": "var(--fig)" };
  const pairs = Object.keys(dark).filter((n) => light[n]).map((n) => `${n}:${over[n] || `light-dark(${light[n]},${dark[n]})`}`).join(";");
  const mat = (cls, s) => `.fig .${cls}{--anatomy-top:light-dark(${s[4]},${s[9]});--anatomy-shade-3:light-dark(${s[3]},${s[8]});--anatomy-shade-2:light-dark(${s[2]},${s[7]});--anatomy-shade-1:light-dark(${s[1]},${s[6]});--anatomy-shade-0:light-dark(${s[0]},${s[5]});--anatomy-paper:light-dark(${s[1]},${s[6]});--anatomy-hi:light-dark(${s[10]},${s[11]});--anatomy-faint:light-dark(${s[10]},${s[11]})}`;
  return `
:root{--fig:light-dark(#faf8f5,#181113);--ruby:light-dark(#a5163b,#e0466c);--gold:light-dark(#dba520,#c9961f)}
.iso.fig{${pairs};--anatomy-halo-opacity:.3;--anatomy-weight:.75px}
${mat("au", ["#a9780c", "#bd8a17", "#d09c24", "#e0b03a", "#f0c75a", "#6b4a05", "#7e590b", "#936a12", "#a87c1c", "#c4962c", "#6b4a05", "#f3d483"])}
${mat("ruby", ["#6d0a24", "#83102f", "#99173b", "#ad2249", "#c4365d", "#4a0719", "#610c23", "#7a122f", "#92193b", "#b02b50", "#4a0719", "#f29ab1"])}
${mat("few", ["#6b5648", "#7b6455", "#8b7363", "#9b8373", "#b09886", "#3d3129", "#4b3d34", "#5a4a40", "#6a594d", "#80705f", "#3d3129", "#cdbbaa"])}
.fig .tint{--m:color-mix(in srgb,var(--c) var(--pw),var(--fig));--anatomy-top:color-mix(in srgb,var(--m) 78%,white);--anatomy-lit-top:color-mix(in srgb,var(--m) 78%,white);--anatomy-lit-shade:var(--m);--anatomy-shade-3:var(--m);--anatomy-shade-2:color-mix(in srgb,var(--m) 90%,black);--anatomy-shade-1:color-mix(in srgb,var(--m) 80%,black);--anatomy-shade-0:color-mix(in srgb,var(--m) 68%,black);--anatomy-paper:var(--m)}
.fig .ball circle{stroke:none}.fig .ball .b0{fill:var(--b0,var(--anatomy-shade-0));stroke:var(--be,var(--anatomy-mid));stroke-width:.7}.fig .ball .b1{fill:var(--b1,var(--anatomy-shade-2))}.fig .ball .b2{fill:var(--b2,var(--anatomy-top))}
.fig .ball.au{--b0:#b8860f;--b1:#dcae36;--b2:#f8dd8c;--be:#6b4a05}.fig .ball.ruby{--b0:#83102f;--b1:#ad2249;--b2:#e27391;--be:#4a0719}.fig .ball.few{--b0:#7b6455;--b1:#9b8373;--b2:#cbb7a7;--be:#3d3129}
.fig .ball.carbon{--b0:light-dark(#55565c,#3a3b41);--b1:light-dark(#77787f,#5b5c64);--b2:light-dark(#b9bac0,#9a9ba4);--be:light-dark(#2b2c30,#8b8c94)}.fig .ball.live{--b0:#83102f;--b1:#b8244e;--b2:#ee8ba6;--be:#4a0719}
.fig .qd .ball{--b0:color-mix(in srgb,var(--b) 72%,black);--b1:var(--b);--b2:color-mix(in srgb,var(--b) 35%,white);--be:color-mix(in srgb,var(--b) 45%,black)}.fig .qd.off .ball{--b0:color-mix(in srgb,var(--b) 25%,#55565c);--b1:color-mix(in srgb,var(--b) 25%,#7c7d84);--b2:#b0b1b8}
.fig .glow{opacity:.2;filter:blur(12px);stroke:none}
.fig .needle path{stroke:var(--ruby);stroke-width:2}.fig .cutwire path{stroke-width:1.4}
.fig .iso-face-text{font-weight:600}
`;
}
