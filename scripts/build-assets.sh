#!/usr/bin/env bash
# Rebuild public/assets/screen-*.webp from the bare App Store screenshot cuts.
#
# The source is the same folder fastlane builds the store screenshots from —
# ../formora pics/marketing screens/shots/<lang>/<n>.png, 1320×2868, no caption
# and no gradient. Numbering follows "ЧТО ЭТО.txt" in App Store 3.0.
#
# 660px wide is twice the widest the page ever draws a phone (330 CSS px), so
# it is sharp on a 2× screen and nowhere near the 3G budget.
#
# Needs cwebp:  brew install webp
#
set -euo pipefail
cd "$(dirname "$0")/../public"

SRC="${1:-../../formora pics/marketing screens/shots}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# page slot : screenshot number
pairs=(home:4 cycle:1 measure:6 photo:7 meds:2 dark:10b)

for lang in ru en es; do
  [ -d "$SRC/$lang" ] || { echo "skip $lang (no $SRC/$lang)"; continue; }
  for pair in "${pairs[@]}"; do
    slot="${pair%%:*}"; num="${pair##*:}"
    in="$SRC/$lang/$num.png"
    [ -f "$in" ] || { echo "missing $in"; continue; }
    sips --resampleWidth 660 "$in" --out "$TMP/$slot.png" >/dev/null
    cwebp -quiet -q 74 -m 6 "$TMP/$slot.png" -o "assets/screen-$slot.$lang.webp"
    echo "assets/screen-$slot.$lang.webp"
  done
done
