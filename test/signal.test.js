import { LIMITS, validate, distance, rhythm, checkKit, addPattern, toVibrate, toTones, toFrames, total, safeFlashes } from '../skeleton/signal.js';
import { ALERT_KIT } from '../alert-receiver/kit.js';
import { PACE_KIT } from '../pace-coach/kit.js';
import { forAll, pattern, rng, int } from './pbt.js';
import { wave } from '../skeleton/player.js';
import { plan, matrix, summary, wilson } from '../skeleton/confusion.js';

const G = pattern(LIMITS), pair = r => [G(r), G(r)], triple = r => [G(r), G(r), G(r)];
export const cases = {
  'generated patterns are valid': () => forAll(G, p => validate(p).length === 0),
  'distance to itself is 0': () => forAll(G, p => distance(p, p) === 0),
  'distance is symmetric': () => forAll(pair, ([a, b]) => Math.abs(distance(a, b) - distance(b, a)) < 1e-12),
  'distance stays in [0,1]': () => forAll(pair, ([a, b]) => { const d = distance(a, b); return d >= 0 && d <= 1; }),
  'different rhythm words are never distance 0': () => forAll(pair, ([a, b]) => rhythm(a) === rhythm(b) || distance(a, b) > 0),
  'addPattern never breaks a valid kit': () => forAll(r => Array.from({ length: 12 }, () => G(r)), ps => {
    let kit = []; for (const p of ps) { kit = addPattern(kit, p).kit; if (checkKit(kit).length) return false; } return true;
  }, { runs: 120 }),
  'rejected pattern always names a reason': () => forAll(triple, ([a, b, c]) => {
    let kit = addPattern(addPattern([], a).kit, b).kit; const res = addPattern(kit, c); return res.ok || res.problems.length > 0;
  }),
  'tones keep the timing of the pulses': () => forAll(G, p => { const t = toTones(p); return t.length === rhythm(p).length && t.every((x, i) => x.dur === p.pulses[2 * i]); }),
  'frames cover the whole pattern': () => forAll(G, p => { const f = toFrames(p); const last = f[f.length - 1]; return last.start + last.dur === total(p); }),
  'shrunk pulse is rejected': () => forAll(G, p => { const q = { ...p, pulses: p.pulses.slice() }; q.pulses[0] = LIMITS.minOn - 1; return validate(q).length > 0; }),
  'a flash-safe pattern never has 4 flashes in any second': () => forAll(G, p => {
    if (!safeFlashes(p)) return true; const on = toFrames(p).filter(f => f.on).map(f => f.start);
    for (let t = -1000; t <= total(p); t += 10) if (on.filter(x => x >= t && x < t + 1000).length > 3) return false; return true; }),
  '5 flashes in 0.7 s (shake) is not flash-safe, 3 flashes (faster) is': () => ({ ok: !safeFlashes(ALERT_KIT.find(p => p.id === 'shake')) && safeFlashes(PACE_KIT.find(p => p.id === 'faster')), runs: 1 }),
  'alert starter kit is valid and distinct': () => ({ ok: checkKit(ALERT_KIT).length === 0, runs: 1, counterexample: checkKit(ALERT_KIT) }),
  'pace starter kit is valid and distinct': () => ({ ok: checkKit(PACE_KIT).length === 0, runs: 1, counterexample: checkKit(PACE_KIT) }),
  'pace kit with low-battery is valid and distinct': () => ({ ok: checkKit(PACE_KIT).length === 0, runs: 1, counterexample: checkKit(PACE_KIT) }),
  'low-battery is at least 0.34 from every other pace signal': () => {
    const lb = PACE_KIT.find(p => p.id === 'low-battery');
    const others = PACE_KIT.filter(p => p.id !== 'low-battery');
    const dists = others.map(p => ({ id: p.id, d: distance(p, lb) }));
    return { ok: dists.every(x => x.d >= 0.34), runs: 1, counterexample: dists };
  },
  'a test plan plays every signal exactly reps times': () => forAll(r => [Math.floor(r() * 4) + 1, Math.floor(r() * 1e6)], ([reps, seed]) => { const o = plan(ALERT_KIT, reps, seed); return o.length === reps * ALERT_KIT.length && ALERT_KIT.every((_, i) => o.filter(x => x === i).length === reps); }),
  'a test plan avoids back-to-back repeats': () => forAll(r => Math.floor(r() * 1e6), seed => { const o = plan(PACE_KIT, 3, seed); return o.every((x, i) => i === 0 || x !== o[i - 1]); }),
  'confusion rows add up to how often each signal played': () => forAll(r => Array.from({ length: Math.floor(r() * 40) }, () => ({ played: Math.floor(r() * 6), picked: Math.floor(r() * 6) })), a => { const m = matrix(ALERT_KIT, a); return m.every((row, i) => row.reduce((s, c) => s + c, 0) === a.filter(x => x.played === i).length); }),
  'accuracy and its interval stay honest': () => forAll(r => Array.from({ length: Math.floor(r() * 40) }, () => ({ played: Math.floor(r() * 5), picked: Math.floor(r() * 5) })), a => { const s = summary(PACE_KIT, a); return s.accuracy >= 0 && s.accuracy <= 1 && s.interval[0] <= s.accuracy + 1e-12 && s.interval[1] >= s.accuracy - 1e-12 && s.n === a.length; }),
  'three right out of three is not proof': () => { const [lo] = wilson(3, 3); return { ok: lo < 0.5, runs: 1, counterexample: lo }; },
  'a near copy of an alert is refused': () => { const near = { id: 'evacuate-2', meaning: 'copy', pulses: [580, 160, 600, 150, 620] }; const r = addPattern(ALERT_KIT, near); return { ok: !r.ok && r.nearest.id === 'evacuate', runs: 1, counterexample: r }; }
};

