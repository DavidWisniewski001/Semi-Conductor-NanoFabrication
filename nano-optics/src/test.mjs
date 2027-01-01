// Checks the models against values printed in the book. Run: node test.mjs
import * as m from './model.js';
let bad = 0, n = 0;
const near = (name, got, want, tol, ref) => {
  n++; const ok = Number.isFinite(got) && Math.abs(got - want) <= tol; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${Number(got).toPrecision(5)} (expected ${want} ± ${tol}) ${ref}`);
};
const yes = (name, ok, ref = '') => { n++; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${ref}`); };

// 1
let e = m.evanescent({ theta: 45, n: 1.5, lambda: 532 });
near('critical angle', e.thetaC, 41.8, 0.05, 'p. 33');
near('gamma x wavelength at 45 deg', e.gammaLambda, 2.22, 0.01, 'p. 33');
e = m.evanescent({ theta: 41.8104, n: 1.5, lambda: 532 });
near('p intensity at critical angle', e.tp, 9, 0.12, 'p. 34');
near('s intensity at critical angle', e.ts, 4, 0.03, 'p. 34');
// 2: Fig. 2.8 (n = 2, 1, 1.51, p-polarised)
const f28 = (th, d) => { const E = [m.cx(4), m.cx(1), m.cx(1.51 ** 2)]; return m.film('p', E, d, th, 1).T / m.film('p', E, 1e-9, th, 1).T; };
near('Fig. 2.8 curve a, first dip', f28(0, 0.25), 0.755, 0.02, 'p. 38, read from plot');
near('Fig. 2.8 curve a, back to top', f28(0, 0.5), 1, 0.03, 'p. 38, read from plot');
near('Fig. 2.8 curve b, d = 0.4', f28(35, 0.4), 0.2, 0.03, 'p. 38, read from plot');
near('second critical angle', Math.asin(1.51 / 2) / m.RAD, 49.25, 0.3, 'p. 38');
for (const pol of ['s', 'p']) for (const th of [0, 30, 50, 70]) { const g = m.film(pol, [m.cx(2.25), m.cx(1), m.cx(2.25)], 120, th, 532); near(`R + T, ${pol}, ${th} deg`, g.R + g.T, 1, 1e-9, 'energy'); }
for (const pol of ['s', 'p']) { const g = m.film(pol, [m.cx(4), m.cx(1), m.cx(1.51 ** 2)], 150, 35, 532); near(`R + T, unequal glasses, ${pol}`, g.R + g.T, 1, 1e-9, 'energy'); }
// 3
let p = m.psf({ n: 1.518, half: Math.asin(1.4 / 1.518) / m.RAD, lambda: 500, M: 60, sep: 250 });
near('Airy radius in image, um', p.imageRadius, 13, 0.1, 'p. 91');
near('depth of field in image, mm', p.depthImage, 1.8, 0.05, 'p. 91');
near('Airy function zero', m.airy(0.6098), 0, 1e-6, 'Eq. 4.15');
near('J1(1)', m.besselJ1(1), 0.4400505857, 1e-9, 'table value');
// 4
near('skin depth, nm', 1 / (2 * m.csqrt(m.PROBE.epsCoat).im * 2 * Math.PI / 488), 6.5, 0.1, 'p. 172');
near('ideal cut-off, nm', m.probe({ D: 100, delta: 10 }).cutIdeal, 0.586 * 488 / Math.sqrt(2.16), 0.2, 'p. 175');
{ // Eq. 6.10: exponent is B cot(delta) with B = 3.1 for a 20 nm aperture
  const x = m.probe({ D: 20, delta: 30 }).xAl * Math.tan(30 * m.RAD); near('B in Eq. 6.10', x, 3.1, 0.05, 'p. 175');
  const a = m.probe({ D: 100, delta: 10 }), b = m.probe({ D: 50, delta: 10 });
  near('orders lost from 100 to 50 nm', Math.log10(a.PAl / b.PAl), 3, 0.15, 'p. 173');
  const num = m.integrate(m.alphaIdeal, 100, a.cutIdeal - 1e-9, 400) / Math.tan(10 * m.RAD);
  near('ideal integral, closed form against numeric', a.xId, num, 1e-3, 'Eq. 6.4');
  const num2 = m.integrate(m.alphaAl, 100, 160, 20) / Math.tan(10 * m.RAD);
  near('aluminium integral, closed form against numeric', a.xAl, num2, 1e-8, 'Eq. 6.4');
  const c = m.probe({ D: 20, delta: 10 });
  console.log(`note: 50 to 20 nm loses ${Math.log10(b.PAl / c.PAl).toFixed(2)} orders here, 5.7 in the book's full calculation (p. 173)`);
  console.log(`note: 10 to 45 deg gains ${(3.6 * (1 / Math.tan(10 * m.RAD) - 1) / Math.LN10).toFixed(2)} orders by Eq. 6.10 with B = 3.6, "nine" in the text (p. 175)`);
}
// 5
for (const o of ['h', 'v']) for (const z of [2, 10, 50, 300]) {
  const g = m.dipole({ surface: 'glass', orient: o, z, lambda: 488 });
  near(`dipole on glass, ${o}, ${z} nm: total = up + down`, g.up + g.down, g.total, 2e-4 * g.total, 'Problem 10.3');
}
{ // Fig. 10.4 and 10.5: molecule on glass, second surface brought to height h
  const life = (o, h, eps, lam = 488) => {
    const one = m.decay({ eps: m.SURF.glass, z: 0, lambda: lam, orient: o }).total;
    return one / m.decay({ eps: m.SURF.glass, z: 0, lambda: lam, orient: o, epsB: eps, hB: h }).total;
  };
  const cross = (lam, al) => { let a = 3, b = 40; for (let i = 0; i < 40; i++) { const h = (a + b) / 2; if (life('h', h, al, lam) < life('h', h, m.SURF.glass, lam)) a = h; else b = h; } return a; };
  // The printed equation gives 8.06 nm, confirmed by a separate brute-force integral. The book prints 8.3 nm.
  const h488 = cross(488, m.SURF.al);
  near('height where the lifetimes cross, 488 nm, against brute force', h488, 8.06, 0.02, 'Eq. 10.26');
  near('same, within 4% of the book', h488, 8.3, 0.33, 'p. 322, known difference');
  near('height where the lifetimes cross, 800 nm', cross(800, m.cx(-63.5, 47.3)), 14.6, 0.3, 'p. 323');
  near('vertical dipole, glass, 20 nm', life('v', 20, m.SURF.glass), 0.45, 0.02, 'Fig. 10.5d, read from plot');
  near('vertical dipole, metal, 20 nm', life('v', 20, m.SURF.al), 0.19, 0.02, 'Fig. 10.5d, read from plot');
}
near('perfect-mirror check, h dipole at contact', m.decay({ eps: m.cx(-1e8, 1), z: 0.5, lambda: 488, orient: 'h' }).total, 0, 0.02, 'image dipole');
near('perfect-mirror check, v dipole at contact', m.decay({ eps: m.cx(-1e8, 1), z: 0.5, lambda: 488, orient: 'v' }).total, 2, 0.02, 'image dipole');
// 6
const ag = m.spp({ e1: -18.2, e2i: 0.5, n: 1, lambda: 633 }), au = m.spp({ e1: -11.6, e2i: 1.2, n: 1, lambda: 633 });
near('silver range, um', ag.length, 60, 2, 'p. 380'); near('gold range, um', au.length, 10, 0.5, 'p. 380');
near('silver depth in metal, nm', ag.metalDepth, 23, 0.5, 'p. 381'); near('gold depth in metal, nm', au.metalDepth, 28, 0.5, 'p. 381');
near('silver depth in air, nm', ag.airDepth, 421, 4, 'p. 381'); near('gold depth in air, nm', au.airDepth, 328, 1, 'p. 381');
// 7
let k = m.kretschmann({ metal: 'au', d: 50, theta: 44, nTop: 1 });
near('gold 50 nm dip angle', k.dipAngle, 44, 0.6, 'Fig. 12.10, read from plot');
yes('gold 50 nm dip is deep', k.dipR < 0.1, `(${k.dipR.toFixed(3)}) Fig. 12.10`);
near('critical angle', k.thetaC, 41.8, 0.05, 'p. 33');
{ // The book does not give the glass index for Fig. 12.9. With 1.515 both of its curves are matched; with 1.5 gold is at 44.1.
  const otto = (e, gap) => { let b = [2, 0]; for (let a = 41; a < 50; a += 0.02) { const R = m.film('p', [m.cx(1.515 ** 2), m.cx(1), e], gap, a, 632.8).R; if (R < b[0]) b = [R, a]; } return b[1]; };
  near('Otto, gold, 600 nm gap: dip angle', otto(m.METAL.au, 600), 43.5, 0.15, 'p. 386, glass index 1.515 assumed');
  near('Otto, silver, 1000 nm gap: dip angle', otto(m.METAL.ag, 1000), 42.8, 0.15, 'Fig. 12.9, read from plot, same index');
}
{ // reflectivity of bare glass/air has its zero at the Brewster angle, as Problem 12.4 suggests testing
  const R = m.film('p', [m.cx(2.25), m.cx(1), m.cx(1)], 10, Math.atan(1 / 1.5) / m.RAD, 632.8).R; near('Brewster test', R, 0, 1e-12, 'Problem 12.4');
}
// 8
const g633 = m.epsGold(633);
near('gold model, real part at 633 nm', g633.re, -11.6, 0.3, 'p. 380'); near('gold model, imaginary part at 633 nm', g633.im, 1.2, 0.2, 'p. 380');
const scPeak = (nn) => { let b = [0, 0]; for (let l = 490; l < 650; l++) { const s = m.sphere({ a: 10, n: nn, lambda: l }).scat; if (s > b[0]) b = [s, l]; } return b[1]; };
near('scattering peak in vacuum, nm', scPeak(1), 530, 20, 'p. 400'); 
yes('peak moves red with index', scPeak(1.33) > scPeak(1) && scPeak(1.5) > scPeak(1.33), `(${scPeak(1)}, ${scPeak(1.33)}, ${scPeak(1.5)} nm) p. 400`);
{ const a = m.sphere({ a: 10, n: 1, lambda: 520 }), b = m.sphere({ a: 20, n: 1, lambda: 520 });
  near('absorption scaling', b.abs / a.abs, 8, 1e-9, 'p. 400'); near('scattering scaling', b.scat / a.scat, 64, 1e-9, 'p. 400');
  console.log(`note: scattering / a^6 at 520 nm in vacuum = ${(a.scat / 1e6).toExponential(2)} nm^-4; Fig. 12.22 shows about 3.6e-4 after its x100`); }
