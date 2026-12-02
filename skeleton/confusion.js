// "Can you tell them apart?" — a blind identification test for any kit.
// Each signal plays `reps` times in a shuffled order; the listener picks a meaning. The confusion matrix shows
// which pairs people actually mix up, so the distance limit can be checked against real hands, not just maths.
import { distance } from './signal.js';

// Small seeded generator so a test plan can be replayed exactly.
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A balanced plan: every signal exactly `reps` times, shuffled, and never the same signal twice in a row when avoidable.
export function plan(kit, reps = 3, seed = 1) {
  const r = mulberry(seed), left = kit.map(() => reps), order = [];
  let total = reps * kit.length, prev = -1;
  while (total > 0) {
    const ok = left.map((c, i) => (c > 0 && i !== prev ? i : -1)).filter(i => i >= 0);
    let pick;
    if (!ok.length) pick = prev; // only one signal left — a repeat cannot be avoided
    else {
      // If one signal holds more than half of what is left, it must go now or a repeat becomes forced later.
      const big = ok.find(i => left[i] * 2 > total);
      if (big !== undefined) pick = big;
      else { let x = r() * ok.reduce((s, i) => s + left[i], 0); pick = ok.find(i => (x -= left[i]) < 0); if (pick === undefined) pick = ok[ok.length - 1]; }
    }
    order.push(pick); left[pick]--; total--; prev = pick;
  }
  return order;
}

// answers: [{played, picked}] as indexes into kit. Rows = what was played, columns = what was picked.
export function matrix(kit, answers) {
  const m = kit.map(() => kit.map(() => 0));
  answers.forEach(a => { if (m[a.played] && a.picked in m[a.played]) m[a.played][a.picked]++; });
  return m;
}

// Wilson 95% interval, so a small test never claims more than it showed.
export function wilson(k, n, z = 1.96) {
  if (!n) return [0, 1];
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - h) / d), Math.min(1, (c + h) / d)];
}

export function summary(kit, answers) {
  const m = matrix(kit, answers), n = answers.length, k = m.reduce((s, row, i) => s + row[i], 0);
  const mixed = [];
  kit.forEach((a, i) => kit.forEach((b, j) => { if (i < j && m[i][j] + m[j][i] > 0) mixed.push({ a: a.id, b: b.id, times: m[i][j] + m[j][i], distance: distance(a, b) }); }));
  mixed.sort((x, y) => y.times - x.times || x.distance - y.distance);
  return { n, correct: k, accuracy: n ? k / n : 0, interval: wilson(k, n), chance: 1 / kit.length, mixed, matrix: m };
}
