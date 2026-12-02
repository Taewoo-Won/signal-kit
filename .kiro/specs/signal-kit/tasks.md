# Tasks — Signal Kit engine

---

- [x] 1. Core: `LIMITS`, `validate`, `rhythm`, `distance`, `checkKit`, `addPattern`
        (`skeleton/signal.js`) — REQ-1–5

- [x] 2. Outputs: `toVibrate`, `toTones`, `toFrames`, `safeFlashes`
        (`skeleton/signal.js`) — REQ-6–9

- [x] 3. Player: `play`, `stopAll`, `modes`, `wave`; tone 330/660 Hz; reduced-motion bar;
        full-screen/bar decision from `safeFlashes` (`skeleton/player.js`) — REQ-7, REQ-13

- [x] 4. Propose: seeded xorshift search, farthest-candidate scoring, deterministic per
        seed (`skeleton/propose.js`) — REQ-10

- [x] 5. Confusion: `plan`, `matrix`, `summary`, `wilson`
        (`skeleton/confusion.js`) — REQ-11–12

- [x] 6. Original property tests C1–C7, C16, C19, C23, C24, C26, C28, C30–C34, C36,
        C38, C41 (plus starter-kit and app-level cases) — `test/signal.test.js`

- [x] 7. Starter kits valid and distinct (`alert-receiver/kit.js`,
        `pace-coach/kit.js` including `low-battery`) — REQ-4.1 for shipped kits

- [x] 8. Add the 20 previously-untested properties C8–C15, C17, C18, C20–C22, C25, C27,
        C29, C35, C37, C39, C40 to `test/signal.test.js` using `forAll` (seeded,
        300 runs; 80 for kit-building cases) — added 2026-11-29; all 20 pass
        (76/76 PASS, `sh test/check.sh` 2026-11-29)

- [x] 9. Run `sh test/check.sh` — 76/76 PASS, exit 0, 2026-11-29

- [x] 10. Rewrite `requirements.md` as 13 numbered user stories with EARS ACs,
         `design.md` with data model and C1–C41 property table (REQ + test-case
         mapping), this `tasks.md` as a checklist — 2026-11-29

- [x] 11. App-level concerns handled in separate specs (alert receiver, pace coach,
         kit-share)
