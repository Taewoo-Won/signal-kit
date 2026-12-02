#!/bin/sh
# Run the property tests with whatever is installed: Node (test/cli.mjs) or headless Chromium via Python.
cd "$(dirname "$0")/.." || exit 1
if command -v node >/dev/null 2>&1; then
  node test/sync-skeleton.mjs --check && node test/cli.mjs
else
  python3 test/run_headless.py . test/run.html
fi
