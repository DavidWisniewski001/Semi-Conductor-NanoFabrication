// Run: node test.mjs. Compares the model with the thesis, with direct calculations, and tries every control at both ends.
import { readFileSync } from "node:fs";
import * as M from "./model.mjs";
import { D } from "./data.mjs";
import { makeLabs } from "./labs.mjs";
import { facts } from "./facts.mjs";
import T from "./text.en.mjs";
process.chdir(import.meta.dirname);
let bad = 0, n = 0;
const ok = (name, pass, note = "") => { n++; if (!pass) bad++; if (!pass || process.argv[2] === "-v") console.log(pass ? "ok  " : "FAIL", name, note); };
const near = (name, got, want, tol) => ok(name, Math.abs(got - want) <= tol, `${+got.toPrecision(5)} against ${want}, tolerance ${+tol.toPrecision(3)}`);
const pct = (name, got, want, p) => near(name, got, want, (Math.abs(want) * p) / 100);
const rows = (f) => readFileSync("calc/out/" + f, "utf8").trim().split("\n").map((l) => JSON.parse(l));

// ---- values printed in the thesis (page numbers as printed) ----
pct("effective ε, holes (p. 65)", D.rule.holes.eps, 5.06, 1.5);
pct("effective ε, rods (p. 66)", D.rule.rods.eps, 1.25, 3);
near("rule thickness, rods", M.slab({ kind: "rods", h: 2 }).rule, 1.6, 0.05);
near("rule thickness, holes", M.slab({ kind: "holes", h: 0.6 }).rule, 0.7, 0.06);
near("light line at k = 0.289, holed glass (p. 97)", M.cone({ k: 0.2887, f: 0.3, back: "holed" }).line, 0.223, 0.001);
{ // best thickness, section 4.4, and the gap sizes read off Fig. 4.7
  const best = (kind) => { let b = [0, 0]; for (let h = 0.1; h <= 3; h += 0.01) { const g = M.slab({ kind, h }).gap; if (g > b[1]) b = [h, g]; } return b; }, R = best("rods"), H = best("holes");
  near("best rods, thickness", R[0], 2.3, 0.25); near("best rods, gap %", R[1], 21.8, 3); near("best plate, thickness", H[0], 0.6, 0.05); near("best plate, gap %", H[1], 34.9, 4);
}
const G = (r) => M.guide({ r, k: 0.5 }).modes.map((m) => m.f);
for (const [r, f] of [[0.1, 0.427], [0.12, 0.3945], [0.14, 0.3707], [0.16, 0.35], [0.18, 0.3365]]) pct(`guide r = ${r} (Fig. 5.5)`, G(r)[0], f, 1.4);
pct("guide 0.25a, first wave (Fig. 5.10)", G(0.25)[0], 0.3887, 1); pct("guide 0.25a, second wave", G(0.25)[1], 0.4205, 1);
ok("guide 0.08a does not guide (p. 88)", [0.3, 0.34, 0.38, 0.42, 0.46, 0.5].every((k) => !M.guide({ r: 0.08, k }).count));
for (const [r, fd] of [[0.1, 0.55], [0.18, 0.68]]) near(`energy in silicon, r = ${r} (p. 101)`, M.guide({ r, k: 0.5 }).fd, fd, 0.045);
near("eq. 5.8 as printed", M.floor58({ h: 2, k: 0.5, eps: 12, twoPi: false }), 0.545, 0.002);
near("eq. 5.8 with the 2π kept", M.floor58({ h: 2, k: 0.5, eps: 12 }), 0.03, 0.005);
{ const b = M.budget({ up: 13000, rings: 5, dev: Infinity }); pct("total Q, 11 × 11 (p. 109)", b.Q, 11000, 0.01); pct("sideways Q", b.side, 71500, 0.1); near("shares add up", b.upShare + b.sideShare + b.devShare, 1, 1e-12); near("sharp bend loses 1%", M.budget({ up: 1000, rings: 20, dev: 10 }).upShare, 0.01, 2e-4); }
{ const i = D.cavity.Q.indexOf(Math.max(...D.cavity.Q)); pct("peak Q (p. 113)", D.cavity.Q[i], 28700, 5); near("peak frequency", D.cavity.f[i], 0.309, 0.002); pct("Q before the peak", M.cancel({ rd: 0.35 }).Q, 1773, 21); near("its frequency", M.cancel({ rd: 0.35 }).f, 0.328, 0.004); pct("Q after the peak", M.cancel({ rd: 0.4 }).Q, 6624, 10); near("its frequency", M.cancel({ rd: 0.4 }).f, 0.3, 0.0025); }
{ const s = M.stack({ r: 0.293, h: 0.93, eps: 12 }); near("3D gap (p. 122)", s.gap, 20.9, 1.2); near("solid share (p. 119)", s.solid, 0.21, 0.006); }
// Table 7.1: the same stretched crystals as the thesis, solved directly
for (const [e, g, f] of [[12, 21.4, 0.579], [6, 8.4, 0.648], [4.5, 2.7, 0.688], [4, 0.33, 0.699]]) { const t = rows("stack-table.txt").find((x) => x.eps === e); near(`3D gap ${e}:1 (Table 7.1)`, t.gap, g, 1.4); pct(`3D mid-gap ${e}:1 (Table 7.1)`, (t.lo + t.hi) / 2, f, 2.5); }

