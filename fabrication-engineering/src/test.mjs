// Checks the models against numbers printed in the book, then sweeps every control. Run: node test.mjs
import * as m from "./model.mjs";
import { problems, read } from "./problems.mjs";
import { en } from "./text.en.mjs";
let bad = 0, n = 0;
const near = (name, got, want, tol = 0.03) => { n++; const ok = Math.abs(got - want) <= tol * Math.abs(want); if (!ok) bad++;
  console.log(ok ? "ok  " : "FAIL", name.padEnd(52), Number(got).toPrecision(4), "expected", want); };
const yes = (name, ok) => { n++; if (!ok) { bad++; console.log("FAIL", name); } };

console.log("Book answers");
const b = m.boule({ dopant: "B", C0: 1, X: 0, film: 0 });
near("Ex 2.4a boron at top, ppm (p. 28)", b.top, 0.8, 0.001);
near("Ex 2.4a boron at top, cm-3", b.topCm3, 4e16, 0.001);
near("Ex 2.4b position where solid = 1 ppm", b.xMelt, 0.67, 0.01);
const d = m.drive({ Cs: 2e21, T1: 1100, t1: 5, T2: 1200, t2: 6, CB: 1e15 });
near("Ex 3.2 D at 1100 C (p. 52)", d.D1, 3.2e-14, 0.02);
near("Ex 3.2 D at 1200 C", d.D2, 2.8e-13, 0.02);
near("Ex 3.2 drive-in length, um", d.L2um, 0.78, 0.01);
const o = m.oxide({ T: 920, t: 120, t0: 0.1 });
near("Ex 4.1 tau, h (p. 80)", o.tau, 0.295, 0.005);
near("Ex 4.1 oxide, um (p. 81)", o.tox, 0.48, 0.01);
near("Ex 6.1 gas ramp, C/s (p. 142), Cp 0.7", m.convect({ hc: 2e-4, Tg: 1000, Tw: 30, cp: 0.7, mm: 0.7 }), 1.7, 0.01);
const f = m.fitLoading(300, 240);
near("Ex 11.2 kA per wafer (p. 298)", f.kA, 1 / 3, 0.001);
near("Ex 11.2 empty-chamber rate", f.R0, 400, 0.001);
near("Ex 11.2 three wafers", m.etch({ ...f, n: 3, film: 5000 }).rate, 200, 0.001);
near("Ex 11.2 four wafers", m.etch({ ...f, n: 4, film: 5000 }).rate, 171, 0.005);
const e = m.evap({ T: 1100, r: 40, d: 5, pw: 1e-6 });
near("Ex 12.2 rate, A/min (p. 328)", e.rateA, 17.8, 0.03);
near("Ex 12.2 aluminium flux, /m2 s", e.al, 1.78e18, 0.03);
near("Ex 12.2 water flux, /m2 s", e.water, 4.8e18, 0.01);
near("p. 325 Al vapour pressure at 1250 C, torr", m.pAl(1250), 1e-2, 0.001);

console.log("\nWhere the book's arithmetic does not hold (correct value kept)");
const bookL1 = 0.092, L1 = Math.sqrt(3.2e-14 * 300) * 1e4;
near("Ex 3.2 predep length from book's own D and t, um", d.L1um, L1, 0.01);
yes("Ex 3.2 printed 0.092 um is about 3 times too long", bookL1 / d.L1um > 2.8 && bookL1 / d.L1um < 3.1);
console.log("  ours: L1", d.L1um.toFixed(4), "um, Q", d.Q.toExponential(2), "surface", d.surf.toExponential(2), "xj", d.xjUm.toFixed(2), "um; book 0.092, 2.1e16, 1.5e20, 5.4");
near("  with the book's 0.092 um the book's dose follows", (2 / Math.sqrt(Math.PI)) * 2e21 * 0.092e-4, 2.1e16, 0.02);
console.log("  Ex 6.1 with its printed Cp 0.75:", m.convect({ hc: 2e-4, Tg: 1000, Tw: 30, cp: 0.75, mm: 0.7 }).toFixed(2), "C/s; book prints 1.7");

