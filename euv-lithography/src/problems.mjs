// Controls (min, max, step, start), result order, plots and limits. Words live in text.mjs.
import * as M from './model.mjs';
const sl = (min, max, step, start, dp = 0) => ({ min, max, step, start, dp });
const sw = (opts, start) => ({ opts, start });
export const ORDER = ['source', 'mirror', 'train', 'cones', 'shadow', 'image', 'resist', 'noise', 'scanner'];
export const PROBLEMS = {
  source: { run: M.source, controls: { laser: sl(5, 40, 1, 12), ce: sl(0.5, 6, 0.1, 2.5, 1), overhead: sl(0, 50, 1, 30), share: sl(10, 35, 0.1, 23.8, 1), rate: sl(40, 100, 5, 50) },
    dp: { plasma: 0, usable: 0, atIF: 0, notEUV: 1, pulse: 2, gap: 2 }, plot: ['laser', 'atIF'] },
  mirror: { run: M.mirror, controls: { wave: sl(12.5, 14.5, 0.01, 13.5, 2), aoi: sl(0, 25, 0.5, 0, 1), pairs: sl(5, 60, 1, 50), period: sl(6.5, 7.4, 0.01, 6.91, 2), rough: sl(0, 1, 0.05, 0, 2) },
    dp: { real: 1, ideal: 1, lost: 1, peakAt: 2, depth: 0 }, plot: ['wave', 'real', 100],
    y: s => M.reflect(s.wave, s.aoi, s.pairs, s.period, M.GAMMA) * (1 - M.scatter(s.rough, s.wave)) * 100 },
  train: { run: M.train, controls: { power: sl(50, 500, 10, 250), count: sl(2, 14, 1, 11), refl: sl(50, 75, 1, 60), pellicle: sw([false, true], false) },
    dp: { total: 2, wafer: 2, lost: 0, first: 0, seconds: 1 }, plot: ['refl', 'wafer'], extra: { optics: ['%', 2] } },
  cones: { run: M.cones, controls: { na: sl(0.2, 0.6, 0.01, 0.33, 2), chief: sl(4, 10, 0.005, 6, 2), magy: sl(4, 8, 0.5, 4, 1), magx: sw([4, 8], 4) },
    dp: { half: 2, gap: 2, high: 1, maxNA: 2, fieldY: 1, fieldX: 1, fields: 1 }, plot: ['na', 'gap'], extra: { naMask: ['', 4] },
    limits: r => [r.touch && 'touch', r.high > 11 && 'steep'] },
  shadow: { run: M.shadow, controls: { height: sl(20, 200, 5, 100), angle: sl(0, 15, 0.5, 6, 1), cd: sl(8, 60, 1, 30), mag: sw([4, 8], 4) },
    dp: { atMask: 1, bias: 1, line: 1, space: 1, share: 0 }, plot: ['height', 'line'], limits: r => [r.closed && 'closed'] },
  image: { run: M.image, controls: { na: sl(0.2, 0.7, 0.01, 0.33, 2), k1: sl(0.2, 0.8, 0.01, 0.32, 2), wobble: sl(10, 200, 5, 110), wave: sw([13.5, 193], 13.5) },
    dp: { cd: 1, pitch: 1, dof: 0, spare: 0 }, plot: ['na', 'dof'], limits: r => [!r.formed && 'formed', !r.fits && 'focus'] },
  resist: { run: M.resist, controls: { alpha: sl(1, 40, 1, 20), thick: sl(10, 100, 1, 20), dose: sl(10, 100, 1, 60) },
    dp: { absorbed: 1, bottom: 1, inc: 1, used: 1 }, plot: ['thick', 'absorbed', 100], extra: { at: ['', 2] } },
  noise: { run: M.noise, controls: { dia: sl(8, 40, 1, 10), dose: sl(10, 100, 1, 20), absorb: sl(5, 60, 1, 30), nils: sl(1, 4, 0.1, 2, 1), wave: sw([13.5, 193], 13.5) },
    dp: { energy: 1, arrive: 0, edge: 0, sigma: 1, size: 1 }, plot: ['dose', 'size'], extra: { taken: ['', 0] },
    limits: (r, s) => [r.edge < 50 && 'few', s.wave === 193 && 'arf'] },
  scanner: { run: M.scanner, controls: { power: sl(50, 600, 5, 250), dose: sl(10, 100, 1, 20), over: sl(5, 30, 0.1, 11.7, 1), tool: sw(['full', 'half'], 'full'), pellicle: sw([false, true], false) },
    dp: { wph: 0, speed: 0, scan: 1, total: 1, scanShare: 0, atWafer: 2 }, plot: ['power', 'wph'], extra: { want: ['mm/s', 0] }, limits: r => [r.capped && 'capped'] },
};
export const start = id => Object.fromEntries(Object.entries(PROBLEMS[id].controls).map(([k, c]) => [k, c.start]));
export const run = (id, s) => PROBLEMS[id].run(s);
