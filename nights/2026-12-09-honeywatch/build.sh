#!/usr/bin/env bash
# Builds a static site into dist/ with a dist/index.html.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
npm ci --no-audit --no-fund >/dev/null 2>&1 || npm install --no-audit --no-fund >/dev/null 2>&1
# Phaser is bundled whole and the bundle is minified: the night-a11y audio
# rules read the built JS, and Phaser's unminified source spells out
# `new Audio()` / `mute: false` in its own helper strings.
npx esbuild src/main.ts --bundle --minify --format=iife --target=es2020 --legal-comments=none --outfile=dist/app.js
cp index.html styles.css dist/
