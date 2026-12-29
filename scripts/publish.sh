#!/usr/bin/env bash
# Puts a built site on the branch gh-pages of a repository, as its only commit.
#   bash scripts/publish.sh <folder of the built site> <address of the repository> "<message>"
#
# Browsers keep a page for up to ten minutes. The scripts and styles of the version before therefore stay for one more round,
# so that nobody who has the old page open is left without them.
set -euo pipefail
site=$(cd "$1" && pwd) remote=$2 message=$3 work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cp -r "$site" "$work/new"
cd "$work/new"
touch .nojekyll
find _astro -type f | sort > .own
if git clone -q -c core.autocrlf=false --depth 1 --branch gh-pages "$remote" "$work/last" 2>/dev/null && [ -f "$work/last/.own" ]; then
  while IFS= read -r file; do [ -e "$file" ] || cp "$work/last/$file" "$file"; done < "$work/last/.own"
fi

git init -q -b gh-pages
git config core.autocrlf false
git add -A
git -c user.name="${PUBLISH_NAME:-github-actions[bot]}" -c user.email="${PUBLISH_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}" commit -q -m "$message"
git push -q --force "$remote" gh-pages
