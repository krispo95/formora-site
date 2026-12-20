#!/usr/bin/env bash
# Deploy the Formora site: check everything locally, then push main.
# GitHub Actions builds dist/ and publishes it to Pages (.github/workflows/
# deploy.yml), so there is no gh-pages branch and nothing built is committed.
#
#   ./deploy.sh "What changed"
#
# Requires Pages to be set to "GitHub Actions" as its source. While it still
# serves the branch directly, pushing main would publish the repository root,
# which no longer holds the page — see docs/WEB_TOOLS.md.
set -euo pipefail
cd "$(dirname "$0")"

MESSAGE="${1:-Update the site}"
SITE="https://krispo95.github.io/formora-site/"

if [ "$(git branch --show-current)" != "main" ]; then
  echo "Deploys go from main. You are on $(git branch --show-current)."
  exit 1
fi

source_type="$(gh api repos/krispo95/formora-site/pages --jq .build_type 2>/dev/null || echo unknown)"
if [ "$source_type" != "workflow" ]; then
  echo "GitHub Pages is not building from Actions yet (build_type: $source_type)."
  echo "Pushing now would take the live page down. See docs/WEB_TOOLS.md first."
  exit 1
fi

npm run verify

git add -A
if ! git diff --cached --quiet; then
  git commit -m "$MESSAGE"
fi
git push origin main
echo "Pushed. The Deploy workflow publishes in a minute or two: $SITE"
