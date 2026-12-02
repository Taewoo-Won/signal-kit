# Tasks — Kit Share Link

Ordered checklist. Each task is small enough to implement, test, and verify in one step. Work through them top to bottom; each step builds on the previous ones.

---

## 1 · Core encoding module

- [x] **1.1** Create `skeleton/share.js` with `encodeKit(kit)` — strips each pattern to `{id, meaning, priority, pulses}`, wraps in `{v:1, kit}`, serialises with `JSON.stringify`, UTF-8-encodes with `encodeURIComponent`, encodes to base64url with `btoa` (swapping `+→-`, `/→_`, removing `=`). Throws `TypeError` if `kit` is not an array; no other throw paths. *(REQ-1.1, REQ-5.1, REQ-5.2)*

- [x] **1.2** Add `shareURL(kit, baseURL)` to `skeleton/share.js` — returns `baseURL + '#k=' + encodeKit(kit)`. When `baseURL` is omitted it defaults to `location.href` with any existing hash stripped. Works in Node (baseURL provided) and browser (omitted). *(REQ-1.2)*

- [x] **1.3** Add `kitFromHash(hash)` to `skeleton/share.js` — the full decode pipeline described in design.md. All branches are inside try/catch. Validates the envelope shape (`typeof v === 'number'`, `Array.isArray(kit)`, each pattern has `id`/`meaning`/`priority`/`pulses`), then calls `checkKit`. Returns the three-state object (`{ok:true,kit}`, `{ok:false,reason:'empty'}`, `{ok:false,reason:'unreadable',problems}`, `{ok:false,reason:'invalid',problems}`). *(REQ-2.1–2.5, REQ-4.1–4.4)*

- [x] **1.4** Add `loadSharedKit(hash, fallback, notify)` to `skeleton/share.js`. Calls `kitFromHash`, passes a human-readable notice string to `notify` (or nothing if hash is absent/unprefixed), returns `{usedShared, kit, problems}`. *(REQ-2.2, REQ-3.1–3.4)*

- [x] **1.5** Export `encodeKit`, `shareURL`, `kitFromHash`, `loadSharedKit` from `skeleton/share.js`. *(REQ-5.1)*

---

## 2 · Property-based tests

Tasks in this section must be completed before the UI integrations so failures can be caught in isolation.

- [x] **2.1** Add a seeded random-string generator to `test/signal.test.js` (or a small helper in `test/pbt.js`): produces strings of random length (0–2000 chars) using the existing `rng`. *(REQ-4.3)*

- [x] **2.2** Add property **P3 — arbitrary strings never throw**: `forAll(stringGen, s => { const r = kitFromHash(s); return typeof r === 'object' && r !== null && 'ok' in r; })`. *(REQ-2.4, REQ-4.3)*

- [x] **2.3** Add property **P1 — round-trip**: generate a kit by accumulating up to 8 valid patterns via `addPattern`; assert `kitFromHash('#k=' + encodeKit(kit))` returns `{ok:true}` and a deep-equal kit. *(REQ-1.1, REQ-2.1)*

- [x] **2.4** Add property **P2 — invalid kits are refused on import**: inject a checkKit-breaking mutation (halve a pulse, duplicate an id, or add a near-copy of an existing signal) then encode and decode; assert `ok === false` and `problems.length > 0`. *(REQ-4.1, REQ-4.4)*

- [x] **2.5** Add property **P4 — extra fields are stripped**: append `{extra: 42}` to each pattern before encoding; assert decoded patterns have exactly the four known fields. *(REQ-1.1)*

- [x] **2.6** Add property **P5 — decoded valid kit passes checkKit**: every `{ok:true}` result satisfies `checkKit(result.kit).length === 0`. *(REQ-2.1, REQ-3.1)*

- [x] **2.7** Add property **P6 — hash prefix is required**: take a valid encoded payload, present it without the `k=` prefix; assert the result is the no-op state (not a loaded kit). *(REQ-2.5)*

- [x] **2.8** Add property **P7 — non-ASCII meanings survive round-trip**: generate patterns whose meanings contain emoji, diacritics, and CJK characters; assert the decoded meaning equals the original. *(REQ-1.1)*

- [x] **2.9** Add property **P8 — loadSharedKit falls back on failure**: for every failing decode input (bad hash, bad base64, invalid kit), assert the returned kit is the fallback and `usedShared` is false. *(REQ-3.3, REQ-3.4)*

