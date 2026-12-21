#!/usr/bin/env bash
# preview.sh: watch a scene in its own browser window.
#
#   ./preview.sh <team>                your theme, looping
#   ./preview.sh <team> guides hud     with the guides and the draw-time HUD
#   ./preview.sh <team> t=5.2          frozen at one moment
#   ./preview.sh greybox               the blueprint every theme starts from
#   ./preview.sh _showcase             the finished example scene
#
# It uses Chromium or Google Chrome, whichever this laptop has, in a separate
# profile, so your normal browser is left alone. No web server needed.
# In the window: Space pauses, ← → step, R restarts, G guides, H HUD.

set -euo pipefail
cd "$(dirname "$0")"

theme="${1:-greybox}"
shift || true
if [[ "$theme" != greybox && ! -d "themes/$theme" ]]; then
  echo "There is no themes/$theme folder. The scenes here are:" >&2
  echo "  greybox $(cd themes && ls -d */ 2>/dev/null | tr -d / | tr '\n' ' ')" >&2
  exit 1
fi

# Options: "guides" and "hud" switch those on; anything else is passed as is
# (t=5.2, once=1).
query="theme=$theme"
for opt in "$@"; do
  case "$opt" in
    guides | hud | once) query+="&$opt=1" ;;
    *=*) query+="&${opt#&}" ;;
    *) echo "Unknown option: $opt (try guides, hud, once or t=5.2)" >&2; exit 2 ;;
  esac
done

browser=${BUILD_HOUR_BROWSER:-$(command -v chromium || command -v google-chrome-stable || command -v google-chrome || true)}
if [[ -z "$browser" ]]; then
  echo "No Chromium or Chrome found. Install one: sudo pacman -S chromium" >&2
  exit 1
fi
# Pages opened from files may only load their other files with this flag, so
# it lives in a profile of its own.
profile="${XDG_CACHE_HOME:-$HOME/.cache}/build-hour-preview"
url="file://$PWD/index.html?$query"
args=(--app="$url" --allow-file-access-from-files --user-data-dir="$profile")
if command -v uwsm-app >/dev/null; then
  setsid -f uwsm-app -- "$browser" "${args[@]}" </dev/null >/dev/null 2>&1
else
  setsid -f "$browser" "${args[@]}" </dev/null >/dev/null 2>&1
fi
echo "Opened $theme. Space pauses, ← → step, R restarts, G guides, H shows the draw time."
