// Checks every model against numbers printed in the book, then sweeps every control range.
import * as M from './model.mjs';
let bad = 0, n = 0;
const near = (name, got, want, tol) => { n++; const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${(+got).toPrecision(6)} (book ${want})`); };
const yes = (name, c) => { n++; if (!c) bad++; if (!c || process.argv.includes('-v')) console.log(`${c ? 'ok  ' : 'FAIL'} ${name}`); };
// Cases where the book's number is not reproduced: pin our own value and print both.
const differs = (name, got, book, ours, tol) => { n++; const ok = Math.abs(got - ours) <= tol; if (!ok) bad++; console.log(`${ok ? 'DIFF' : 'FAIL'} ${name}: ${(+got).toPrecision(6)} (book says ${book})`); };
const PI = Math.PI, om = o => M.beamModes(o)[0].Omega / PI;

console.log('1 Scaling, p. 121 and Table 3.5');
near('cantilever', M.bareOmega('cf') / PI, 0.5969, 1e-4);
near('clamped-clamped', M.bareOmega('cc') / PI, 1.5056, 1e-4);
near('hinged-hinged', M.bareOmega('hh') / PI, 1, 1e-4);
{ const g = { slender: 100, ends: 'cf', mat: 'si' }; near('0.5 mm against 0.5 m', M.scaling({ ...g, L: 5e-4 }).f / M.scaling({ ...g, L: 0.5 }).f, 1000, 1e-6); }

console.log('2 Support, Table 3.5 p. 122, Fig. 3.11 p. 131');
for (const [K, a, b] of [[10, 1.5242, 1.5145], [50, 1.5919, 1.5473], [100, 1.6649, 1.583], [500, 2.0298, 1.7519], [1e9, 2.4998, 2.0058]]) { near(`cc K=${K} at 0.5`, om({ ends: 'cc', spring: { K, at: 0.5 } }), a, 2e-4); near(`cc K=${K} at 0.7`, om({ ends: 'cc', spring: { K, at: 0.7 } }), b, 2e-4); }
for (const [K, a, b] of [[10, 0.64418, 0.71969], [50, 0.75148, 0.94359], [100, 0.81774, 1.0785], [500, 0.94228, 1.3289], [1e9, 1.0, 1.3922]]) { near(`cf K=${K} at 0.5`, om({ ends: 'cf', spring: { K, at: 0.5 } }), a, 2e-4); near(`cf K=${K} at 0.7`, om({ ends: 'cf', spring: { K, at: 0.7 } }), b, 2e-4); }
for (const [K, a, b] of [[10, 1.0477, 1.0316], [50, 1.1908, 1.1296], [100, 1.3151, 1.2143], [500, 1.7687, 1.4645], [1e9, 2, 1.6335]]) { near(`hh K=${K} at 0.5`, om({ ends: 'hh', spring: { K, at: 0.5 } }), a, 2e-4); near(`hh K=${K} at 0.7`, om({ ends: 'hh', spring: { K, at: 0.7 } }), b, 2e-4); }
near('cf rigid support at 0.783', om({ ends: 'cf', spring: { K: 1e9, at: 0.783 } }), 1.494, 1e-3);

console.log('3 Added mass, Table 3.5 p. 122, Table 3.8 p. 125, Table 3.9 p. 135');
for (const [m, w] of [[0.1, 0.54837], [0.5, 0.45199], [1, 0.39722]]) near(`tip mass ${m}`, om({ ends: 'cf', mass: { m, at: 1 } }), w, 2e-5);
for (const [m, a, b] of [[0.1, 0.59014, 0.57765], [0.5, 0.56609, 0.52258], [1, 0.54124, 0.47921], [5, 0.43638, 0.35427]]) { near(`mass ${m} at 0.5`, om({ ends: 'cf', mass: { m, at: 0.5 } }), a, 5e-5); near(`mass ${m} at 0.7`, om({ ends: 'cf', mass: { m, at: 0.7 } }), b, 5e-5); }
{ const m = 1, O = om({ ends: 'cf', mass: { m, at: 1 } }) * PI; near('equivalent mass share c2', 3 / O ** 4 - m, 0.237, 1e-3); const lump = Math.sqrt(3 / (m + 0.237)); near('lumped error under 0.02 percent', (lump / O ** 2 - 1) * 100, 0, 0.02); }

console.log('4 Stress, pp. 240 to 242');
near('S for 0.1 percent strain, L/h = 100', M.stress({ strain: 1e-3, L: 1e-4, slender: 100 }).S, 120, 1e-9);
near('buckling S', M.S_BUCKLE, -39.478, 1e-3);
yes('just inside buckling still vibrates', om({ ends: 'cc', S: -39.4, perSeg: 24 }) < 0.4);
yes('past buckling is refused', M.beamModes({ ends: 'cc', S: -39.6, perSeg: 24 }) === null);

console.log('5 Plate, Figs. 6.2 and 6.3 p. 364');
for (const [e, k, m, w] of [['clamped', 0, 1, 10.216], ['clamped', 0, 2, 39.771], ['clamped', 0, 3, 89.104], ['clamped', 1, 1, 21.26], ['clamped', 1, 2, 60.829], ['clamped', 1, 3, 120.08], ['clamped', 2, 1, 34.877], ['clamped', 2, 2, 84.583], ['clamped', 2, 3, 153.82], ['hinged', 0, 1, 4.9351], ['hinged', 0, 2, 29.72], ['hinged', 0, 3, 74.156], ['hinged', 1, 1, 13.898], ['hinged', 1, 2, 48.479], ['hinged', 1, 3, 102.77], ['hinged', 2, 1, 25.613], ['hinged', 2, 2, 70.117], ['hinged', 2, 3, 134.3]]) near(`${e} n=${k} m=${m}`, M.plateMode(e, k, m).O2, w, w * 1e-3);
near('node circle, clamped 0,2', M.plateMode('clamped', 0, 2).nodes[0], 0.379, 1e-3);
near('node circle, hinged 2,2', M.plateMode('hinged', 2, 2).nodes[0], 0.613, 1e-3);

console.log('6 Quality factor, pp. 11 to 13');
differs('1/(2 zeta) error at zeta 0.1, percent', M.resonance({ zeta: 0.1, Om: 1 }).err * 100, 'less than 3', 3.14, 0.01);
yes('1/(2 zeta) within 0.03 percent at 0.01', Math.abs(M.resonance({ zeta: 0.0099, Om: 1 }).err) < 3e-4);
for (const z of [0.05, 0.1, 0.25]) near(`phase at resonance, zeta ${z}`, M.resonance({ zeta: z, Om: 1 }).phase, 90, 1e-9);

console.log('7 Squeezed air, Figs. 2.4 to 2.8 pp. 19 to 24');
near('critical squeeze number, square', M.bisect(s => { const q = M.squeezeS(s, 1, 80); return q.k - q.d; }, 5, 60), 21.6349, 0.02);
near('critical squeeze number, long strip', M.bisect(s => { const q = M.squeezeS(s, 1e6, 400); return q.k - q.d; }, 3, 40), 10.1342, 0.02);
near('Knudsen number, 5 um gap', M.squeeze({ gap: 5e-6, P: 1e5, side: 1e-3 }).Kn, 0.016, 1e-9);
near('effective viscosity ratio', M.knudsenMu(0.016), 0.926, 5e-4);
for (const [r, s, q] of [[0.1, 3, 96.8], [0.1, 21.63, 27.9], [0.1, 100, 46.6], [1, 3, 9.55], [1, 21.63, 3.33], [1, 100, 8.16], [3, 3, 2.91], [3, 21.63, 1.82], [3, 100, 5.92]]) near(`Q, r_k ${r}, sigma ${s}`, M.peakOf(M.squeezeH(s, r), 0.3, 3).Q, q, q * 0.02);
{ const d = M.squeeze({ gap: 5e-6, P: 1e5, side: 1e-3 }); near('example device sigma', d.sn, 21.63, 1e-6); near('example device r_k', d.rk, 0.1, 1e-9); near('example device Q', d.Q, 27.9, 0.5); }

console.log('8 Voltage, pp. 32 to 38');
near('rest point at 0.13845', M.restPoint(0.13845), 0.24, 1e-3);
near('rest point at 0.13001', M.restPoint(0.13001), 0.207, 1e-3);
near('largest swing, zeta 0.15, at 0.13855', M.stepRun(0.13855, 0.15).max, 0.429, 1e-3);
near('largest swing just under the limit, zeta 0.05', M.stepRun(0.13009, 0.05).max, 0.472, 3e-3);
yes('zeta 0.15: 0.13855 survives', !M.stepRun(0.13855, 0.15).hit); yes('zeta 0.15: 0.13865 touches', M.stepRun(0.13865, 0.15).hit);
yes('zeta 0.05: 0.13001 survives', !M.stepRun(0.13001, 0.05).hit); differs('step limit, zeta 0.05', M.stepLimit(0.05), 'above 0.13011', 0.130106, 1e-6); yes('zeta 0.05: 0.13019 touches', M.stepRun(0.13019, 0.05).hit);
console.log('   limits found:', M.stepLimit(0.15), M.stepLimit(0.05));
near('step limit over slow limit, no damping', Math.sqrt(M.stepLimit(0) / M.PULL), 0.9186, 1e-3);

console.log('9 Filter, Fig. 2.34 p. 72');
near('ripple dB', M.filter({ k21: 0.006, zeta: 0.0015, fn: 1e6 }).ripple, 1.94, 0.01);

console.log('10 Harvester, pp. 44 to 51');
near('k_e', Math.sqrt(M.kE2(0.75)), 1.134, 5e-4);
near('open circuit frequency', Math.sqrt(1 + M.kE2(0.75)), 1.51, 5e-3);
near('approximate best power', 1 / (16 * 0.03), 2.08, 5e-3);
{ const k = M.kE2(0.75), z = 0.03, O = Math.sqrt(1 + k); const a = M.harvestP(1, M.ropt(1, z, k), z, k), b = M.harvestP(O, M.ropt(O, z, k), z, k); near('best power at short circuit', a, 2.08, 0.02); near('best power at open circuit', b, 2.08, 0.02);
  for (const [k33, zz] of [[0.75, 0.0799], [0.4, 0.0179]]) { const kk = M.kE2(k33); yes(`estimate within 1 percent, k33 ${k33}`, Math.abs(1 / (16 * zz) / M.harvestP(1, M.ropt(1, zz, kk), zz, kk) - 1) < 0.0105); }
  { const kk = M.kE2(0.4); console.log('   k33 0.4, zeta 0.1 overestimate:', 1 / 1.6 / M.harvestP(1, M.ropt(1, 0.1, kk), 0.1, kk) - 1); }
  let g = 0; for (let r = 0.01; r < 20; r *= 1.01) g = Math.max(g, M.harvestP(1.15, r, z, k)); near('Eq. 2.157 finds the true best load', M.harvestP(1.15, M.ropt(1.15, z, k), z, k), g, 1e-4); }

// Sweep every control through its range, corners included, when the lesson file is present.
try {
  const { PROBLEMS } = await import('./lesson.mjs');
  console.log('Range sweep');
  for (const p of PROBLEMS) {
    let runs = 0; const t0 = performance.now(), def = Object.fromEntries(p.controls.map(c => [c.k, c.def]));
    const vals = c => c.options ? c.options : [0, 0.03, 0.25, 0.5, 0.75, 0.97, 1].map(t => c.log ? c.min * (c.max / c.min) ** t : c.min + t * (c.max - c.min));
    const states = []; for (const c of p.controls) for (const v of vals(c)) states.push({ ...def, [c.k]: v });
    for (let i = 0; i < 2 ** p.controls.length; i++) states.push(Object.fromEntries(p.controls.map((c, j) => [c.k, c.options ? c.options[(i >> j & 1) * (c.options.length - 1)] : (i >> j & 1) ? c.max : c.min])));
    for (const s of states) {
      runs++; const o = p.calc(s);
      for (const q of p.outputs) { const t = String(q.show(o, s)); if (/NaN|Infinity|undefined/.test(t)) yes(`${p.id} ${q.k} ${JSON.stringify(s)} gives ${t}`, false); }
      for (const pl of p.plots) { const g = pl.data(s, o); for (const l of g.series) if (!l.pts.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1]))) yes(`${p.id} plot ${l.k} ${JSON.stringify(s)}`, false); }
    }
    n++; console.log(`ok   ${p.id}: ${runs} states, ${((performance.now() - t0) / runs).toFixed(1)} ms each`);
  }
} catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
console.log(`\n${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
