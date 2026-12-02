// node test/sync-skeleton.mjs [--check]
// Each app folder carries its own copy of the skeleton files it uses, so either folder can be copied out and run alone.
// Without --check: copy skeleton/ → <app>/skeleton/. With --check: exit 1 if any copy differs from the source.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const APPS = ['alert-receiver', 'pace-coach'], FILES = ['signal.js', 'player.js', 'style.css', 'share.js'];
const check = process.argv.includes('--check');
let drift = 0;
for (const app of APPS) for (const f of FILES) {
  const src = readFileSync(join(root, 'skeleton', f), 'utf8'), dst = join(root, app, 'skeleton', f);
  const same = existsSync(dst) && readFileSync(dst, 'utf8') === src;
  if (check) { if (!same) { drift++; console.log(`DRIFT ${app}/skeleton/${f} differs from skeleton/${f}`); } }
  else if (!same) { mkdirSync(dirname(dst), { recursive: true }); writeFileSync(dst, src); console.log(`copied skeleton/${f} → ${app}/skeleton/${f}`); }
}
if (check) { console.log(drift ? `${drift} skeleton copies out of date — run node test/sync-skeleton.mjs` : 'skeleton copies match'); process.exit(drift ? 1 : 0); }
