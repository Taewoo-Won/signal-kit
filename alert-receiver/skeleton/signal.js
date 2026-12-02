// Signal Kit core — declare a haptic/sound/light signal as data, check it, compare it.
// Zero dependencies. A "pattern" is an alternating list of milliseconds: on, off, on, off, ...
// (the same shape navigator.vibrate() takes), plus a meaning and a priority.

export const LIMITS = Object.freeze({
  minOn: 40,        // shortest pulse the kit allows (ms) — kit default, tunable per deployment
  minOff: 60,       // shortest gap between pulses (ms)
  maxTotal: 4000,   // one play of a pattern must fit in this many ms
  maxPulses: 12,
  longAt: 250,      // pulses at or above this are "long" (L), shorter are "short" (S)
  minDistance: 0.34 // every pair of patterns in one kit must differ at least this much (0..1)
});

export function total(p) { return p.pulses.reduce((a, b) => a + b, 0); }

// Returns a list of human-readable problems; empty list = valid.
export function validate(p, lim = LIMITS) {
  const errs = [];
  if (!p || typeof p !== 'object') return ['pattern must be an object'];
  if (!/^[a-z][a-z0-9-]{1,31}$/.test(p.id || '')) errs.push('id must be kebab-case, 2-32 chars');
  if (!p.meaning || String(p.meaning).trim().length < 3) errs.push('meaning is required');
  const xs = p.pulses;
  if (!Array.isArray(xs) || xs.length === 0) return errs.concat('pulses must be a non-empty array');
  if (xs.length % 2 === 0) errs.push('pulses must end on an "on" value (odd length)');
  xs.forEach((v, i) => {
    if (!Number.isInteger(v)) errs.push(`pulses[${i}] must be an integer`);
    else if (i % 2 === 0 && v < lim.minOn) errs.push(`pulse ${i / 2 + 1} is ${v}ms, shorter than ${lim.minOn}ms`);
    else if (i % 2 === 1 && v < lim.minOff) errs.push(`gap after pulse ${(i + 1) / 2} is ${v}ms, shorter than ${lim.minOff}ms`);
  });
  if ((xs.length + 1) / 2 > lim.maxPulses) errs.push(`more than ${lim.maxPulses} pulses`);
  if (errs.length === 0 && total(p) > lim.maxTotal) errs.push(`total ${total(p)}ms is longer than ${lim.maxTotal}ms`);
  if (p.priority !== undefined && ![1, 2, 3].includes(p.priority)) errs.push('priority must be 1, 2 or 3');
  return errs;
}

// Rhythm word: one letter per pulse, S or L. "S-S-L" etc.
export function rhythm(p, lim = LIMITS) {
  return p.pulses.filter((_, i) => i % 2 === 0).map(v => (v >= lim.longAt ? 'L' : 'S')).join('');
}

function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// Sample the on/off envelope on a 10 ms grid.
function envelope(p, step = 10) {
  const out = [];
  p.pulses.forEach((v, i) => { for (let t = 0; t < v; t += step) out.push(i % 2 === 0 ? 1 : 0); });
  return out;
}

// Distance in [0,1]: how differently two patterns feel.
// Mix of (a) rhythm word edit distance, (b) envelope mismatch, (c) pulse-count gap.
// Symmetric, 0 for identical patterns.
export function distance(a, b, lim = LIMITS) {
  const ra = rhythm(a, lim), rb = rhythm(b, lim);
  const word = editDistance(ra, rb) / Math.max(ra.length, rb.length);
  const ea = envelope(a), eb = envelope(b);
  const n = Math.max(ea.length, eb.length);
  let diff = 0;
  for (let i = 0; i < n; i++) if ((ea[i] || 0) !== (eb[i] || 0)) diff++;
  const env = diff / n;
  const count = Math.abs(ra.length - rb.length) / Math.max(ra.length, rb.length);
  return Math.min(1, 0.5 * word + 0.35 * env + 0.15 * count);
}

// A kit is a list of patterns where every pattern is valid and every pair is far enough apart.
export function checkKit(kit, lim = LIMITS) {
  const problems = [];
  const ids = new Set();
  kit.forEach(p => {
    validate(p, lim).forEach(e => problems.push(`${p.id}: ${e}`));
    if (ids.has(p.id)) problems.push(`${p.id}: duplicate id`);
    ids.add(p.id);
  });
  for (let i = 0; i < kit.length; i++)
    for (let j = i + 1; j < kit.length; j++) {
      const d = distance(kit[i], kit[j], lim);
      if (d < lim.minDistance) problems.push(`${kit[i].id} ~ ${kit[j].id}: too similar (${d.toFixed(2)} < ${lim.minDistance})`);
    }
  return problems;
}

// Add a pattern only if the kit stays valid. Returns {ok, kit, problems, nearest}.
export function addPattern(kit, p, lim = LIMITS) {
  const next = kit.concat([p]);
  const problems = checkKit(next, lim).filter(e => e.startsWith(p.id + ':') || e.includes(' ~ ' + p.id + ':') || e.startsWith(p.id + ' ~'));
  let nearest = null;
  kit.forEach(q => { const d = distance(p, q, lim); if (!nearest || d < nearest.d) nearest = { id: q.id, d }; });
  return problems.length ? { ok: false, kit, problems, nearest } : { ok: true, kit: next, problems: [], nearest };
}

// --- outputs for devices that cannot vibrate -------------------------------------------
export function toVibrate(p) { return p.pulses.slice(); }

// Tone schedule for WebAudio: [{start, dur, freq}] — long pulses lower, short pulses higher,
// so the rhythm word can be heard as well as felt.
export function toTones(p, lim = LIMITS) {
  const out = []; let t = 0;
  p.pulses.forEach((v, i) => { if (i % 2 === 0) out.push({ start: t, dur: v, freq: v >= lim.longAt ? 330 : 660 }); t += v; });
  return out;
}

// Light/screen frames: [{start, dur, on}] for a full-screen flash or an on-screen waveform.
export function toFrames(p) {
  const out = []; let t = 0;
  p.pulses.forEach((v, i) => { out.push({ start: t, dur: v, on: i % 2 === 0 }); t += v; });
  return out;
}

// True if a full-screen flash of this pattern stays at or under `maxPerSecond` flash onsets in any 1-second window
// (WCAG 2.3.1 three-flashes threshold). Used to decide between a full-screen flash and a small indicator.
export function safeFlashes(p, maxPerSecond = 3) {
  const onsets = toFrames(p).filter(f => f.on).map(f => f.start);
  for (let i = 0; i < onsets.length; i++) if (onsets.filter(t => t >= onsets[i] && t < onsets[i] + 1000).length > maxPerSecond) return false;
  return true;
}
