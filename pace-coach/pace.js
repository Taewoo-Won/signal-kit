// Pace coach logic: decide which signal (if any) a runner should feel.
// Pace is seconds per km (bigger = slower). A signal repeats at most every `cooldown` seconds.
export function decide(state, { pace, target, band = 10, cooldown = 20, now }) {
  const last = state.lastAt ?? -Infinity;
  let want = null;
  if (pace > target + band) want = 'faster';
  else if (pace < target - band) want = 'slower';
  // Keep the last advice while in the band, so wobbling at the edge does not re-buzz.
  if (!want) return { state, signal: null };
  // Same advice again only after the cooldown; a change of advice goes out at once.
  if (want === state.last && now - last < cooldown) return { state, signal: null };
  return { state: { last: want, lastAt: now }, signal: want };
}

// Turn cues for a route given as [[lat, lon], ...] (a GPX track reduced to points).
// A vertex whose heading changes by more than `minTurn` degrees is a turn; left/right from the sign. Last point = stop.
const rad = d => d * Math.PI / 180;
function bearing([a1, o1], [a2, o2]) {
  const y = Math.sin(rad(o2 - o1)) * Math.cos(rad(a2)), x = Math.cos(rad(a1)) * Math.sin(rad(a2)) - Math.sin(rad(a1)) * Math.cos(rad(a2)) * Math.cos(rad(o2 - o1));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
export function routeCues(points, minTurn = 45) {
  const cues = [];
  for (let i = 1; i < points.length - 1; i++) {
    let d = bearing(points[i], points[i + 1]) - bearing(points[i - 1], points[i]);
    d = ((d + 540) % 360) - 180; // -180..180, positive = clockwise = right
    if (Math.abs(d) > minTurn && Math.abs(d) < 179) cues.push({ at: i, signal: d > 0 ? 'turn-right' : 'turn-left' });
  }
  if (points.length > 1) cues.push({ at: points.length - 1, signal: 'stop' });
  return cues;
}
