/* ---------- MODELS: inputs in, all outputs out. No drawing here. ---------- */
const mod = (a, n) => ((a % n) + n) % n;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/* C_nv elements: {m:0,k} = turn by 360k/n; {m:1,k} = mirror in the line at 180k/n */
const compose = (a, b, n) => a.m
  ? (b.m ? { m: 0, k: mod(a.k - b.k, n) } : { m: 1, k: mod(a.k - b.k, n) })
  : { m: b.m, k: mod(a.k + b.k, n) };
const inverse = (a, n) => (a.m ? a : { m: 0, k: mod(-a.k, n) });
const same = (a, b) => a.m === b.m && a.k === b.k;
const elements = (n) => [0, 1].flatMap((m) => Array.from({ length: n }, (_, k) => ({ m, k })));
const conj = (c, b, n) => compose(compose(c, b, n), inverse(c, n), n);
const classesOf = (n) => {
  const left = elements(n), out = [];
  while (left.length) {
    const b = left[0], cls = [];
    for (const c of elements(n)) { const x = conj(c, b, n); if (!cls.some((y) => same(x, y))) cls.push(x); }
    cls.sort((p, q) => p.k - q.k); out.push(cls);
    for (const x of cls) left.splice(left.findIndex((y) => same(x, y)), 1);
  }
  return out;
};

/* C4v in the order of the book's Figure 3.2 */
const C4V = [["E", 0, 0], ["C2", 0, 2], ["C4i", 0, 3], ["C4", 0, 1], ["mx", 1, 2], ["ma", 1, 3], ["mb", 1, 1], ["my", 1, 0]].map(([id, m, k]) => ({ id, m, k }));
const byId = (id) => C4V.find((e) => e.id === id);
const nameOf = (e) => C4V.find((x) => same(x, e)).id;
const mul4 = (a, b) => nameOf(compose(byId(a), byId(b), 4));
const inv4 = (a) => nameOf(inverse(byId(a), 4));
const orderOf = (id) => { let p = id, n = 1; while (p !== "E") { p = mul4(p, id); n++; } return n; };

/* 1. painted tile: wedge j spans 180j/n to 180(j+1)/n degrees */
const TILE_PRESETS = {
  4: { plain: [], half: [0, 1, 2, 3], blocks: [2, 3, 6, 7], pinwheel: [1, 3, 5, 7] },
  6: { plain: [], half: [0, 1, 2, 3, 4, 5], blocks: [0, 1, 4, 5, 8, 9], pinwheel: [1, 3, 5, 7, 9, 11] },
};
const moveWedge = (e, j, n) => (e.m ? mod(2 * e.k - 1 - j, 2 * n) : mod(j + 2 * e.k, 2 * n));
function tileModel({ n, paint, op, phi, line }) {
  const dark = new Set(paint);
  const keeps = (e) => Array.from({ length: 2 * n }, (_, j) => j).every((j) => dark.has(j) === dark.has(moveWedge(e, j, n)));
  const all = elements(n).map((e) => ({ ...e, ok: keeps(e) }));
  const k = op === "turn" ? (phi / 360) * n : (line / 180) * n;
  const onGrid = Math.abs(k - Math.round(k)) < 1e-9;
  const e = { m: op === "turn" ? 0 : 1, k: mod(Math.round(k), n) };
  return { all, order: all.filter((x) => x.ok).length, turns: all.filter((x) => x.ok && !x.m).length, mirrors: all.filter((x) => x.ok && x.m).length, outline: onGrid, match: onGrid && keeps(e), e };
}

