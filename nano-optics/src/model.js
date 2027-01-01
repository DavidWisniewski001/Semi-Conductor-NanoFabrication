// Physics for the nano-optics lesson. Inputs in, all outputs out. No drawing code.
// Lengths in nm unless a name says otherwise. Fields vary as exp(-i w t), as in the book.

export const RAD = Math.PI / 180;
export const EPS0 = 8.8541878128e-12;
export const C0 = 299792458;
export const KB = 1.380649e-23;

// ---------- complex numbers ----------
export const cx = (re, im = 0) => ({ re, im });
export const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
export const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
export const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const cscale = (a, s) => cx(a.re * s, a.im * s);
export const cabs2 = (a) => a.re * a.re + a.im * a.im;
export const cdiv = (a, b) => cscale(cmul(a, cx(b.re, -b.im)), 1 / cabs2(b));
export const cexp = (a) => { const m = Math.exp(a.re); return cx(m * Math.cos(a.im), m * Math.sin(a.im)); };
// Square root with a non-negative imaginary part, so waves decay away from an interface.
export const csqrt = (a) => {
  const r = Math.hypot(a.re, a.im);
  const re = Math.sqrt(Math.max(0, (r + a.re) / 2));
  const im = Math.sqrt(Math.max(0, (r - a.re) / 2));
  return a.im < 0 ? cx(-re, im) : cx(re, im);
};
const ONE = cx(1);
const I2 = cx(0, 2);

// ---------- layered media ----------
// Fresnel coefficients at one interface, from the normal wavenumbers (book Eqs. 2.51, 2.52).
export function fresnel(pol, kza, epsa, kzb, epsb) {
  const A = pol === 's' ? kza : cmul(epsb, kza);
  const B = pol === 's' ? kzb : cmul(epsa, kzb);
  const r = cdiv(csub(A, B), cadd(A, B));
  const t = pol === 's' ? cadd(ONE, r) : cmul(cadd(ONE, r), csqrt(cdiv(epsa, epsb)));
  return { r, t };
}

// One film between two half-spaces. Returns the reflected and transmitted fractions of the power.
export function film(pol, eps, d, theta, lambda) {
  const k0 = 2 * Math.PI / lambda;
  const q = Math.sqrt(eps[0].re) * Math.sin(theta * RAD);
  const kz = eps.map((e) => cscale(csqrt(csub(e, cx(q * q))), k0));
  const a = fresnel(pol, kz[0], eps[0], kz[1], eps[1]);
  const b = fresnel(pol, kz[1], eps[1], kz[2], eps[2]);
  const ph = cexp(cmul(cx(0, d), kz[1]));
  const den = cadd(ONE, cmul(cmul(a.r, b.r), cmul(ph, ph)));
  const r = cdiv(cadd(a.r, cmul(b.r, cmul(ph, ph))), den);
  const t = cdiv(cmul(cmul(a.t, b.t), ph), den);
  const R = Math.min(1, cabs2(r));
  let T = 0;
  if (Math.abs(eps[2].im) < 1e-12 && kz[0].re > 1e-12) {
    const f = pol === 's' ? kz[2].re / kz[0].re
      : (kz[2].re / eps[2].re) / (kz[0].re / eps[0].re) * (eps[2].re / eps[0].re);
    T = Math.max(0, f * cabs2(t));
  }
  return { R, T, t };
}

// ---------- 1. Evanescent field above glass (section 2.14) ----------
export function evanescent({ theta, n, lambda }) {
  const q = n * Math.sin(theta * RAD);
  const thetaC = n > 1 ? Math.asin(1 / n) / RAD : 90;
  const k0 = 2 * Math.PI / lambda;
  const total = q > 1;
  const gamma = total ? k0 * Math.sqrt(q * q - 1) : 0;
  const kz1 = cx(k0 * Math.sqrt(Math.max(0, n * n - q * q)));
  const kz2 = cscale(csqrt(cx(1 - q * q)), k0);
  const ts = cabs2(fresnel('s', kz1, cx(n * n), kz2, ONE).t);
  const tp = cabs2(fresnel('p', kz1, cx(n * n), kz2, ONE).t);
  return {
    q, thetaC, total, gamma,
    gammaLambda: gamma * lambda,
    fieldDepth: total ? 1 / gamma : Infinity,
    intDepth: total ? 1 / (2 * gamma) : Infinity,
    waveAlong: lambda / q,
    ts, tp,
    axisRatio: total ? Math.sqrt(q * q - 1) / q : 0,
  };
}