// what the page itself shows for those optima, on the unstretched lattice: the page promises two points and 5% in frequency
for (const [e, r, h, g, f] of [[12, 0.285, 0.96, 21.4, 0.579], [6, 0.273, 0.908, 8.4, 0.648], [4.5, 0.265, 0.9, 2.7, 0.688], [4, 0.259, 0.895, 0.33, 0.699]]) { const s = M.stack({ r, h, eps: e }); near(`page 3D gap ${e}:1`, s.gap, g, 2); pct(`page 3D mid-gap ${e}:1`, s.mid, f, 5); }

// ---- the page's tables against separate direct runs ----
for (const t of rows("stack-table.txt")) near(`solid share ${t.eps}:1, counted on a grid`, M.solidShare(t), t.fill, 0.006);
for (const t of rows("stack-cubic.txt")) { const s = M.stack(t); pct(`3D table ${t.eps}:1 between its points, bottom`, s.lo, t.lo, 1); pct(`3D table ${t.eps}:1, top`, s.hi, t.hi, 1); near(`3D table ${t.eps}:1, gap`, s.gap, Math.max(0, t.gap), 0.3); }
ok("one-layer etch has no gap", rows("stack-one-layer.txt")[0].gap < 0);
for (const g of rows("guide-modes.txt").filter((x) => x.kx === 0.5 && x.r <= 0.18 && x.ym === 1)) { const m = M.guide({ r: g.r, k: 0.5 }); if (m.count && Math.abs(m.f - g.f) < 1e-3) near(`guide table ${g.r}`, m.fd, g.fd, 0.002); }
// points of a guided wave that were extrapolated, not computed, must lie outside the window
for (const [name, m] of Object.entries(D.guide.modes)) m.f.forEach((row, i) => row.forEach((f, j) => { if (!m.found[i][j]) { const w = M.guide({ r: 0.2, k: D.guide.k[j] }); ok(`${name} r = ${m.r[i]} k = ${D.guide.k[j]} extrapolated`, f <= w.lo || f >= w.hi, `${f} in ${w.lo} … ${w.hi}`); } }));
for (const c of rows("disorder.txt")) { const a = M.disorder({ cav: "a" + Math.round(c.rd * 100), sr: 0, sp: 0 }), k = D.disorder["a" + Math.round(c.rd * 100)][c.kind === "rad" ? "radius" : "position"]; ok(`disorder ${c.rd} ${c.kind} σ = ${c.s}: loss grows as σ²`, Math.abs(c.extra - k) < 3 * c.err, `${c.extra.toFixed(2)} ± ${c.err.toFixed(2)} against ${k}`); pct("design Q", a.Q0, c.Q0, 0.1); }

