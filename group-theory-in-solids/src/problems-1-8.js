/* ---------- LESSON: inputs, results and worked steps for each problem ---------- */
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const num = (x, d = 2) => { const r = Math.round(x * 10 ** d) / 10 ** d; return String(r === 0 ? 0 : r).replace("-", "−"); };
const set = (l) => "{" + l.map((i) => H[i]).join(", ") + "}";
const mat = (R) => `<span class="mx">${R.flat().map((x) => `<span>${num(x)}</span>`).join("")}</span>`;
const elOpts = C4V.map((e) => [e.id, H[e.id]]);
const htm = (t) => t.replace(/_(\w)/g, "<sub>$1</sub>").replace(/\^([−\d]+)/g, "<sup>$1</sup>");
const nh = (e, n) => (n === 4 ? H[nameOf(e)] : htm(F4.nm(e, n)));
const IR = { A1: "A<sub>1</sub>", A2: "A<sub>2</sub>", B1: "B<sub>1</sub>", B2: "B<sub>2</sub>", E: "E" };
const frac = (v) => ({ 0: "0", 10: "½", 5: "¼" }[v] ?? num(v / 20));

const PROBLEMS = [
  { id: "paint", fig: F1, model: tileModel, book: { n: 4, paint: [2, 3, 6, 7], preset: "blocks", op: "turn", phi: 90, line: 45 },
    inputs: [
      { k: "n", l: "Tile", o: [[4, "Square"], [6, "Hexagon"]] },
      { k: "preset", l: "Paint", o: [["plain", "None (a)"], ["half", "Half (b)"], ["blocks", "Blocks (c)"], ["pinwheel", "Pinwheel (d)"]] },
      { k: "op", l: "Move", o: [["turn", "Turn"], ["mirror", "Mirror"]] },
      { k: "phi", l: "Turn angle φ", min: 0, max: 360, step: 15, u: "°", when: (s) => s.op === "turn" },
      { k: "line", l: "Mirror line at", min: 0, max: 165, step: 15, u: "°", when: (s) => s.op === "mirror" },
      { k: "wedges", l: "Wedges", wedge: true },
    ],
    on(s, k) { if (k === "n" || k === "preset") if (s.preset) s.paint = [...TILE_PRESETS[s.n][s.preset]]; if (k === "n" && !s.preset) { s.preset = "plain"; s.paint = []; } if (k === "op" || k === "line") this.v.flip = s.op === "mirror" ? 0 : this.v.flip; },
    ease: (s) => ({ phi: s.phi, line: s.line, flip: s.op === "mirror" ? 180 : 0 }), snap: ["line"],
    out: [["Order of the group, g", (o) => o.order], ["Turns that survive", (o) => o.turns], ["Mirrors that survive", (o) => o.mirrors], ["This move leaves no trace", (o) => (o.match ? "yes" : "no")]],
    work: (s, o) => { const N = 2 * s.n, w = o.order; return `<p>The bare ${s.n === 4 ? "square" : "hexagon"} has ${s.n} turns and ${s.n} mirrors, so g = ${N}.</p><p>Test each one against the paint: ${o.turns} turn${o.turns > 1 ? "s" : ""} (counting E) and ${o.mirrors} mirror${o.mirrors === 1 ? "" : "s"} pass.</p><p>g = ${o.turns} + ${o.mirrors} = <b>${w}</b>, and ${w} divides ${N}: ${N} / ${w} = ${N / w}.</p><p>${s.op === "turn" ? `A turn by ${s.phi}°` : `A mirror in the line at ${s.line}°`} ${o.match ? "is one of the survivors." : o.outline ? "fits the outline but moves dark onto light." : "does not even fit the outline."}</p>`; },
    show: { op: "turn", phi: 180 }, cshow: { n: 4, preset: "", paint: [0, 1], op: "mirror", line: 45 } },

  { id: "product", fig: F2, model: productModel, book: { axis: "y", phi: 180, inv: 1, shift: 0, first: "turn" },
    inputs: [
      { k: "axis", l: "Turn axis", o: [["x", "x"], ["y", "y"], ["z", "z"]] },
      { k: "phi", l: "Turn angle φ", min: 0, max: 360, step: 15, u: "°" },
      { k: "inv", l: "Inversion", o: [[0, "Off"], [1, "On"]] },
      { k: "shift", l: "Shift along x (added)", min: 0, max: 24, step: 2, u: "" },
      { k: "first", l: "Order", o: [["turn", "Turn, then shift"], ["shift", "Shift, then turn"]] },
    ],
    ease: (s) => ({ phi: s.phi, inv: s.inv ? -1 : 1, shift: s.shift }),
    out: [["Single move", (o, s) => ({ identity: "nothing (E)", turn: `turn by ${s.phi}° about ${s.axis}`, inversion: "inversion", mirror: `mirror ⊥ ${s.axis}`, rotoinversion: `turn by ${s.phi}° + inversion` })[o.kind]], ["Determinant", (o) => num(o.det)], ["Trace of R", (o) => num(o.trace)], ["Shift t", (o) => `(${o.t.map((x) => num(x, 1)).join(", ")})`], ["Corner 1 ends at", (o) => `(${o.corners[0].map((x) => num(x)).join(", ")})`]],
    work: (s, o) => `<p>Turn: R(T<sub>1</sub>) = ${mat(rotation(s.axis, s.phi))}</p><p>${s.inv ? "Inversion multiplies every entry by −1:" : "No inversion, so the product is the turn itself:"}</p><p>R = ${mat(o.R)}</p><p>det R = ${num(o.det)}, so ${o.det > 0 ? "a hand can do it" : "handedness is reversed"}.</p>${s.shift ? `<p>${s.first === "turn" ? "The shift comes last, so t is untouched" : "The turn also acts on the earlier shift, t = R t<sub>1</sub>"}: t = (${o.t.map((x) => num(x, 1)).join(", ")}).</p>` : "<p>With no shift, changing the order of turn and shift changes nothing.</p>"}`,
    show: {}, cshow: { axis: "z", phi: 180, inv: 1, shift: 0 } },

  { id: "table", fig: F3, model: tableModel, book: { a: "ma", b: "my" },
    inputs: [{ k: "b", l: "First move, b", o: elOpts }, { k: "a", l: "Second move, a", o: elOpts }, { k: "swap", l: "Order", act: "Swap a and b" }],
    on(s, k) { if (k === "swap") [s.a, s.b] = [s.b, s.a]; },
    ease: (s) => ({ ia: C4V.findIndex((e) => e.id === s.a), ib: C4V.findIndex((e) => e.id === s.b) }),
    out: [["a∘b", (o) => H[o.ab]], ["b∘a", (o) => H[o.ba]], ["Order matters for this pair", (o) => (o.commute ? "no" : "yes")], ["Order of the element a∘b", (o) => o.order], ["Pairs that commute, of 64", (o) => o.pairs]],
    work: (s, o) => { const m2 = (M) => `<span class="mx two">${M.flat().map((x) => `<span>${num(x)}</span>`).join("")}</span>`; return `<p>a∘b = R(a)·R(b)</p><p>${m2(MAT[s.a])} · ${m2(MAT[s.b])} = ${m2(MAT[o.ab])} = <b>${H[o.ab]}</b></p><p>The other way round:</p><p>${m2(MAT[s.b])} · ${m2(MAT[s.a])} = ${m2(MAT[o.ba])} = <b>${H[o.ba]}</b></p><p>${o.commute ? "Same result, so this pair commutes." : `Different results. They undo each other: ${H[o.ab]}∘${H[o.ba]} = ${H[mul4(o.ab, o.ba)]}.`}</p>`; },
    show: { a: "ma", b: "my" }, cshow: { a: "C2", b: "ma" } },

  { id: "classes", fig: F4, model: classModel, book: { n: 4, b: 6, c: 1 },
    inputs: [{ k: "n", l: "Sides of the polygon, n", min: 3, max: 6, step: 1, u: "" }, { k: "b", l: "Element b", o: (s) => elements(s.n).map((e, i) => [i, nh(e, s.n)]) }, { k: "c", l: "Viewpoint move c", o: (s) => elements(s.n).map((e, i) => [i, nh(e, s.n)]) }],
    on(s, k) { if (k === "n") { s.b = s.n + (s.n === 4 ? 2 : 1); s.c = 1; } },
    ease: (s) => { const o = classModel(s), n = s.n; let d = (o.result.k * 180) / n; const d0 = (o.eb.k * 180) / n; if (o.result.m) { while (d - d0 > 90) d -= 180; while (d - d0 < -90) d += 180; } return { res: d }; },
    out: [["Group order, 2n", (o) => o.all.length], ["Number of classes", (o) => o.classes.length], ["c∘b∘c<sup>−1</sup>", (o, s) => nh(o.result, s.n)], ["Class of b", (o, s) => "{" + o.mine.map((e) => nh(e, s.n)).join(", ") + "}"], ["Elements in the centre", (o) => o.centre]],
    work: (s, o) => { const n = s.n, ci = inverse(o.ec, n), h = compose(o.ec, o.eb, n); return `<p>c = ${nh(o.ec, n)}, so c<sup>−1</sup> = ${nh(ci, n)}.</p><p>c∘b = ${nh(o.ec, n)}∘${nh(o.eb, n)} = ${nh(h, n)}</p><p>(c∘b)∘c<sup>−1</sup> = ${nh(h, n)}∘${nh(ci, n)} = <b>${nh(o.result, n)}</b></p><p>Running c through all ${2 * n} elements reaches ${o.mine.length === 1 ? "only b itself" : `${o.mine.length} different elements`}. Class sizes: ${o.classes.map((c) => c.length).join(" + ")} = ${2 * n}.</p>${n % 2 ? "<p>n is odd: every mirror runs from a corner to the opposite side, so all mirrors form one class.</p>" : n === 4 || n === 6 ? "<p>n is even: corner-to-corner and side-to-side mirrors are two different classes.</p>" : ""}`; },
    show: { n: 4, b: 6, c: 1 }, cshow: null },

  { id: "cosets", fig: F5, model: cosetModel, book: { sub: "Csa", x: "C4" },
    inputs: [{ k: "sub", l: "Subgroup H", o: SUBGROUPS.map((s) => [s.id, s.els.length === 8 ? "all of G" : set(s.els)]), select: true }, { k: "x", l: "Element x", o: elOpts }],
    ease: () => ({}),
    out: [["Number of cosets (index)", (o) => o.index], ["Left coset xH", (o) => set(o.L.els)], ["Right coset Hx", (o) => set(o.R.els)], ["H is invariant", (o) => (o.normal ? "yes" : "no")], ["Quotient group G/H", (o) => (o.quotient ? { C1: "one element", C2: "same as C<sub>2</sub>", V4: "Klein four-group", C4v: "G itself" }[o.quotient] : "none")]],
    work: (s, o) => { const l = "<p>" + o.H.map((h) => `${H[s.x]}∘${H[h]} = ${H[mul4(s.x, h)]}`).join(", ") + "</p>", r = "<p>" + o.H.map((h) => `${H[h]}∘${H[s.x]} = ${H[mul4(h, s.x)]}`).join(", ") + "</p>";
      const tail = o.normal ? (o.index <= 4 ? `<p>Cosets multiply like single elements:</p><table class="q"><tr><td></td>${o.left.map((c) => `<th>${H[c.rep]}H</th>`).join("")}</tr>${o.table.map((row, i) => `<tr><th>${H[o.left[i].rep]}H</th>${row.map((j) => `<td>${H[o.left[j].rep]}H</td>`).join("")}</tr>`).join("")}</table>` : "") : `<p>Coset multiplication breaks down: products of ${set(o.clash.p.els)} with ${set(o.clash.q.els)} land on ${o.clash.hit.length} different shelves.</p>`;
      return `<p>Left:</p>${l}<p>Right:</p>${r}<p>8 / ${o.H.length} = ${o.index} coset${o.index > 1 ? "s" : ""}.</p>${tail}`; },
    show: { sub: "Csa", x: "C4" }, cshow: { sub: "C4", x: "ma" } },

  { id: "tube", fig: F6, model: tubeModel, book: { n: 9, m: 0, roll: 100 },
    inputs: [{ k: "n", l: "n", min: 3, max: 10, step: 1, u: "" }, { k: "m", l: "m", min: 0, max: 10, step: 1, u: "" }, { k: "roll", l: "Rolled up", min: 0, max: 100, step: 5, u: "%" }],
    on(s, k) { if (k === "n" && s.m > s.n) s.m = s.n; if (k === "m" && s.m > s.n) s.n = s.m; },
    ease: (s) => ({ roll: s.roll / 100 }),
    out: [["Belt length |C<sub>h</sub>|", (o) => num(o.len) + " a"], ["Diameter", (o) => `${num(o.d)} a (${num(o.d * NM)} nm)`], ["Chiral angle θ", (o) => num(o.theta, 1) + "°"], ["Type", (o) => o.type], ["T in steps of a<sub>1</sub>, a<sub>2</sub>", (o) => `(${num(o.t1)}, ${num(o.t2)})`], ["Repeat length |T|", (o) => num(o.T) + " a"], ["Hexagons per repeat", (o) => o.N]],
    work: (s, o) => `<p>|C<sub>h</sub>| = √(n² + nm + m²) = √(${s.n * s.n} + ${s.n * s.m} + ${s.m * s.m}) = √${o.q} = ${num(o.len)} a</p><p>Diameter = ${num(o.len)} / π = <b>${num(o.d)} a</b></p><p>cos θ = (2n + m) / (2|C<sub>h</sub>|) = ${2 * s.n + s.m} / ${num(2 * o.len)}, so θ = <b>${num(o.theta, 1)}°</b></p><p>Largest common divisor of 2m + n = ${2 * s.m + s.n} and 2n + m = ${2 * s.n + s.m}: ${o.g}</p><p>T = (${2 * s.m + s.n}/${o.g}) a<sub>1</sub> − (${2 * s.n + s.m}/${o.g}) a<sub>2</sub>, length ${num(o.T)} a${o.T > 12 ? " (longer than the piece shown)" : ""}</p><p>Hexagons = 2 × ${o.q} / ${o.g} = <b>${o.N}</b></p>`,
    show: { n: 9, m: 9, roll: 100 }, cshow: { n: 5, m: 3, roll: 100 } },

  { id: "pegs", fig: F7, model: pegModel, book: { gen: 1, axis: 0, diag: 0, centre: 0, op: "C4" },
    inputs: [{ k: "gen", l: "Rings of 8 general pegs", min: 0, max: 2, step: 1, u: "" }, { k: "axis", l: "Rings of 4 on the side lines", min: 0, max: 2, step: 1, u: "" }, { k: "diag", l: "Rings of 4 on the diagonals", min: 0, max: 2, step: 1, u: "" }, { k: "centre", l: "Centre peg", o: [[0, "Off"], [1, "On"]] }, { k: "op", l: "Apply the move", o: elOpts }],
    on() { this.v.go = 0; },
    ease: (s) => { const o = pegModel(s); return { go: 1, ...Object.fromEntries(o.counts.map((c, i) => ["n" + i, c.n])) }; },
    out: [["Pegs in all", (o) => o.total], ["Pegs this move leaves in place", (o) => o.stay], ["Made of", (o) => o.counts.filter((c) => c.n).map((c) => (c.n > 1 ? c.n : "") + IR[c.id]).join(" + ") || "nothing"], ["Separate energy levels, at most", (o) => o.levels]],
    work: (s, o) => `<div class="scroll"><table class="q"><tr><td></td>${CLASS4.map((c) => `<th>${c.els.length > 1 ? c.els.length : ""}${H[c.id]}</th>`).join("")}<th>n<sub>p</sub></th></tr><tr class="hot"><th>χ (pegs left)</th>${o.chi.map((x) => `<td>${x}</td>`).join("")}<td></td></tr>${IRREPS.map((r, i) => `<tr><th>${IR[r.id]}</th>${r.chi.map((x) => `<td>${num(x)}</td>`).join("")}<td><b>${o.counts[i].n}</b></td></tr>`).join("")}</table></div><p>For A<sub>1</sub>: (${CLASS4.map((c, i) => `${c.els.length}·1·${o.chi[i]}`).join(" + ")}) / 8 = <b>${o.counts[0].n}</b></p><p>For E: (1·2·${o.chi[0]} + 1·(−2)·${o.chi[1]}) / 8 = <b>${o.counts[4].n}</b></p><p>Count of dimensions: ${o.counts.map((c) => c.n * c.dim).join(" + ")} = ${o.total}, the number of pegs.</p>`,
    show: { op: "C4" }, cshow: { gen: 0, axis: 0, diag: 1, centre: 0, op: "ma" } },

  { id: "star", fig: F8, model: starModel, book: { kx: 10, ky: 10, kz: 0 },
    inputs: [{ k: "go", l: "Jump to", acts: [["Γ", [0, 0, 0]], ["X", [10, 0, 0]], ["M", [10, 10, 0]], ["R", [10, 10, 10]], ["Σ", [5, 5, 0]], ["Δ", [5, 0, 0]], ["Λ", [5, 5, 5]]] }, ...["x", "y", "z"].map((a) => ({ k: "k" + a, l: `k<sub>${a}</sub>`, min: 0, max: 10, step: 1, u: "", f: frac }))],
    on(s, k, val) { if (k === "go") [s.kx, s.ky, s.kz] = val; },
    ease: (s) => ({ kx: s.kx, ky: s.ky, kz: s.kz }),
    out: [["Point or line", (o) => o.name || "no special name"], ["Symmetries that keep k", (o) => o.group], ["Their point group", (o) => o.pg], ["Vectors in the star", (o) => o.size], ["Product", (o) => o.group * o.size]],
    work: (s, o) => `<p>k = (${o.k.map(frac).join(", ")}) in reciprocal lattice steps.</p><p>Apply all 48 symmetries: swap the three components in 6 ways and choose 8 sets of signs.</p><p>${o.points.length} different points appear in the cube.${o.points.length !== o.size ? ` A component of ½ equals −½ after one lattice step, which merges them into ${o.size}.` : " None touch opposite faces, so none merge."}</p><p>Star: ${o.size <= 8 ? o.star.map((v) => `(${v.map((c) => (c < 0 ? "−" : "") + frac(Math.abs(c))).join(", ")})`).join(", ") : o.size + " vectors"}</p><p>${o.group} × ${o.size} = <b>48</b></p>`,
    show: { kx: 10, ky: 10, kz: 0 }, cshow: { kx: 5, ky: 5, kz: 5 } },
];

