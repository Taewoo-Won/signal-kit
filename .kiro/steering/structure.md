# Steering — structure

## Folder layout
```
skeleton/           shared kit: signal.js, player.js, propose.js, confusion.js, style.css
alert-receiver/     App 1: kit.js (6 signals), cap.js, watch.js, index.html, data/, skeleton/
pace-coach/         App 2: kit.js (6 signals), pace.js, index.html, skeleton/
designer/           Kit Designer page (index.html)
tell/               Blind confusion test (index.html)
test/               signal.test.js, pbt.js, run.html, cli.mjs, sync-skeleton.mjs
requests/           Plain-English requests for new signals (processed by the new-signal hook)
.kiro/              specs, steering, hooks
index.html          Landing page linking the two apps and the two tools
```

## Skeleton copies
Each app folder (`alert-receiver/`, `pace-coach/`) carries its own copy of the skeleton files it uses (`signal.js`, `player.js`, `style.css`) under `<app>/skeleton/`. This means either folder can be copied out and served on its own without the rest of the repository.

`node test/sync-skeleton.mjs` copies `skeleton/` into both app folders. `node test/sync-skeleton.mjs --check` exits 1 if any copy has drifted from the source. The `kit-guard` hook runs both after any change to `skeleton/` or an app's `.js` files, so a stale copy is caught immediately.

## Hooks
- **kit-guard** — triggered on save of any file matching `skeleton/` or top-level `.js` files in either app folder. Runs `sync-skeleton.mjs`, `sync-skeleton.mjs --check`, then `test/cli.mjs`. A failing kit never stays saved silently.
- **new-signal** — triggered on save of any file under `requests/`. An agent reads the request, proposes a pattern, adds it to the right kit and a matching test, runs `test/cli.mjs`, and rolls back if anything fails. It never loosens LIMITS to make a pattern fit.
