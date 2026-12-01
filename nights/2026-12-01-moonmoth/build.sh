#!/usr/bin/env bash
# Build Moonmoth to a static site in dist/.
# Needs node + tsc (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app
tsc -p tsconfig.json
cp index.html styles.css dist/

# Prove every sky can be climbed with an ordinary policy, and its geometry
# is sane. A sky that cannot be reached fails the build.
node tools/validate.mjs