/* 2. product of operations {R|t} */
const matMul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, i) => s + x * B[i][j], 0)));
const matVec = (A, v) => A.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
function rotation(axis, deg) {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return { x: [[1, 0, 0], [0, c, -s], [0, s, c]], y: [[c, 0, s], [0, 1, 0], [-s, 0, c]], z: [[c, -s, 0], [s, c, 0], [0, 0, 1]] }[axis];
}
const TRI = [[1, 0, 0], [-0.5, Math.sqrt(3) / 2, 0], [-0.5, -Math.sqrt(3) / 2, 0]];
const det3 = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
function productModel({ axis, phi, inv, shift, first }) {
  const s = inv ? -1 : 1;
  const R = rotation(axis, phi).map((r) => r.map((x) => x * s || 0));
  const t = first === "turn" ? [shift, 0, 0] : matVec(R, [shift, 0, 0]);
  const det = Math.round(det3(R));
  const trace = R[0][0] + R[1][1] + R[2][2];
  const p = mod(phi, 360);
  const kind = !inv ? (p === 0 ? "identity" : "turn") : p === 0 ? "inversion" : p === 180 ? "mirror" : "rotoinversion";
  return { R, t, det, trace, kind, corners: TRI.map((c) => matVec(R, c)) };
}

/* 3. table */
const commuting = () => C4V.reduce((s, a) => s + C4V.filter((b) => mul4(a.id, b.id) === mul4(b.id, a.id)).length, 0);
const tableModel = ({ a, b }) => ({ ab: mul4(a, b), ba: mul4(b, a), commute: mul4(a, b) === mul4(b, a), pairs: commuting(), order: orderOf(mul4(a, b)) });

/* 4. classes of C_nv */
function classModel({ n, b, c }) {
  const all = elements(n), eb = all[b % (2 * n)], ec = all[c % (2 * n)];
  const classes = classesOf(n), result = conj(ec, eb, n);
  return { all, eb, ec, classes, result, mine: classes.find((k) => k.some((x) => same(x, eb))), centre: classes.filter((k) => k.length === 1).length };
}

/* 5. cosets of C4v */
const SUBGROUPS = [
  ["C1", ["E"]], ["C2", ["E", "C2"]], ["Csx", ["E", "mx"]], ["Csy", ["E", "my"]], ["Csa", ["E", "ma"]], ["Csb", ["E", "mb"]],
  ["C4", ["E", "C2", "C4i", "C4"]], ["C2v", ["E", "C2", "mx", "my"]], ["C2vd", ["E", "C2", "ma", "mb"]], ["C4v", C4V.map((e) => e.id)],
].map(([id, els]) => ({ id, els }));
const bookSort = (list) => [...list].sort((p, q) => C4V.findIndex((e) => e.id === p) - C4V.findIndex((e) => e.id === q));
function cosetsOf(H, side) {
  const out = [];
  for (const { id: x } of C4V) if (!out.some((s) => s.els.includes(x))) out.push({ rep: x, els: bookSort(H.map((h) => (side === "left" ? mul4(x, h) : mul4(h, x)))) });
  return out;
}
function cosetModel({ sub, x }) {
  const H = SUBGROUPS.find((s) => s.id === sub).els;
  const left = cosetsOf(H, "left"), right = cosetsOf(H, "right");
  const L = left.find((s) => s.els.includes(x)), R = right.find((s) => s.els.includes(x));
  const normal = left.every((s) => right.some((r) => r.els.join() === s.els.join()));
  let table = null, clash = null;
  if (normal) table = left.map((p) => left.map((q) => left.findIndex((s) => s.els.includes(mul4(p.rep, q.rep)))));
  else for (const p of left) for (const q of left) { const hit = new Set(p.els.flatMap((a) => q.els.map((b) => left.findIndex((s) => s.els.includes(mul4(a, b)))))); if (hit.size > 1 && !clash) clash = { p, q, hit: [...hit] }; }
  const quotient = !normal ? null : { 1: "C1", 2: "C2", 4: "V4", 8: "C4v" }[left.length];
  return { H, left, right, L, R, normal, index: left.length, table, clash, quotient, agree: L.els.join() === R.els.join() };
}

/* 6. nanotube (n, m), lengths in lattice constants */
function tubeModel({ n, m }) {
  const g = gcd(2 * m + n, 2 * n + m), q = n * n + n * m + m * m;
  const t1 = (2 * m + n) / g, t2 = -(2 * n + m) / g, len = Math.sqrt(q);
  const theta = Math.acos(Math.min(1, (2 * n + m) / (2 * len))) * 180 / Math.PI;
  return { g, q, len, d: len / Math.PI, t1, t2, T: Math.sqrt(t1 * t1 + t2 * t2 + t1 * t2), N: (2 * q) / g, theta, type: m === 0 ? "zigzag" : m === n ? "armchair" : "chiral" };
}
const NM = 0.246;