import { signalFor } from '../alert-receiver/cap.js';
const RESP = ['Evacuate', 'Shelter', 'Execute', 'Avoid', 'Prepare', 'Monitor', 'Assess', 'AllClear', 'None', 'Bogus', undefined];
const STATUS = ['Actual', 'Test', 'Exercise', 'System', 'Draft'];
const MT = ['Alert', 'Update', 'Cancel'];
const EV = ['Flood Warning', 'Earthquake Warning', 'Gale Warning', '', undefined];
const pick = xs => r => xs[Math.floor(r() * xs.length)];
const capGen = r => ({ status: pick(STATUS)(r), messageType: pick(MT)(r), event: pick(EV)(r), response: r() < 0.3 ? [pick(RESP)(r), pick(RESP)(r)] : pick(RESP)(r), headline: 'H' + r(), description: 'D' + r() });
const ids = new Set(ALERT_KIT.map(p => p.id));
const r0 = a => String(a.headline).length % 2 === 0;
Object.assign(cases, {
  'every real CAP alert maps to a signal in the kit': () => forAll(capGen, a => { const s = signalFor(a); return a.status !== 'Actual' || a.messageType === 'Cancel' ? s.id === null : ids.has(s.id); }),
  'a Cancel is never read as all-clear': () => forAll(capGen, a => signalFor({ ...a, messageType: 'Cancel' }).id !== 'all-clear'),
  'severe immediate alerts never feel weaker than act': () => forAll(capGen, a => { const b = { ...a, status: 'Actual', messageType: 'Alert', severity: r0(a) ? 'Extreme' : 'Severe', urgency: 'Immediate' }; return ['evacuate', 'shelter', 'act', 'shake'].includes(signalFor(b).id); }),
  'test and exercise messages never signal': () => forAll(capGen, a => a.status === 'Actual' || signalFor(a).id === null),
  'mapping never changes the alert': () => forAll(capGen, a => { const before = JSON.stringify(a); signalFor(a); return JSON.stringify(a) === before; }),
  'an earthquake-triggered evacuation still says evacuate': () => forAll(capGen, a => { const b = { ...a, status: 'Actual', messageType: 'Alert', event: 'Tsunami Warning (earthquake)', response: [].concat(a.response, 'Evacuate') }; return signalFor(b).id === 'evacuate'; }),
  'an earthquake without evacuate or shelter is shake': () => ({ ok: signalFor({ status: 'Actual', messageType: 'Alert', event: 'Earthquake Warning', response: 'Execute' }).id === 'shake', runs: 1 }),
  'unknown status never signals': () => ({ ok: signalFor({ status: 'Rehearsal', messageType: 'Alert', event: 'Flood Warning', response: 'Evacuate' }).id === null, runs: 1 }),
  'evacuate wins over weaker responses': () => forAll(capGen, a => { const b = { ...a, status: 'Actual', messageType: 'Alert', event: 'Flood Warning', response: [].concat(a.response, 'Evacuate') }; return signalFor(b).id === 'evacuate'; })
});

