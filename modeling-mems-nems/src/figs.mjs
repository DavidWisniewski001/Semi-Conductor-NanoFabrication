// The machines, one per problem, drawn with the Anatomy kit in kit/. No physics here: every size and position comes from
// the control values (r) and the model results (o). Words are in text.en.mjs under "fig".
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
export const FIGS = (() => {
  const W = 640, H = 430, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (v, a, b, c, d) => c + clamp((v - a) / (b - a), 0, 1) * (d - c);

  // One drawing: a camera, painters bound to it, named layers, and an eased loop that only runs while something moves.
  function bench(svg, plan, top, azimuth = 45) {
    const P = k.fitProjection([...k.boxCorners(plan, -17, 0), ...top], W, H, { pad: 20, azimuth });
    const at = (p) => k.iso(p, P), S = k.solidSvg, L = k.lineSvg, D = (pts, style) => k.dotsSvg(pts.map(at), style), line = (pts, close) => k.pathOf(pts.map(at), close);
    const b = { P, at, S, L, D, line, plan };
    b.box = (x, y, z, w, d, h, tone = "mid", r = 1.2, style = {}) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 4, Math.min(0.6, h / 4)), { tone, ...style });
    b.can = (x, y, r, z, h, tone = "mid", style = {}) => S(k.cylinder(x, y, r, z, h, P, r > 20 ? 72 : 28, r > 8 ? 0.6 : 0), { tone, ...style });
    b.knob = (x, y, r, z, h, turn = 0) => { const a = -Math.PI / 4 + (turn - 0.5) * Math.PI * 1.5; return b.can(x, y, r + 1.4, z, 1.4) + b.can(x, y, r, z + 1.4, h) + L(k.knurl(x, y, r, z + 1.4, z + 1.4 + h, 30, P)) + L(k.lineOnTop([x, y], [x + Math.sin(a) * r, y - Math.cos(a) * r], z + 1.4 + h, P), { tone: "hi" }) + D([[x, y, z + 1.4 + h]], { size: 0.8, tone: "hi" }); };
    b.screws = (pts, z) => L(pts.map(([x, y]) => k.ring(x, y, 1.9, z, P, 16)).join("")) + D(pts.map(([x, y]) => [x, y, z]), { size: 0.55 });
    b.coil = (x, y, z0, z1, r, turns, width) => { // a standing spring, drawn as its far and near halves
      const n = turns * 20, far = [], near = []; let run = [], was = null;
      for (let i = 0; i <= n; i++) { const a = i / 20 * Math.PI * 2, p = [x + r * Math.cos(a), y + r * Math.sin(a), z0 + (z1 - z0) * i / n], f = Math.cos(a) + Math.sin(a) > 0; if (was !== null && f !== was) { run.push(p); (was ? near : far).push(line(run)); run = []; } run.push(p); was = f; }
      (was ? near : far).push(line(run));
      return `<g style="--anatomy-weight:${width}px">${L(far.join(""), { tone: "lo" })}${L(near.join(""), { tone: "hi" })}</g>`;
    };
    b.gauge = (x, y, R, z, marks = 10) => { // a meter lying face up; needle() draws its hand at a share of the scale
      const ray = (f, a, c) => { const t = -Math.PI / 4 + (f - 0.5) * Math.PI * 1.5; return k.lineOnTop([x + Math.sin(t) * a, y - Math.cos(t) * a], [x + Math.sin(t) * c, y - Math.cos(t) * c], z + 7, P); };
      const pts = (from, n) => Array.from({ length: n + 1 }, (_, i) => i / n).map((f) => ray(f, from, R - 2)).join("");
      return { body: S(k.cylinder(x, y, R, z, 7, P, 64, 0.7), { tone: "hi", crease: "lo" }) + L(k.knurl(x, y, R, z + 4, z + 7, 72, P, 0.3)) + L(k.sideArc(x, y, R, z + 4, P, 40), { tone: "faint" }) + L(k.ring(x, y, R - 2, z + 7, P, 64)) + L(pts(R - 4, marks * 2)) + L(pts(R - 6, marks), { tone: "mid" }),
        needle: (f) => `<g style="--anatomy-weight:1.5px">${L(ray(clamp(f, 0, 1), 0, R - 4), { tone: "lit", free: "end" })}</g>` + b.can(x, y, 1.7, z + 7, 0.8, "hi") };
    };
    b.meter = (x, y, w, d, left = false, h = 13) => { // bench instrument: case, vents, terminals, meter
      const g = b.gauge(x + w / 2 + (left === "both" ? 1 : left ? 6 : -6), y + d / 2, Math.min(w - (left === "both" ? 22 : 16), d) / 2 - 3, h);
      const vents = Array.from({ length: 5 }, (_, i) => line([[x + w - 32 + i * 5, y + d, 4], [x + w - 30 + i * 5, y + d, 4], [x + w - 30 + i * 5, y + d, 9], [x + w - 32 + i * 5, y + d, 9]], true)).join("");
      const px = left ? x + 6 : x + w - 6, posts = left === "both" ? [[x + w - 6, y + d * 0.5], [x + 6, y + d * 0.28]] : [[px, y + d * 0.28], [px, y + d * 0.72]];
      return { posts: posts.map(([a, c]) => [a, c, h + 5]), needle: g.needle, body: S(k.slabOf({ x, y, w, d, r: 4 }, 0, h, P, 6, 0.8), { tone: "mid", inner: L(k.sideSeam({ x, y, w, d, r: 4 }, 2.4, P, 6), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan({ x, y, w, d, r: 4 }, 2.2), h, P), { tone: "faint" }) + L(vents) + g.body + posts.map(([a, c]) => b.can(a, c, 2.6, h, 2) + b.can(a, c, 1.7, h + 2, 3)).join("") };
    };
    b.wire = (p, q, sag = 0, via = []) => { // a lead from one terminal to another: a smooth curve through its clips, ending on a dot at both
      const w = [p, ...via, q], n = via.length ? 18 : 24, pts = [];
      for (let i = 0; i < w.length - 1; i++) { const [a, u, v, c] = [w[Math.max(0, i - 1)], w[i], w[i + 1], w[Math.min(w.length - 1, i + 2)]]; for (let j = 0; j <= n; j++) { const t = j / n; pts.push([0, 1, 2].map((d) => { const m0 = (v[d] - a[d]) * 0.4, m1 = (c[d] - u[d]) * 0.4, y = (2 * t ** 3 - 3 * t * t + 1) * u[d] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * v[d] + (t ** 3 - t * t) * m1; return d === 2 ? Math.max(0.6, y - sag * 4 * t * (1 - t)) : y; })); } }
      return `<g style="--anatomy-weight:1.5px">${L(line(pts), { tone: "mid" })}</g>` + D([p, q], { size: 1.5, tone: "hi" });
    };
    b.ruler = (x, y, z0, z1, n, wide = 8) => { // an upright scale; its marks start on the edge of the near face
      const mark = (z, a) => k.segment([x, y + 3, z], [x + a, y + 3, z], P), zs = Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * i / n);
      return b.box(x - 3, y - 3, 0, wide + 6, 9, 4) + b.box(x, y, 4, wide, 3, z1 + 1, "mid", 0.4) + L(zs.map((z, i) => i % 5 ? mark(z, 2.6) : "").join("")) + L(zs.map((z, i) => i % 5 ? "" : mark(z, 4.6)).join(""), { tone: "mid" }) + L(k.segment([x + wide, y + 3, 4], [x + wide, y + 3, 5 + z1], P)) + b.screws([[x - 1, y + 4.6], [x + wide + 1, y + 4.6]], 4);
    };
    b.notch = (x, y, z, wide = 8, tone = "hi") => `<g style="--anatomy-weight:1.6px">${L(k.segment([x, y + 3, z], [x + wide, y + 3, z], P), { tone })}</g>`;
    b.base = (name, right = false) => {
      const f = k.corners(plan, 20).sort((p, q) => p[0] + p[1] - q[0] - q[1]), tag = { x: right ? plan.x + plan.w - 60 : plan.x + 18, y: plan.y + plan.d - 18, w: 42, d: 10, r: 1 };
      const holes = [], nx = Math.floor((plan.w - 44) / 20), ny = Math.floor((plan.d - 44) / 20); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const p = [plan.x + plan.w / 2 + (i - nx / 2) * 20, plan.y + plan.d / 2 + (j - ny / 2) * 20]; if (p[1] < tag.y - 3 || p[0] < tag.x - 3 || p[0] > tag.x + tag.w + 3) holes.push(p); }
      return `<path class="iso-halo" d="${k.haloOf(plan, -17, 12, P)}"/>` + f.map(([x, y]) => b.can(x, y, 7, -17, 1.6, "lo") + b.can(x, y, 5.4, -15.4, 3.4)).join("") + S(k.slabOf(plan, -12, 12, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(plan, -8, P), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(plan, 5), 0, P)) + b.screws(k.corners(plan, 10), 0) + L(holes.map(([x, y]) => k.ring(x, y, 1.1, 0, P, 10)).join(""), { tone: "faint" })
        + S(k.slabOf(tag, 0, 0.8, P, 4), { tone: "lo", crease: "none" }) + L(k.planOutline(k.insetPlan(tag, 1.2), 0.8, P), { tone: "faint" }) + k.faceTextSvg(k.topMatrix([tag.x + tag.w / 2, tag.y + 7], 0.8, P), name, { size: 4.6, tone: "mid", anchor: "middle" });
    };
    b.pin = (n, p) => { const [x, y] = at(p); return `<g class="pin" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="9.5"/><text y="4.6">${n}</text></g>`; };
    b.set = (html) => { svg.innerHTML = html.map((x) => typeof x === "string" ? x : `<g data-l="${x[0]}"></g>`).join(""); const el = Object.fromEntries([...svg.querySelectorAll("[data-l]")].map((e) => [e.dataset.l, e])); b.put = (n, s) => { if (el[n].was !== s) { el[n].was = s; el[n].innerHTML = s; } }; b.el = el; };
    b.follow = (draw) => { // move calmly from the old state to the new one
      const still = matchMedia("(prefers-reduced-motion: reduce)"); let now = null, to, frame = 0, last = 0;
      const tick = (t) => {
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60, f = 1 - Math.exp(-dt / 0.13); last = t; let busy = false;
        for (const key in to) if (typeof to[key] === "number") { const d = to[key] - now[key]; if (Math.abs(d) < 2e-3) now[key] = to[key]; else { now[key] += d * f; busy = true; } } else now[key] = to[key];
        draw(now); frame = busy ? requestAnimationFrame(tick) : 0;
      };
      return (next) => { to = next; if (!now || still.matches) { cancelAnimationFrame(frame); frame = 0; now = { ...next }; draw(now); } else if (!frame) { last = 0; frame = requestAnimationFrame(tick); } };
    };
    // heat as a tint: 0 is the plain grey of the figure, 1 is orange-hot
    b.warm = (t, inner, hue = "hot") => `<g class="tint" style="--t:${Math.round(clamp(t, 0, 1) * 100)}%;--hue:var(--${hue})">${inner}</g>`;
    return b;
  }

  // A post at each end and a beam across, along x. Things hang from it, so it comes in two parts.
  const gantry = (b, x0, x1, y, top) => {
    const post = (x) => b.box(x - 9, y - 9, 0, 18, 18, 4, "mid", 3) + b.screws(k.corners({ x: x - 9, y: y - 9, w: 18, d: 18 }, 3.2), 4) + b.can(x, y, 5, 4, 3) + b.can(x, y, 3.4, 7, top - 7, "mid", { crease: "none" }) + b.L(k.sideArc(x, y, 3.4, top * 0.45, b.P, 16), { tone: "faint" });
    return { far: post(x0), near: post(x1), beam: b.box(x0 - 7, y - 5, top, x1 - x0 + 14, 10, 6, "mid", 2) + b.screws([[x0, y], [x1, y]], top + 6) + b.L(k.planOutline({ x: x0 + 8, y: y - 2, w: x1 - x0 - 16, d: 4, r: 1.6 }, top + 6, b.P), { tone: "faint" }) };
  };

  // A round drum cut in half across the view, so the film, the gap and the floor plate all show.
  const drum = (b, cx, cy, { R, gap, sag, zf, out, tone = "hi" }) => {
    const { P } = b, arc = (r, from = 0, to = 1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 4 - Math.PI * (from + (to - from) * i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const floor = zf - gap, half = (r, z, h, t, st = {}) => b.S(k.extrude(arc(r).reverse(), z, h, P), { tone: t, ...st }), cres = (r0, r1, z, h, t) => b.S(k.extrude([...arc(r1).reverse(), ...arc(r0)], z, h, P, { convex: false }), { tone: t });
    const z = (q) => zf + 2 - sag * (gap - 3) * (1 - q * q), cutEdge = Array.from({ length: 49 }, (_, i) => { const q = i / 24 - 1; return [cx + R * q * Math.SQRT1_2, cy - R * q * Math.SQRT1_2, z(q)]; });
    const rim = arc(R).map(([x, y]) => [x, y, zf + 2]);
    const film = `<path class="film" d="${b.line([...cutEdge, ...rim], true)}"/>` + b.L([0.3, 0.55, 0.8].map((q) => b.line(arc(R * q).map(([x, y]) => [x, y, z(q)]))).join(""), { tone: "lo" }) + b.L(b.line(rim), { tone: "mid" }) + `<g style="--anatomy-weight:2.6px">${b.L(b.line(cutEdge), { tone: "lit" })}</g>`;
    const bolts = Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 4 - Math.PI * (i + 0.5) / 7, r = (R + out) / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    return half(out + 4, 0, 4, "mid") + half(out, 4, floor - 4, "mid", { crease: "lo" }) + b.L(b.line([[cx - out * Math.SQRT1_2, cy + out * Math.SQRT1_2, 8], [cx + out * Math.SQRT1_2, cy - out * Math.SQRT1_2, 8]]), { tone: "faint" }) + cres(R, out, floor, gap, "mid") + half(R * 0.94, floor, 2, "hi", { lit: true }) + cres(R, out, zf, 5, tone) + b.screws(bolts, zf + 5) + film;
  };

  const bubble = { mount(svg, t) {
    const b = bench(svg, { x: -125, y: -80, w: 250, d: 160, r: 8 }, [[-110, -66, 112], [78, -24, 108]]), { P, S, L } = b;
    const C = [-46, -4], TOP = 5, X = -108, Y = -64, w = 124, d = 124, high = 108, level = 98;
    const wall = (pts) => `<path class="water" d="${b.line(pts, true)}"/>`;
    const tank = b.box(X, Y, 0, w, d, 3, "mid", 2) + b.box(X, Y, 3, 4, d, high, "mid", 0.4) + b.box(X + 4, Y, 3, w - 4, 4, high, "mid", 0.4)
      + wall([[X + 4, Y + 4, 3], [X + 4, Y + d, 3], [X + 4, Y + d, level], [X + 4, Y + 4, level]]) + wall([[X + 4, Y + 4, 3], [X + w, Y + 4, 3], [X + w, Y + 4, level], [X + 4, Y + 4, level]]) + wall([[X + 4, Y + 4, 3], [X + w, Y + 4, 3], [X + w, Y + d, 3], [X + 4, Y + d, 3]])
      + L(b.line([[X + 4, Y + d, level], [X + 4, Y + 4, level], [X + w, Y + 4, level]]), { tone: "mid" }) + L([[X + 4, Y + 4], [X + 4, Y + d], [X + w, Y + 4]].map(([x, y]) => k.segment([x, y, 3], [x, y, 3 + high], P)).join(""))
      + L(Array.from({ length: 9 }, (_, i) => k.segment([X + w, Y + 4, 10 + i * 10], [X + w - (i % 4 ? 2.4 : 4.2), Y + 4, 10 + i * 10], P)).join("")) + b.can(...C, 43, 3, 2, "mid") + L(k.ring(...C, 40, TOP, P, 64), { tone: "faint" }) + b.screws([0, 1, 2, 3, 4, 5].map((i) => [C[0] + 40 * Math.cos(i * 1.047 + 0.3), C[1] + 40 * Math.sin(i * 1.047 + 0.3)]), TOP);
    const lip = b.box(X + w - 4, Y + 4, 3, 4, d - 4, 5, "mid", 0.4) + b.box(X + 4, Y + d - 4, 3, w - 8, 4, 5, "mid", 0.4);
    const names = ["water", "ethanol", "glycerine", "mercury"], bottle = (n, i, on) => { const x = 40 + i * 21, y = 52, st = { lit: on }; return b.can(x, y, 8, 5, 17, on ? "hi" : "lo", st) + L(k.sideArc(x, y, 8, 9, P) + k.sideArc(x, y, 8, 17, P), { tone: on ? "mid" : "faint" }) + b.can(x, y, 5.6, 22, 2.4, on ? "hi" : "lo", st) + b.can(x, y, 3, 24.4, 4, on ? "hi" : "lo", st) + b.can(x, y, 3.8, 28.4, 3.4, on ? "hi" : "lo", st); };
    const B = [78, -24], beamZ = 96, yz = G.frameOf([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const stand = b.box(B[0] - 16, B[1] - 16, 0, 32, 32, 5, "mid", 4) + b.screws(k.corners({ x: B[0] - 16, y: B[1] - 16, w: 32, d: 32 }, 4.5), 5) + b.can(...B, 6, 5, 4) + b.can(...B, 3, 9, beamZ - 14, "mid", { crease: "none" }) + b.can(...B, 4.4, beamZ - 5, 3);
    const pan = (y, z, kind) => { const hook = [B[0], y, z], low = z - 48, rim = [0.4, 2.5, 4.6].map((a) => [B[0] + 14 * Math.cos(a), y + 14 * Math.sin(a), low + 2.5]); return b.can(B[0], y, 14, low, 2.5, "hi") + L(k.ring(B[0], y, 11.5, low + 2.5, P, 40)) + (kind ? S(G.sphereOf([B[0], y, low + 9.5], 7, P), { tone: "hi" }) : b.can(B[0], y, 7.5, low + 2.5, 3, "hi") + b.can(B[0], y, 5.6, low + 5.5, 3, "hi")) + L(rim.map((p) => k.segment(hook, p, P)).join(""), { tone: "mid" }) + b.D([hook], { size: 1.6, tone: "hi" }); };
    const beam = (a) => { const c = Math.cos(a), s = Math.sin(a), q = (y, z) => [B[1] + y * c - z * s, beamZ + y * s + z * c]; return S(G.prismOf(yz, [q(-44, -1.6), q(44, -1.6), q(44, 1.6), q(0, 4.5), q(-44, 1.6)], B[0] - 2, B[0] + 2, P), { tone: "hi" }) + S(G.disc(2, 4, 3.6, G.frameAlong([B[0], B[1], beamZ], [1, 0, 0]), P), { tone: "hi" }); };
    b.set([b.base(t.fig.name), tank, ["patch"], ["ball"], lip, stand, ["scale"], b.box(28, 41, 0, 88, 22, 5, "mid", 2), ["shelf"], ["pins"]]);
    const move = b.follow((s) => {
      const rc = s.R * s.c / 2, h = Math.sqrt(s.R * s.R - rc * rc);
      b.put("patch", `<g style="--anatomy-weight:1.6px">${L(k.ring(...C, rc, TOP, P, 48), { tone: "hi" })}</g>`);
      const F = G.frameAlong([C[0], C[1], TOP + s.up], [0, 0, 1]), n = 22, a0 = Math.asin(-h / s.R), cap = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (Math.PI / 2 - a0) * i / n; return [h + s.R * Math.sin(a), i === n ? 0 : s.R * Math.cos(a), 1]; });
      b.put("ball", s.up > 2 ? S(G.sphereOf([C[0], C[1], TOP + s.up + s.R], s.R, P), { className: "subject" }) : S(G.lathe([[0, 0], [0, rc], ...cap.slice(1)], F, P, { smooth: true, rows: 3 }), { className: "subject", crease: "none" }));
      const dy = 44 * Math.cos(s.tilt), dz = 44 * Math.sin(s.tilt); b.put("scale", pan(B[1] - dy, beamZ - dz, 1) + beam(s.tilt) + pan(B[1] + dy, beamZ + dz, 0));
      b.put("shelf", names.map((n, i) => bottle(n, i, n === s.liquid)).join("") + b.screws([[30.5, 60], [113.5, 60]], 5));
      b.put("pins", b.pin(1, [C[0] - s.R * 0.8 - 9, C[1] + s.R * 0.8 + 9, TOP + s.up + s.R]) + b.pin(2, [C[0] + 31, C[1] + 31, TOP - 3]) + b.pin(3, [B[0], B[1] + dy, beamZ + dz - 62]) + b.pin(4, [B[0], B[1] - dy, beamZ - dz - 62]) + b.pin(5, [40 + names.indexOf(s.liquid) * 21 + 5, 57, 8]));
    });
    // the balance leans toward the larger force; its angle follows the logarithm of the ratio
    return (r, o) => move({ R: mix(r.a, -6.3, -2, 9, 36), c: r.c, up: o.leaves ? 16 : 0, tilt: clamp(-Math.log10(o.ratio) * 0.09, -0.34, 0.34), liquid: r.liquid });
  } };

  const heater = { mount(svg, t) {
    const b = bench(svg, { x: -125, y: -75, w: 250, d: 150, r: 8 }, [[-76, -56, 128]]), { P, S, L } = b, Z = 38, x0 = -84, x1 = 34, F = G.frameOf([0, 8, Z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const block = (x) => b.box(x - 11, -12, 0, 22, 40, 5, "mid", 2) + b.screws(k.corners({ x: x - 11, y: -12, w: 22, d: 40 }, 3.6), 5) + b.box(x - 8, -8, 5, 16, 32, 52, "mid", 2) + L(k.sideSeam({ x: x - 8, y: -8, w: 16, d: 32, r: 2 }, Z, P, 4), { tone: "lo" }) + b.screws([[x, -3], [x, 19]], 57) + b.can(x, 8, 3.4, 57, 3) + b.can(x, 8, 2.2, 60, 4);
    const T0 = 12, T1 = 118, zAt = (c) => T0 + (T1 - T0) * clamp((c - 20) / 780, 0, 1.02), RX = -76, RY = -56;
    const m = b.meter(56, 12, 60, 44, true), post = [m.posts[1], m.posts[0]];
    b.set([b.base(t.fig.name), b.ruler(RX, RY, T0, T1, 39, 12), ["column"], b.box(-60, -20, 0, 70, 6, 4, "lo", 1), block(x0), ["rod"], block(x1), m.body, ["hand"], b.wire([x1, 8, 64], post[1], 8), b.wire([x0, 8, 64], post[0], 0, [[x0, 40, 30], [x0 + 20, 46, 1], [20, 48, 1]]), ["lamp"], ["pins"]]);
    const move = b.follow((s) => {
      b.put("column", b.notch(RX, RY, zAt(350), 12) + `<g style="--t:${s.hot * 100}%"><path class="mercury" d="${b.line([[RX + 9.3, RY + 3, T0 - 5], [RX + 11.3, RY + 3, T0 - 5], [RX + 11.3, RY + 3, s.z], [RX + 9.3, RY + 3, s.z]], true)}"/></g>`);
      const n = Math.round(s.dots), marks = []; for (let i = 0; i < n; i++) { const a = [0.35, 0.95, 1.5][i % 3], p = G.pointOf(F, x0 + 13 + (x1 - x0 - 26) * (i + 0.5) / n, s.rad, a); marks.push(p); }
      b.put("rod", b.warm(s.hot, S(G.disc(x0 + 8, x1 - 8, s.rad, F, P), { lit: true, crease: "none", inner: L([x0 + 12, x1 - 12].map((x) => G.arcOf(F, x, s.rad, P)).join(""), { tone: "mid" }) }) + b.D(marks, { size: 1.1, tone: "hi" })));
      b.put("hand", m.needle(s.v)); b.put("lamp", b.warm(s.run ? 1 : 0, b.can(108, -28, 8, 0, 3) + b.can(108, -28, 6, 3, 5, "hi") + S(G.sphereOf([108, -28, 11], 5.4, P), { tone: "hi", lit: s.run })));
      b.put("pins", b.pin(1, [(x0 + x1) / 2 - 6, 8, Z - s.rad - 11]) + b.pin(2, [RX + 6, RY + 3, zAt(350) + 13]) + b.pin(3, [108, -28, 27]) + b.pin(4, [68, 56, 6]));
    });
    return (r, o) => { const c = o.runaway ? 820 : o.temp - 273.15; move({ z: zAt(c), hot: clamp((c - 20) / 640, 0, 1), rad: 4 + 7 * Math.sqrt(r.delta / 2), dots: mix(r.s0, 500, 5000, 5, 40), v: r.v / 6, run: o.runaway }); };
  } };

  const vbeam = { mount(svg, t) {
    const b = bench(svg, { x: -135, y: -80, w: 270, d: 160, r: 8 }, [[0, -60, 48]]), { P, S, L } = b, Y0 = -8, Z = 9, Hh = 12, SIDE = 4;
    const strip = (pts, half) => { const up = [], dn = []; pts.forEach(([x, y], i) => { const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], n = Math.hypot(bx - ax, by - ay); up.push([x - (by - ay) / n * half, y + (bx - ax) / n * half]); dn.push([x + (by - ay) / n * half, y - (bx - ax) / n * half]); }); return [...dn, ...up.reverse()]; };
    const anchor = (x, y, side) => b.box(x - 12, y - 14, 0, 24, 28, 7, "mid", 2) + b.box(x - (side < 0 ? 12 : 8), y - 11, 7, 20, 22, 18, "mid", 2) + b.screws(k.corners({ x: x - 12, y: y - 14, w: 24, d: 28 }, 2.6).filter((p) => p[1] > y), 7) + L(k.planOutline(k.insetPlan({ x: x - (side < 0 ? 12 : 8), y: y - 11, w: 20, d: 22, r: 2 }, 3), 25, P), { tone: "faint" }) + b.screws([[x + (side < 0 ? -2 : 2), y - 5], [x + (side < 0 ? -2 : 2), y + 5]], 25);
    const rail = (y) => b.box(-126, y - 6, 0, 252, 12, 2.4, "lo", 1) + L(k.planOutline({ x: -122, y: y - 1.5, w: 244, d: 3, r: 1.2 }, 2.4, P), { tone: "faint" });
    const m = b.meter(66, 24, 58, 42), tk = k.topTicks(Y0 + 13, 61, 3, 5, 12, 0.8, [2.4, 4.4], P, "y"), T = k.topTicks(-120, 124, 4, 5, -70, 0.6, [2, 3.6], P);
    b.set([b.base(t.fig.name), S(k.slabOf({ x: -124, y: -71, w: 250, d: 7, r: 1 }, 0, 0.6, P, 3), { tone: "lo", crease: "none" }) + L(T.minor) + L(T.major, { tone: "mid" }), rail(-48), ["freeA"], ["free"], rail(Y0), S(k.slabOf({ x: 11, y: Y0 + 10, w: 9, d: 60, r: 1 }, 0, 0.8, P, 3), { tone: "lo", crease: "none" }) + L(tk.minor) + L(tk.major, { tone: "mid" }), ["left"], ["beam"], ["right"], m.body, ["hand"], ["pins"]]);
    const move = b.follow((s) => {
      const a = -s.len / 2, e = s.len / 2, n = 44, wide = s.thick / 2;
      b.put("freeA", anchor(a - 12, -48, -1));
      b.put("free", b.warm(s.hot, S(k.extrude(k.ringOf({ x: a, y: -48 - wide, w: s.len + s.grow, d: s.thick, r: 0 }, 1), Z, Hh, P), { tone: "hi" })) + b.box(e + 14, -58, 0, 5, 20, 24, "lo", 1) + b.screws([[e + 16.5, -48]], 24));
      b.put("left", anchor(a - 12, Y0, -1)); b.put("right", anchor(e + 8, Y0, 1));
      const mid = Array.from({ length: n + 1 }, (_, i) => [a + s.len * i / n, Y0 + s.bow * (1 - Math.cos(2 * Math.PI * i / n)) / 2]), y = Y0 + s.bow + wide;
      b.put("beam", b.warm(s.hot, S(k.extrude(strip(mid, wide), Z, Hh, P, { convex: false }), { lit: true })) + b.box(-7, y, 1, 14, 10, 9, "hi", 1.2) + L(k.lineOnTop([0, y], [0, y + 10], 10, P), { tone: "mid" }) + b.box(7, y, 1, 12, 1.4, 1.6, "hi", 0.2) + b.screws([[-4, y + 5], [4, y + 5]], 10));
      b.put("hand", m.needle(s.t)); b.put("pins", b.pin(1, [-s.len * 0.23, Y0 + s.bow * 0.5 + 9, 2]) + b.pin(2, [16, y + 24, 1]) + b.pin(3, [a + s.len * 0.45, -48, Z + Hh + 10]) + b.pin(4, [a - 13, Y0 + 11, 15]) + b.pin(5, [78, 66, 6]));
    });
    return (r, o) => { const len = mix(r.l, 200, 2000, 80, 196), per = SIDE * len / (r.l * 1e-6); move({ len, bow: o.bow * per, grow: o.free * per, thick: mix(Math.log(r.h), 0, Math.log(20), 1.6, 9), hot: (r.t - 300) / 1200, t: (r.t - 300) / 1200 }); };
  } };

  const bimorph = { mount(svg, t) {
    const b = bench(svg, { x: -130, y: -72, w: 260, d: 144, r: 8 }, [[-104, 0, 142]]), { P, S, L } = b, X0 = -84, Z = 96, y0 = -20, y1 = 16;
    const tower = b.box(-122, -30, 0, 44, 58, 6, "mid", 3) + b.screws(k.corners({ x: -122, y: -30, w: 44, d: 58 }, 5), 6) + b.box(-116, -24, 6, 32, 44, Z - 6, "mid", 3) + L([28, 52, 76].map((z) => k.sideSeam({ x: -116, y: -24, w: 32, d: 44, r: 3 }, z, P, 4)).join(""), { tone: "faint" });
    const cap = (z) => b.box(-115, y0, Z, 31, y1 - y0, z - Z, "hi", 0.6) + b.box(-116, -24, z, 32, 44, 9, "mid", 3) + b.screws([[-108, -16], [-92, -16], [-108, 12], [-92, 12]], z + 9) + b.knob(-100, -2, 6, z + 9, 5, 0.3);
    const cold = b.box(-66, -28, 0, 150, 52, 4, "mid", 2) + Array.from({ length: 12 }, (_, i) => b.box(-60 + i * 12, -24, 4, 4, 44, 8, "lo", 0.6)).join("");
    const m = b.meter(66, 26, 58, 42);
    const sheet = (s, z0, z1, hue) => { // one half of the beam, curled into an arc
      const n = 30, p = (u, z) => { const a = s.bend * u, c = s.bend < 1e-4 ? [s.len * u, 0] : [s.len / s.bend * Math.sin(a), -s.len / s.bend * (1 - Math.cos(a))]; return [X0 + c[0] + z * Math.sin(a), Z + c[1] + z * Math.cos(a)]; };
      const edge = (z) => Array.from({ length: n + 1 }, (_, i) => p(i / n, z)), up = edge(z1), dn = edge(z0), top = b.line([...up.map(([x, z]) => [x, y0, z]), ...[...up].reverse().map(([x, z]) => [x, y1, z])], true), side = b.line([...up.map(([x, z]) => [x, y1, z]), ...[...dn].reverse().map(([x, z]) => [x, y1, z])], true);
      const [ux, uz] = up[n], [dx, dz] = dn[n], end = b.line([[ux, y0, uz], [ux, y1, uz], [dx, y1, dz], [dx, y0, dz]], true);
      const paths = { fill: top + side + end, shades: ["", end, side, ""], top: hue === "hot" ? top : "", outline: hue === "hot" ? top + side + end : side + end, crease: "" };
      return { html: b.warm(Math.sqrt(s.dt), S(paths, { lit: true, crease: "none" }), hue), tip: [ux, uz], low: [dx, dz] };
    };
    b.set([b.base(t.fig.name), ["scale"], cold, tower, ["cap"], ["beam"], m.body, ["hand"], ["pins"]]);
    let first = null;
    const move = b.follow((s) => {
      const half = s.thick / 2, low = sheet(s, 0, half, "cold"), up = sheet(s, half, s.thick, "hot"), [tx, tz] = up.tip; first ??= tz;
      b.put("scale", b.ruler(tx - 3, -48, 10, 112, 34, 9) + b.notch(tx - 3, -48, first, 9, "mid") + `<g style="--anatomy-weight:1.8px">${L(k.segment([tx - 3, -45, tz], [tx + 6, -45, tz], P), { tone: "lit" })}</g>`);
      b.put("cap", cap(Z + s.thick)); b.put("beam", low.html + up.html + `<g style="--anatomy-weight:1.4px">${L(k.segment([tx, y0, tz], [tx, -45, tz], P), { tone: "lit" })}</g>`);
      b.put("hand", m.needle(s.dt)); b.put("pins", b.pin(1, [X0 + s.len * 0.3, 0, Z + s.thick]) + b.pin(2, [tx + 2, -45, 116]) + b.pin(3, [-20, 24, 3]) + b.pin(4, [-100, 20, 60]) + b.pin(5, [78, 68, 6]));
    });
    return (r, o) => move({ len: mix(r.l, 200, 2000, 66, 172), bend: 0.8 * (1 - Math.exp(-Math.sqrt(o.slope) / 0.25)), thick: mix(Math.log(r.h), Math.log(0.5), Math.log(10), 4, 14), dt: r.dt / 20 });
  } };

  const sensor = { mount(svg, t) {
    const b = bench(svg, { x: -115, y: -95, w: 230, d: 180, r: 8 }, [[-30, -30, 118]]), { P, S, L } = b, C = [-14, -14], ZF = 62, OUT = 84;
    const m = b.meter(-10, 38, 60, 42, true), g = b.meter(60, -34, 46, 40);
    // fixed scatter for the outside gas, over the film and inside the clamp ring
    const gas = Array.from({ length: 260 }, (_, i) => [((i * 0.8191725) % 1) * 2 - 1, ((i * 0.6710436) % 1) * 2 - 1, (i * 0.5497005) % 1]).filter(([x, y]) => x * x + y * y < 1 && x + y < 0);
    b.set([b.base(t.fig.name), ["drum"], ["gas"], g.body, m.body, ["hands"], ["leads"], ["pins"]]);
    const move = b.follow((s) => {
      b.put("drum", drum(b, ...C, { R: s.R, gap: s.gap, sag: s.sag, zf: ZF, out: OUT }) + b.knob(C[0] - 54, C[1] - 54, 5, ZF + 5, 5, s.film));
      b.put("gas", b.D(gas.slice(0, Math.round(s.p * gas.length)).map(([x, y, z]) => [C[0] + x * s.R * 0.9, C[1] + y * s.R * 0.9, ZF + 12 + z * 34]), { size: 1.5, tone: "hi" }));
      b.put("hands", m.needle(s.c) + g.needle(s.p));
      const side = (q, z) => [C[0] + q * Math.SQRT1_2, C[1] - q * Math.SQRT1_2, z];
      b.put("leads", b.wire(side(-s.R - (OUT - s.R) / 2, ZF + 1), m.posts[1], 0, [[C[0] - 50, C[1] + 78, 24], [C[0] - 30, C[1] + 86, 2]]) + b.wire(side(-s.R * 0.15, ZF - s.gap - 3), m.posts[0], 6));
      b.put("pins", b.pin(1, side(-s.R * 0.4, ZF + 15 - s.sag * s.gap * 0.8)) + b.pin(2, side(s.R * 0.45, ZF - s.gap - 8)) + b.pin(3, side(OUT - (OUT - s.R) / 2, ZF - 10)) + b.pin(4, [2, 80, 6]) + b.pin(5, [70, 6, 6]));
    });
    return (r, o) => move({ R: mix(r.r, 50, 150, 34, 70), gap: mix(r.gap, 1, 4, 13, 44), sag: o.sag, film: (r.film - 50) / 250, p: r.p / 300, c: o.touching ? 1 : clamp((o.c * 1e15) / 1200, 0, 1) });
  } };

  const pullin = { mount(svg, t) {
    const b = bench(svg, { x: -120, y: -72, w: 240, d: 172, r: 8 }, [[-86, -10, 138], [86, -10, 138]]), { P, S, L } = b, C = [0, -10], TOP = 128, LOW = 22, f = gantry(b, -86, 86, C[1], TOP), m = b.meter(-52, 48, 62, 42);
    const foot = b.can(...C, 24, 0, 5) + b.can(...C, 14, 5, LOW - 11, "mid");
    b.set([b.base(t.fig.name), ["rule"], f.far, foot, ["low"], ["leadlow"], ["up"], f.near, f.beam, m.body, ["hand"], ["leads"], ["pins"]]);
    let first = null;
    const move = b.follow((s) => {
      const z = LOW + s.gap * (1 - s.x), RX = 50, RY = -64, hang = z + 5; first ??= s.x;
      const at3 = (x) => LOW + s.gap * (1 - x);
      b.put("rule", b.ruler(RX, RY, LOW, LOW + s.gap, 15, 10) + b.notch(RX, RY, at3(1 / 3), 10) + b.notch(RX, RY, at3(first), 10, "lo") + `<g style="--anatomy-weight:2px">${L(k.segment([RX, RY + 3, z], [RX + 10, RY + 3, z], P), { tone: "lit" })}</g>`);
      b.put("low", b.can(...C, s.r, LOW - 6, 6, "hi") + L(k.sideArc(...C, s.r, LOW - 3, P, 48), { tone: "faint" }) + L(k.ring(...C, s.r - 3, LOW, P, 64), { tone: "faint" }));
      const xs = [-0.62, 0.62].map((q) => q * s.r);
      b.put("up", b.can(...C, s.r, z, 5, "hi", { lit: true }) + L(k.ring(...C, s.r - 3, hang, P, 64), { tone: "lo" }) + b.screws([0.8, 2.3, 3.9, 5.5].map((a) => [C[0] + (s.r - 6) * Math.cos(a), C[1] + (s.r - 6) * Math.sin(a)]), hang) + xs.map((x) => b.can(x, C[1], 6, hang, 2.4) + b.coil(x, C[1], hang + 2.4, TOP - 2.4, 5, 8, s.wire) + b.can(x, C[1], 6, TOP - 2.4, 2.4)).join(""));
      b.put("hand", m.needle(s.v)); b.put("leads", b.wire([86, C[1] + 5, TOP + 3], m.posts[1], 0, [[90, C[1] + 22, 50], [84, C[1] + 40, 2], [40, C[1] + 80, 2]]) + b.wire([C[0] + s.r * 0.5, C[1] + s.r * 0.866, LOW - 3], m.posts[0], 3));
      b.put("pins", b.pin(1, [C[0], C[1], hang]) + b.pin(2, [C[0] + s.r * 0.72, C[1] + s.r * 0.72, LOW - 4]) + b.pin(3, [xs[0], C[1] + 2, (hang + TOP) / 2]) + b.pin(4, [RX + 5, RY + 3, LOW + s.gap + 13]) + b.pin(5, [-40, 90, 6]));
    });
    return (r, o) => move({ v: r.v / 40, gap: mix(r.g, 1, 4, 20, 54), x: o.x, r: mix(r.r, 50, 200, 30, 56), wire: mix(Math.log(r.k), 0, Math.log(50), 0.8, 3) });
  } };

  const series = { mount(svg, t) {
    const b = bench(svg, { x: -140, y: -72, w: 280, d: 168, r: 8 }, [[-122, -8, 126], [2, -8, 126], [82, -30, 134]]), { P, S, L } = b, C = [-60, -8], K = [82, -30], TOP = 118, LOW = 22, GAP = 42, R = 38, f = gantry(b, -122, 2, C[1], TOP), m = b.meter(-20, 44, 66, 42, "both");
    const jack = b.box(K[0] - 24, K[1] - 24, 0, 48, 48, 5, "mid", 3) + b.screws(k.corners({ x: K[0] - 24, y: K[1] - 24, w: 48, d: 48 }, 4), 5) + b.can(...K, 9, 5, 4) + b.can(...K, 6, 9, LOW - 15);
    b.set([b.base(t.fig.name), ["rule"], ["device"], jack, ["cap"], m.body, ["hand"], ["leads"], ["pins"]]);
    const move = b.follow((s) => {
      const z = LOW + GAP * (1 - s.pos), hang = z + 5, RX = -18, RY = -58, mark = (x) => LOW + GAP * (1 - x);
      b.put("rule", b.ruler(RX, RY, LOW, LOW + GAP, 15, 10) + b.notch(RX, RY, mark(s.limit), 10) + `<g style="--anatomy-weight:2px">${L(k.segment([RX, RY + 3, z], [RX + 10, RY + 3, z], P), { tone: "lit" })}</g>`);
      b.put("device", s.drum ? drum(b, C[0] + 4, C[1] + 6, { R: 44, gap: 38, sag: s.pos, zf: 58, out: 60 })
        : f.far + b.can(...C, 20, 0, 5) + b.can(...C, 12, 5, LOW - 11) + b.can(...C, R, LOW - 6, 6, "hi") + L(k.ring(...C, R - 3, LOW, P, 64), { tone: "faint" }) + b.can(...C, R, z, 5, "hi", { lit: true }) + L(k.ring(...C, R - 3, hang, P, 64)) + [-24, 24].map((x) => b.can(C[0] + x, C[1], 6, hang, 2.4) + b.coil(C[0] + x, C[1], hang + 2.4, TOP - 2.4, 5, 7, 1.3) + b.can(C[0] + x, C[1], 6, TOP - 2.4, 2.4)).join("") + f.near + f.beam);
      const g = Math.max(0, s.q * 30), r2 = 24;
      b.put("cap", b.can(...K, r2, LOW - 6, 6, "hi") + (g > 1 ? b.can(...K, 3, LOW, g, "lo", { crease: "none" }) : "") + b.can(...K, r2, LOW + g, 6, "hi") + L(k.ring(...K, r2 - 3, LOW + g + 6, P, 48), { tone: "faint" }) + b.knob(...K, 6, LOW + g + 6, 6, s.q / 3));
      const from = s.drum ? [C[0] + 4 + 36.8, C[1] + 6 - 36.8, 59] : [2, C[1] + 5, TOP + 3];
      b.put("hand", m.needle(s.x)); b.put("leads", b.wire(from, [K[0] - r2 * 0.7, K[1] + r2 * 0.7, LOW + g + 3], 12) + b.wire([K[0], K[1] + r2, LOW - 3], m.posts[0], 4) + b.wire(s.drum ? [C[0] + 4, C[1] + 6, 12] : [C[0] + R * 0.6, C[1] + R * 0.8, LOW - 3], m.posts[1], 3));
      b.put("pins", b.pin(1, s.drum ? [C[0] + 4, C[1] + 6, 66 - 30 * s.pos] : [C[0], C[1], hang]) + b.pin(2, [K[0] + r2 * 0.7, K[1] + r2 * 0.7, LOW + g + 2]) + b.pin(3, [RX + 5, RY + 3, LOW + GAP + 13]) + b.pin(4, [-8, 86, 6]));
    });
    return (r, o) => move({ x: r.x / 8, q: r.q, pos: o.pos, limit: o.limit, drum: r.kind === "drum" });
  } };

  const magnet = { mount(svg, t) {
    const b = bench(svg, { x: -130, y: -72, w: 260, d: 160, r: 8 }, [[-90, -10, 148]]), { P, S, L } = b, Y = -10, TOP = 138, LOW = 22, f = gantry(b, -96, 96, Y, TOP), m = b.meter(-20, 38, 66, 40, "both"), HALF = 66;
    const clampAt = (x) => b.box(x - 6, Y - 9, 0, 12, 18, 5, "mid", 2) + b.box(x - 4, Y - 6, 5, 8, 12, LOW - 11, "mid", 1.4);
    const bar = (z, sheets, dir, lit) => {
      const top = sheets ? z + 4 : z + 8, F = G.frameOf([0, Y, z + 4], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
      const body = sheets ? b.box(-HALF, Y - 30, z, 2 * HALF, 60, 4, "hi", 2, { lit }) : S(G.disc(-HALF, HALF, 4, F, P), { lit, tone: "hi", crease: "none", inner: L([-HALF + 5, HALF - 5].map((x) => G.arcOf(F, x, 4, P)).join(""), { tone: "mid" }) });
      // arrowheads lying on the conductor show which way its current runs
      const heads = !dir ? "" : (sheets ? [-18, 0, 18] : [0]).flatMap((dy) => [-42, -14, 14, 42].map((x) => { const y = Y + dy + (sheets ? 0 : 1.6), zz = sheets ? top : top - 0.3, n = sheets ? 3.6 : 2.2; return b.line([[x - n * dir, y - n, zz], [x + n * dir, y, zz], [x - n * dir, y + n, zz]]); })).join("");
      return body + `<g style="--anatomy-weight:1.7px">${L(heads, { tone: "hi", free: true })}</g>`;
    };
    b.set([b.base(t.fig.name), ["rule"], f.far, clampAt(-48), clampAt(48), ["low"], ["up"], f.near, f.beam, m.body, ["hand"], ["leads"], ["pins"]]);
    const move = b.follow((s) => {
      const h = s.sheets ? 4 : 8, base = LOW + (s.sheets ? 0 : -2), z = base + h + s.d * s.y, hang = z + h, RX = -78, RY = -56, at3 = (y) => base + h + s.d * y;
      b.put("rule", b.ruler(RX, RY, base + h, base + h + 82, 25, 10) + b.notch(RX, RY, at3(1), 10, "mid") + (s.sheets ? "" : b.notch(RX, RY, at3(0.5), 10)) + `<g style="--anatomy-weight:2px">${L(k.segment([RX, RY + 3, z], [RX + 10, RY + 3, z], P), { tone: "lit" })}</g>`);
      b.put("low", clampFix(s.sheets) + bar(base, s.sheets, s.i ? 1 : 0, false));
      b.put("up", bar(z, s.sheets, Math.sign(s.i), true) + [-50, 50].map((x) => b.can(x, Y, 5.4, hang - (s.sheets ? 0 : 1.5), 3) + b.coil(x, Y, hang + (s.sheets ? 3 : 1.5), TOP - 2.4, 4.6, 7, s.wire) + b.can(x, Y, 5.4, TOP - 2.4, 2.4)).join(""));
      b.put("hand", m.needle(s.a)); b.put("leads", b.wire([HALF, Y + (s.sheets ? 30 : 0), base + h / 2], m.posts[0], 0, [[78, Y + 16, 6], [62, 36, 1]]) + b.wire([-HALF, Y + (s.sheets ? 30 : 0), base + h / 2], [-104, 40, 6], 4) + b.can(-104, 40, 4, 0, 6) + b.wire([-104, 40, 6], m.posts[1], 0, [[-76, 50, 1], [-40, 50, 1]]));
      b.put("pins", b.pin(1, [14, Y, hang + 11]) + b.pin(2, [HALF - 12, Y + (s.sheets ? 30 : 4), base + h / 2 - 1]) + b.pin(3, [50, Y, (hang + TOP) / 2 + 2]) + b.pin(4, [RX + 5, RY + 3, 98]) + b.pin(5, [-8, 78, 6]));
    });
    const clampFix = (sheets) => sheets ? [-48, 48].map((x) => b.box(x - 5, Y - 26, LOW - 6, 10, 52, 6, "mid", 1.4)).join("") : "";
    return (r, o) => move({ i: r.i, a: Math.abs(r.i) / (r.kind === "sheets" ? 2600 : 320), sheets: r.kind === "sheets", d: mix(r.d, 5, 20, 15, 30), y: Math.min(o.y, 2.6), wire: mix(Math.log(r.k), Math.log(0.02), Math.log(0.2), 0.8, 2.6) });
  } };

  const film = { mount(svg, t) {
    const b = bench(svg, { x: -135, y: -80, w: 270, d: 160, r: 8 }, [[-64, -60, 78]]), { P, S, L } = b, C = [-52, 0], A = 62;
    const stage = b.box(C[0] - 70, C[1] - 70, 0, 140, 140, 5, "mid", 4) + L(k.planOutline(k.insetPlan({ x: C[0] - 70, y: C[1] - 70, w: 140, d: 140, r: 4 }, 3), 5, P), { tone: "faint" });
    const REC = { x: 34, y: -46, w: 92, d: 88, r: 4 }, Zr = 16, px = REC.x + 8, py = REC.y + 40, pw = 76;
    const roll = (x) => S(G.disc(-34, 34, 5, G.frameOf([x, REC.y + 41, Zr + 2], [0, 1, 0], [0, 0, 1], [1, 0, 0]), P), { tone: "mid" });
    const rec = S(k.slabOf(REC, 0, Zr, P, 6, 0.8), { tone: "mid", inner: L(k.sideSeam(REC, 4, P, 6), { tone: "faint" }) }) + b.box(px, REC.y + 6, Zr, pw, 68, 0.8, "hi", 0.4) + L([14, 27, 40, 53, 66].map((y) => k.lineOnTop([px, REC.y + y], [px + pw, REC.y + y], Zr + 0.8, P)).join("") + Array.from({ length: 9 }, (_, i) => k.lineOnTop([px + (i + 1) * pw / 10, REC.y + 6], [px + (i + 1) * pw / 10, REC.y + 74], Zr + 0.8, P)).join(""), { tone: "faint" }) + b.screws([[REC.x + 6, REC.y + 82], [REC.x + 86, REC.y + 82]], Zr) + b.knob(REC.x + 46, REC.y + 81, 3.6, Zr, 3, 0.6);
    const ringDown = (Q, tone, w) => { // ten natural swings after a small push, damped by the given quality factor
      const n = 400, z = 1 / (2 * Q), pts = Array.from({ length: n + 1 }, (_, i) => { const x = i / n * 20 * Math.PI; let y; if (z < 1) { const c = Math.sqrt(1 - z * z); y = Math.exp(-z * x) * (Math.cos(c * x) + z / c * Math.sin(c * x)); } else { const c = Math.sqrt(Math.max(1e-9, z * z - 1)), s1 = -1 / (z + c), s2 = -(z + c); y = (s2 * Math.exp(s1 * x) - s1 * Math.exp(s2 * x)) / (s2 - s1); } return [px + pw * i / n, py - 26 * y, Zr + 1]; }); return `<g style="--anatomy-weight:${w}px">${L(b.line(pts), { tone })}</g>`; };
    b.set([b.base(t.fig.name, true), stage, ["farposts"], ["air"], ["plate"], ["nearposts"], rec, ["trace"], ["pins"]]);
    const post = (x, y, z, held = "") => b.box(x - 7, y - 7, 5, 14, 14, z - 5, "mid", 2) + held + b.box(x - 7, y - 7, z + 4, 14, 14, 3, "mid", 2) + b.screws([[x, y]], z + 7);
    const move = b.follow((s) => {
      const z = 5 + s.gap, h = s.half, arm = (sx, sy) => { const x = C[0] + sx * A, y = C[1] + sy * A, w = s.arm, e = C[0] + sx * (h - 4); return b.box(Math.min(x, e), y - w / 2, z, Math.abs(x - e), w, 4, "hi", 0.4) + b.box(e - w / 2, sy > 0 ? C[1] + h : y - 0, z, w, Math.abs(A - h), 4, "hi", 0.4); };
      b.put("farposts", post(C[0] - A, C[1] - A, z, arm(-1, -1)) + post(C[0] + A, C[1] - A, z, arm(1, -1)) + post(C[0] - A, C[1] + A, z, arm(-1, 1)));
      // gas marks on the floor, leaving through all four edges; they fade when the air has no time to escape
      const out = []; for (let i = -2; i <= 2; i++) { const q = i * h / 3; out.push(b.line([[C[0] + h - 6, C[1] + q, 5.4], [C[0] + h + 12, C[1] + q, 5.4]]), b.line([[C[0] + q, C[1] + h - 6, 5.4], [C[0] + q, C[1] + h + 12, 5.4]])); }
      const dots = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) dots.push([C[0] + (i - 4) * h / 4.3, C[1] + (j - 4) * h / 4.3, 5 + s.gap * (((i * 7 + j * 5) % 9) + 0.5) / 9.5]);
      b.put("air", `<g opacity="${s.flow.toFixed(2)}" style="--anatomy-weight:1.5px">${L(out.join(""), { tone: "blue", flow: true, free: true })}</g><g class="air">${b.D(dots, { size: 1.2, tone: "hi" })}</g>`);
      const pl = { x: C[0] - h, y: C[1] - h, w: 2 * h, d: 2 * h, r: 1.5 };
      b.put("plate", S(k.slabOf(pl, z, 4, P, 4, 0.6), { lit: true }) + L(k.planOutline(k.insetPlan(pl, 3), z + 4, P), { tone: "lo" }) + b.screws(k.corners(pl, 6), z + 4));
      b.put("nearposts", post(C[0] + A, C[1] + A, z, arm(1, 1)));
      b.put("trace", ringDown(s.simple, "mid", 2.8) + ringDown(s.full, "lit", 1.1) + b.box(px + pw - 2, REC.y + 2, Zr + 1, 4, 76, 4, "mid", 1));
      b.put("pins", b.pin(1, [C[0], C[1], z + 4]) + b.pin(2, [C[0] + h + 5, C[1] + 6, 6]) + b.pin(3, [C[0] + A, C[1] + A, z + 7]) + b.pin(4, [REC.x + 20, REC.y + 88, 8]));
    });
    return (r, o) => move({ gap: mix(r.gap, -1, 1, 6, 36), half: mix(r.side, 0.7, 2, 24, 48), arm: mix(r.k, -1.3, 3.7, 1.6, 7), flow: clamp(0.5 + Math.log10(o.escape) / 2, 0.06, 1), simple: o.qSimple, full: o.qFull });
  } };

  return { bubble, heater, vbeam, bimorph, sensor, pullin, series, magnet, film };
})();