// 9 (no printed answer: checked by an independent route)
{ const t = m.trap({ NA: 1.2, d: 100, eps: 2.25, P: 10, x: 100 });
  const w0 = 800e-9 / (Math.PI * 1.2), U = (x) => -Math.exp(-2 * x * x / w0 ** 2) * t.UkT * m.KB * 300, h = 1e-11;
  near('force equals slope of the energy', t.force, (U(1e-7 + h) - U(1e-7 - h)) / (2 * h) * 1e12, 1e-4, 'Eq. 14.44');
  const a = m.trap({ NA: 1.2, d: 100, eps: 2.25, P: t.need, x: 1 }); near('depth at the needed power', a.UkT, 10, 1e-9, 'Problem 14.1');
  const by = m.trap({ NA: 1.2, d: 200, eps: 2.25, P: 10, x: 1 }); near('depth scales with volume', by.UkT / t.UkT, 8, 1e-9, 'p. 463');
  near('stiffness formula', t.stiff, 4 * t.UkT * m.KB * 300 / (w0 * w0) * 1e6, 1e-9, 'Problem 14.1');
  console.log(`note: power for 10 kT = ${t.need.toFixed(2)} mW, or ${t.needPrinted.toFixed(2)} mW with Eq. 14.72 as printed; force at 100 nm at that power ${(t.force * t.need / 10).toFixed(3)} pN`); }
console.log(`\n${n - bad} of ${n} checks passed`);
process.exit(bad ? 1 : 0);