/* 7. pegs on a square: chi(T) = number of pegs T leaves in place */
const IRREPS = [["A1", [1, 1, 1, 1, 1]], ["A2", [1, 1, 1, -1, -1]], ["B1", [1, 1, -1, 1, -1]], ["B2", [1, 1, -1, -1, 1]], ["E", [2, -2, 0, 0, 0]]].map(([id, chi]) => ({ id, chi, dim: chi[0] }));
const CLASS4 = [["E", ["E"]], ["C2", ["C2"]], ["C4", ["C4", "C4i"]], ["mx", ["mx", "my"]], ["ma", ["ma", "mb"]]].map(([id, els]) => ({ id, els }));
const MAT = { E: [[1, 0], [0, 1]], C2: [[-1, 0], [0, -1]], C4: [[0, -1], [1, 0]], C4i: [[0, 1], [-1, 0]], mx: [[-1, 0], [0, 1]], my: [[1, 0], [0, -1]], ma: [[0, -1], [-1, 0]], mb: [[0, 1], [1, 0]] };
function pegsOf({ centre, axis, diag, gen }) {
  const seeds = [];
  if (centre) seeds.push([0, 0]);
  for (let i = 0; i < axis; i++) seeds.push([[0.55, 0], [0.9, 0]][i]);
  for (let i = 0; i < diag; i++) seeds.push([[0.42, 0.42], [0.84, 0.84]][i]);
  for (let i = 0; i < gen; i++) seeds.push([[0.88, 0.42], [0.62, 0.24]][i]);
  const out = [];
  for (const s of seeds) for (const id in MAT) { const p = matVec(MAT[id], s); if (!out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)) out.push(p); }
  return out;
}
function pegModel(s) {
  const pegs = pegsOf(s), stays = (id) => pegs.filter((p) => { const q = matVec(MAT[id], p); return Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9; }).length;
  const chi = CLASS4.map((c) => stays(c.els[0]));
  const counts = IRREPS.map((r) => ({ id: r.id, dim: r.dim, n: CLASS4.reduce((t, c, i) => t + c.els.length * r.chi[i] * chi[i], 0) / 8 }));
  return { pegs, chi, counts, stay: stays(s.op), total: pegs.length, levels: counts.reduce((t, c) => t + c.n, 0) };
}

/* 8. star of k in a simple cubic zone. k in units of 1/20 of a reciprocal vector, 0 to 10 */
const OH = (() => { const out = []; for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) for (let s = 0; s < 8; s++) out.push([p, [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1]]); return out; })();
function starModel({ kx, ky, kz }) {
  const k = [kx, ky, kz], fold = (v) => (v === -10 ? 10 : v || 0);
  const images = OH.map(([p, s]) => [0, 1, 2].map((i) => s[i] * k[p[i]] || 0));
  const uniq = (list) => [...new Map(list.map((v) => [v.join(), v])).values()];
  const star = uniq(images.map((v) => v.map(fold))), points = uniq(images);
  const group = images.filter((v) => v.map(fold).join() === k.map(fold).join()).length;
  const [a, b, c] = [...k].sort((p, q) => p - q), e = 10;
  const name = c === 0 ? "Γ" : a === e ? "R" : a === 0 && b === e ? "M" : b === 0 && c === e ? "X" : b === 0 ? "Δ" : a === 0 && b === c ? "Σ" : a === c ? "Λ" : b === e ? "T" : a === 0 && c === e ? "Z" : c === e && a === b ? "S" : "";
  const pg = { 48: "O<sub>h</sub>", 16: "D<sub>4h</sub>", 8: "C<sub>4v</sub>", 6: "C<sub>3v</sub>", 4: "C<sub>2v</sub>", 2: "C<sub>s</sub>", 1: "C<sub>1</sub>" }[group];
  return { k, star, points, group, size: star.length, name, pg };
}
