// Controls, results, worked steps and plots for each problem. Used by the page and by the build and tests.
export function makeLabs(M, T) {
  const U = T.ui, nf = (d) => { const f = new Intl.NumberFormat(T.lang, { minimumFractionDigits: d, maximumFractionDigits: d }); return (x) => f.format(x); };
  const f3 = nf(3), f2 = nf(2), f1 = nf(1), whole = nf(0), f0 = (x) => whole(x).replace(/,/g, Math.abs(x) < 9999.5 ? "" : "\u00a0");
  const big = (x) => (x >= 1e4 ? f0(+x.toPrecision(3)) : x >= 100 ? f0(x) : x >= 10 ? f1(x) : f2(x));
  const nm = (x) => (x ? f0(x) + " nm" : U.none), pc = (x) => (x < 0.0005 && x > 0 ? "&lt;0.1%" : (x > 0.0995 ? f0(x * 100) : f1(x * 100)) + "%"), gap = (x) => (x ? f1(x) + "%" : U.none), fine = (x) => (x < 1 ? f2(x) : f1(x)) + " nm";
  const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`, B = (x) => `<b>${x}</b>`;
  const p10 = (x) => 10 ** x, L = Math.log10, decades = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, f0(p10(a + i))]);
  const ticks = (list, f) => list.map((x) => [x, f(x)]);
  const freq = (x) => (x ? f3(x) : U.none), eta = Math.sqrt(12);
  const W = T.words;
  const LABS = {
    holes: {
      c: { r: [0.16, 0.48, 0.005, 0.45, f3], n: [1.5, 3.5, 0.01, 3.46, f2], a: [250, 900, 5, 600, (x) => x + " nm"] }, m: M.holes,
      presets: { a: { r: 0.45, n: 3.46, a: 600 }, b: { r: 0.3, n: 3.46, a: 365 }, c: { r: 0.45, n: 2, a: 700 } },
      out: { gap: [(o) => o.gap, gap], long: [(o) => o.long, nm], short: [(o) => o.short, nm], vein: [(o) => o.vein, nm], tm: [(o) => o.tmGap, gap] },
      tell: (o) => (o.blocked ? W.blocked : W.passes),
      work: (o, r) => [`${W.edges}: <i>f</i><sub>1</sub> = ${B(f3(o.lo))}, <i>f</i><sub>2</sub> = ${B(f3(o.hi))}`, o.gap ? `${W.gap} = ${frac(`2 × (${f3(o.hi)} − ${f3(o.lo)})`, `${f3(o.hi)} + ${f3(o.lo)}`)} = ${B(gap(o.gap))}` : `<i>f</i><sub>2</sub> &lt; <i>f</i><sub>1</sub>: ${B(W.noGap)}`, ...(o.gap ? [`${W.blockedRange} = ${r.a} ÷ ${f3(o.hi)} … ${r.a} ÷ ${f3(o.lo)} = ${B(`${f0(o.short)} … ${f0(o.long)} nm`)}`] : []), `1550 nm: <i>f</i> = ${r.a} ÷ 1550 = ${B(f3(o.f))}, ${o.blocked ? W.inside : W.outside}`, `${W.wall} = (1 − 2 × ${f3(r.r)}) × ${r.a} nm = ${B(f0(o.vein) + " nm")}`],
      plot: (r, o) => ({ x: [0.16, 0.48], xt: ticks([0.2, 0.3, 0.4, 0.48], f2), xl: W.xRadius, y: [0, 60], yt: ticks([0, 20, 40, 60], (x) => x + "%"), lines: [{ f: (x) => M.holes({ ...r, r: x }).gap, label: W.inPlane, at: [0.215, 34] }, { f: (x) => M.holes({ ...r, r: x }).tmGap, dim: true, label: W.alongHoles, at: [0.475, 17], anchor: "end" }], at: [r.r, o.gap] }),
    },
    cone: {
      c: { k: [0.12, 0.5, 0.001, 0.5, f3], f: [0.1, 0.5, 0.001, 0.303, f3], back: [["air", "holed", "glass"], "holed"] }, m: M.cone,
      presets: { a: { k: 0.5, f: 0.303, back: "holed" }, b: { k: 0.289, f: 0.303, back: "holed" } },
      out: { line: [(o) => o.line, f3], room: [(o) => o.room, (x) => (x < 0 ? "−" : "+") + f3(Math.abs(x))], angle: [(o) => o.angle, (x) => (x === 90 ? U.none : f0(x) + "°")], decay: [(o) => o.decay, (x) => (x === Infinity ? W.escapes : f2(x) + " <i>a</i>")] },
      tell: (o) => (o.guided ? W.held : W.leaks),
      work: (o, r) => [`${W.lightLine[0].toUpperCase() + W.lightLine.slice(1)} = ${frac(f3(r.k), f3(o.index))} = ${B(f3(o.line))}`, `${f3(r.f)} ${o.guided ? "&lt;" : "≥"} ${f3(o.line)}: ${B(o.guided ? W.held : W.leaks)}`, `sin θ = ${frac(f3(r.k), `${f3(o.index)} × ${f3(r.f)}`)} = ${B(f3(o.sin))}${o.guided ? ", " + W.noAngle : `, θ = ${B(f0(o.angle) + "°")}`}`, ...(o.guided ? [`${W.decay} = ${frac("1", `2π √(${f3(r.k)}² − (${f3(o.index)} × ${f3(r.f)})²)`)} = ${B(f2(o.decay) + " <i>a</i>")} = ${B(f0(o.decayNm) + " nm")}`] : []), `${W.window}: ${f3(o.gapLo)} … ${f3(Math.min(o.line, o.gapHi))}${o.room > 0 ? "" : `, ${B(W.empty)}`}`],
      plot: (r) => ({ x: [0.12, 0.5], xt: ticks([0.2, 0.3, 0.4, 0.5], f1), xl: W.xK, y: [0, 0.5], yt: ticks([0, 0.1, 0.2, 0.3, 0.4, 0.5], f1), bands: [[() => 0.2708, () => 0.3471]], lines: [{ f: (x) => M.lightLine(x, r.back), label: W.lightLine, at: [0.195, M.lightLine(0.195, r.back) + 0.015], anchor: "end" }, { f: () => null, label: W.gapBand, at: [0.13, 0.29] }], at: [r.k, r.f] }),
    },
    slab: {
      c: { kind: [["rods", "holes"], "rods"], h: [0.1, 3, 0.05, 2.3, f2] }, m: M.slab,
      presets: { a: { kind: "rods", h: 2.3 }, b: { kind: "holes", h: 0.6 }, c: (r) => ({ h: Math.round(M.slab(r).rule * 20) / 20 }) },
      out: { gap: [(o) => o.gap, gap], lo: [(o) => o.lo, f3], hi: [(o) => o.hi, f3], nm: [(o) => o.nm, nm], a: [(o) => o.a, nm] },
      tell: (o) => (o.gap ? "" : W.noGap + "."),
      work: (o, r) => [`${W.rule} = ${frac("1", `2 × ${f3(o.f2)} × √${f2(o.eps)}`)} = ${B(f2(o.rule) + " <i>a</i>")}`, `${W.yours}: ${f2(r.h)} <i>a</i>, ${B(f0((r.h / o.rule) * 100) + "%")} ${W.ofRule}`, o.gap ? `${W.gap} = ${frac(`2 × (${f3(o.hi)} − ${f3(o.lo)})`, `${f3(o.hi)} + ${f3(o.lo)}`)} = ${B(gap(o.gap))}` : `${f3(o.hi)} &lt; ${f3(o.lo)}: ${B(W.noGap)}`, `<i>a</i> = ${f3((o.lo + o.hi) / 2)} × 1550 nm = ${B(f0(o.a) + " nm")}`, `<i>h</i> = ${f2(r.h)} × ${f0(o.a)} nm = ${B(f0(o.nm) + " nm")}`],
      plot: (r, o) => ({ x: [0, 3], xt: ticks([0, 1, 2, 3], (x) => x + "a"), xl: W.xThick, y: [0, 45], yt: ticks([0, 15, 30, 45], (x) => x + "%"), lines: [{ f: (x) => (x < 0.1 ? null : M.slab({ kind: "holes", h: x }).gap), dim: r.kind !== "holes", label: T.problems[2].options.kind.holes, at: [0.95, 33] }, { f: (x) => (x < 0.1 ? null : M.slab({ kind: "rods", h: x }).gap), dim: r.kind !== "rods", label: T.problems[2].options.kind.rods, at: [2.2, 29] }], at: [r.h, o.gap] }),
    },
    guide: {
      c: { r: [0.08, 0.25, 0.005, 0.14, f3], k: [0.3, 0.5, 0.005, 0.5, f3] }, m: M.guide,
      presets: { a: { r: 0.14, k: 0.5 }, b: { r: 0.08, k: 0.5 }, c: { r: 0.25, k: 0.5 } },
      out: { f: [(o) => o.f, freq], count: [(o) => o.count, f0], bottom: [(o) => o.lo, f3], top: [(o) => o.hi, f3], fd: [(o) => o.fd, (x) => (x ? pc(x) : U.none)], nm: [(o, r) => (o.count ? r.r * o.a : 0), nm] },
      tell: (o, r) => (o.count === 1 ? W.oneWave : o.count ? W.twoWaves : o.hi <= o.lo ? W.shut : W.lost),
      work: (o, r) => [`${W.gapBottom}: ${B(f3(o.lo))}`, `${W.topIs}: min(${f3(o.top)}, ${f3(o.line)}) = ${B(f3(o.hi))}, ${o.line < o.top ? W.setByLine : W.setByGap}`, ...(o.count ? o.modes.map((m) => `${W.wave} ${{ s: "s", px: "p<sub>x</sub>", py: "p<sub>y</sub>" }[m.name]}: <i>f</i> = ${B(f3(m.f))}, ${B(pc(m.fd))} ${W.inSilicon}`) : [B(o.hi <= o.lo ? W.shut : W.lost)]), ...(o.count ? [`<i>a</i> = ${f3(o.f)} × 1550 nm = ${B(f0(o.a) + " nm")}`, `<i>r</i> = ${f3(r.r)} × ${f0(o.a)} nm = ${B(f0(r.r * o.a) + " nm")}`] : [])],
      plot: (r, o) => { const g = (n) => (k) => M.guide({ r: r.r, k }).modes.find((m) => m.name === n)?.f ?? null; return { x: [0.3, 0.5], xt: ticks([0.3, 0.35, 0.4, 0.45, 0.5], f2), xl: W.xK, y: [0.3, 0.46], yt: ticks([0.3, 0.34, 0.38, 0.42, 0.46], f2), bands: [[(k) => M.guide({ r: 0.2, k }).lo, (k) => M.guide({ r: 0.2, k }).hi]], lines: [{ f: g("s") }, { f: g("px") }, { f: g("py") }, { f: (k) => M.guide({ r: 0.2, k }).line, dim: true, label: W.lightLine, at: [0.355, 0.385], anchor: "end" }], at: o.count ? [r.k, o.f] : null }; },
    },
    budget: {
      c: { up: [2, 6, 0.01, L(13000), (x) => big(p10(x))], rings: [2, 7, 1, 5, (x) => `${x} (${2 * x + 1} × ${2 * x + 1})`], dev: [1, 7, 0.01, 7, (x) => (x >= 6.995 ? W.noGuide : big(p10(x)))] }, snap: ["rings"],
      m: (r) => M.budget({ up: p10(r.up), rings: r.rings, dev: r.dev >= 6.995 ? Infinity : p10(r.dev) }),
      presets: { a: { up: L(13000), rings: 5, dev: 7 }, b: (r) => ({ up: r.up, dev: 3 }), c: (r) => ({ rings: Math.min(7, r.rings + 2) }) },
      out: { Q: [(o) => o.Q, big], side: [(o) => o.side, big], upShare: [(o) => o.upShare, pc], sideShare: [(o) => o.sideShare, pc], devShare: [(o) => o.devShare, pc], width: [(o) => o.width, fine], life: [(o) => o.life, (x) => (x < 0.1 ? f3(x) : x < 10 ? f2(x) : f0(x)) + " ps"] },
      work: (o, r) => { const d = r.dev >= 6.995; return [`<i>Q</i><sub>∥</sub> = 71 500 × 10<sup>${r.rings < 5 ? "−" : ""}${Math.abs(r.rings - 5)}</sup> = ${B(big(o.side))}`, `${frac("1", "<i>Q</i>")} = ${frac("1", big(p10(r.up)))} + ${frac("1", big(o.side))}${d ? "" : ` + ${frac("1", big(p10(r.dev)))}`}, <i>Q</i> = ${B(big(o.Q))}`, `${W.upLost} = ${big(o.Q)} ÷ ${big(p10(r.up))} = ${B(pc(o.upShare))}`, `${W.sideLost} = ${big(o.Q)} ÷ ${big(o.side)} = ${B(pc(o.sideShare))}`, `${W.width} = 1550 nm ÷ ${big(o.Q)} = ${B(fine(o.width))}`]; },
      plot: (r, o) => ({ x: [2, 7], xt: ticks([2, 3, 4, 5, 6, 7], String), xl: W.xRings, y: [1, 6], yt: decades(1, 6), h: [[r.up, W.ceiling]], lines: [{ f: (n) => L(M.budget({ up: p10(r.up), rings: n, dev: r.dev >= 6.995 ? Infinity : p10(r.dev) }).Q) }], at: [r.rings, L(o.Q)] }),
    },
    cancel: {
      c: { rd: [0.24, 0.46, 0.0025, 0.35, f3] }, m: M.cancel, presets: { a: { rd: 0.35 }, b: { rd: 0.38 }, c: { rd: 0.395 } },
      out: { Q: [(o) => o.Q, big], f: [(o) => o.f, f3], first: [(o) => o.first, pc], radius: [(o) => o.radius, nm], width: [(o) => o.width, fine] },
      tell: (o) => (o.first < 0.3 ? W.cancelled : W.twoLobes),
      work: (o, r) => [`${W.fromTable} <i>r</i><sub>d</sub> = ${f3(r.rd)} <i>a</i>: <i>f</i> = ${B(f3(o.f))}, <i>Q</i> = ${B(big(o.Q))}`, `${W.lossPer} = 2π ÷ ${big(o.Q)} = ${B(`${((2 * Math.PI) / o.Q * 100).toPrecision(2)}%`)}`, `<i>Q</i><sub>1</sub> = ${big(o.Q)} ÷ ${f3(o.first)} = ${B(big(o.Q / o.first))}`, `${W.others}: ${big(o.Q)} ÷ ${f3(1 - o.first)} = ${B(big(o.Q / (1 - o.first)))}`, `<i>a</i> = ${f3(o.f)} × 1550 nm = ${B(f0(o.a) + " nm")}, <i>r</i><sub>d</sub> = ${B(f0(o.radius) + " nm")}`],
      plot: (r, o) => ({ x: [0.24, 0.46], xt: ticks([0.24, 0.3, 0.35, 0.4, 0.46], f2), xl: W.xMiddle, y: [1, 5], yt: decades(1, 5), lines: [{ f: (x) => L(M.cancel({ rd: x }).Q) }], at: [r.rd, L(o.Q)] }),
    },
    disorder: {
      c: { cav: [["a35", "a38", "a40"], "a38"], sr: [0, 10, 0.1, 2, (x) => f1(x) + " nm"], sp: [0, 10, 0.1, 2, (x) => f1(x) + " nm"] }, m: M.disorder,
      presets: { a: { sr: 2, sp: 2 }, b: { sr: 0, sp: 0 }, c: { sr: 6, sp: 6 } },
      out: { Q: [(o) => o.Q, big], Q0: [(o) => o.Q0, big], share: [(o) => o.share, pc], limit: [(o) => o.limit, (x) => (x === Infinity ? W.noLimit : big(x))], spread: [(o) => o.spread, (x) => "± " + fine(x)] },
      work: (o, r) => { const e = (x) => (x * 1e5).toPrecision(3) + " × 10<sup>−5</sup>", c = M.disorder({ cav: r.cav, sr: o.a, sp: o.a }); return [`<i>a</i> = ${B(f0(o.a) + " nm")}, <i>C</i><sub>r</sub> = ${f2(c.lr)}, <i>C</i><sub>p</sub> = ${f2(c.lp)}`, `${W.design}: 1 ÷ ${big(o.Q0)} = ${B(e(o.l0))}`, `${W.radiusTerm}: ${f2(c.lr)} × (${f1(r.sr)} ÷ ${f0(o.a)})² = ${B(e(o.lr))}`, `${W.positionTerm}: ${f2(c.lp)} × (${f1(r.sp)} ÷ ${f0(o.a)})² = ${B(e(o.lp))}`, `<i>Q</i> = 1 ÷ (${e(o.l0 + o.lr + o.lp)}) = ${B(big(o.Q))}`]; },
      plot: (r, o) => ({ x: [0, 10], xt: ticks([0, 2, 4, 6, 8, 10], (x) => x + (x === 10 ? " nm" : "")), xl: W.xError, y: [2, 5], yt: decades(2, 5), lines: ["a35", "a38", "a40"].map((cav) => ({ f: (x) => L(M.disorder({ cav, sr: x, sp: r.sp }).Q), dim: cav !== r.cav, label: `0.${cav.slice(1)}a`, at: [0.15, L(M.disorder({ cav, sr: 0, sp: r.sp }).Q) + 0.12] })), at: [r.sr, L(o.Q)] }),
    },
    stack: {
      c: { r: [0.21, 0.33, 0.001, 0.293, f3], h: [0.7, 1.1, 0.005, 0.93, f3], eps: [4, 12, 0.1, 12, (x) => f1(x) + " : 1"] }, m: M.stack,
      presets: { a: { r: 0.293, h: 0.93, eps: 12 }, b: { r: 0.273, h: 0.91, eps: 6 }, c: { r: 0.259, h: 0.895, eps: 4 }, d: { h: 0.7 } },
      out: { gap: [(o) => o.gap, gap], a: [(o) => o.a, nm], layer: [(o) => o.layer, nm], etch: [(o) => o.etch, nm], radius: [(o) => o.radius, nm], offset: [(o) => o.offset, nm], solid: [(o) => o.solid, pc] },
      tell: (o) => (o.gap ? "" : W.noGap + "."),
      work: (o, r) => [o.gap ? `${W.gap}: ${f3(o.lo)} … ${f3(o.hi)} = ${B(gap(o.gap))}` : B(W.noGap), `<i>a</i> = ${f3(o.mid)} × 1550 nm = ${B(f0(o.a) + " nm")}`, `<i>d</i> = ${f0(o.a)} ÷ √3 = ${B(f0(o.layer) + " nm")}`, `<i>h</i> = ${f3(r.h)} × ${f0(o.a)} = ${B(f0(o.etch) + " nm")}`, `${W.plateThick} = 2 × ${f0(o.layer)} − ${f0(o.etch)} = ${B(f0(o.holeSlab) + " nm")}`, `${W.postTall} = ${f0(o.etch)} − ${f0(o.layer)} = ${B(f0(o.rodSlab) + " nm")}`],
      plot: (r, o) => ({ x: [0.7, 1.1], xt: ticks([0.7, 0.8, 0.9, 1, 1.1], f1), xl: W.xHeight, y: [0, 24], yt: ticks([0, 8, 16, 24], (x) => x + "%"), lines: [{ f: (x) => M.stack({ ...r, h: x }).gap }], at: [r.h, o.gap] }),
    },
  };
  return { nf, big, nm, pc, LABS };
}
