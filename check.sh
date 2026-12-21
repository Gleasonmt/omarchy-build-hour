#!/usr/bin/env bash
# check.sh: check a theme before submitting it.
#
#   ./check.sh <team>
#
# It checks the folder (name, theme.json, CREDITS.md, file sizes, no
# internet URLs in code), then plays the theme in a hidden browser once it
# has fully loaded: it prints any errors, flags blank frames and frames that
# change each time they're drawn, measures the drawing speed, and saves
# screenshots of the key moments so you (or your agent) can look at them.
# Exits 1 if anything failed.

set -uo pipefail
cd "$(dirname "$0")"

team="${1:-}"
if [[ -z "$team" ]]; then
  echo "Usage: ./check.sh <team>   (the folder name inside themes/)"
  exit 2
fi
dir="themes/$team"
fail=0
bad() { echo "  FAIL  $*"; fail=1; }
ok() { echo "  ok    $*"; }

echo "Checking $dir"

# 1. The folder
if [[ ! "$team" =~ ^[a-z0-9][a-z0-9_-]*$ ]]; then
  bad "folder name must be lowercase letters, numbers, - or _ (got \"$team\")"
fi
[[ -d "$dir" ]] || { bad "$dir does not exist. Copy themes/_example first."; exit 1; }
[[ -f "$dir/theme.js" ]] && ok "theme.js" || bad "$dir/theme.js is missing"
[[ -f "$dir/CREDITS.md" ]] && ok "CREDITS.md" || bad "$dir/CREDITS.md is missing"

if [[ -f "$dir/theme.json" ]]; then
  if python3 - "$dir/theme.json" <<'EOF'
import json, sys
try:
    m = json.load(open(sys.argv[1]))
except ValueError as e:
    sys.exit(f"        theme.json is not valid JSON: {e}")
team = m.get("team", "")
members = m.get("members", [])
if not (isinstance(team, str) and team.strip() and team != "Example Team"):
    sys.exit('        theme.json: set "team" to your team name')
if not (isinstance(members, list) and members):
    sys.exit('        theme.json: add your names or GitHub handles to "members"')
if "@your-github-handle" in members or "Your Name" in members:
    sys.exit('        theme.json: replace the example names in "members"')
EOF
  then ok "theme.json"; else bad "theme.json (see above)"; fi
else
  bad "$dir/theme.json is missing"
fi

big=$(find "$dir" -type f -size +50M)
[[ -z "$big" ]] && ok "no file over 50 MB" || bad "files over 50 MB (compress them): $big"

urls=$(grep -rnoE "https?://[^\"' )]+" "$dir" --include='*.js' --include='*.mjs' --include='*.json' --include='*.css' --include='*.html' 2>/dev/null | grep -v "CREDITS.md" | head -5)
if [[ -z "$urls" ]]; then
  ok "no internet URLs in code"
else
  bad "themes must not load anything from the internet. Download it into your folder instead:"
  echo "$urls" | sed 's/^/        /'
fi

if grep -q "drawPlaceholder" "$dir/theme.js" 2>/dev/null; then
  echo "  warn  still uses the example's placeholder peg. Design your own character (\"The character\" in AGENTS.md)"
fi

# 2. Play it in a hidden browser. engine/check.py waits until the theme has
# fully loaded (images included), then checks for errors, blank frames,
# frames that change each time they're drawn, and drawing speed, and saves
# the screenshots.
browser=${BUILD_HOUR_BROWSER:-$(command -v chromium || command -v google-chrome-stable || command -v google-chrome || true)}
if [[ -z "$browser" ]]; then
  bad "no Chromium or Chrome found, so the theme could not be played"
  exit 1
fi
out="${TMPDIR:-/tmp}/build-hour-check/$team"
rm -rf "$out"
mkdir -p "$out"
# A browser profile of its own each time, so two checks at once (yours and
# your agent's) don't trip over each other.
profile=$(mktemp -d "${TMPDIR:-/tmp}/build-hour-profile.XXXXXX")
trap 'rm -rf "$profile"' EXIT
python3 engine/check.py "$browser" "$PWD" "$team" "$out" "$profile" || fail=1

if command -v magick >/dev/null; then
  magick montage "$out"/t2.png "$out"/t5.png "$out"/t8.5.png "$out"/t11.png "$out"/t12.5.png "$out"/t13.9.png \
    -tile 3x2 -geometry 640x360+4+4 "$out/contact.png" 2>/dev/null
fi
echo
echo "Screenshots (look at them!): $out/"
[[ -f "$out/contact.png" ]] && echo "All six on one sheet:        $out/contact.png"
echo "The character, close up:     $out/character.png"
echo "  t2 outside, t5 door, t8.5 walking to the seat, t11 logo on the screen,"
echo "  t12.5 the reveal, t13.9 the loop into the next scene"
echo
if [[ $fail -eq 0 ]]; then echo "PASS: $team is ready to submit."; else echo "Not ready yet: fix the FAIL lines above."; fi
exit $fail