console.log("\nBook problems with no printed answer: checked by a second route");
{ // Problem 5.3, numerical dose
  const r = m.implant({ ion: "P", E: 150, dose: 1e15, CB: 1e16 }); let s = 0;
  for (let x = -5000; x < 12000; x++) s += r.at(x) * 1e-8;
  near("P 5.3 profile adds up to the dose", s, 1e15, 0.001); near("P 5.3 profile = CB at the junction", r.at(r.deep), 1e16, 0.001);
  yes("P 5.3 has one junction only", r.shallow === null); }
{ const r = m.anneal({ T: 1000, t: 10, dose: 1e15, CB: 1e17 }); let s = 0;
  for (let x = 0; x < 200; x += 0.01) s += r.at(x + 0.005) * 0.01 * 1e-7;
  near("P 3.7 profile adds up to the dose", s, 1e15, 0.001); near("P 3.7 profile = CB at the junction", r.at(r.xjNm), 1e17, 0.001); }
{ const r = m.drive({ Cs: 2e21, T1: 1100, t1: 5, T2: 1200, t2: 6, CB: 1e15 }); let s = 0;
  for (let x = 0; x < 12; x += 0.001) s += r.at(x + 0.0005) * 0.001 * 1e-4;
  near("Ex 3.2 drive-in keeps the dose", s, r.Q, 0.001); }
{ const r = m.rtp({ T: 950, eps: 0.7, D: 200, h: 700, ramp: 100, faces: 1 });
  near("P 6.5a hand value, one face, W", r.hold, 0.7 * 5.6697e-12 * 1223.15 ** 4 * 314.159, 0.001);
  near("P 6.5b hand value, W", r.extra, 0.7 * 2.33 * 0.07 * 314.159 * 100, 0.001); }
{ const w = m.oxide({ T: 1000, t: 60, t0: 0.05 }); let x = 0.05; const dt = 1e-5;
  for (let t = 0; t < 1; t += dt) x += (w.B / (2 * x + w.A)) * dt;
  near("Deal-Grove formula matches step-by-step growth", w.tox, x, 0.001); }
{ const c = m.cvd({ T: 800, Ea: 2, supply: 1e9 }); near("P 13.5 800 C by hand, A/min", c.rate, 1000 * Math.exp((2 / 8.617e-5) * (1 / 973.15 - 1 / 1073.15)), 0.001); }

console.log("\nControl sweeps");
const finite = (v) => typeof v !== "number" || (Number.isFinite(v) && v >= 0);
let states = 0;
for (const p of problems) {
  const T = en.problems[p.id];
  yes(p.id + " has text", !!T && T.source && T.predict && T.check && T.theory);
  const vals = p.controls.map((c) => c.options ? c.options : [c.min, c.book, (c.min + c.max) / 2, c.max]);
  const walk = (i, s) => {
    if (i === vals.length) {
      states++; const r = p.model(s);
      for (const [k, v] of Object.entries(r)) if (!finite(v)) yes(`${p.id} ${k}=${v} at ${JSON.stringify(s)}`, false);
      const q = read(p, en, s), words = [...q.results.map((x) => x.value), ...q.steps, q.note].join(" ");
      if (/NaN|Infinity|undefined|null/.test(words)) yes(`${p.id} text at ${JSON.stringify(s)}: ${words}`, false);
      return; }
    for (const v of vals[i]) walk(i + 1, { ...s, [p.controls[i].id]: v });
  };
  walk(0, {});
  for (const c of p.controls) yes(`${p.id}.${c.id} labelled`, !!T.controls[c.id]);
  yes(p.id + " predict answer", T.predict.options[T.predict.answer] !== undefined);
  yes(p.id + " check answer", T.check.options[T.check.answer] !== undefined && T.check.why.length === T.check.options.length);
}
console.log(states, "states swept over", problems.length, "problems");
console.log(`\n${n - bad} of ${n} checks passed`);
process.exit(bad ? 1 : 0);
