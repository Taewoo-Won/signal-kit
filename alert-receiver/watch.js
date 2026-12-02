// Watch mode: which alerts in a fresh poll should raise a signal now.
// Pure: given the ids already signalled and the new feed, returns {play, seen} — play is the most urgent new signal or null.
import { signalFor } from './cap.js';
const ORDER = ['evacuate', 'shake', 'shelter', 'act', 'watch', 'all-clear'];
export function nextSignal(seen, features) {
  const next = new Set(seen); let best = null;
  for (const f of features || []) {
    const a = f.properties || f, id = a.id;
    if (!id || next.has(id)) continue;
    next.add(id);
    const s = signalFor(a);
    if (s.id && (!best || ORDER.indexOf(s.id) < ORDER.indexOf(best.signal.id))) best = { alert: a, signal: s };
  }
  return { play: best, seen: next };
}
