#!/usr/bin/env bash
# Deploy the Formora landing page: commit, push, done. GitHub Pages serves
# `main` at the repository root, so there is no build and no gh-pages branch.
#
#   ./deploy.sh "What changed"
#
set -euo pipefail
cd "$(dirname "$0")"

REPO="krispo95/formora-site"
SITE="https://krispo95.github.io/formora-site/"
MESSAGE="${1:-Update the site}"

if [ ! -d .git ]; then
  echo "Not a git repository yet. Run: git init -b main"
  exit 1
fi

# First run: there is nothing to push to. Offer to create the repository and
# switch Pages on, rather than doing either of those behind your back.
if ! git remote get-url origin >/dev/null 2>&1; then
  echo "No 'origin' yet. This would create the PUBLIC repository $REPO"
  echo "from this folder, push it, and serve it at $SITE"
  printf "Go ahead? [y/N] "
  read -r answer
  [ "$answer" = "y" ] || [ "$answer" = "Y" ] || { echo "Nothing done."; exit 1; }

  git add -A
  git commit -m "$MESSAGE"
  gh repo create "$REPO" --public --source=. --remote=origin --push
  gh api -X POST "repos/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null
  echo "Created and pushed. First build takes a minute or two: $SITE"
  exit 0
fi

git add -A
if git diff --cached --quiet; then
  echo "Nothing changed — nothing to deploy."
  exit 0
fi

git commit -m "$MESSAGE"
git push origin main
echo "Pushed. Pages rebuilds in about half a minute: $SITE"
