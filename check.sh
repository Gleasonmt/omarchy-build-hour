#!/usr/bin/env bash
# check.sh: check a theme before submitting it.
#
#   ./check.sh <team>
#
# It checks the folder (name, theme.json, CREDITS.md, file sizes, no
# internet URLs in code), then plays the theme in a hidden browser and
# saves screenshots of the key moments so you (or your agent) can look at
# them. Any error the theme throws is printed, and the drawing speed is
# measured. Exits 1 if anything failed.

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

# 2. Play it in a hidden browser
browser=$(command -v chromium || command -v google-chrome-stable || command -v google-chrome || true)
if [[ -z "$browser" ]]; then
  bad "no Chromium or Chrome found, so the theme could not be played"
  exit 1
fi
out="${TMPDIR:-/tmp}/build-hour-check/$team"
profile="${TMPDIR:-/tmp}/build-hour-check/.profile"
rm -rf "$out"
mkdir -p "$out" "$profile"
url="file://$PWD/index.html?theme=$team&hud=1"
errors=""
# One moment per beat, plus the door push-in and the start of the loop.
for t in 2 5 8.5 11 12.5 13.9; do
  log=$("$browser" --headless=new --allow-file-access-from-files --user-data-dir="$profile" \
    --enable-logging=stderr --v=0 --window-size=1280,720 --virtual-time-budget=3000 \
    --screenshot="$out/t$t.png" "$url&t=$t" 2>&1)
  errors+=$(grep -E ':CONSOLE' <<<"$log" | grep -viE 'favicon|DevTools' | sed -E 's/^.*CONSOLE[^]]*\] //')
  errors+=$'\n'
done
errors=$(sort -u <<<"$errors" | sed '/^$/d')
if [[ -z "$errors" ]]; then
  ok "plays with no errors"
else
  bad "the browser reported errors (a function that throws is replaced by the grey-box):"
  echo "$errors" | sed 's/^/        /'
fi

# 3. Speed: time 150 frames with the real clock (screenshots freeze the clock,
# so this is a separate run). Hidden browsers draw without the graphics card,
# so these numbers are slower than a real window; the limits allow for that.
benchlog="$out/bench.log"
"$browser" --headless=new --allow-file-access-from-files --user-data-dir="$profile" \
  --enable-logging=stderr --v=0 "file://$PWD/index.html?theme=$team&bench=1" >"$benchlog" 2>&1 &
bpid=$!
bench=""
for _ in $(seq 1 150); do
  bench=$(grep -m1 -o 'BENCH [^"]*' "$benchlog" 2>/dev/null)
  [[ -n "$bench" ]] && break
  sleep 0.2
done
kill "$bpid" 2>/dev/null
wait "$bpid" 2>/dev/null
if [[ -z "$bench" ]]; then
  bad "could not measure the drawing speed"
else
  median=$(sed -E 's/.*median=([0-9.]+).*/\1/' <<<"$bench")
  p95=$(sed -E 's/.*p95=([0-9.]+).*/\1/' <<<"$bench")
  speed="drawing speed: ${median} ms per frame typically, ${p95} ms for the slowest 5%"
  if awk -v m="$median" -v p="$p95" 'BEGIN { exit !(m > 16 || p > 40) }'; then
    bad "$speed. Too slow for the montage: see \"Keep it fast\" in AGENTS.md"
  elif awk -v m="$median" -v p="$p95" 'BEGIN { exit !(m > 10 || p > 25) }'; then
    echo "  warn  $speed. A bit heavy: see \"Keep it fast\" in AGENTS.md"
  else
    ok "$speed"
  fi
fi

if command -v magick >/dev/null; then
  magick montage "$out"/t2.png "$out"/t5.png "$out"/t8.5.png "$out"/t11.png "$out"/t12.5.png "$out"/t13.9.png \
    -tile 3x2 -geometry 640x360+4+4 "$out/contact.png" 2>/dev/null
fi
echo
echo "Screenshots (look at them!): $out/"
[[ -f "$out/contact.png" ]] && echo "All six on one sheet:        $out/contact.png"
echo "  t2 outside, t5 door, t8.5 walking to the seat, t11 logo on the screen,"
echo "  t12.5 the reveal, t13.9 the loop into the next scene"
echo
if [[ $fail -eq 0 ]]; then echo "PASS: $team is ready to submit."; else echo "Not ready yet: fix the FAIL lines above."; fi
exit $fail
