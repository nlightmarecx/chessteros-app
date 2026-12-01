#!/usr/bin/env bash
# Builds the app and publishes dist/ to the gh-pages branch (GitHub Pages serves it).
# Usage: npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
rm -rf .deploy && mkdir .deploy
cp -r dist/. .deploy/
touch .deploy/.nojekyll
cd .deploy
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git push -q -f "$(git -C .. remote get-url origin)" gh-pages
cd .. && rm -rf .deploy
echo "Deployed."
