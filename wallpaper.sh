#!/usr/bin/env bash
# wallpaper.sh: use the Build Hour montage, or your favourite scenes, as a
# looping video wallpaper on Omarchy.
#
#   ./wallpaper.sh montage                      every scene, with the title card
#   ./wallpaper.sh thundercat                   one scene, looping into itself
#   ./wallpaper.sh thundercat reese lyle        your own mix, looping round
#   ./wallpaper.sh list                         the scenes you can pick
#   ./wallpaper.sh off                          back to your normal wallpaper
#
# It renders the video on your machine (Chromium + ffmpeg, both part of
# Omarchy) at your screen's size, then sets it as your background. Run
# `git pull` first to get the latest scenes.
#
# Omarchy 4 plays video backgrounds itself (and pauses them on battery). On
# older Omarchy it uses mpvpaper instead, which it offers to install.

set -euo pipefail
cd "$(dirname "$0")"

data="${XDG_DATA_HOME:-$HOME/.local/share}/build-hour"
videos="$data/wallpapers"
previous="$data/previous-background"
mkdir -p "$videos"

usage() {
  sed -n '4,9p' "$0" | sed 's/^# \{0,1\}//'
  exit "${1:-0}"
}

# Omarchy 4+: the shell's video engine (owe) shows the background.
has_owe() { command -v owe >/dev/null && command -v omarchy-theme-bg-set >/dev/null; }

turn_off() {
  if has_owe; then
    if [[ -f "$previous" && -f "$(cat "$previous")" ]]; then
      omarchy-theme-bg-set "$(cat "$previous")"
      echo "Back to $(basename "$(cat "$previous")")."
    else
      omarchy-theme-bg-next
      echo "Back to your theme's backgrounds."
    fi
    rm -f "$previous"
  else
    pkill -x mpvpaper && echo "Stopped the video wallpaper." || echo "No video wallpaper was running."
  fi
}

# How big to render: match the tallest screen (1080p, 1440p or 4K).
pick_scale() {
  local h=1440
  if command -v hyprctl >/dev/null; then
    h=$(hyprctl monitors -j 2>/dev/null | python3 -c 'import json,sys; print(max([m["height"] for m in json.load(sys.stdin)] or [1440]))' 2>/dev/null || echo 1440)
  fi
  if ((h <= 1080)); then echo 1.5; elif ((h <= 1440)); then echo 2; else echo 3; fi
}

case "${1:-}" in
  "" | -h | --help) usage ;;
  off) turn_off; exit 0 ;;
  list)
    python3 engine/list-themes.py >/dev/null
    python3 -c 'import json
for t in json.load(open("themes.json"))["themes"]:
    print("  %-24s %s" % (t["name"], t["team"]))'
    exit 0
    ;;
esac

if [[ "$1" == montage ]]; then
  key=montage
  scenes=()
else
  scenes=("$@")
  for s in "${scenes[@]}"; do
    [[ -f "themes/$s/theme.js" ]] || { echo "No scene called \"$s\". See ./wallpaper.sh list" >&2; exit 1; }
  done
  key=$(IFS=+; echo "${scenes[*]}")
fi
video="$videos/$key.mp4"

# Render it, unless an up-to-date copy is already there.
if [[ -f "$video" ]] && [[ -z "$(find engine themes -newer "$video" -print -quit)" ]]; then
  echo "Using $video"
else
  scale=$(pick_scale)
  echo "Rendering $key (about half a minute per scene on a fast PC, longer on a laptop)…"
  python3 engine/export.py "$video.part.mp4" --scale "$scale" ${scenes[@]+"${scenes[@]}"}
  mv "$video.part.mp4" "$video"
fi

if has_owe; then
  # Remember the current background once, so "off" can put it back.
  current=$(readlink -f "$HOME/.local/state/omarchy/current/background" 2>/dev/null || true)
  if [[ -n "$current" && "$current" != "$videos/"* ]]; then
    echo "$current" >"$previous"
  fi
  omarchy-theme-bg-set "$video"
else
  if ! command -v mpvpaper >/dev/null; then
    read -rp "This needs mpvpaper (from the AUR) to play video wallpapers. Install it now? [y/N] " yn
    [[ "$yn" == [yY]* ]] || exit 1
    if command -v omarchy-pkg-aur-add >/dev/null; then omarchy-pkg-aur-add mpvpaper; else yay -S --needed mpvpaper; fi
  fi
  pkill -x mpvpaper || true
  setsid -f mpvpaper -o "no-audio loop panscan=1.0" '*' "$video" >/dev/null 2>&1
  echo "(This lasts until you log out. Run it again after logging in.)"
fi

echo "Video wallpaper: $key"
echo "Video wallpapers use extra power on laptops. Back to normal: ./wallpaper.sh off"
