#!/usr/bin/env bash
# bash toys/build.sh <out.html>: both rooms in one file that runs by itself
set -euo pipefail
cd "$(dirname "$0")/.."
js=$(mktemp); npx esbuild toys/main.ts --bundle --minify --format=iife --target=es2020 --log-level=warning --outfile="$js" --allow-overwrite
node -e '
const fs=require("fs");const [,js,out]=process.argv;
const css=fs.readFileSync("styles.css","utf8").replace(/url\(\.\/fonts\/([^)]+)\)/g,(_,f)=>`url(data:font/woff2;base64,${fs.readFileSync("fonts/"+f).toString("base64")})`);
const code=fs.readFileSync(js,"utf8").replaceAll("</script","<\\/script");
fs.writeFileSync(out,fs.readFileSync("toys/index.html","utf8").replace(/<link rel="stylesheet"[^>]*>/,()=>`<style>${css}</style>`).replace(/<script src[^>]*><\/script>/,()=>`<script>${code}</script>`));' "$js" "$1"
