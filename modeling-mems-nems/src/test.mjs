// Checks the models against the book, then every control at its ends. Run: node test.mjs
import * as M from "./model.mjs";
import T from "./text.en.mjs";
import { makeLabs } from "./labs.mjs";
let bad = 0, n = 0;
const near = (name, got, want, tol) => { n++; const ok = Math.abs(got - want) <= tol * Math.abs(want || 1); if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name, +got.toPrecision(5), "expected", want); };
const yes = (name, ok) => { n++; if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", name); };

console.log("\n1 Bubble, pages 77-78");
near("extra pressure at 1 um radius (book 1.5e5)", M.bubble({ a: 1e-6, c: 1, liquid: "water" }).extra, 1.5e5, 0.03);
near("extra pressure at 1 um diameter, by equation 3.53", M.bubble({ a: 0.5e-6, c: 1, liquid: "water" }).extra, 2.92e5, 0.001);
near("critical radius by equation 3.56 (book says about 3 mm)", M.bubble({ a: 1, c: 1, liquid: "water" }).critical, 2.364e-3, 0.001);
{ const a = M.bubble({ a: 1, c: 0.7, liquid: "mercury" }).critical, o = M.bubble({ a, c: 0.7, liquid: "mercury" }); near("forces equal at the critical radius", o.hold / o.lift, 1, 1e-9); }

console.log("\n2 Heater, pages 111-122");
near("lowest voltage (book 2.25 V)", M.heater({ v: 1, s0: 2120, delta: 1 }).vRun, 2.25, 0.005);
near("critical drive 2/e", M.FOLD, 0.7358, 0.001);
for (const [p, t] of [[0.74, 27.8], [0.75, 14.5], [0.76, 10.8], [0.8, 6], [1, 2.4]]) near(`Figure 4.15 read at P = ${p}, to u = 16.5`, M.heatTime(p, 16.5), t, 0.05);
{ const o = M.heater({ v: 2, s0: 2120, delta: 1 }); near("heat balance", 2 * o.u, o.drive * Math.exp(o.u), 1e-9); const w = o.tip / 293 - 1; near("upper balance", 2 * w, o.drive * Math.exp(w), 1e-9); near("room to 350 C in kelvin", M.UW, 1.127, 0.001); }
{ let u = 0, t = 0; const D = 1.3; while (u < M.UW) { const h = 1e-4, f = (x) => D * Math.exp(x) - 2 * x; u += h * f(u + h / 2 * f(u)); t += h; } near("writing time against direct stepping", M.heatTime(D), t, 1e-3); }

console.log("\n3 Trapped beam, Exercise 16, page 208 (no printed answer: checked by hand from 6.80 and 6.87)");
for (const [t, v] of [[500, 17.04e-6], [1000, 31.94e-6], [1500, 41.83e-6]]) near(`bow at ${t} K`, M.vbeam({ t, l: 1.2e-3, h: 2e-6, a: 2.5e-6 }).bow, v, 0.001);
{ const o = M.vbeam({ t: 1000, l: 1.2e-3, h: 2e-6, a: 2.5e-6 }); let s = 0; for (let i = 0; i < 2000; i++) s += Math.sqrt(1 + (o.bow * Math.PI / 1.2e-3 * Math.cos(Math.PI * (i + 0.5) / 2000)) ** 2) / 2000; near("arc length equals free growth past buckling", s - 1, 2.5e-6 * (1000 - o.tc), 0.002); }

console.log("\n4 Bent beam, Exercise 20, page 209 (no printed answer: checked by hand from 6.105)");
near("difference for 1 um", M.bimorph({ dt: 1, l: 1.2e-3, h: 2e-6, a: 2.5e-6 }).perMicron, 1.111, 0.001);
near("tip at that difference", M.bimorph({ dt: 1.11111, l: 1.2e-3, h: 2e-6, a: 2.5e-6 }).tip, 1e-6, 1e-4);

console.log("\n5 Pressure sensor, pages 168-170");
const S = (load) => M.sensor({ p: load * 3e4, r: 1e-4, gap: 2e-6, film: 150e6 });
near("load scale", S(2).load, 2, 1e-9);
near("Figure 5.15 at p = 0 (pi)", S(0).gain * Math.PI, Math.PI, 1e-6);
near("Figure 5.15 at p = -2.5 (read as 5)", S(2.5).gain * Math.PI, 5, 0.03);
near("Figure 5.15 at p = -3.8 (read as 10)", S(3.8).gain * Math.PI, 10, 0.05);
{ let c = 0; const N = 20000; for (let i = 0; i < N; i++) { const r = (i + 0.5) / N; c += 2 * r / N / (1 - 0.75 * (1 - r * r)); } near("formula against direct integration of 5.166", S(3).gain, c, 1e-6); }
near("slope against finite difference", S(3).sens, (S(3.001).c - S(2.999).c) / 60, 1e-4);

console.log("\n6 Pull-in, pages 226-228");
const P = { k: 10, g: 2e-6, r: 1e-4 }, vs = M.pullin({ v: 0, ...P }).vSnap;
near("share crossed at pull-in (book 1/3)", M.pullin({ v: vs * (1 - 1e-9), ...P }).x, 1 / 3, 1e-3);
near("lambda at pull-in (book 4/27)", M.pullin({ v: vs, ...P }).lam, 4 / 27, 1e-9);
yes("snaps just above", M.pullin({ v: vs * 1.0001, ...P }).snapped && !M.pullin({ v: vs * 0.9999, ...P }).snapped);
{ const o = M.pullin({ v: 8, ...P }); near("spring equals electric pull at 8 V", o.force, M.EPS0 * o.area * 64 / (2 * o.left ** 2), 1e-9); }

console.log("\n7 Series capacitor, pages 253-260");
near("no capacitor, same as problem 6", M.series({ x: 1, q: 0, drum: false }).limit, 1 / 3, 1e-9);
near("film alone, Figure 7.17 (read as 0.79)", M.LDRUM, 0.79, 0.01);
near("film alone, centre at the fold (read as 0.44)", M.drumFold(0).x, 0.44, 0.02);
near("Figure 7.23, chi = 0.1 (read as 1.55)", M.drumFold(0.1 * Math.PI).lam, 1.55, 0.02);
near("Figure 7.23, chi = 0.25 (read as 3.25)", M.drumFold(0.25 * Math.PI).lam, 3.25, 0.02);
yes("film lies between bounds of corollary 7.1 (4/27 of 5.783)", M.LDRUM < 4 / 27 * 5.783);
for (const q of [0, 0.5, 1, 1.9]) { const o = M.series({ x: 0, q, drum: false }), y = M.series({ x: o.xSnap * 0.9999, q, drum: false }); near(`device sees less than the source at q = ${q}: force balance`, y.pos * (1 - y.pos) ** 2, M.LSNAP * y.device ** 2, 1e-6); }
yes("stiff plate never snaps from q = 2", !M.series({ x: 20, q: 2, drum: false }).snapped && M.series({ x: 5.0, q: 1.99, drum: false }).snapped === false && M.series({ x: 6, q: 1.9, drum: false }).snapped);
yes("film still snaps at q = 3", M.drumFold(3).x < 0.7);

console.log("\n8 Wires and sheets, pages 273-276");
{ const k = 0.1, d = 1e-5, w = M.magnet({ i: 0, k, d, sheets: false }), i = w.iClose * (1 - 1e-10); near("beta at snap (book 1/4)", M.magnet({ i, k, d, sheets: false }).beta, 0.25, 1e-6); near("gap at snap (book 1/2)", M.magnet({ i, k, d, sheets: false }).y, 0.5, 1e-3);
  for (const c of [-0.2, 0.05, 0.1]) { const o = M.magnet({ i: c, k, d, sheets: false }); near(`wire force balance at ${c * 1e3} mA`, o.force, Math.sign(c) * M.MU0 * c * c * M.LMAG / (2 * Math.PI * o.gap), 1e-9); }
  const s = M.magnet({ i: 0, k, d, sheets: true }).iClose; near("sheets touch at sqrt(2 k eps L / mu0)", M.MU0 * s * s / 2, k * d, 1e-9); near("sheet gap goes smoothly to zero", M.magnet({ i: s * 0.99999, k, d, sheets: true }).y, 2e-5, 0.01); }

console.log("\n9 Squeeze film, Exercises 4 and 5, pages 313-314 (no printed answers: checked by hand from 9.38, 5.42)");
const F = M.film({ gap: 1e-7, side: 1e-5, k: 5000 });
near("damping constant", F.a, 1.8e-4, 1e-9); near("mass", F.m, 2.3e-15, 1e-9); near("simple Q", F.qSimple, 0.01884, 1e-3); near("spring AE/L", 50e-12 * M.EY / 1.5e-3, 5000, 1e-9);
near("simple Q equals 12 gamma / alpha (9.37)", F.qSimple, 12 * F.ga / F.al, 1e-9);
{ // equation 9.42 summed term by term at the plate's own frequency
  for (const v of [{ gap: 1e-7, side: 1e-5, k: 5000 }, { gap: 3e-6, side: 1e-5, k: 0.05 }, { gap: 1e-6, side: 2e-5, k: 1 }]) { const o = M.film(v), w = o.f / o.f0; let re = 0, im = 0; for (let m = 1; m < 200001; m += 2) { const g = m * m * Math.PI ** 2 * o.ga, c = 8 / (m * m * Math.PI ** 2) * o.al, den = g * g + w * w; re += c * w * w / den; im += c * w * g / den; } near("  extra stiffness from the series", o.spring, re, 2e-3); near("  full Q from the series", o.qFull, w * w / im, 2e-3); } }
{ const o = M.film({ gap: 1e-5, side: 5e-6, k: 0.05 }); near("both Q agree when air escapes", o.qFull, o.qSimple, 0.02); }

console.log("\nEvery control at its ends, in every combination, through the results, steps and charts");
const L = makeLabs(M, T); let combos = 0;
for (const [id, lab] of Object.entries(L)) {
  const keys = Object.keys(lab.c), begin = Object.fromEntries(keys.map((k) => [k, Array.isArray(lab.c[k][0]) ? lab.c[k][1] : lab.c[k][3]]));
  const vals = keys.map((k) => { const c = lab.c[k]; return Array.isArray(c[0]) ? c[0] : [c[0], c[3], c[1], ...(id === "magnet" && k === "i" ? [-2600, 0, 2600] : [])]; });
  let sets = [{}]; keys.forEach((k, i) => { sets = sets.flatMap((s) => vals[i].map((v) => ({ ...s, [k]: v }))); });
  for (const p of Object.values(lab.presets)) sets.push({ ...begin, ...(typeof p === "function" ? p(begin) : p) });
  let wrong = 0;
  for (const r of sets) {
    combos++; const o = lab.m(r), s = lab.plot(r, o);
    const text = [...Object.values(lab.out).map(([g, f]) => f(g(o, r))), ...lab.work(o, r), lab.msg(o, r)[1], ...keys.filter((k) => !Array.isArray(lab.c[k][0])).map((k) => lab.c[k][4](r[k]))].join(" | ");
    const pts = [...s.lines.flatMap((q) => q.p), ...[s.at, s.also, s.open].filter(Boolean), s.x, s.y];
    if (/NaN|Infinity|∞|undefined|null/.test(text) || pts.flat().some((v) => !Number.isFinite(v)) || s.x[1] <= s.x[0] || s.y[1] <= s.y[0]) { if (!wrong) console.log("   ", id, JSON.stringify(r), text); wrong++; }
  }
  yes(`${id}: ${sets.length} settings give only finite numbers`, !wrong);
}
for (const t of T.problems) { yes(`${t.id}: one right answer each, all words present`, [t.predict, t.check].every((q) => q.options.filter((o) => o.right).length === 1) && Object.keys(L[t.id].c).every((k) => t.controls[k]) && Object.keys(L[t.id].out).every((k) => t.out[k]) && Object.keys(L[t.id].presets).every((k) => t.presets[k])); }
console.log(`\n${n - bad} of ${n} checks passed, ${combos} settings tried`); process.exit(bad ? 1 : 0);
