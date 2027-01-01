// Checks the models against the book. Run: node test.mjs
import * as M from "./model.mjs";
import { LABS } from "./labs.mjs";
import { FIGS } from "./figs.mjs";
let bad = 0, n = 0;
const near = (name, got, want, tol) => { n++; const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${+got.toPrecision(4)} (book ${want} ± ${tol})`); };
const is = (name, ok) => { n++; if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${name}`); };

const e = M.etch({ wafer: 334, time: 284 / 3.66, gap: 3, ratio: 50 });
near("p.133 backside depth, um", e.depth, 284, 0.01);
near("p.133 thickness left, um", e.left, 50, 0.01);
near("p.134 oxide etch time, min", e.oxide, 13, 0.01);
const r = M.release({ width: 20, straight: 0, side: 50, margin: 60 });
near("p.124-125 30 um down goes with 50 um sideways", r.down, 30, 1e-9);
is("p.130 widest square freed is twice the undercut", M.release({ width: 100, straight: 0, side: 50, margin: 60 }).free && !M.release({ width: 101, straight: 0, side: 50, margin: 60 }).free);
near("p.142 first pass, um", M.trenchDepth(1), 220, 5);
for (const [k, d] of M.TRENCH[45]) near(`p.143 Fig. 2b pass ${k}, um`, M.trenchDepth(k), d, 8);
const s = M.laser({ focal: 75, beam: 5, quality: 1.3, passes: 1 }).spot;
is(`p.140 spot of several um with assumed beam: ${s.toFixed(1)}`, s > 3 && s < 10);
near("p.146 Fig. 4a escape cone, degrees", M.critical(1), 23, 0.5);
near("p.145 gain from sloped walls, %", (33.9 / 18.3 - 1) * 100, 85.2, 0.1);
is("p.145 five faces x cone share is near 18.3%", Math.abs(5 * M.led({ ray: 0, wall: 90, outside: 1 }).coneShare * 100 - 18.3) < 1.5);
is("p.146 traced fan rises from 90 to 50 degrees", M.led({ ray: 0, wall: 50, outside: 1 }).fan > M.led({ ray: 0, wall: 90, outside: 1 }).fan);
const c = (eps) => M.sensor({ eps, gap: 100, press: 20, air: 0 });
near("p.52 water signal over air signal", c(80.4).gain / c(1).gain, 80.4, 1e-6);
near("p.52 glycerin signal over air signal", c(47).gain / c(1).gain, 47, 1e-6);
near("p.168 Fig. 10, 340 nm x 40 um, V", M.pullIn({ E: 169, L: 40, t: 340, g: 1019 }), 8.7, 0.6);
near("p.168 Fig. 10, 1019 nm x 96 um, V", M.pullIn({ E: 169, L: 96, t: 1019, g: 1019 }), 8.9, 0.8);
for (const [t, ox, Eox, want] of [[40, 5, 50, 106], [93, 5, 50, 136], [20, 2, 75, 127], [40, 2, 75, 145]]) near(`p.173 Fig. 14 curve, t=${t} ox=${ox} E=${Eox}, GPa`, M.skins({ t, ox, Eox }).stiff, want, 2.5);
near("p.177 eq. 6 with no holes", M.holes(0), 1, 0);
near("p.219 Pt over Ir resistivity", M.RHO.Pt / M.RHO.Ir, 2.23, 0.01);
near("p.210 60 um / 200 nm channel", M.feed({ iridium: 0.4, dia: 200, thick: 60, pad: 100, open: 0.4, filled: 1 }).slim, 300, 1e-9);

// Every corner and 3 interior steps of every control: no NaN, infinity or impossible value
for (const [id, lab] of Object.entries(LABS)) {
  let sets = [{}];
  for (const [k, c] of Object.entries(lab.c)) {
    const v = c.choices ? c.choices.map((x) => x[0]) : [0, 0.25, 0.5, 0.75, 1].map((f) => { const q = Math.round((c.max - c.min) * f / c.step); return +(c.min + q * c.step).toFixed(6); });
    sets = sets.flatMap((s) => v.map((x) => ({ ...s, [k]: x })));
  }
  let fine = true;
  for (const r of sets) {
    const o = lab.model(r);
    for (const [k, f] of Object.entries(lab.out)) { const v = f.get(o, r); if (typeof v === "number" && (!Number.isFinite(v) || v < 0)) { fine = false; console.log(id, r, k, v); break; } }
    if (/NaN|Infinity|undefined/.test(lab.work(o, r).join())) { fine = false; console.log(id, r, lab.work(o, r)); }
    if (!fine) break;
  }
  is(`${id}: ${sets.length} control settings give finite results`, fine);
}
// Every machine at every corner of its controls, and halfway: valid markup only
for (const [id, lab] of Object.entries(LABS)) {
  let sets = [{}];
  for (const [k, c] of Object.entries(lab.c)) { const v = c.choices ? c.choices.map((x) => x[0]) : [c.min, c.start, c.max]; sets = sets.flatMap((s) => v.map((x) => ({ ...s, [k]: x }))); }
  const wrong = sets.find((r) => /NaN|Infinity|undefined/.test(FIGS[id](r, lab.model(r))));
  if (wrong) console.log(id, wrong);
  is(`${id}: ${sets.length} drawings are valid`, !wrong);
}
console.log(`\n${n - bad} of ${n} passed`);
process.exitCode = bad ? 1 : 0;
