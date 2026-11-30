#!/usr/bin/env bash
# Build Lamplight to a static site in dist/.
# Needs node + tsc (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app
tsc -p tsconfig.json
cp index.html styles.css dist/

# Prove every garden can be lit: a solver finds a valid lantern arrangement,
# no garden starts already solved, and each stored solution obeys every rule.
node tools/validate.mjs