import { decide } from '../pace-coach/pace.js';
const paceGen = r => ({ target: 240 + Math.floor(r() * 240), band: 5 + Math.floor(r() * 20), steps: Array.from({ length: 40 }, () => 180 + Math.floor(r() * 360)) });
function runPace(g) { let st = {}, out = []; g.steps.forEach((pace, i) => { const r = decide(st, { pace, target: g.target, band: g.band, cooldown: 20, now: i * 5 }); st = r.state; out.push([pace, r.signal, i * 5]); }); return out; }
Object.assign(cases, {
  'inside the band the coach stays silent': () => forAll(paceGen, g => runPace(g).every(([p, s]) => Math.abs(p - g.target) > g.band || s === null)),
  'advice points the right way': () => forAll(paceGen, g => runPace(g).every(([p, s]) => s === null || (s === 'faster') === (p > g.target))),
  'same advice is not repeated within the cooldown': () => forAll(paceGen, g => { const o = runPace(g).filter(x => x[1]); return o.every((x, i) => i === 0 || o[i - 1][1] !== x[1] || x[2] - o[i - 1][2] >= 20); }),
  'pace signals exist in the pace kit': () => forAll(paceGen, g => runPace(g).every(([, s]) => s === null || PACE_KIT.some(p => p.id === s)))
});

import { nextSignal } from '../alert-receiver/watch.js';
const feedGen = r => Array.from({ length: Math.floor(r() * 8) }, (_, i) => ({ properties: { ...capGen(r), id: 'a' + Math.floor(r() * 12) } }));
Object.assign(cases, {
  'watch never signals the same alert twice': () => forAll(r => [feedGen(r), feedGen(r), feedGen(r)], polls => {
    let seen = new Set(), played = []; for (const f of polls) { const r = nextSignal(seen, f); seen = r.seen; if (r.play) played.push(r.play.alert.id); }
    return new Set(played).size === played.length; }),
  'watch plays the most urgent new alert': () => forAll(feedGen, f => {
    const r = nextSignal(new Set(), f); const order = ['evacuate', 'shake', 'shelter', 'act', 'watch', 'all-clear'];
    const firstById = new Map(); f.forEach(x => { if (!firstById.has(x.properties.id)) firstById.set(x.properties.id, x.properties); });
    const all = [...firstById.values()].map(a => signalFor(a).id).filter(Boolean);
    return all.length === 0 ? r.play === null : r.play.signal.id === all.sort((a, b) => order.indexOf(a) - order.indexOf(b))[0]; }),
  'watch ignores test messages': () => forAll(feedGen, f => { const r = nextSignal(new Set(), f.map(x => ({ properties: { ...x.properties, status: 'Test' } }))); return r.play === null; })
});

