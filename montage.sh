#!/usr/bin/env bash
# montage.sh: play every theme back to back, for the projector.
#
#   ./montage.sh                 every theme in themes/
#   ./montage.sh retro medieval  just these, in this order
#
# It lists the themes (themes.json), then opens montage.html in its own
# Chromium (or Chrome) window. No web server needed. In the window: Space
# starts, F goes fullscreen, ← → skip, H shows the draw time.

set -euo pipefail
cd "$(dirname "$0")"

python3 engine/list-themes.py
query=""
if [[ $# -gt 0 ]]; then
  query="?only=$(IFS=,; echo "$*")"
fi

browser=${BUILD_HOUR_BROWSER:-$(command -v chromium || command -v google-chrome-stable || command -v google-chrome || true)}
if [[ -z "$browser" ]]; then
  echo "No Chromium or Chrome found. Install one (Omarchy ships Chromium)." >&2
  exit 1
fi
# Its own profile, so the file-access setting stays out of your normal browser.
profile="${XDG_CACHE_HOME:-$HOME/.cache}/build-hour-montage"
url="file://$PWD/montage.html$query"
if command -v uwsm-app >/dev/null; then
  setsid -f uwsm-app -- "$browser" --app="$url" --allow-file-access-from-files --user-data-dir="$profile" \
    --autoplay-policy=no-user-gesture-required </dev/null >/dev/null 2>&1
else
  setsid -f "$browser" --app="$url" --allow-file-access-from-files --user-data-dir="$profile" \
    --autoplay-policy=no-user-gesture-required </dev/null >/dev/null 2>&1
fi
echo "Opened the montage. Press Space to start, F for fullscreen."