// ---------- 2. Frustrated total internal reflection (Problem 2.6) ----------
export function ftir({ theta, d, n1, n3, lambda, pol }) {
  const eps = [cx(n1 * n1), ONE, cx(n3 * n3)];
  const g = film(pol, eps, d, theta, lambda);
  const ref = film(pol, eps, d, 0, lambda);
  const e = evanescent({ theta, n: n1, lambda });
  return {
    T: g.T, R: g.R, norm: g.T / ref.T, thetaC: e.thetaC, total: e.total,
    intDepth: e.intDepth,
    alone: e.total ? Math.exp(-2 * e.gamma * d) : 1,
    theta3: n1 * Math.sin(theta * RAD) < n3 ? Math.asin(n1 * Math.sin(theta * RAD) / n3) / RAD : 90,
  };
}

// ---------- 3. Point-spread function (section 4.1) ----------
export function besselJ1(x) {
  const N = 48; let s = 0;
  for (let i = 0; i < N; i++) { const u = Math.PI * (i + 0.5) / N; s += Math.cos(u - x * Math.sin(u)); }
  return s / N;
}
export const airy = (rho) => { const x = 2 * Math.PI * rho; return Math.abs(x) < 1e-6 ? 1 : (2 * besselJ1(x) / x) ** 2; };
export function psf({ n, half, lambda, M, sep }) {
  const NA = n * Math.sin(half * RAD);
  const radius = 0.6098 * lambda / NA;            // in the object plane
  const mid = airy(sep / 2 * NA / lambda) * 2;
  const peak = airy(0) + airy(sep * NA / lambda);
  return {
    NA, radius,
    imageRadius: radius * M / 1000,               // um, book Eq. 4.15
    depthImage: 2 * M * M * lambda / (NA * NA) / 1e6, // mm, book Eq. 4.17 with n' = 1
    dip: Math.max(0, 1 - mid / peak),
    ratio: sep / radius,
    resolved: sep >= radius,
  };
}

// ---------- 4. Aperture probe (Problem 6.2) ----------
export const PROBE = { lambda: 488, epsCore: 2.16, epsCoat: cx(-34.5, 8.5), A: 0.016, D0: 160, u: 3.68236 };
export function alphaAl(D) {
  return csqrt(PROBE.epsCoat).im * 2 * Math.PI / PROBE.lambda * Math.exp(-PROBE.A * D);
}
export function alphaIdeal(D) {
  const k = 2 * Math.PI / PROBE.lambda * Math.sqrt(PROBE.epsCore);
  return Math.sqrt(Math.max(0, (PROBE.u / D) ** 2 - k * k));
}
export function probe({ D, delta }) {
  const tan = Math.tan(delta * RAD);
  const k = 2 * Math.PI / PROBE.lambda * Math.sqrt(PROBE.epsCore);
  const cutIdeal = PROBE.u / k;
  const pre = csqrt(PROBE.epsCoat).im * 2 * Math.PI / PROBE.lambda / PROBE.A;
  const xAl = D < PROBE.D0 ? pre * (Math.exp(-PROBE.A * D) - Math.exp(-PROBE.A * PROBE.D0)) / tan : 0;
  const w = Math.sqrt(Math.max(0, PROBE.u ** 2 - (k * D) ** 2));
  const xId = D < cutIdeal ? (PROBE.u * Math.log((PROBE.u + w) / (k * D)) - w) / tan : 0;
  return {
    cutIdeal, cutAl: PROBE.D0,
    lenAl: Math.max(0, (PROBE.D0 - D) / (2 * tan)),
    lenIdeal: Math.max(0, (cutIdeal - D) / (2 * tan)),
    xAl, xId, PAl: Math.exp(-xAl), PId: Math.exp(-xId),
    ratio: Math.exp(xId - xAl),
  };
}