// ---- laws the text states ----
{ const a = M.holes({ r: 0.45, n: 3.46, a: 600 }), b = M.holes({ r: 0.45, n: 3.46, a: 660 }); pct("scale by 10%", b.long / a.long, 1.1, 1e-6); near("same percentage", b.gap, a.gap, 1e-9); ok("starts blocked", a.blocked); pct("solid mean ε", 1 + 11 * a.solid, 3.92, 0.5); ok("no gap for small holes", !M.holes({ r: 0.16, n: 3.46, a: 600 }).gap); }
for (const back of ["air", "holed", "glass"]) { const l = M.lightLine(0.4, back); ok(`${back}: just above leaks, just below held`, !M.cone({ k: 0.4, f: l * 1.0001, back }).guided && M.cone({ k: 0.4, f: l * 0.9999, back }).guided); }
ok("holes at 0.289: no room", M.cone({ k: 0.289, f: 0.3, back: "holed" }).room < 0); ok("holes at 0.5: room", M.cone({ k: 0.5, f: 0.3, back: "holed" }).room > 0);
ok("rods at 0.6a have no gap", rows("thickness.txt").find((x) => x.kind === "rods" && x.h === 0.75).gap < 0);
{ const q = (s) => { const d = M.disorder({ cav: "a38", sr: s, sp: 0 }); return 1 / d.Q - 1 / d.Q0; }; pct("half the error, a quarter of the loss", q(2) / q(1), 4, 1e-6); }
near("check question, disorder", 1 / (1 / 5000 + 1 / 50000), 4545, 1);
near("check question, shift", M.stack({ r: 0.293, h: 0.93, eps: 12 }).offset, 350, 10);
ok("solid glass lowers the line", M.lightLine(0.4, "glass") < M.lightLine(0.4, "holed"));

// ---- every control at both ends, every preset: nothing infinite, NaN or impossible may be shown ----
const say = facts(M), text = JSON.parse(JSON.stringify(T).replace(/\{\{(\w+)\}\}/g, (_, k) => say[k])), { LABS } = makeLabs(M, text);
ok("no placeholder left", !/\{\{/.test(JSON.stringify(text)));
let states = 0;
for (const t of text.problems) {
  const lab = LABS[t.id], ks = Object.keys(lab.c), start = Object.fromEntries(ks.map((k) => [k, Array.isArray(lab.c[k][0]) ? lab.c[k][1] : lab.c[k][3]]));
  const list = ks.reduce((all, k) => all.flatMap((s) => { const c = lab.c[k]; return (Array.isArray(c[0]) ? c[0] : [c[0], c[0] + (c[1] - c[0]) * 0.31, c[3], c[1]]).map((v) => ({ ...s, [k]: v })); }), [{}]);
  for (const p of Object.values(lab.presets)) list.push({ ...start, ...(typeof p === "function" ? p(start) : p) });
  for (const s of list) {
    states++; const o = lab.m(s), shown = [...Object.values(lab.out).map(([g, f]) => f(g(o, s), t)), ...lab.work(o, s), lab.tell?.(o, s, t) ?? ""].join(" | ");
    if (/NaN|Infinity|undefined|∞|null/.test(shown)) ok(`${t.id} ${JSON.stringify(s)}`, false, shown);
    const p = lab.plot(s, o); if (p.at && !p.at.every(Number.isFinite)) ok(`${t.id} plot ${JSON.stringify(s)}`, false, p.at);
    for (const k of ["share", "upShare", "sideShare", "devShare", "first", "fd", "solid"]) if (k in o && !(o[k] >= 0 && o[k] <= 1)) ok(`${t.id} ${k} ${JSON.stringify(s)}`, false, o[k]);
    for (const k of ["vein", "holeSlab", "rodSlab", "nm", "a"]) if (k in o && !(o[k] > 0)) ok(`${t.id} ${k} ${JSON.stringify(s)}`, false, o[k]);
  }
  for (const k of ks) ok(`${t.id}.${k} has a label`, !!t.controls[k]); for (const k in lab.out) ok(`${t.id} output ${k} has a label`, !!t.out[k]); for (const k in lab.presets) ok(`${t.id} preset ${k} has a label`, !!t.presets[k]);
  ok(`${t.id} labels all used`, Object.keys(t.out).every((k) => lab.out[k]) && Object.keys(t.presets).every((k) => lab.presets[k]) && Object.keys(t.controls).every((k) => lab.c[k]));
  for (const q of [t.predict, t.check]) ok(`${t.id} one right option`, q.options.filter((x) => x.right).length === 1);
}
ok("range ends tried", states > 100, states);
console.log(`${n - bad} of ${n} checks pass, ${states} control settings tried`); process.exit(bad ? 1 : 0);
