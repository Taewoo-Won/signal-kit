// Kit share — encode a kit as a URL hash fragment and decode it back.
// Zero imports outside skeleton/. Works in every modern browser and Node 18+.
// See .kiro/specs/kit-share/ for the full spec.
import { checkKit } from './signal.js';

// --- encode ---------------------------------------------------------------

// Strips each pattern to the four canonical fields, wraps in {v:1,kit},
// then: JSON.stringify → encodeURIComponent → btoa → base64url (+->/_ =stripped).
// Throws TypeError if kit is not an array; that is the only throw path.
export function encodeKit(kit) {
  if (!Array.isArray(kit)) throw new TypeError('encodeKit: kit must be an array');
  const payload = {
    v: 1,
    kit: kit.map(p => ({ id: p.id, meaning: p.meaning, priority: p.priority, pulses: p.pulses }))
  };
  const json = JSON.stringify(payload);
  const pct  = encodeURIComponent(json);              // UTF-8 safe for btoa
  const b64  = btoa(pct);                              // btoa works on latin-1; pct is ASCII
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Returns baseURL + '#k=' + encodeKit(kit).
// When baseURL is omitted: uses location.href with any existing hash stripped (browser only).
export function shareURL(kit, baseURL) {
  if (baseURL === undefined) {
    // Strip existing hash from the current page URL.
    const href = typeof location !== 'undefined' ? location.href : '';
    baseURL = href.includes('#') ? href.slice(0, href.indexOf('#')) : href;
  }
  return baseURL + '#k=' + encodeKit(kit);
}

// --- decode ---------------------------------------------------------------

// Pure function: takes the raw hash string (with or without leading #), returns:
//   {ok:true,  kit}                          — decoded, shape-valid, checkKit passes
//   {ok:false, reason:'empty'}               — no hash, or hash doesn't start with k=
//   {ok:false, reason:'unreadable', problems} — bad base64 / JSON / shape
//   {ok:false, reason:'invalid',   problems} — decoded fine, but checkKit failed
// Never throws for any input.
export function kitFromHash(hash) {
  // Strip leading # if present.
  const s = typeof hash === 'string' && hash.startsWith('#') ? hash.slice(1) : (hash || '');

  // Must start with the k= prefix.
  if (!s.startsWith('k=')) return { ok: false, reason: 'empty' };

  const payload = s.slice(2);            // everything after k=

  try {
    // base64url → standard base64 → atob → decodeURIComponent → JSON.parse
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    // Pad to a multiple of 4 so atob does not throw on truncated strings.
    const padded = b64 + '===='.slice(b64.length % 4 || 4);
    let pct;
    try {
      pct = atob(padded);
    } catch (e) {
      return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — it may be corrupted (bad base64)'] };
    }

    let json;
    try {
      json = decodeURIComponent(pct);
    } catch (e) {
      return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — it may be corrupted (bad encoding)'] };
    }

    let envelope;
    try {
      envelope = JSON.parse(json);
    } catch (e) {
      return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — it may be corrupted (bad JSON)'] };
    }

    // Shape check: envelope must be {v:number, kit:array}.
    if (!envelope || typeof envelope !== 'object' || typeof envelope.v !== 'number') {
      return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — missing or invalid version field'] };
    }
    if (!Array.isArray(envelope.kit)) {
      return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — kit field is not an array'] };
    }

    // Each pattern must have the four required fields with the right types.
    const shapeProblems = [];
    for (let i = 0; i < envelope.kit.length; i++) {
      const p = envelope.kit[i];
      if (!p || typeof p !== 'object') { shapeProblems.push(`pattern ${i}: must be an object`); continue; }
      if (typeof p.id !== 'string')       shapeProblems.push(`pattern ${i}: id must be a string`);
      if (typeof p.meaning !== 'string')  shapeProblems.push(`pattern ${i}: meaning must be a string`);
      if (typeof p.priority !== 'number') shapeProblems.push(`pattern ${i}: priority must be a number`);
      if (!Array.isArray(p.pulses))       shapeProblems.push(`pattern ${i}: pulses must be an array`);
    }
    if (shapeProblems.length) {
      return { ok: false, reason: 'unreadable', problems: shapeProblems };
    }

    // Strip to the four known fields (drop any extra keys from the payload).
    const kit = envelope.kit.map(p => ({ id: p.id, meaning: p.meaning, priority: p.priority, pulses: p.pulses }));

    // Validate with checkKit.
    const kitProblems = checkKit(kit);
    if (kitProblems.length) {
      return { ok: false, reason: 'invalid', problems: kitProblems };
    }

    return { ok: true, kit };

  } catch (e) {
    // Catch-all: should not happen, but guarantees no unhandled exception.
    return { ok: false, reason: 'unreadable', problems: ['Share link could not be read — it may be corrupted'] };
  }
}

// --- convenience wrapper --------------------------------------------------

// Decodes the hash, falls back to `fallback`, calls `notify` with a human-readable
// status string when relevant (never called when hash is absent/un-prefixed).
// Returns {usedShared, kit, problems}.
export function loadSharedKit(hash, fallback, notify) {
  const result = kitFromHash(hash);

  if (result.reason === 'empty') {
    // No k= hash — start normally, no message.
    return { usedShared: false, kit: fallback, problems: [] };
  }

  if (result.ok) {
    const msg = `Using shared kit — ${result.kit.length} signal${result.kit.length !== 1 ? 's' : ''}`;
    if (typeof notify === 'function') notify(msg);
    return { usedShared: true, kit: result.kit, problems: [] };
  }

  // ok === false with a real reason (unreadable or invalid).
  const problems = result.problems || [];
  let msg;
  if (result.reason === 'unreadable') {
    msg = problems[0] || 'Share link could not be read — it may be corrupted';
  } else {
    // invalid: list every checkKit problem.
    msg = 'Shared kit was refused: ' + problems.join('; ');
  }
  if (typeof notify === 'function') notify(msg);
  return { usedShared: false, kit: fallback, problems };
}
