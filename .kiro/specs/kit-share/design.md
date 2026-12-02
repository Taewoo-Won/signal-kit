# Design — Kit Share Link

## Overview
A kit travels in the URL hash fragment of the page. Encoding and decoding live in a new skeleton module so every entry point (Designer, Alert Receiver, Pace Coach, tests) uses the same code. Import is guarded by `checkKit`: an invalid kit never reaches the UI.

## Data format

A kit is an array of pattern objects `{ id, meaning, priority, pulses }` (see `skeleton/signal.js`). The URL payload is a compact JSON envelope:

```json
{ "v": 1, "kit": [ { "id": "evacuate", "meaning": "Leave now", "priority": 3, "pulses": [600,150,600,150,600] }, ... ] }
```

- `v` — format version (1). Bumping it later lets old links be migrated or clearly refused.
- `kit` — the pattern array. Only the four fields above are kept; unknown fields are dropped on encode, and unexpected fields in a decoded payload are ignored.

Encoding pipeline (in `skeleton/share.js`):

```
kit -> strip to known fields -> JSON.stringify -> encodeURIComponent -> base64url (btoa)
```

Decoding pipeline:

```
hash -> base64url decode (atob) -> decodeURIComponent -> JSON.parse -> shape-check -> checkKit -> kit
```

Notes:
- **base64url**: `+` → `-`, `/` → `_`, `=` stripped. Necessary because `+` and `/` are meaningful in URLs and a hash must survive being pasted into chat clients.
- UTF-8 safety: `encodeURIComponent` before `btoa` guarantees `btoa`'s latin1-only input restriction is respected, and round-trips meanings with non-ASCII characters.
- URL length: a 12-pattern kit at these field sizes encodes to roughly 400–800 base64url characters, well inside the practical 2000-character URL budget of every target browser.

## Functions

### `encodeKit(kit) -> string` (skeleton/share.js)
Returns the base64url string (no `#`, no prefix). Throws only if the kit argument is not an array — callers pass a validated kit, so this is an assertion path.

### `shareURL(kit, baseURL) -> string`
Concatenates `baseURL` (default: current `location.href` stripped of any existing hash) with `#k=<payload>`. The prefix `k=` keeps the feature namespaced inside the hash so future hash-based features don't collide.

### `kitFromHash(hash) -> { ok, kit?, problems?, reason? }`
Pure function: takes the raw hash string (with or without leading `#`), returns:

- `{ ok: true, kit }` — payload decoded, shape-valid, and `checkKit` returns no problems.
- `{ ok: false, reason: 'unreadable', problems: [...] }` — decode failed (bad base64, bad JSON, wrong shape). `problems` holds one or more readable sentences. Never throws for any input string.
- `{ ok: false, reason: 'invalid', problems: [...] }` — decoded fine, but `checkKit(kit)` returned problems; those strings are passed through verbatim.

Never mutates the hash or any state; reading `location.hash` is the caller's job, so the function is trivially testable in Node.

### `loadSharedKit(hash, fallback, notify) -> { usedShared, kit, problems }`
Convenience wrapper for all three entry points. Decodes, validates, and returns the kit to use (`decoded` or `fallback`), plus problems and whether the shared kit was actually adopted. `notify` is a callback receiving human-readable status; each app renders it in its own `aria-live` region.

## Integration points

| Caller | Change |
|---|---|
| `designer/index.html` | "Copy share link" button (REQ-1) built from `shareURL(kit)`. On load: if `kitFromHash` succeeds, replace the working kit and show a notice (REQ-2); otherwise keep the existing kits and show the refusal message (REQ-2/4). |
| `alert-receiver/index.html` | On load: `loadSharedKit(location.hash, ALERT_KIT, ...)` — the app then binds its signal list, watch logic, and CAP mapping to the returned kit (REQ-3). |
| `pace-coach/index.html` | Same pattern with `PACE_KIT` (REQ-3). |
| `skeleton/` copies | `share.js` is a new skeleton file; `test/sync-skeleton.mjs` picks it up. The kit-guard hook then keeps app copies in sync (REQ-5). |
| `test/signal.test.js` | Property cases (see below). |

Session-only (REQ-3.4): apps keep the shared kit in a local variable; nothing writes to `localStorage`, no global is set, so a new page load without the hash reverts to `kit.js`.

## Error handling

| Failure | Where caught | User-visible result |
|---|---|---|
| Hash empty / no `k=` prefix | `kitFromHash` returns `{ok: false, reason: 'empty'}` (a distinct, non-error state) | Page starts normally; no message (REQ-2.5) |
| Bad base64 / truncated payload | `atob` throw wrapped in try/catch → `reason: 'unreadable'` | "Share link could not be read — it may be corrupted" (REQ-2.4 / 4.3) |
| Valid base64, not JSON | `JSON.parse` throw → same | same |
| JSON but wrong shape (not array, pattern fields missing/wrong type) | explicit shape check → `reason: 'unreadable'` with named problem | same, with the specific field named if known (REQ-4.4) |
| Valid shape, `checkKit` fails (too-similar pair, bad pulse, duplicate id, tampered value) | `checkKit` pass-through → `reason: 'invalid'` | Every problem string, verbatim, as a list (REQ-4.1/4.2) |
| Clipboard write denied | `navigator.clipboard.writeText` rejection caught in Designer | URL shown in a selectable field (REQ-1.5) |

All decode paths run inside try/catch; no input string can produce an unhandled exception.

## Correctness properties (property-based, in `test/signal.test.js`, harness `test/pbt.js`)

Each property maps to one or more requirement numbers.

| # | Property | Maps to |
|---|---|---|
| P1 | **Round-trip**: for every kit generated by building valid patterns via `addPattern`, `kitFromHash('#k=' + encodeKit(kit))` returns `{ok: true}` and a kit structurally equal (deep-equal on the four known fields) to the original. | REQ-1.1, REQ-2.1 |
| P2 | **Invalid kits are refused**: for every kit with an injected `checkKit` problem (near-duplicate pattern, sub-minimum pulse, duplicate id), `kitFromHash` returns `ok: false` and `problems.length > 0`. | REQ-4.1, REQ-4.4 |
| P3 | **Arbitrary strings never throw**: for every random string (variable length, random bytes, base64-looking garbage, truncated valid payloads), `kitFromHash` returns a result object rather than throwing. | REQ-2.4, REQ-4.3 |
| P4 | **Export only carries known fields**: for every pattern with extra fields, the decoded kit's patterns contain exactly `id, meaning, priority, pulses`. | REQ-1.1 |
| P5 | **Decoded valid kit passes checkKit**: every `{ok: true}` result has `checkKit(result.kit).length === 0`. (Corollary of P1/P2, pinned directly.) | REQ-2.1, REQ-3.1 |
| P6 | **Hash prefix is required**: a valid payload without the `k=` prefix (or with another prefix) returns the "empty" no-op result, never a kit. | REQ-2.5 |
| P7 | **Non-ASCII meanings survive**: round-trip a kit whose meanings include multi-byte characters; the decoded meanings are identical. | REQ-1.1 |
| P8 | **loadSharedKit falls back on any failure**: for every failing decode or invalid kit, the returned kit is exactly the fallback kit and `usedShared` is false. | REQ-3.3, REQ-3.4 |

The existing seeded generator (`pattern(LIMITS)` in `pbt.js`) provides valid patterns; kits are built with `addPattern` so pairs satisfy `minDistance`, exactly as the "addPattern never breaks a valid kit" case already does. The random-string generator for P3 is a new small generator in the test file (seeded, so failures reproduce).
