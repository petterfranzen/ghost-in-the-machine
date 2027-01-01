#!/usr/bin/env bash
# Builds Vim Quest from a commit of its own repo into dist/, and notes which one it was.
#   vim-quest/take.sh <full commit id on main>
# That repo is private: git needs a GitHub login that can read it.
# Without a commit it builds the noted one again: git then shows no change.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
commit=${1:-$(cat "$here/commit.txt")}
[[ $commit =~ ^[0-9a-f]{40}$ ]] || { echo "Give the full commit id, 40 characters."; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone -q https://github.com/petterfranzen/nvim-trainer "$work/repo"
cd "$work/repo"
git merge-base --is-ancestor "$commit" origin/main || { echo "$commit is not on main."; exit 1; }
git checkout -q --detach "$commit"
npm ci --ignore-scripts --no-audit --no-fund
npm run build
[ -s dist/index.html ]
rm -rf "$here/dist"
cp -R dist "$here/dist"
echo "$commit" > "$here/commit.txt"
echo "Took $commit"
