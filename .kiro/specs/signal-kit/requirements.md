# Requirements — Signal Kit engine

Describes what `skeleton/signal.js`, `skeleton/player.js`, `skeleton/propose.js` and
`skeleton/confusion.js` must do. Numbered user stories with EARS acceptance criteria.
App-level concerns (alert receiver, pace coach, kit designer) live in their own specs.

---

## REQ-1 Declare a signal as data

**Story.** As a developer I want to declare a signal as a plain object (id, meaning,
priority, pulses) so that one description drives vibration, tone and light on any device.

**AC-1.1** WHEN a pattern has a kebab-case `id` of 2–32 characters, a `meaning` of ≥ 3
non-whitespace characters, an odd-length array of positive integers for `pulses`, and an
optional `priority` of 1, 2 or 3, THEN `validate(p)` SHALL return an empty array.

**AC-1.2** IF `pulses` has even length THEN `validate` SHALL return at least one error that
names the parity problem.

**AC-1.3** IF any on-pulse (even index) is shorter than `LIMITS.minOn` THEN `validate` SHALL
return an error that identifies the pulse number and its length in ms.

**AC-1.4** IF any gap (odd index) is shorter than `LIMITS.minOff` THEN `validate` SHALL
return an error that identifies the gap position and its length in ms.

**AC-1.5** IF the pulse count exceeds `LIMITS.maxPulses` THEN `validate` SHALL return at
least one error.

**AC-1.6** IF the sum of all pulse values exceeds `LIMITS.maxTotal` THEN `validate` SHALL
return at least one error.

**AC-1.7** IF `id` is missing or does not match `/^[a-z][a-z0-9-]{1,31}$/` THEN `validate`
SHALL return at least one error.

**AC-1.8** IF `meaning` is missing or fewer than 3 characters THEN `validate` SHALL return
at least one error.

**AC-1.9** IF `priority` is present and not in {1, 2, 3} THEN `validate` SHALL return at
least one error.

---

## REQ-2 Express a signal's shape as a rhythm word

**Story.** As a developer I want a compact text form of the rhythm so patterns can be
compared and displayed without raw ms values.

**AC-2.1** `rhythm(p)` SHALL return one character per on-pulse: `L` for pulses ≥
`LIMITS.longAt` ms, `S` below that threshold.

**AC-2.2** The word length SHALL equal the number of on-pulses (`Math.ceil(pulses.length / 2)`).

---

## REQ-3 Measure distinguishability between two signals

**Story.** As a kit maintainer I want a numeric distance between any two signals so that a
minimum separability threshold can be enforced across the whole kit.

**AC-3.1** `distance(a, b)` SHALL return a number in the closed interval [0, 1].

**AC-3.2** `distance(a, a)` SHALL be 0 for every valid pattern `a`.

**AC-3.3** `distance(a, b)` SHALL equal `distance(b, a)` for every pair.

**AC-3.4** WHEN two patterns have different rhythm words THEN `distance(a, b)` SHALL be
strictly greater than 0.

**AC-3.5** The distance SHALL be computed as 0.5 × (rhythm-word edit distance / max word
length) + 0.35 × (10 ms envelope mismatch / max envelope length) + 0.15 × (|pulse count
difference| / max pulse count), capped at 1.

---

## REQ-4 Validate a whole kit

**Story.** As a developer I want one call that checks every signal and every pair so that a
kit is confirmed good before it ships.

**AC-4.1** `checkKit(kit)` SHALL return an empty array when every pattern is individually
valid and every pair is at distance ≥ `LIMITS.minDistance`.

**AC-4.2** `checkKit` SHALL include every `validate` error of every pattern.

**AC-4.3** `checkKit` SHALL name both signals of any pair at distance < `LIMITS.minDistance`.

**AC-4.4** `checkKit` SHALL report an error for every duplicate `id` in the kit.

---

## REQ-5 Add a pattern to a kit safely

**Story.** As a developer I want to add a new signal and be told immediately whether it
passes or which existing signal it conflicts with, so I never accidentally break the kit.

**AC-5.1** `addPattern(kit, p)` SHALL return `{ok: true, kit: [...kit, p], problems: [], nearest}`
when the extended kit passes `checkKit`.

**AC-5.2** `addPattern` SHALL return the original kit, non-empty `problems` and `ok: false`
when adding `p` would fail `checkKit`.

**AC-5.3** `nearest` in every result SHALL identify the existing pattern with the minimum
distance to `p`, and `nearest.d` SHALL equal that minimum.

**AC-5.4** Calling `addPattern` repeatedly SHALL never produce a kit that fails `checkKit`
(property: build a kit one pattern at a time; `checkKit` is empty after every accepted add).

---

## REQ-6 Produce a vibration schedule