// ---------- 5. Dipole near a surface (Problems 10.1, 10.3, 10.4, 10.5) ----------
const GX = [0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717];
const GW = [0.2955242247147529, 0.2692667193099963, 0.2190863625159820, 0.1494513491505806, 0.0666713443086881];
export function integrate(f, a, b, parts = 8) {
  let s = 0; const h = (b - a) / parts / 2;
  for (let i = 0; i < parts; i++) {
    const c = a + h * (2 * i + 1);
    for (let j = 0; j < 5; j++) s += GW[j] * (f(c + h * GX[j]) + f(c - h * GX[j]));
  }
  return s * h;
}
export const SURF = { glass: cx(2.25), al: cx(-34.5, 8.5) };
// Reflection coefficients for s = k_parallel/k1 with medium 1 = air.
const rAt = (eps, s2, sz) => {
  const kb = csqrt(csub(eps, cx(s2)));
  return { s: fresnel('s', sz, ONE, kb, eps), p: fresnel('p', sz, ONE, kb, eps) };
};
// Book Eq. 10.26 generalised to a second surface above. hB, epsB describe that surface.
export function decay({ eps, z, lambda, orient, epsB = null, hB = 0 }) {
  const k = 2 * Math.PI / lambda, vert = orient === 'v';
  const F = (s2, sz) => {                          // integrand divided by (s/sz)
    const a = rAt(eps, s2, sz), ea = cexp(cmul(cmul(I2, sz), cx(k * z)));
    const ra = { s: cmul(a.s.r, ea), p: cmul(a.p.r, ea) };
    let rb = { s: cx(0), p: cx(0) };
    if (epsB) { const b = rAt(epsB, s2, sz), eb = cexp(cmul(cmul(I2, sz), cx(k * hB))); rb = { s: cmul(b.s.r, eb), p: cmul(b.p.r, eb) }; }
    const mix = (p, sg) => csub(cdiv(cmul(cadd(ONE, cscale(ra[p], sg)), cadd(ONE, cscale(rb[p], sg))), csub(ONE, cmul(ra[p], rb[p]))), ONE);
    if (vert) return cscale(mix('p', 1), 1.5 * s2);
    return cscale(cadd(mix('s', 1), cmul(cmul(sz, sz), mix('p', -1))), 0.75);
  };
  // Travelling part: s = sin u, so s ds / sz = sin u du.
  const wave = integrate((u) => F(Math.sin(u) ** 2, cx(Math.cos(u))).re * Math.sin(u), 0, Math.PI / 2, 24 + Math.ceil(k * z));
  // Evanescent part: sz = i q, so s ds / sz = -i dq.
  const g = (q) => F(1 + q * q, cx(0, q)).im;
  const cuts = [0, 0.02, 0.06, 0.12, 0.2, 0.35, 0.6, 1, Math.sqrt(1.25), 1.6, 2.5, 4, 7, 12, 25, 50, 100, 200, 400, 1000, 3000, 10000];
  const hmin = epsB ? hB : z, qmax = hmin > 0 ? 22 / (k * hmin) : 10000;
  let near = 0;
  for (let i = 0; i + 1 < cuts.length && cuts[i] < qmax; i++) {
    const a = cuts[i], b = cuts[i + 1];
    const kink = a === 1 || b === 1 || a === Math.sqrt(1.25);
    if (kink) { // square-root corner at the glass critical value: stretch it out
      const c = b === Math.sqrt(1.25);
      near += integrate((v) => { const q = c ? b - (b - a) * v * v : (b === 1 ? b - (b - a) * v : a + (b - a) * v * v); return g(q) * (b - a) * (c || a !== 0.6 ? 2 * v : 1); }, 0, 1, 6);
    } else near += integrate(g, a, b, 6);
  }
  return { total: 1 + wave + near, wave, near };
}
export function dipole({ surface, orient, z, lambda }) {
  const eps = SURF[surface], k = 2 * Math.PI / lambda, vert = orient === 'v';
  const D = decay({ eps, z, lambda, orient });
  // Power sent up, book Eq. 10.48, with s = sin u.
  const up = 0.5 + integrate((u) => {
    const s = Math.sin(u), c = Math.cos(u), r = rAt(eps, s * s, cx(c)), e = cexp(cx(0, 2 * k * z * c));
    if (vert) return s ** 3 * (0.75 * cabs2(r.p.r) + 1.5 * cmul(r.p.r, e).re);
    return 0.375 * s * (c * c * cabs2(r.p.r) + cabs2(r.s.r)) - 0.75 * (s * c * c * cmul(r.p.r, e).re - s * cmul(r.s.r, e).re);
  }, 0, Math.PI / 2, 24 + Math.ceil(k * z));
  let allowed = 0, forbidden = 0;
  if (surface === 'glass') {                        // book Eqs. 10.50 and 10.51
    const n = Math.sqrt(eps.re);
    allowed = integrate((u) => {
      const s = Math.sin(u), c = Math.cos(u), r = rAt(eps, s * s, cx(c)), w = n * Math.sqrt(1 - (s / n) ** 2);
      return vert ? 0.75 * s ** 3 * w * cabs2(r.p.t) / c : 0.375 * s * c * w * (cabs2(r.p.t) + cabs2(r.s.t) / (c * c));
    }, 0, Math.PI / 2, 24);
    const Q = Math.sqrt(eps.re - 1);
    forbidden = integrate((v) => {                  // q = Q sin v smooths the upper end
      const q = Q * Math.sin(v), s2 = 1 + q * q, r = rAt(eps, s2, cx(0, q)), w = Math.sqrt(Math.max(0, eps.re - s2));
      const m = vert ? 0.75 * s2 * cabs2(r.p.t) / q : 0.375 * q * (cabs2(r.p.t) + cabs2(r.s.t) / (q * q));
      return m * w * Math.exp(-2 * k * z * q) * Q * Math.cos(v);
    }, 0, Math.PI / 2, 24);
  }
  const down = allowed + forbidden;
  const heat = surface === 'glass' ? 0 : Math.max(0, D.total - up);
  return { total: D.total, life: 1 / D.total, up, allowed, forbidden, down, heat, qa: up / D.total, zl: z / lambda };
}

