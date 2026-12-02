// node test/cli.mjs — run the same property tests outside the browser (Node 18+). Exit 1 on any failure.
import { cases } from './signal.test.js';
let bad = 0;
for (const [name, f] of Object.entries(cases)) {
  let r; try { r = f(); } catch (e) { r = { ok: false, error: String(e) }; }
  console.log(`${r.ok ? 'PASS' : 'FAIL'} ${name}${r.runs ? ` (${r.runs})` : ''}`);
  if (!r.ok) { bad++; console.log(JSON.stringify(r.counterexample ?? r.error, null, 1)); }
}
process.exit(bad ? 1 : 0);
