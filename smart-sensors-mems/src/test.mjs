// Checks the models against numbers printed in the book, then the ends of every control.
import * as m from "./model.mjs";
import { SPEC } from "./spec.mjs";
import { drawFig, FIGS } from "./figs.mjs";
let bad = 0, n = 0;
const near = (what, got, book, tol) => { n++; const ok = Math.abs(got - book) <= tol * Math.abs(book); if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", what, "|", +got.toPrecision(4), "book", book); };
const is = (what, ok) => { n++; if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", what); };
// Ch 8
near("p261 KOH depth in 1 h, um", m.pit({ w: 200, t: 1, etchant: "KOH" }).depth, 60, 1e-9);
near("p261 KOH anisotropy", 60 / (m.pit({ w: 200, t: 1, etchant: "KOH" }).under * Math.sin(54.74 * Math.PI / 180)), 50, 1e-9);
{ const o = m.pit({ w: 200, t: 8, etchant: "KOH" }); near("p262 wall angle of the finished V, deg", Math.atan(o.depth / (o.top / 2)) * 180 / Math.PI, 54.74, 1e-6); }
near("p263 sensitivity goes as 1/d^2", m.membrane({ H: 380, dH: 5, d: 10, method: "time" }).sens, 4, 1e-9);
// Ch 9
near("p276 porosity from masses 10.000, 9.940, 9.920 g (added)", m.porous({ a: 60, b: 20, A: 50 }).P, 75, 1e-9);
is("p276 default lies in the usual 50-80 %", (() => { const p = m.porous(SPEC.porous.book).P; return p > 50 && p < 80; })());
// Ch 12
near("p403 deflection nm/K, 100/550 nm", m.bend({ t1: 100, t2: 550, l: 101, dT: 1 }).per, 42.5, .005);
near("p403 217/433 nm, 'almost three-fold'", m.bend({ t1: 217, t2: 433, l: 101, dT: 1 }).per / 42.5, 3, .03);
{ const r = 100 / 550, e = 70 / 385; console.log("     p386 eq 1 exactly as printed gives nm/K", (3 * 101e-6 ** 2 / 650e-9 * (1 + r) / (3 + (1 + r) ** 2 + (1 + r * e) * (r * r + 1 / (r * e))) * 22.9e-6 * 1e9).toFixed(1)); }
near("p406 response time ms", m.heat(SPEC.heat.book).tau, 10.2, .05);
near("p397 Fig 4: C/G ms", 4e-9 / 1e-7 * 1000, 40, 1e-9);
{ const nt = (G) => 8 * 300 * Math.sqrt(1.38e-23 * 30 * G) / (.9 * .6 * 2.706e-9 * 2.62) * 1000; console.log("     NETD_TF mK from eq 19+25:", nt(4.75e-7).toFixed(1), " eq 27 as printed:", (nt(4.75e-7) * Math.SQRT2).toFixed(1), " book 7.4 (not used in the lesson)"); }
// Ch 11
{ const o = m.beam({ l: 180, t: .6, dm: 0, dk: 0 }); near("p358 spring constant N/m", o.k, .06, 1e-9); console.log("     beam width um", (m.BEAM_W * 1e6).toFixed(1), "f0 kHz", o.f0.toFixed(1)); }
is("p358 end mass only lowers the frequency", m.beam({ l: 180, t: .6, dm: 5, dk: 0 }).shift < 0);
is("p358 stiffer gold can raise it", m.beam({ l: 180, t: .6, dm: 5, dk: 1 }).shift > 0);
near("p352 eq 12 dm/m = (f0^2-f1^2)/f1^2", (() => { const a = m.beam({ l: 180, t: .6, dm: 5, dk: 0 }); return (a.f0 ** 2 - a.f1 ** 2) / a.f1 ** 2; })(), 5e-15 / (m.beam({ l: 180, t: .6, dm: 0, dk: 0 }).m * 1e-12), 1e-6);
console.log("     p404 Table 2: sqrt(k/M) =", Math.sqrt(.01 / 4e-12), "rad/s, printed 75,400 in vacuum");
// Ch 3 and 13
const su8 = (h) => m.quartz({ h, F: 9, rho: 1.2, G: 1.6 });
near("p104 wave speed in SU-8 m/s", su8(5).v, 1160, .01);
near("p104 eq 19 phase, part of 90 deg", su8(5).phase, 15.5, .01);
near("p104 film resonance near 30 um", 5 * 100 / su8(5).phase, 30, .08);
near("p103 Fig 3 shift at 4 um, kHz (read off)", su8(4).full, 95, .1);
near("p103 Fig 3 shift at 8 um, kHz (read off)", su8(8).full, 193, .07);
near("p103 Fig 4 shift at 22 um, kHz (read off)", su8(22).full, 695, .07);
is("p423 thin limit: both formulas agree", Math.abs(su8(.1).full / su8(.1).simple - 1) < .002);
// Ch 7
near("p236 GaAs edge at 5 V, um", m.hall({ L: 10, V: 5, B: 10, mat: "GaAs" }).edge, 15, .12);
near("p236 Si edge at 5 V, um", m.hall({ L: 10, V: 5, B: 10, mat: "Si" }).edge, 1.5, .12);
near("p235 L.1 sensitivity unchanged", m.hall({ L: 5, V: 5, B: 10, mat: "Si" }).S / m.hall({ L: 10, V: 5, B: 10, mat: "Si" }).S, 1, 1e-9);
near("p237 S.1 sensitivity halves", m.hall({ L: .5, V: 5, B: 10, mat: "Si" }).S / m.hall({ L: 1, V: 5, B: 10, mat: "Si" }).S, .5, 1e-9);
// Ch 2
near("p55 direct count, 10 Hz, 1 s, %", m.count({ fx: 10, T0: 1, f0: 1e6 }).direct, 10, 1e-9);
near("p55 10 Hz, 1000 s, %", m.count({ fx: 10, T0: 1000, f0: 1e6 }).direct, .01, 1e-9);
near("p58 one period, 10 kHz, 1 MHz, %", m.count({ fx: 1e4, T0: 1, f0: 1e6 }).period, 1, 1e-9);
near("p63 ratiometric, 1 MHz, 1 s, %", m.count({ fx: 10, T0: 1, f0: 1e6 }).ratio, 1e-4, 1e-9);
{ const o = m.count({ fx: 1000, T0: 1, f0: 1e6 }); near("p60 eq 19 crossover: errors equal", o.direct, o.period, 1e-9); near("p60 crossover Hz", o.cross, 1000, 1e-9); }
// Every corner of every control, plus the middle
let corners = 0;
for (const [id, p] of Object.entries(SPEC)) {
  const axes = p.controls.map((c) => c.options ? c.options : [c.min, c.log ? Math.sqrt(c.min * c.max) : (c.min + c.max) / 2, c.max]);
  const go = (i, s) => { if (i === axes.length) { corners++; const o = m.MODEL[id](s);
      for (const [k, v] of Object.entries(o)) if (typeof v === "number" && !Number.isFinite(v)) { bad++; console.log("FAIL", id, k, v, s); }
      for (const r of p.outs) { const v = o[r.k]; if (v === undefined || (typeof v === "number" && v < 0 && !r.signed)) { bad++; console.log("FAIL impossible", id, r.k, v, s); } }
      const pic = drawFig(id, s, o, .3).join(""); if (/NaN|Infinity|undefined/.test(pic)) { bad++; console.log("FAIL figure", id, s); }
      for (const l of FIGS[id].labels) if (!FIGS[id].on[l[1]]?.every(Number.isFinite)) { bad++; console.log("FAIL label", id, l, s); }
      for (const x of p.plot.series) for (const f of [0, .37, 1]) { const X = p.plot.x.log ? p.plot.x.min * (p.plot.x.max / p.plot.x.min) ** f : p.plot.x.min + f * (p.plot.x.max - p.plot.x.min), y = x.y(X, s, m.MODEL[id]); if (y !== null && !Number.isFinite(y)) { bad++; console.log("FAIL plot", id, x.k, X, y); } }
      return; } for (const v of axes[i]) go(i + 1, { ...s, [p.controls[i].k]: v }); };
  go(0, {});
}
console.log(`${n} checks, ${corners} control combinations, ${bad} failures`); process.exit(bad ? 1 : 0);
