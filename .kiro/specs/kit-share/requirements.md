# Requirements — Kit Share Link

## Scope
A user in the Kit Designer can produce a single URL that encodes the current kit in its hash fragment. Anyone who opens that URL in the Kit Designer or in either app gets the kit loaded automatically, after it passes `checkKit`. Broken, tampered, or too-similar kits are rejected with a readable reason. No server is involved.

---

## User stories and acceptance criteria (EARS)

### REQ-1 Export a kit as a URL

**Story.** As a Kit Designer user I want to copy a shareable URL for the current kit so that I can send it to someone who does not have my local kit file.

**AC-1.1** WHEN the user clicks "Copy share link" in the Kit Designer, the system SHALL write a URL to the clipboard whose hash fragment fully encodes every signal in the current kit (id, meaning, priority, pulses).

**AC-1.2** The URL SHALL load in a browser tab without any server request beyond fetching the static files; the kit data SHALL be carried entirely in the hash fragment.

**AC-1.3** WHEN the kit is empty, the system SHALL disable (or hide) the "Copy share link" button and SHALL NOT produce a URL.

**AC-1.4** WHEN the clipboard write succeeds, the system SHALL show a brief confirmation message (e.g. "Link copied") in an `aria-live` region.

**AC-1.5** WHEN the clipboard write fails (permissions denied), the system SHALL display the full URL in a selectable text field so the user can copy it manually.

---

### REQ-2 Import a kit from a URL hash in the Kit Designer

**Story.** As a recipient I want to open a share link in the Kit Designer and see the shared kit loaded and validated so that I can inspect and play every signal.

**AC-2.1** WHEN the page loads with a non-empty hash fragment that is a valid encoded kit, the system SHALL decode the kit, run `checkKit`, and — if it passes — replace the working kit with the decoded kit.

**AC-2.2** WHEN import succeeds, the system SHALL show a notice that identifies how many signals were loaded and from where (e.g. "Loaded 6 signals from share link").

**AC-2.3** WHEN the hash is present but `checkKit` returns one or more problems, the system SHALL NOT load the kit, SHALL display each problem as a readable sentence, and SHALL leave the existing working kit unchanged.

**AC-2.4** WHEN the hash is present but cannot be decoded (malformed base64, invalid JSON, wrong structure), the system SHALL display a single readable error (e.g. "Share link could not be read — it may be corrupted") and SHALL NOT throw an unhandled exception.

**AC-2.5** WHEN the page loads with no hash, or with a hash that does not begin with the kit-share prefix, the system SHALL start normally and SHALL NOT show any import-related message.

---

### REQ-3 Import a kit from a URL hash in an app

**Story.** As a recipient I want to open a share link in the Alert Receiver or Pace Coach and have the shared kit take effect for that session so that I can test a custom kit in context.

**AC-3.1** WHEN the app page loads with a valid kit hash, the system SHALL decode, validate with `checkKit`, and — if it passes — use the decoded kit in place of the app's built-in `kit.js` for the lifetime of that page load.

**AC-3.2** WHEN import succeeds, the system SHALL show a dismissable notice (e.g. "Using shared kit — 5 signals") in an `aria-live` region.

**AC-3.3** WHEN the hash is present but `checkKit` fails or the payload cannot be decoded, the system SHALL fall back to the built-in kit, display the reason(s), and SHALL NOT throw an unhandled exception.

**AC-3.4** A session using a shared kit SHALL NOT affect any other tab or any subsequent page load that arrives without a kit hash.

---

### REQ-4 Reject invalid or tampered kits

**Story.** As any user I want any corrupted or deliberately altered kit to be refused with a clear reason so that I never accidentally rely on a kit that has not passed the kit rules.

**AC-4.1** A kit whose `checkKit` result is non-empty SHALL be refused on import in all entry points (Designer, Alert Receiver, Pace Coach).

**AC-4.2** The refusal message SHALL include every problem string returned by `checkKit`, verbatim.

**AC-4.3** Decoding an arbitrary string (random bytes, truncated hash, URL with wrong prefix) SHALL NOT throw an unhandled exception; it SHALL return a structured error result.

**AC-4.4** A kit that was valid at export time but whose signals have been edited in transit (e.g. a pulse value changed in the hash) SHALL be caught by `checkKit` or `validate` and refused with the specific problem named.

---

### REQ-5 No server, no bundler, no new dependencies

**Story.** As a developer I want the share-link feature to follow the existing stack so that the project stays deployable as plain static files.

**AC-5.1** The encode and decode functions SHALL be implemented as a plain ES module in `skeleton/` with zero `import` statements that point outside `skeleton/`.

**AC-5.2** The URL hash encoding SHALL use only APIs available in every modern browser and in Node 18+ without additional packages (`btoa`/`atob`, `encodeURIComponent`/`decodeURIComponent`, `JSON`).

**AC-5.3** The implementation SHALL add no new npm dependencies and SHALL require no build step.
