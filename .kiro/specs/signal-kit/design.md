# Design — Signal Kit engine

## Data model

**`skeleton/signal.js`** — pure functions, zero dependencies.

- `LIMITS` (frozen): `minOn` 40, `minOff` 60, `maxTotal` 4000, `maxPulses` 12, `longAt`
  250, `minDistance` 0.34. Kit defaults, tunable per deployment; not measured with users.
- A **pattern** is `{ id, meaning, priority?, pulses: int[] }`. `pulses` alternates
  on/off milliseconds, odd length, ends on an on-pulse — the same shape
  `navigator.vibrate()` takes.
- A **kit** is an array of patterns; valid iff `checkKit(kit)` returns no problems.
- **Rhythm word**: one `S`/`L` character per on-pulse, threshold `longAt`.
- **Envelope**: the on/off signal sampled on a 10 ms grid.
- **Distance** = 0.5 × (rhythm-word edit distance / max word length) + 0.35 × (envelope
  mismatch / max envelope length) + 0.15 × (|pulse-count gap| / max pulse count), capped
  at 1. Symmetric, 0 for identical patterns. Every pair in a kit must be ≥ `minDistance`.
- Outputs: `toVibrate` (a copy of the pulse array), `toTones` [{start, dur, freq}] with
  330 Hz for long and 660 Hz for short pulses, `toFrames` [{start, dur, on}], and
  `safeFlashes` (at most 3 on-pulse onsets in any 1-second window, WCAG 2.3.1).

**`skeleton/player.js`** — `play` / `stopAll` / `modes` are DOM and browser-API code
(vibration via `navigator.vibrate`, Web Audio oscillators with gain envelopes, a
`position:fixed` flash overlay downgraded to a 10 px bar for reduced-motion users or
flash-dense rhythms). They are verified by the browser run of `test/run.html` and
manual smoke on a device without vibration. `wave(p, T)` is a pure SVG string builder
and is property-tested.

**`skeleton/propose.js`** — seeded xorshift search over candidate rhythms built from
fixed SHORT/LONG/GAP tables; score = minimum distance to the kit minus a small shortness
bonus (quicker to feel); deterministic per seed; returns `null` when nothing clears
`minDistance`.

**`skeleton/confusion.js`** — `plan` (balanced shuffle, never the same signal twice in a
row when avoidable, with a majority-signal lookahead), `matrix`, `summary` (accuracy,
Wilson 95 % interval, chance level, mixed-pair list ordered by confusion count), `wilson`.

## Correctness properties

PBT harness: `test/pbt.js` `forAll`, seeded, 300 runs (80–120 for kit-building cases).
All cases live in `test/signal.test.js`. "(new)" marks the properties added 2026-11-29
because no test covered them.

