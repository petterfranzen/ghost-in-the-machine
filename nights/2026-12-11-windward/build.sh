#!/usr/bin/env bash
# Builds a static site into dist/ with a dist/index.html.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
npm ci --no-audit --no-fund >/dev/null 2>&1 || npm install --no-audit --no-fund >/dev/null 2>&1
npx esbuild src/main.ts --bundle --minify --format=iife --target=es2022 --legal-comments=none --outfile=dist/app.js
cp index.html styles.css dist/
