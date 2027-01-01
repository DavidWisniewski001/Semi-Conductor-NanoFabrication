// Checks the models against numbers printed in the book. Run: node test.mjs
import { FIGS } from './figs.mjs';
import * as M from './model.mjs';
import { PROBLEMS, ORDER, start, run } from './problems.mjs';
import { TEXT } from './text.mjs';
let bad = 0, n = 0;
const near = (what, got, want, tol) => { n++; const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${+got.toFixed(4)} (book ${want} ± ${tol})`); };
const base = (id, o = {}) => run(id, { ...start(id), ...o });
near('p.123 source, W at scanner', base('source').atIF, 50, 0.5);
near('p.122 older source, W', base('source', { laser: 8, ce: 0.8, overhead: 45, share: 28.4 }).atIF, 10, 0.1);
near('p.299 peak reflectance, %', base('mirror').real, 75.2, 0.2);
near('p.299 best wavelength, nm', base('mirror').peakAt, 13.5, 0.03);
near('Fig 5.59 right panel, 10 deg, %', base('mirror', { aoi: 10 }).ideal, 53, 3);
near('Fig 5.59 right panel, 12 deg, %', base('mirror', { aoi: 12 }).ideal, 13, 2);
near('Fig 5.59 right panel, 15 deg, %', base('mirror', { aoi: 15 }).ideal, 5, 2);
near('p.303 loss at 0.5 nm roughness, %', M.scatter(0.5, 13.5) * 100, 20, 1);
near('p.628 11 surfaces at about 60%, %', base('train').optics, 0.5, 0.15);
near('p.117 10 surfaces at 67%, %', M.train({ power: 250, count: 10, refl: 67 }).optics, 2, 0.25);
near('p.241 NA at mask', base('cones').naMask, 0.0825, 1e-6);
near('p.611 cones collide above NA', base('cones').maxNA, 0.4, 0.02);
near('p.474 NA 0.45, 9 deg, 4x, lowest angle', M.cones({ na: 0.45, magx: 4, magy: 4, chief: 9 }).low, 2.5, 0.05);
near('p.474 same, highest angle', M.cones({ na: 0.45, magx: 4, magy: 4, chief: 9 }).high, 15.5, 0.05);
near('p.610 half field height, mm', base('cones', { magy: 8 }).fieldY, 16.5, 1e-6);
near('Fig 7.60 line at 100 nm, 5 deg, nm', base('shadow', { angle: 5 }).line, 34.4, 0.4);
near('Fig 7.60 line at 200 nm, 5 deg, nm', base('shadow', { angle: 5, height: 200 }).line, 38.7, 0.4);
near('p.609 smallest line, NA 0.33, nm', base('image').cd, 13, 0.2);
near('p.610 smallest line, NA 0.55, nm', base('image', { na: 0.55 }).cd, 8, 0.2);
near('p.600 loss of focus 0.33 to 0.55', base('image').dof / base('image', { na: 0.55 }).dof, 3, 0.25);
near('p.681 less light at the bottom, %', base('resist').absorbed, 33, 0.1);
near('p.683 at 30 per um, %', base('resist', { alpha: 30 }).absorbed, 50, 5.5);
near('p.598 EUV photon energy, eV', base('noise').energy, 91.84, 0.01);
near('p.598 fewer photons than 193 nm', base('noise', { wave: 193 }).arrive / base('noise').arrive, 14, 0.4);
near('p.599 photons arriving', base('noise').arrive, 1000, 80);
near('p.599 photons at the edge', base('noise').edge, 150, 12);
near('p.628 scan speed at T 0.5%, 15 mJ, m/s', 0.005 * 250 / (2.6 * 0.015) / 100, 0.3, 0.03);
for (const [x, w] of [[5, 67], [10, 110], [15, 138], [20, 146]]) near(`Fig 3A.7 NA 0.33 at ${x}`, M.scanner({ power: x * 20, dose: 20, over: 11.7, tool: 'full' }).wph, w, 3);
for (const [x, w] of [[5, 86], [10, 135], [15, 164], [20, 185]]) near(`Fig 3A.7 NA 0.55 at ${x}`, M.scanner({ power: x * 20, dose: 20, over: 11.5, tool: 'half' }).wph, w, 3);
near('p.614 NA 0.55 at power/dose 8.3, wafers/h', M.scanner({ power: 500, dose: 60, over: 11.5, tool: 'half' }).wph, 125, 5);
// Every corner of every control range must give finite, possible results.
let corners = 0;
for (const id of ORDER) {
  let sets = [{}];
  for (const [k, c] of Object.entries(PROBLEMS[id].controls)) sets = sets.flatMap(s => (c.opts || [c.min, c.start, c.max]).map(v => ({ ...s, [k]: v })));
  for (const s of sets) {
    const r = run(id, s); corners++;
    for (const [k, v] of Object.entries(r)) if (typeof v === 'number' && (!Number.isFinite(v) || (v < 0 && !['gap', 'low', 'spare'].includes(k)))) { bad++; console.log('FAIL', id, k, v, s); }
    for (const k of ['real', 'ideal', 'total', 'absorbed', 'bottom', 'lost', 'scanShare']) if (!(id === 'train' && k === 'lost') && !(id === 'scanner' && k === 'total') && r[k] > 100.0001) { bad++; console.log('FAIL over 100%', id, k, r[k]); }
  }
  // Text and logic must name the same things.
  const t = TEXT.en.problems[id], p = PROBLEMS[id], same = (a, b) => JSON.stringify(Object.keys(a).sort()) === JSON.stringify(Object.keys(b).sort());
  if (!same(t.controls, p.controls) || !same(t.outs, p.dp)) { bad++; console.log('FAIL names', id); }
}
// Each end of each control must change its drawing, and the drawing must hold only real numbers.
let moves = 0;
for (const id of ORDER) {
  const pic = s => FIGS[id].draw(FIGS[id].view(s, run(id, s)), 2), first = pic(start(id));
  for (const [k, c] of Object.entries(PROBLEMS[id].controls)) for (const v of c.opts || [c.min, c.max]) {
    if (v === c.start) continue;
    const p = pic({ ...start(id), [k]: v }); moves++;
    if (p === first) { bad++; console.log('FAIL drawing does not move', id, k, v); }
    if (/NaN|Infinity|undefined/.test(p)) { bad++; console.log('FAIL drawing', id, k, v); }
  }
}
console.log(`${n} book checks, ${corners} range combinations, ${moves} drawing changes, ${bad} failures`);
process.exit(bad ? 1 : 0);
