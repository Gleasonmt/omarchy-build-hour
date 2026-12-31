#!/usr/bin/env bash
# wallpaper.sh: use the Build Hour montage, or your favourite scenes, as a
# looping video wallpaper on Omarchy.
#
#   ./wallpaper.sh montage                      every scene, with the title card
#   ./wallpaper.sh thundercat                   one scene, looping into itself
#   ./wallpaper.sh thundercat reese lyle        your own mix, looping round
#   ./wallpaper.sh montage --fit whole          the same, shaped another way
#   ./wallpaper.sh list                         the scenes you can pick
#   ./wallpaper.sh off                          back to your normal wallpaper
#
# It renders the video on your machine (Chromium + ffmpeg, both part of
# Omarchy) at your screen's size, then sets it as your background. Run
# `git pull` first to get the latest scenes.
#
# The scenes are 16:9. On a wider or taller screen (an ultrawide, a 16:10
# laptop) the video is shaped to fit your biggest screen, because a video
# background always fills the screen and would otherwise lose its edges:
#   --fit fill     (the default) fills the screen edge to edge: half the
#                  difference is made up by stretching a little, half by
#                  trimming an edge, so the team names stay in view
#   --fit whole    the whole picture, with blurred sides to fill the rest
#   --fit stretch  stretched to the screen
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
  sed -n '4,/^$/p' "$0" | sed 's/^# \{0,1\}//'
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

# The main screen's size in pixels: the biggest one, turned the way it's
# mounted. BUILD_HOUR_SCREEN=3440x1440 pretends, for testing.
screen_size() {
  if [[ -n "${BUILD_HOUR_SCREEN:-}" ]]; then echo "${BUILD_HOUR_SCREEN/x/ }"; return; fi
  command -v hyprctl >/dev/null || return 0
  hyprctl monitors -j 2>/dev/null | python3 -c '
import json, sys
ms = json.load(sys.stdin)
if ms:
    m = max(ms, key=lambda m: m["width"] * m["height"])
    w, h = m["width"], m["height"]
    if m.get("transform", 0) % 2:
        w, h = h, w
    print(w, h)' 2>/dev/null || true
}

# How to reshape a 16:9 video of height $4 for a $2 x $3 screen, with fit $1.
# Prints "width height ffmpeg-filter", or nothing when it already fits.
shape_filter() {
  python3 - "$@" <<'EOF'
import math, sys
fit, sw, sh, vh = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
screen = sw / sh
r = screen / (16 / 9)
if abs(r - 1) < 0.02:
    sys.exit()
even = lambda x: max(2, int(round(x / 2)) * 2)
h = vh
w = even(h * screen)
if w > 3840:  # the most Omarchy's video background shows
    w, h = 3840, even(3840 / screen)
if fit == "stretch":
    f = f"scale={w}:{h}"
elif fit == "whole":
    bw, bh = even(w / 10), even(h / 10)
    f = (f"split[a][b];[a]scale={bw}:{bh}:force_original_aspect_ratio=increase,crop={bw}:{bh},"
         f"boxblur=6:2,scale={w}:{h},eq=brightness=-0.18:saturation=0.8[bg];"
         f"[b]scale={w}:{h}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2")
elif r > 1:  # wider: stretch by sqrt(r), trim the rest, mostly off the top
    tall = even(h * math.sqrt(r))
    cut = tall - h
    bottom = min(cut, even(tall * 0.02))  # the team name sits 2.8% above the bottom
    f = f"scale={w}:{tall},crop={w}:{h}:0:{cut - bottom}"
else:  # taller: narrow by sqrt(1/r), trim the rest, mostly off the left
    wide = even(w / math.sqrt(r))
    cut = wide - w
    right = min(cut, even(wide * 0.012))  # ...and 1.6% in from the right
    f = f"scale={wide}:{h},crop={w}:{h}:{cut - right}:0"
print(w, h, f)
EOF
}

# Read --fit from anywhere in the arguments.
fit=fill
args=()
while (($#)); do
  case "$1" in
    --fit) [[ $# -ge 2 ]] || usage 1; fit="$2"; shift 2 ;;
    --fit=*) fit="${1#--fit=}"; shift ;;
    *) args+=("$1"); shift ;;
  esac
done
set -- ${args[@]+"${args[@]}"}
case "$fit" in
  fill | whole | stretch) ;;
  *) echo "--fit can be fill, whole or stretch (got \"$fit\")" >&2; exit 1 ;;
esac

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

# Shape it to the screen, unless the screen is 16:9 already.
play="$video"
size=$(screen_size)
if [[ -n "$size" ]] && command -v ffmpeg >/dev/null; then
  read -r sw sh <<<"$size"
  vh=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$video")
  shape=$(shape_filter "$fit" "$sw" "$sh" "$vh")
  if [[ -n "$shape" ]]; then
    read -r w h filter <<<"$shape"
    play="$videos/$key.$fit-${w}x${h}.mp4"
    if [[ ! -f "$play" || "$play" -ot "$video" ]]; then
      echo "Fitting it to your ${sw}x${sh} screen ($fit)…"
      ffmpeg -v error -y -i "$video" -filter_complex "[0:v]$filter,format=yuv420p" \
        -c:v libx264 -preset medium -crf 20 -an -movflags +faststart "$play.part.mp4"
      mv "$play.part.mp4" "$play"
    fi
  fi
fi

if has_owe; then
  # Remember the current background once, so "off" can put it back.
  current=$(readlink -f "$HOME/.local/state/omarchy/current/background" 2>/dev/null || true)
  if [[ -n "$current" && "$current" != "$videos/"* ]]; then
    echo "$current" >"$previous"
  fi
  omarchy-theme-bg-set "$play"
else
  if ! command -v mpvpaper >/dev/null; then
    read -rp "This needs mpvpaper (from the AUR) to play video wallpapers. Install it now? [y/N] " yn
    [[ "$yn" == [yY]* ]] || exit 1
    if command -v omarchy-pkg-aur-add >/dev/null; then omarchy-pkg-aur-add mpvpaper; else yay -S --needed mpvpaper; fi
  fi
  pkill -x mpvpaper || true
  setsid -f mpvpaper -o "no-audio loop panscan=1.0" '*' "$play" >/dev/null 2>&1
  echo "(This lasts until you log out. Run it again after logging in.)"
fi

echo "Video wallpaper: $key"
echo "Video wallpapers use extra power on laptops. Back to normal: ./wallpaper.sh off"