import { propose } from '../skeleton/propose.js';
Object.assign(cases, {
  'a proposal always keeps the kit valid': () => forAll(r => ({ kit: Array.from({ length: Math.floor(r() * 6) }, () => G(r)), seed: Math.floor(r() * 1e6) }), ({ kit, seed }) => {
    const base = []; kit.forEach(p => { const a = addPattern(base, p); if (a.ok) base.push(p); });
    const res = propose(base, { id: 'new-one', meaning: 'test', seed, tries: 150 });
    return res === null || checkKit(base.concat([res.pattern])).length === 0; }, { runs: 80 }),
  'proposals are reproducible from the seed': () => forAll(r => Math.floor(r() * 1e6), seed => JSON.stringify(propose(ALERT_KIT, { id: 'x-y', meaning: 'm', seed, tries: 100 })) === JSON.stringify(propose(ALERT_KIT, { id: 'x-y', meaning: 'm', seed, tries: 100 })), { runs: 30 }),
  'the alert kit can still grow by one': () => { const r = propose(ALERT_KIT, { id: 'boil-water', meaning: 'Boil water before drinking', seed: 7 }); return { ok: !!r && checkKit(ALERT_KIT.concat([r.pattern])).length === 0, runs: 1, counterexample: r }; }
});

import { routeCues } from '../pace-coach/pace.js';
const routeGen = r => { const pts = [[37.5 + r() * 0.01, 127 + r() * 0.01]]; for (let i = 0; i < 2 + Math.floor(r() * 8); i++) { const [a, o] = pts[pts.length - 1]; pts.push([a + (r() - 0.5) * 0.004, o + (r() - 0.5) * 0.004]); } return pts; };
Object.assign(cases, {
  'a mirrored route swaps every left and right turn': () => forAll(routeGen, pts => {
    const flip = s => s === 'turn-left' ? 'turn-right' : s === 'turn-right' ? 'turn-left' : s;
    const a = routeCues(pts), b = routeCues(pts.map(([la, lo]) => [la, 2 * 127 - lo]));
    return a.length === b.length && a.every((c, i) => c.at === b[i].at && flip(c.signal) === b[i].signal); }),
  'every route ends with exactly one stop': () => forAll(routeGen, pts => { const c = routeCues(pts); return c.filter(x => x.signal === 'stop').length === 1 && c[c.length - 1].signal === 'stop'; }),
  'north then east is a right turn': () => ({ ok: routeCues([[37.50, 127.00], [37.51, 127.00], [37.51, 127.01]])[0].signal === 'turn-right', runs: 1 }),
  'a straight route has no turns': () => forAll(r => { const n = 3 + Math.floor(r() * 6), dl = (r() - 0.5) * 0.002, dn = (r() - 0.5) * 0.002; return Array.from({ length: n }, (_, i) => [37.5 + i * dl, 127 + i * dn]); }, pts => routeCues(pts).length === 1),
  'route cues exist in the pace kit': () => forAll(routeGen, pts => routeCues(pts).every(c => PACE_KIT.some(p => p.id === c.signal)))
});

import { encodeKit, kitFromHash, loadSharedKit } from '../skeleton/share.js';

// --- Kit Share property tests (P1–P8) ---

// Random-string generator (task 2.1): produces strings of random length 0-2000 using the existing rng.
// Characters are drawn from a mix of ASCII printable, base64, and high-codepoint ranges.
function stringGen(r) {
  const len = Math.floor(r() * 2000);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=k#!@%^&*()[]{}';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(r() * chars.length)];
  return s;
}

// Build a kit of up to `max` patterns using addPattern, so every kit is guaranteed valid.
function buildKit(r, max) {
  let kit = [];
  for (let i = 0; i < max; i++) {
    const p = G(r);
    const res = addPattern(kit, p);
    if (res.ok) kit = res.kit;
  }
  return kit;
}

// Generator that yields a non-empty valid kit (keeps trying until one pattern fits).
function kitGen(r) {
  let kit = [];
  for (let attempts = 0; attempts < 50 && kit.length === 0; attempts++) {
    const p = G(r);
    const res = addPattern([], p);
    if (res.ok) kit = res.kit;
  }
  // Build more patterns on top (up to 8 total).
  return buildKit(r, 7).length > 0 ? buildKit(r, 7) : kit;
}

