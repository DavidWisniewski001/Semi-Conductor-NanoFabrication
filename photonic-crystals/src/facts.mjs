// Numbers from this page's calculations that the text quotes.
import { D } from "./data.mjs";
export function facts(M) {
  const best = (kind, a, b) => { let top = [0, 0]; for (let h = a; h <= b; h += 0.01) { const g = M.slab({ kind, h }).gap; if (g > top[1]) top = [h, g]; } return `${top[1].toFixed(0)}% at ${top[0].toFixed(1)}a`; };
  const x = (r) => M.guide({ r, k: 0.5 }).modes.map((m) => m.f.toFixed(3)).join(" and "), i = D.cavity.Q.indexOf(Math.max(...D.cavity.Q)), g = (c) => D.stack.table.find((t) => t.eps === c).gap.toFixed(1) + "%";
  return { rodBest: best("rods", 1, 3), holeBest: best("holes", 0.3, 1.2), g14: x(0.14), g25: x(0.25), qPeak: `Q = ${(Math.round(D.cavity.Q[i] / 100) * 100).toLocaleString("en").replace(",", " ")} at ${D.cavity.f[i].toFixed(3)}`, runs: "100", pw: "230", s12: M.stack({ r: 0.293, h: 0.93, eps: 12 }).gap.toFixed(1) + "%", s6: g(6) };
}
