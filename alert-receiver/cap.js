// Map a CAP 1.2 alert (as NWS GeoJSON properties) to a signal id in ALERT_KIT.
// Uses the standard CAP <responseType> first, so it works for any CAP source, not just one country.
// Never changes the alert: the caller shows headline/description/instruction exactly as received.
const BY_RESPONSE = {
  Evacuate: 'evacuate', Shelter: 'shelter',
  Execute: 'act', Avoid: 'act',
  Prepare: 'watch', Monitor: 'watch', Assess: 'watch', None: 'watch',
  AllClear: 'all-clear'
};

// Returns {id, why} or {id: null, why} when the message must not raise a signal.
export function signalFor(p) {
  if (!p || typeof p !== 'object') return { id: null, why: 'no alert' };
  // Only CAP status 'Actual' may signal; Test, Exercise, System, Draft or anything unknown is shown, never signalled.
  if (p.status !== 'Actual') return { id: null, why: `status ${p.status} — shown, not signalled` };
  // A Cancel withdraws one message; it does not mean the danger is over. Show it, no signal.
  if (p.messageType === 'Cancel') return { id: null, why: 'messageType Cancel — one message withdrawn, not an all-clear' };
  const r = Array.isArray(p.response) ? p.response : [p.response];
  // When several responses are given, take the most urgent one.
  const order = ['evacuate', 'shelter', 'act', 'watch', 'all-clear'];
  const ids = r.map(x => BY_RESPONSE[x]).filter(Boolean).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  let pick = ids.length ? { id: ids[0], why: `response ${r.join(', ')}` } : { id: 'watch', why: 'no known response — default to watch' };
  // An earthquake gets its own 'drop, cover, hold on' signal — unless the alert already says leave or take shelter
  // (e.g. a tsunami evacuation triggered by an earthquake), which must win.
  if (/earthquake/i.test(p.event || '') && !['evacuate', 'shelter'].includes(pick.id)) pick = { id: 'shake', why: `event "${p.event}"` };
  // Never let a severe, immediate alert feel like "be ready": raise it to at least 'act'.
  const severeNow = (p.severity === 'Extreme' || p.severity === 'Severe') && p.urgency === 'Immediate';
  if (severeNow && order.indexOf(pick.id) > order.indexOf('act')) pick = { id: 'act', why: pick.why + `; raised to act (${p.severity}, ${p.urgency})` };
  return pick;
}

export function alertsFrom(geojson) {
  return (geojson.features || []).map(f => ({ alert: f.properties, signal: signalFor(f.properties) }));
}