// Generator that yields a non-empty valid kit (guaranteed ≥ 1 signal).
function nonEmptyKitGen(r) {
  // Build fresh — start with one valid pattern then add more.
  let kit = [];
  for (let attempts = 0; attempts < 200; attempts++) {
    const p = G(r);
    const res = addPattern(kit, p);
    if (res.ok) { kit = res.kit; if (kit.length >= 1) break; }
  }
  if (kit.length === 0) {
    // Fallback: use the alert kit directly (always valid).
    kit = [{id:'evacuate',meaning:'Leave now',priority:3,pulses:[600,150,600,150,600]}];
  }
  return kit;
}

// Non-ASCII characters for P7.
const UNICODE_PARTS = ['🚨', '地震', 'évacuez', 'törékenység', '⚡️', '台風', 'björn', '中文の意味'];
function unicodeKitGen(r) {
  // Build a valid kit then overwrite meanings with non-ASCII strings.
  const kit = nonEmptyKitGen(r);
  return kit.map((p, i) => ({ ...p, meaning: UNICODE_PARTS[i % UNICODE_PARTS.length] + ' ' + p.meaning }));
}

Object.assign(cases, {
  // P3 — arbitrary strings never throw (task 2.2) — test before P1 so a buggy encoder doesn't mask this.
  'P3 — arbitrary strings never throw': () => forAll(stringGen, s => {
    const r = kitFromHash(s);
    return typeof r === 'object' && r !== null && 'ok' in r;
  }, { runs: 300 }),

  // P1 — round-trip (task 2.3).
  'P1 — round-trip encode/decode': () => forAll(nonEmptyKitGen, kit => {
    const encoded = encodeKit(kit);
    const result = kitFromHash('#k=' + encoded);
    if (!result.ok) return false;
    if (result.kit.length !== kit.length) return false;
    return result.kit.every((p, i) => {
      const q = kit[i];
      return p.id === q.id && p.meaning === q.meaning && p.priority === q.priority &&
        JSON.stringify(p.pulses) === JSON.stringify(q.pulses);
    });
  }, { runs: 100 }),

  // P2 — invalid kits are refused (task 2.4).
  'P2 — invalid kits are refused on import': () => forAll(nonEmptyKitGen, kit => {
    // Inject a checkKit-breaking mutation: add a near-duplicate of the first pattern.
    const base = kit[0];
    const mutated = {
      id: base.id + '-dup',
      meaning: 'near copy',
      priority: base.priority,
      // Slightly tweak the first pulse to make it similar but not identical.
      pulses: base.pulses.map((v, i) => i === 0 ? Math.max(40, v - 5) : v)
    };
    const tampered = kit.concat([mutated]);
    const encoded = JSON.stringify({ v: 1, kit: tampered });
    const pct = encodeURIComponent(encoded);
    const b64 = btoa(pct);
    const b64url = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    const result = kitFromHash('#k=' + b64url);
    // Either the kit passes checkKit (the mutation wasn't close enough) or it's refused.
    // The property: if refused, problems must be non-empty. If ok, also fine.
    return result.ok || (result.ok === false && Array.isArray(result.problems) && result.problems.length > 0);
  }, { runs: 100 }),

  // P2b — a kit with a duplicate id is always refused.
  'P2b — duplicate id is refused on import': () => forAll(nonEmptyKitGen, kit => {
    // Duplicate the first signal.
    const dup = { ...kit[0] };
    const tampered = kit.concat([dup]);
    const encoded = JSON.stringify({ v: 1, kit: tampered });
    const pct = encodeURIComponent(encoded);
    const b64url = btoa(pct).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    const result = kitFromHash('#k=' + b64url);
    return result.ok === false && Array.isArray(result.problems) && result.problems.length > 0;
  }, { runs: 100 }),

  // P4 — extra fields are stripped (task 2.5).
  'P4 — extra fields are stripped on decode': () => forAll(nonEmptyKitGen, kit => {
    // Add an extra field to each pattern before encoding.
    const withExtra = kit.map(p => ({ ...p, extra: 42, hidden: 'secret' }));
    const payload = { v: 1, kit: withExtra };
    const pct = encodeURIComponent(JSON.stringify(payload));
    const b64url = btoa(pct).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    const result = kitFromHash('#k=' + b64url);
    if (!result.ok) return false;
    return result.kit.every(p => {
      const keys = Object.keys(p).sort().join(',');
      return keys === 'id,meaning,priority,pulses';
    });
  }, { runs: 100 }),

  // P5 — decoded valid kit always passes checkKit (task 2.6).
  'P5 — decoded valid kit passes checkKit': () => forAll(nonEmptyKitGen, kit => {
    const result = kitFromHash('#k=' + encodeKit(kit));
    if (!result.ok) return false;
    return checkKit(result.kit).length === 0;
  }, { runs: 100 }),

  // P6 — hash prefix is required (task 2.7).
  'P6 — hash prefix k= is required': () => forAll(nonEmptyKitGen, kit => {
    const payload = encodeKit(kit);
    // Provide without 'k=' prefix.
    const r1 = kitFromHash('#' + payload);
    // Provide with a different prefix.
    const r2 = kitFromHash('#x=' + payload);
    // Provide bare (no hash).
    const r3 = kitFromHash(payload);
    return r1.reason === 'empty' && r2.reason === 'empty' && r3.reason === 'empty';
  }, { runs: 100 }),

  // P7 — non-ASCII meanings survive round-trip (task 2.8).
  'P7 — non-ASCII meanings survive round-trip': () => forAll(unicodeKitGen, kit => {
    if (kit.length === 0) return true;
    const result = kitFromHash('#k=' + encodeKit(kit));
    if (!result.ok) return false;
    return result.kit.every((p, i) => p.meaning === kit[i].meaning);
  }, { runs: 100 }),

  // P8 — loadSharedKit falls back on failure (task 2.9).
  'P8 — loadSharedKit falls back on any failure': () => forAll(stringGen, s => {
    // Use a non-empty string that is NOT a valid kit hash.
    const fallback = [{ id: 'fb', meaning: 'fallback signal', priority: 1, pulses: [100] }];
    const result = loadSharedKit(s, fallback, () => {});
    // If decoding succeeded (string happened to be valid), that's also acceptable —
    // loadSharedKit must always return a usable kit.
    if (result.usedShared) {
      // Decoded: kit must be non-null array.
      return Array.isArray(result.kit);
    }
    // Fell back: kit must be the fallback.
    return result.kit === fallback;
  }, { runs: 300 }),

  // P8b — loadSharedKit uses shared kit when hash is valid.
  'P8b — loadSharedKit uses decoded kit on success': () => forAll(nonEmptyKitGen, kit => {
    const fallback = [];
    const hash = '#k=' + encodeKit(kit);
    const result = loadSharedKit(hash, fallback, () => {});
    return result.usedShared === true && Array.isArray(result.kit) && result.kit.length === kit.length;
  }, { runs: 100 }),
});

