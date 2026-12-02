// Propose a new pattern for a kit: try many candidates, keep the valid one farthest from every existing signal.
// Deterministic for a given seed. Returns {pattern, minDistance, nearest} or null if nothing clears the kit limit.
import { LIMITS, validate, distance } from './signal.js';
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const SHORT = [60, 80, 100, 120], LONG = [300, 400, 500, 600], GAP = [100, 120, 150, 200, 300];
export function propose(kit, { id, meaning, priority = 1, seed = 1, tries = 400, lim = LIMITS } = {}) {
  const r = rng(seed), pick = xs => xs[Math.floor(r() * xs.length)];
  let best = null;
  for (let t = 0; t < tries; t++) {
    const n = 1 + Math.floor(r() * 5), pulses = [];
    for (let i = 0; i < n; i++) { pulses.push(r() < 0.5 ? pick(SHORT) : pick(LONG)); if (i < n - 1) pulses.push(pick(GAP)); }
    const p = { id, meaning, priority, pulses };
    if (validate(p, lim).length) continue;
    let nearest = null; for (const q of kit) { const d = distance(p, q, lim); if (!nearest || d < nearest.d) nearest = { id: q.id, d }; }
    const md = nearest ? nearest.d : 1;
    // Prefer far from everything; among near-ties, prefer the shorter pattern (quicker to feel).
    const score = md - 0.00002 * pulses.reduce((a, b) => a + b, 0);
    if (!best || score > best.score) best = { pattern: p, minDistance: md, nearest, score };
  }
  if (!best || best.minDistance < lim.minDistance) return null;
  delete best.score; return best;
}
