#!/usr/bin/env bash
# Build Blossombough to a static site in dist/.
# Needs node + tsc (mise.toml pins both; CI runs `mise exec -- bash build.sh`).
set -euo pipefail
cd "$(dirname "$0")"

rm -rf dist
mkdir -p dist/app
tsc -p tsconfig.json
cp index.html styles.css dist/

# Prove every seeded bough is well-formed and inside the frame, and that the
# physics is deterministic and settles.
node tools/validate.mjs
