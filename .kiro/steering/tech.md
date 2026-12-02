# Steering — technology

## Stack
Plain ES modules throughout. No build step, no bundler, no npm dependencies. Everything runs directly in the browser or in Node 18+ for the CLI test runner.

## Browser APIs
- **Vibration** — `navigator.vibrate()` with the pattern's pulse array. The player checks `'vibrate' in navigator` before calling it and disables the vibrate checkbox on devices that cannot vibrate.
- **Web Audio** — `AudioContext` (or `webkitAudioContext`) oscillators with gain envelopes. Long pulses play at 330 Hz, short pulses at 660 Hz, so the rhythm word can be heard as well as felt.
- **Light** — a `position:fixed` overlay div. Full-screen flashes are used only when the rhythm has at most 3 flash onsets in any one-second window (WCAG 2.3.1). Faster rhythms, or any reduced-motion setting, get a small bar at the bottom instead.
- **Wake Lock** — the alert receiver requests a screen wake lock so the tab stays visible while watching for alerts.

## Signal maths
- Each pattern is an alternating array of on/off milliseconds (the same shape `navigator.vibrate()` takes).
- Limits: pulse ≥ 40 ms, gap ≥ 60 ms, one play ≤ 4 000 ms, ≤ 12 pulses. These are kit defaults, tunable per deployment.
- Distance between two patterns: `0.5 × edit distance of their rhythm words + 0.35 × envelope mismatch on a 10 ms grid + 0.15 × pulse-count difference`, in [0, 1].
- Every pair in a kit must be at distance ≥ 0.34.
- Rhythm word: one letter per pulse, `S` (< 250 ms) or `L` (≥ 250 ms).

## Property-based tests
Tests live in `test/signal.test.js`. They use a seeded generator in `test/pbt.js` (no dependencies) with 300 random cases per property by default. Test cases cover: validate, distance, rhythm, checkKit, addPattern, toTones, toFrames, safeFlashes, the CAP mapping in cap.js, the pace logic in pace.js, the route-cue logic, the confusion-test helpers, and the propose function.

Run in the browser: open `test/run.html`. Run in Node: `node test/cli.mjs` (exits 1 on any failure).