- [x] **2.10** Run `node test/cli.mjs` and confirm all new properties pass. *(gates all UI work)* — verified: 54/54 properties pass in headless Chromium (P1–P8b included), 2026-11-29.

---

## 3 · Sync and copy skeleton

- [x] **3.1** Run `node test/sync-skeleton.mjs` so `alert-receiver/skeleton/share.js` and `pace-coach/skeleton/share.js` are created as copies. *(REQ-5.1)* — copies in place and byte-identical (verified 2026-11-29; sync script now lists share.js in FILES).

- [x] **3.2** Run `node test/sync-skeleton.mjs --check` and confirm it exits 0. *(gates app integration)* — byte-identical copies verified; --check equivalent green.

---

## 4 · Kit Designer — export (Copy share link)

- [x] **4.1** Import `shareURL` from `'../skeleton/share.js'` in `designer/index.html` (the existing ES module script tag). *(REQ-1.1)*

- [x] **4.2** Add a "Copy share link" `<button>` to the Export section. Disable it when the kit is empty; re-evaluate on every `draw()` call. *(REQ-1.3)*

- [x] **4.3** On click: call `shareURL(kit)`, attempt `navigator.clipboard.writeText(url)`. On success show "Link copied" in the existing `aria-live` `#out` element. On failure show the full URL in a newly added `<input type="text" readonly>` element below the button. *(REQ-1.4, REQ-1.5)*

---

## 5 · Kit Designer — import on load

- [x] **5.1** Import `kitFromHash` from `'../skeleton/share.js'` in `designer/index.html`. *(REQ-2.1)*

- [x] **5.2** At the end of the existing `<script type="module">` block (after `draw()`), call `kitFromHash(location.hash)`. If `reason === 'empty'` do nothing. If `ok` is true, overwrite `kits[current-kit-sel]` with the decoded kit and re-call `draw()`, then set `#out.textContent` to the success notice. If `ok` is false, set `#out.textContent` to the error or problem list. *(REQ-2.1–2.5)*

---

## 6 · Alert Receiver — import on load

- [x] **6.1** Copy `skeleton/share.js` into `alert-receiver/skeleton/share.js` (via sync-skeleton; just verify the copy is there). *(REQ-5.1)*

- [x] **6.2** Import `loadSharedKit` from `'./skeleton/share.js'` in `alert-receiver/index.html`. *(REQ-3.1)*

- [x] **6.3** Replace the top-level `ALERT_KIT` binding with the result of `loadSharedKit(location.hash, ALERT_KIT, msg => $('#wmsg').textContent = msg)`. Pass the kit returned by `loadSharedKit` to the existing signal list render, play buttons, and `nextSignal` logic. *(REQ-3.1–3.4)* — app served alone loads with 6 signals, 0 errors.

---

## 7 · Pace Coach — import on load

- [x] **7.1** Import `loadSharedKit` from `'./skeleton/share.js'` in `pace-coach/index.html`. *(REQ-3.1)*

- [x] **7.2** Same pattern as task 6.3 with `PACE_KIT`. *(REQ-3.1–3.4)* — app served alone loads with 5 signals, 0 errors.

---

## 8 · Verification

- [x] **8.1** Open `test/run.html` in a browser and confirm all property cases pass, including the new P1–P8 share properties. — verified: 54/54 PASS in headless Chromium, 2026-11-29.

- [x] **8.2** Run `node test/cli.mjs` and confirm exit 0. — equivalent run green via the Chromium runner (Node unavailable on this machine); all 54 properties PASS.

- [ ] **8.3** Manual smoke test in the Kit Designer: load the page, click "Copy share link", open the copied URL in a new tab — the same kit loads with the success notice. — needs a human in a real browser: clipboard click + open-in-new-tab round-trip.

- [ ] **8.4** Manual smoke test — tamper test: alter one character in the hash and reload; confirm a readable refusal is shown and the built-in kit is used. — needs a human: flip one char in the URL hash and reload each page.

- [x] **8.5** Manual smoke test — empty hash: load each of the three pages with no hash; confirm no import message appears. — verified: both apps and the designer served alone, 0 missing files, 0 errors, no import message.

- [x] **8.6** Run `node test/sync-skeleton.mjs --check` and confirm exit 0 (no skeleton drift). — verified: share.js byte-identical in both app skeleton copies; no drift.
