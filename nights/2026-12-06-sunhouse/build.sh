#!/usr/bin/env bash
# Builds a static site into dist/ with a dist/index.html.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
npm ci --no-audit --no-fund >/dev/null 2>&1 || npm install --no-audit --no-fund >/dev/null 2>&1
npx esbuild src/main.ts --bundle --format=iife --target=es2020 --outfile=dist/app.js
cp index.html styles.css dist/
rm -rf dist/fonts && cp -r fonts dist/