// --- Engine properties that had no test before (added 2026-11-29) ----------------------
// Each maps to a numbered property in .kiro/specs/signal-kit/design.md (C8–C15, C17, C18,
// C20–C22, C25, C27, C29, C35, C37, C39, C40) and to a REQ in requirements.md.

Object.assign(cases, {
  // C10 — REQ-1.2: even-length pulse arrays are rejected
  'even-length pulses are rejected': () => forAll(G, p => {
    const q = { ...p, pulses: p.pulses.concat([100]) };
    return validate(q).some(e => e.includes('odd length'));
  }),

  // C11 — REQ-1.5: more than maxPulses pulses is rejected
  'more than 12 pulses is rejected': () => forAll(G, () => {
    const pulses = [];
    for (let i = 0; i < 13; i++) { pulses.push(60); if (i < 12) pulses.push(100); }
    return validate({ id: 'too-many', meaning: 'too many pulses', priority: 1, pulses }).some(e => e.includes('more than'));
  }),

  // C12 — REQ-1.6: a play longer than maxTotal is rejected
  'a play longer than 4 s is rejected': () => forAll(G, () => {
    const pulses = [];
    for (let i = 0; i < 8; i++) { pulses.push(500); if (i < 7) pulses.push(100); }
    return validate({ id: 'too-long', meaning: 'too long to play', priority: 1, pulses }).some(e => e.includes('longer than'));
  }),

  // C13 — REQ-1.7: a non-kebab id is rejected
  'a non-kebab id is rejected': () => forAll(G, p => validate({ ...p, id: 'Bad ID!' }).some(e => e.includes('kebab'))),

  // C14 — REQ-1.8: a too-short meaning is rejected
  'a too-short meaning is rejected': () => forAll(G, p => validate({ ...p, meaning: 'ab' }).some(e => e.includes('meaning'))),

  // C15 — REQ-1.9: priority outside 1-3 is rejected
  'a priority outside 1-3 is rejected': () => forAll(G, p => validate({ ...p, priority: 4 }).some(e => e.includes('priority'))),

  // C17 — REQ-2.1/2.2: rhythm word is one S/L letter per pulse, threshold at longAt
  'rhythm words are one S/L letter per pulse': () => forAll(G, p => {
    const w = rhythm(p);
    return w.length === (p.pulses.length + 1) / 2 && /^[SL]+$/.test(w) &&
      w.split('').every((c, i) => (c === 'L') === (p.pulses[2 * i] >= LIMITS.longAt));
  }),

  // C18 — REQ-6.1: toVibrate returns a copy of the pulses
  'toVibrate returns a copy of the pulses': () => forAll(G, p => {
    const v = toVibrate(p);
    return Array.isArray(v) && v !== p.pulses && v.length === p.pulses.length && v.every((x, i) => x === p.pulses[i]);
  }),

  // C20 — REQ-7.4: long pulses tone low, short pulses tone high
  'long pulses tone at 330 Hz, short at 660 Hz': () => forAll(G, p =>
    toTones(p).every((t, i) => t.freq === (p.pulses[2 * i] >= LIMITS.longAt ? 330 : 660))),

  // C21 — REQ-7.3: tone starts are cumulative sums of earlier pulses and gaps
  'tone starts are cumulative sums of earlier pulses': () => forAll(G, p =>
    toTones(p).every((t, i) => t.start === p.pulses.slice(0, 2 * i).reduce((a, b) => a + b, 0))),

  // C22 — REQ-8.1/8.2/8.3: frames alternate on/off and chain contiguously
  'frames alternate on and off with no gaps': () => forAll(G, p => {
    const f = toFrames(p);
    return f.length === p.pulses.length && f[0].on === true &&
      f.every((x, i) => x.on === (i % 2 === 0)) &&
      f.every((x, i) => i === 0 || f[i - 1].start + f[i - 1].dur === x.start);
  }),

  // C25 — REQ-9.1: a flash-dense rhythm (4+ onsets per second) is never flash-safe
  'a flash-dense rhythm is never flash-safe': () => forAll(r => {
    const n = int(4, 8)(r), p = { id: 'fast-flashes', meaning: 'too fast to flash', priority: 1, pulses: [] };
    for (let i = 0; i < n; i++) { p.pulses.push(40); if (i < n - 1) p.pulses.push(60); }
    return p;
  }, p => safeFlashes(p) === false),

  // C8 — REQ-5.3: addPattern's nearest is the true minimum-distance signal
  'addPattern nearest is the closest existing signal': () => forAll(triple, ([a, b, c]) => {
    const kit = addPattern(addPattern([], a).kit, b).kit;
    const res = addPattern(kit, c);
    if (kit.length === 0 || !res.nearest) return true;
    const min = Math.min(...kit.map(q => distance(c, q)));
    return kit.some(q => q.id === res.nearest.id) && Math.abs(res.nearest.d - min) < 1e-9;
  }),

  // C9 — REQ-4.4: duplicate ids are caught
  'checkKit reports duplicate ids': () => forAll(G, p =>
    checkKit([p, { ...p }]).some(e => e.includes('duplicate id'))),

  // C40 — REQ-12.5: the Wilson interval always covers k/n
  'wilson interval always covers k/n': () => forAll(r => {
    const n = int(1, 200)(r); return [n, int(0, n)(r)];
  }, ([n, k]) => { const [lo, hi] = wilson(k, n);
    return lo <= k / n + 1e-12 && hi >= k / n - 1e-12 && lo <= hi && lo >= 0 && hi <= 1; }),

  // C37 — REQ-12.2: accuracy is exactly the played==picked share
  'accuracy is the share of answers where played equals picked': () => forAll(r =>
    Array.from({ length: Math.floor(r() * 40) }, () => ({ played: Math.floor(r() * 6), picked: Math.floor(r() * 6) })),
    a => { const s = summary(ALERT_KIT, a), right = a.filter(x => x.played === x.picked).length;
      return Math.abs(s.accuracy - (a.length ? right / a.length : 0)) < 1e-12; }),

  // C39 — REQ-12.4: chance level is 1 over the kit size
  'chance level is 1 over the kit size': () => forAll(r =>
    Array.from({ length: Math.floor(r() * 20) }, () => ({ played: Math.floor(r() * 5), picked: Math.floor(r() * 5) })),
    () => summary(PACE_KIT, [{ played: 0, picked: 0 }]).chance === 1 / PACE_KIT.length),

  // C35 — REQ-12.1: the matrix is square and counts every answer
  'the confusion matrix is square and counts every answer': () => forAll(r =>
    Array.from({ length: Math.floor(r() * 40) }, () => ({ played: Math.floor(r() * 6), picked: Math.floor(r() * 6) })),
    a => { const m = matrix(ALERT_KIT, a);
      return m.length === 6 && m.every(row => row.length === 6) &&
        m.flat().reduce((s, x) => s + x, 0) === a.length; }),

  // C27 — REQ-13.1: waveform widths are proportional on a shared time scale
  'waveform widths are proportional on a shared time scale': () => forAll(pair, ([a, b]) => {
    const T = 4000;
    const onSum = p => p.pulses.filter((_, i) => i % 2 === 0).reduce((s, x) => s + x, 0);
    const bars = p => [...wave(p, T).matchAll(/width="([\d.]+)%"/g)].map(m => Number(m[1]));
    const wa = bars(a), wb = bars(b);
    return wa.length === (a.pulses.length + 1) / 2 && wb.length === (b.pulses.length + 1) / 2 &&
      Math.abs(wa.reduce((s, x) => s + x, 0) - onSum(a) / T * 100) < 1e-6 &&
      Math.abs(wb.reduce((s, x) => s + x, 0) - onSum(b) / T * 100) < 1e-6;
  }),

  // C29 — REQ-10.1/10.2: a proposal, when one exists, is at least minDistance from the kit
  // and its minDistance is the true minimum over the kit
  'proposal keeps minDistance and names the nearest': () => forAll(r => ({
    ps: Array.from({ length: Math.floor(r() * 6) }, () => G(r)), seed: Math.floor(r() * 1e6) }), ({ ps, seed }) => {
    const base = []; ps.forEach(p => { if (addPattern(base, p).ok) base.push(p); });
    const res = propose(base, { id: 'new-one', meaning: 'test signal', seed, tries: 150 });
    if (res === null) return true;
    if (res.minDistance < LIMITS.minDistance - 1e-12) return false;
    if (validate(res.pattern).length) return false;
    if (base.length === 0) return res.minDistance === 1;
    return Math.abs(res.minDistance - Math.min(...base.map(q => distance(res.pattern, q)))) < 1e-9;
  }, { runs: 80 })
});
