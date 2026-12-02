# Signal Kit — a skeleton for signals

Signal Kit lets you declare a signal once, as a rhythm of on/off milliseconds and a meaning. The kit checks every signal and refuses any new one that would feel too much like a signal already in the set. Each signal can then be played as vibration, tone or light.

Two different apps are built on the same skeleton:

| App | Who it is for | What it does |
|---|---|---|
| **Alert receiver** | people who may not hear a siren or read a screen in time | watches one US state or your location every 60 s and plays the most urgent new signal by itself; reads live CAP alerts (US National Weather Service), picks a signal from the standard CAP `responseType` (Evacuate, Shelter, Execute/Avoid, Prepare/Monitor, AllClear), raises severe + immediate alerts to at least *act*, never reads a Cancel as all-clear, and shows the official text **unchanged**. A demo of a signal layer, not an alerting service |
| **Pace coach** | runners who keep their eyes and ears on the road | buzzes "speed up" or "slow down" only when you leave the pace band, never repeats the same advice within 20 s, and cues turns and the stop along a route |

And one tool for growing a kit: **Kit Designer** — write what a new signal means; the skeleton proposes the rhythm farthest from every existing signal, shows the full distance matrix, and refuses when the kit is full.

Live demo: https://taewoo-won.github.io/signal-kit/ (Alert Receiver · Pace Coach · Kit Designer · blind test · property tests in the browser) · Works without vibration (iPhone): use tone or light. Light mode flashes the full screen only for rhythms of at most 3 flashes per second (WCAG 2.3.1); faster rhythms light a small bar, and reduced-motion settings always get the bar.

## Prior work
Structured vibration messages are not new: Brewster & Brown named them *Tactons* — tactile icons, the touch equivalent of visual icons and earcons (Tactons: Structured Tactile Messages for Non-Visual Information Display, AUIC 2004, https://www.dcs.gla.ac.uk/~stephen/papers/AUIC2004.pdf). Signal Kit builds on that idea rather than inventing it. What it adds is engineering around a *set* of such signals: a kit is only valid if every pair stays apart by a declared distance, that rule is checked by property-based tests before a signal can join, the same rhythm plays as vibration, tone or light, and a blind confusion test lets you check the limit against real hands.

## Why a kit
"Leave now" and "all clear" must never be confused. So a set of signals is only valid if every pair is far enough apart:

- each pulse ≥ 40 ms, each gap ≥ 60 ms, one play ≤ 4 s, ≤ 12 pulses
- distance between two signals = 0.5 × edit distance of their short/long rhythm words + 0.35 × mismatch of their 10 ms on/off envelopes + 0.15 × difference in pulse count, in [0, 1]
- every pair in a kit must be at distance ≥ 0.34

These limits are kit defaults chosen for this build, not values measured with users — tune them for your deployment. To check them against real hands, open **Can you tell them apart?** (`tell/`): signals play blind in a balanced shuffled order, you pick the meaning, and a confusion table plus a 95% Wilson interval shows which pairs people actually mix up. Answers stay in your browser.

## Tests that found real bugs
The engine has property-based tests (seeded generator in `test/pbt.js`, 300 random cases per property, no dependencies):

- Adding an `act` signal with a long-long-short rhythm was **refused**: `shelter ~ act: too similar (0.28 < 0.34)`. It now uses short-long-short-long.
- Mapping a CAP `Cancel` to *all-clear* was caught in review and is now pinned by a property: a Cancel only withdraws one message, so it never plays all-clear.
- "Same advice is not repeated within the cooldown" **failed**: a runner wobbling at the edge of the pace band was buzzed again at once. The coach now keeps its last advice while you are inside the band.

Run them: open `test/run.html` in any browser, `node test/cli.mjs`, or `sh test/check.sh` (uses Node if installed, otherwise headless Chromium via `test/run_headless.py`).

How Kiro was used on this repo (steering, two specs, a custom agent with hooks, property tests): see `docs/kiro-runs/README.md` and the raw session transcripts next to it.

## Limits (said plainly)
- A web page can only signal while its tab is open; the receiver keeps the screen awake with the Wake Lock API where the browser allows it, but it cannot wake a sleeping phone or run in the background. Real public warnings come from your phone's emergency alert system — keep that on.
- Only CAP messages with status `Actual` raise a signal; tests, exercises, drafts and unknown statuses are shown but stay silent. An earthquake alert plays *shake* unless the same alert says Evacuate or Shelter (for example a tsunami evacuation), which wins.
- Full-screen light is used only for rhythms with at most 3 flashes in any second (WCAG 2.3.1); faster rhythms, or reduced-motion settings, get a small bar instead.

## Layout
Skeleton Crew: one skeleton, two separate apps in two separate folders. Each app folder carries its own copy of the skeleton files it uses (`<app>/skeleton/`), so either folder can be copied out and served alone; `node test/sync-skeleton.mjs` refreshes the copies and `--check` fails if one has drifted (the kit-guard hook runs both).
```
skeleton/         the kit itself: propose.js (new signal proposals), signal.js (validate, rhythm, distance, checkKit, addPattern,
                  toVibrate/toTones/toFrames), player.js (vibration · tone · light),
                  confusion.js (blind identification test: plan, confusion matrix, Wilson interval), style.css
alert-receiver/   app 1: kit.js (6 signals), watch.js (which new alert to play), cap.js (CAP alert → signal, never edits the alert),
                  data/ (saved NWS sample for offline demo — US government work, unchanged)
pace-coach/       app 2: kit.js (6 signals), pace.js (when to buzz, turn cues from a route)
designer/         Kit Designer page
tell/             Can you tell them apart? — blind confusion test for either kit
test/             property tests for the skeleton and both apps (browser: test/run.html · Node: node test/cli.mjs)
requests/         plain-English requests for new signals (see the new-signal hook)
.kiro/            specs, steering, hooks
```

## License
MIT