| # | Property | REQ | Test case in `test/signal.test.js` |
|---|---|---|---|
| C1 | generated patterns pass validate | 1.1–1.9 | `generated patterns are valid` |
| C2 | distance to itself is 0 | 3.2 | `distance to itself is 0` |
| C3 | distance is symmetric | 3.3 | `distance is symmetric` |
| C4 | distance stays in [0,1] | 3.1 | `distance stays in [0,1]` |
| C5 | different rhythm words never distance 0 | 3.4 | `different rhythm words are never distance 0` |
| C6 | addPattern never breaks a valid kit | 5.4 | `addPattern never breaks a valid kit` |
| C7 | a rejected pattern names a reason | 5.2 | `rejected pattern always names a reason` |
| C8 | addPattern nearest is the true minimum-distance signal | 5.3 | `addPattern nearest is the closest existing signal` (new) |
| C9 | checkKit reports duplicate ids | 4.4 | `checkKit reports duplicate ids` (new) |
| C10 | even-length pulses rejected | 1.2 | `even-length pulses are rejected` (new) |
| C11 | > 12 pulses rejected | 1.5 | `more than 12 pulses is rejected` (new) |
| C12 | > 4 s play rejected | 1.6 | `a play longer than 4 s is rejected` (new) |
| C13 | non-kebab id rejected | 1.7 | `a non-kebab id is rejected` (new) |
| C14 | too-short meaning rejected | 1.8 | `a too-short meaning is rejected` (new) |
| C15 | priority outside 1–3 rejected | 1.9 | `a priority outside 1-3 is rejected` (new) |
| C16 | sub-minimum on-pulse rejected | 1.3 | `shrunk pulse is rejected` |
| C17 | rhythm word: one S/L letter per pulse, longAt threshold | 2.1/2.2 | `rhythm words are one S/L letter per pulse` (new) |
| C18 | toVibrate returns a copy of the pulses | 6.1 | `toVibrate returns a copy of the pulses` (new) |
| C19 | tone timing follows the pulses | 7.1/7.2 | `tones keep the timing of the pulses` |
| C20 | tone frequency mapping (330/660 Hz) | 7.4 | `long pulses tone at 330 Hz, short at 660 Hz` (new) |
| C21 | tone starts are cumulative sums | 7.3 | `tone starts are cumulative sums of earlier pulses` (new) |
| C22 | frames alternate on/off and chain contiguously | 8.1–8.3 | `frames alternate on and off with no gaps` (new) |
| C23 | frames cover the whole pattern | 8.4 | `frames cover the whole pattern` |
| C24 | flash-safe ⇒ no window with 4+ onsets | 9.2 | `a flash-safe pattern never has 4 flashes in any second` |
| C25 | flash-dense rhythm (4+ onsets/s) never flash-safe | 9.1 | `a flash-dense rhythm is never flash-safe` (new) |
| C26 | concrete flash rates (shake unsafe, faster safe) | 9 | `5 flashes in 0.7 s (shake) is not flash-safe, 3 flashes (faster) is` |
| C27 | waveform widths proportional on a shared time scale | 13.1 | `waveform widths are proportional on a shared time scale` (new) |
| C28 | a proposal always keeps the kit valid | 10.2 | `a proposal always keeps the kit valid` |
| C29 | proposal minDistance ≥ limit and equals the true minimum | 10.1/10.2 | `proposal keeps minDistance and names the nearest` (new) |
| C30 | proposals reproducible from the seed | 10.3 | `proposals are reproducible from the seed` |
| C31 | the shipped alert kit can still grow by one | 10 | `the alert kit can still grow by one` |
| C32 | near copy refused with the nearest named | 5.2/5.3 | `a near copy of an alert is refused` |
| C33 | plan plays every signal exactly reps times | 11.1 | `a test plan plays every signal exactly reps times` |
| C34 | plan avoids consecutive repeats | 11.2 | `a test plan avoids back-to-back repeats` |
| C35 | matrix square and counts every answer | 12.1 | `the confusion matrix is square and counts every answer` (new) |
| C36 | matrix rows sum to play counts | 12.1 | `confusion rows add up to how often each signal played` |
| C37 | accuracy equals the played==picked share | 12.2 | `accuracy is the share of answers where played equals picked` (new) |
| C38 | interval contains accuracy, bounds honest | 12.3 | `accuracy and its interval stay honest` |
| C39 | chance is 1/kit size | 12.4 | `chance level is 1 over the kit size` (new) |
| C40 | wilson covers k/n with ordered in-range bounds | 12.5 | `wilson interval always covers k/n` (new) |
| C41 | small samples never prove (3/3 lower bound < 0.5) | 12 | `three right out of three is not proof` |

The starter kits' validity is pinned by `alert starter kit is valid and distinct` and
`pace starter kit is valid and distinct` (REQ-4.1 for the shipped kits).

App-level properties (CAP mapping in `cap.js`, pace and route-cue logic in `pace.js`,
watch logic in `watch.js`, kit-share P1–P8) are pinned in the same test file and belong
to their own specs.

## Not property-testable in this harness

`player.js`'s `play` / `stopAll` / `modes` need a live DOM, `navigator.vibrate` and
`AudioContext`. They are exercised by the browser run of `test/run.html` (all cases
including the pure ones) and by manual smoke on a device without vibration; no property
test covers them.
