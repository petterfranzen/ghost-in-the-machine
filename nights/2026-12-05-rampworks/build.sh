#!/usr/bin/env bash
# Build Rampworks into a static site in dist/.
# Needs node + esbuild (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app

# matter.js is vendored (src/vendor/matter.cjs) so the build needs no network.
esbuild src/main.ts --bundle --format=esm --minify --alias:matter-js=./src/vendor/matter.cjs --outfile=dist/app/main.js
cp index.html styles.css dist/

# Prove every hill is sane and solvable: replay each stored solution headlessly.
node tools/validate.mjs

echo "built dist/ ($(du -sh dist | cut -f1))"