// ---------- 6. Surface plasmon on a flat metal (section 12.3.1) ----------
export const METAL = { ag: cx(-18.2, 0.5), au: cx(-11.6, 1.2) };
export function spp({ e1, e2i, n, lambda }) {
  const k0 = 2 * Math.PI / lambda, ed = n * n, a = -e1;   // e1 is the (negative) real part
  if (a <= ed) return { bound: false };
  const ratio = Math.sqrt(a * ed / (a - ed));
  const kImag = ratio * e2i * ed / (2 * a * (a - ed)) * k0;
  return {
    bound: true,
    wavelength: lambda / ratio, inMedium: lambda / n,
    length: 1 / (2 * kImag) / 1000,                       // um, intensity 1/e
    metalDepth: Math.sqrt(a - ed) / a / k0,
    airDepth: Math.sqrt(a - ed) / ed / k0,
    hops: 1 / (2 * kImag) / (lambda / ratio),
    approxOk: e2i < 0.25 * a,
  };
}

// ---------- 7. Kretschmann coupling (Problem 12.4) ----------
export function kretschmann({ metal, d, theta, nTop, nGlass = 1.5, lambda = 632.8 }) {
  const e = METAL[metal], eps = [cx(nGlass ** 2), e, cx(nTop ** 2)];
  const f = film('p', eps, d, theta, lambda);
  let best = { R: 2, th: 0 };
  const thetaC = Math.asin(nTop / nGlass) / RAD;
  for (let th = thetaC; th <= 89; th += 0.1) { const R = film('p', eps, d, th, lambda).R; if (R < best.R) best = { R, th }; }
  for (let th = best.th - 0.1; th <= best.th + 0.1; th += 0.005) { const R = film('p', eps, d, th, lambda).R; if (R < best.R) best = { R, th }; }
  const s = spp({ e1: e.re, e2i: e.im, n: nTop, lambda });
  const sinM = s.bound ? lambda / s.wavelength / nGlass : 2;
  return {
    R: f.R, T: f.T, absorbed: Math.max(0, 1 - f.R - f.T), thetaC,
    dipAngle: best.th, dipR: best.R,
    match: sinM < 1 ? Math.asin(sinM) / RAD : 90,
    enhance: cabs2(f.t),
    atDip: Math.abs(theta - best.th) < 0.5 && best.R < 0.9,
  };
}

