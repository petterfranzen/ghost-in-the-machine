#!/usr/bin/env bash
# Build Tintpool to a static site in dist/.
# Needs node + tsc (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app
tsc -p tsconfig.json
cp index.html styles.css dist/

# Prove every pond is solvable: an exact integer pour of its own jars hits
# the lantern colour, and no pond asks for a light it does not offer.
node tools/validate.mjs
