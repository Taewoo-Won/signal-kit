// Tiny seeded property runner (no dependencies). forAll(gen, prop, {runs, seed}) -> {ok, runs, counterexample}
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const int = (lo, hi) => r => lo + Math.floor(r() * (hi - lo + 1));
export function pattern(lim) {
  return r => {
    const n = int(1, lim.maxPulses)(r); const pulses = [];
    for (let i = 0; i < n; i++) { pulses.push(int(lim.minOn, 900)(r)); if (i < n - 1) pulses.push(int(lim.minOff, 500)(r)); }
    while (pulses.reduce((a, b) => a + b, 0) > lim.maxTotal && pulses.length > 1) pulses.splice(-2, 2);
    return { id: 'p' + Math.floor(r() * 1e9).toString(36), meaning: 'generated', priority: int(1, 3)(r), pulses };
  };
}
export function forAll(gen, prop, { runs = 300, seed = 20261205 } = {}) {
  const r = rng(seed);
  for (let i = 0; i < runs; i++) {
    const x = gen(r); let ok;
    try { ok = prop(x); } catch (e) { return { ok: false, runs: i + 1, counterexample: x, error: String(e) }; }
    if (!ok) return { ok: false, runs: i + 1, counterexample: x };
  }
  return { ok: true, runs };
}