**Story.** As an app author I want to convert a signal to the array shape that
`navigator.vibrate()` takes so that I can pass it directly to the browser API.

**AC-6.1** `toVibrate(p)` SHALL return a copy of `p.pulses` — the same length and values,
but a distinct array reference.

---

## REQ-7 Produce a tone schedule

**Story.** As an app author I want a list of `{start, dur, freq}` tone events timed to the
signal's rhythm so that I can schedule oscillator notes with Web Audio.

**AC-7.1** `toTones(p)` SHALL return exactly one event per on-pulse.

**AC-7.2** Each event's `dur` SHALL equal the corresponding on-pulse duration.

**AC-7.3** Each event's `start` SHALL equal the sum of all earlier pulse and gap values.

**AC-7.4** An on-pulse ≥ `LIMITS.longAt` SHALL produce a tone at 330 Hz; a shorter on-pulse
SHALL produce a tone at 660 Hz, so the rhythm word can be heard as well as felt.

---

## REQ-8 Produce a light/frame schedule

**Story.** As an app author I want a list of `{start, dur, on}` frame events covering the
full duration of a signal so that I can drive a screen flash or waveform display.

**AC-8.1** `toFrames(p)` SHALL return exactly `p.pulses.length` events.

**AC-8.2** The first event SHALL have `on === true`; subsequent events SHALL alternate
`true / false`.

**AC-8.3** `frames[i].start + frames[i].dur` SHALL equal `frames[i+1].start` for every
consecutive pair.

**AC-8.4** The final event's `start + dur` SHALL equal the total duration of the pattern.

---

## REQ-9 Decide whether full-screen flashes are photosensitivity-safe

**Story.** As a UI author I want to know whether a signal's onsets exceed the WCAG 2.3.1
three-flashes-per-second threshold so that I can choose between full-screen flash and a
small indicator bar.

**AC-9.1** `safeFlashes(p)` SHALL return `false` when any 1-second window contains more than
`maxPerSecond` (default 3) on-pulse onsets.

**AC-9.2** `safeFlashes(p)` SHALL return `true` when no 1-second window contains more than
`maxPerSecond` on-pulse onsets.

---

## REQ-10 Propose a new pattern for a kit

**Story.** As a kit designer I want the candidate farthest from every existing signal so that
any proposal I accept is as distinguishable as possible.

**AC-10.1** `propose(kit, opts)` SHALL return `{pattern, minDistance, nearest}` or `null`;
`null` only when no candidate reaches `LIMITS.minDistance` within `opts.tries` (default 400)
attempts.

**AC-10.2** A non-null result's `minDistance` SHALL be ≥ `LIMITS.minDistance`, SHALL equal
the true minimum distance from `pattern` to every signal in `kit`, and adding `pattern` to
`kit` SHALL pass `checkKit`.

**AC-10.3** Two calls with equal `seed` values SHALL return structurally equal results.

---

## REQ-11 Plan a blind identification test

**Story.** As a kit evaluator I want a balanced, shuffled playback order so that every
signal appears the same number of times and results can be compared fairly.

**AC-11.1** `plan(kit, reps, seed)` SHALL return an array of length `reps × kit.length`
where each signal index appears exactly `reps` times.

**AC-11.2** The plan SHALL avoid placing the same signal index in two consecutive positions
whenever the kit has more than one signal.

---

## REQ-12 Tabulate identification results

**Story.** As a kit evaluator I want a confusion matrix, an accuracy figure and a 95 %
Wilson confidence interval so that I can see which pairs people mix up and how reliable
the sample is.

**AC-12.1** `matrix(kit, answers)` SHALL return a `kit.length × kit.length` matrix where
`matrix[i][j]` counts how often signal `i` was played and signal `j` was picked. Each row
`i` SHALL sum to the number of times signal `i` was played.

**AC-12.2** `summary(kit, answers).accuracy` SHALL equal the number of correct answers
divided by the total number of answers.

**AC-12.3** `summary(kit, answers).interval` SHALL be a [lo, hi] Wilson 95 % interval that
contains `accuracy`.

**AC-12.4** `summary(kit, answers).chance` SHALL equal `1 / kit.length`.

**AC-12.5** `wilson(k, n)` SHALL return `[lo, hi]` such that `lo ≤ k/n ≤ hi`, `0 ≤ lo`,
`hi ≤ 1`, and `lo ≤ hi`, for all `0 ≤ k ≤ n, n > 0`.

---

## REQ-13 Render a comparable waveform

**Story.** As a UI author I want signals drawn to one shared time scale so their rhythms can
be compared by eye when displayed together.

**AC-13.1** `wave(p, T)` SHALL draw one `<rect>` per on-pulse whose `width` attribute is
`pulse / T × 100`%, so bar widths are proportional across all patterns on the same `T`.