// ---------- 8. Small gold sphere (section 12.4.1) ----------
export const GOLD = { wp: 8.95, G: 0.0658, wpb: 2.96, g: 0.59, lb: 450, off: 5 };
export const HC = 1239.841984; // eV nm
export function epsGold(lambda) {
  const w = HC / lambda, w0 = HC / GOLD.lb;
  const free = csub(ONE, cdiv(cx(GOLD.wp ** 2), cx(w * w, GOLD.G * w)));
  const bound = cadd(ONE, cdiv(cx(GOLD.wpb ** 2), cx(w0 * w0 - w * w, -GOLD.g * w)));
  return cadd(cadd(free, bound), cx(GOLD.off));
}
export function sphere({ a, n, lambda }) {
  const e1 = epsGold(lambda), e2 = n * n, k = 2 * Math.PI * n / lambda;
  const f = cdiv(csub(e1, cx(e2)), cadd(e1, cx(2 * e2)));
  const scat = 8 * Math.PI / 3 * k ** 4 * a ** 6 * cabs2(f);
  const abs = 4 * Math.PI * k * a ** 3 * f.im;
  const area = Math.PI * a * a;
  return {
    e1, f, scat, abs, ext: scat + abs, Qext: (scat + abs) / area, share: scat / (scat + abs),
    inside: Math.sqrt(cabs2(cdiv(cx(3 * e2), cadd(e1, cx(2 * e2))))),
    pole: Math.sqrt(cabs2(cadd(ONE, cscale(f, 2)))),
    cross: (4 * Math.PI * k * f.im / (8 * Math.PI / 3 * k ** 4 * cabs2(f))) ** (1 / 3),
    miss: e1.re + 2 * e2, size: 2 * a * n / lambda,
  };
}
export function spherePeak(n) {
  let best = { v: -1, l: 0 };
  for (let l = 500; l <= 700; l++) { const v = sphere({ a: 10, n, lambda: l }).scat; if (v > best.v) best = { v, l }; }
  return best.l;
}

// ---------- 9. Optical trap (Problem 14.1) ----------
export function trap({ NA, d, eps, P, x, lambda = 800, epsw = 1.76, T = 300 }) {
  const nw = Math.sqrt(epsw), w0 = lambda / (Math.PI * NA) * 1e-9, V = Math.PI / 6 * (d * 1e-9) ** 3;
  const bookAlpha = 3 * EPS0 * V * (eps - epsw) / (eps + 2 * epsw); // Eq. 14.72 as printed
  const al = epsw * bookAlpha;                                      // with the factor eps2 of p = eps2 alpha E0
  const E2 = 4 * P * 1e-3 / (Math.PI * w0 ** 2 * nw * EPS0 * C0);   // peak field squared
  const kT = KB * T, U = al * E2 / 4, xm = x * 1e-9;
  const stiff = 4 * U / w0 ** 2;
  const force = stiff * xm * Math.exp(-2 * xm * xm / (w0 * w0));
  const k = 2 * Math.PI * nw / (lambda * 1e-9), zR = Math.PI * w0 * w0 * nw / (lambda * 1e-9);
  const alI = k ** 3 * al * al / (6 * Math.PI * EPS0 * epsw);
  const push = alI / 2 * E2 * k;
  const pull = Math.abs(U) * 3 * Math.sqrt(3) / 8 / zR;
  const need = U > 0 ? 10 * kT * P / U : Infinity;
  return {
    w0: w0 * 1e9, UkT: U / kT, stiff: stiff * 1e6, force: force * 1e12, linear: stiff * xm * 1e12,
    need, needPrinted: need * epsw, push: push * 1e12, pull: pull * 1e12,
    held: U / kT >= 10, attracts: eps > epsw, axialOk: U > 0 && pull > push,
  };
}
