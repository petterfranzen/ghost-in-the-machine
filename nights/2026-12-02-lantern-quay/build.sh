#!/usr/bin/env bash
# Build Lantern Quay to a static site in dist/.
# Needs node + tsc (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app
tsc -p tsconfig.json
cp index.html styles.css dist/

# Prove every quay is solvable, starts unsolved, and that a fresh solver agrees.
node tools/validate.mjs
