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
# The scenes are 16:9, and Omarchy fills every screen with the background,
# cutting off whatever doesn't fit. So for other shapes (an ultrawide, a
# 16:10 laptop, two different screens) it first makes a copy shaped for
# your screens, so nothing is cut off:
#   --fit stretch  (the default) stretched to fill your main screen, up to
#                  35% wider or 15% narrower; past that, blurred edges fill
#                  the rest
#   --fit whole    the whole picture, unstretched, with blurred edges
#   --fit fill     fills the main screen by cutting off the edges
# Your main screen is the biggest one. With two screens of different shapes,
# the other one shows the middle of the same video.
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

# Every screen's size in pixels, turned the way it's mounted, one "WxH" per
# line. BUILD_HOUR_SCREENS="3440x1440 3840x1080" pretends, for testing.
screens() {
  if [[ -n "${BUILD_HOUR_SCREENS:-}" ]]; then printf '%s\n' $BUILD_HOUR_SCREENS; return; fi
  command -v hyprctl >/dev/null || return 0
  hyprctl monitors -j 2>/dev/null | python3 -c '
import json, sys
for m in json.load(sys.stdin):
    w, h = m["width"], m["height"]
    if m.get("transform", 0) % 2:
        w, h = h, w
    print(f"{w}x{h}")' 2>/dev/null || true
}

# How to reshape the $2 x $3 video for the screens after it, with fit $1.
# Prints "width height name ffmpeg-filter", or nothing when it fits already.
#
# Omarchy draws the video once, at the widest width and the tallest height of
# all the screens, cutting the video to that shape. Then each screen shows the
# middle of that, cut to its own shape. So the copy is made in exactly that
# shape (nothing cut the first time), with the main screen's part in the
# middle, shaped for it.
shape_filter() {
  python3 - "$@" <<'EOF'
import sys
fit, vw, vh = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
screens = [tuple(int(n) for n in s.split("x")) for s in sys.argv[4:]]
even = lambda x: max(2, int(round(x / 2)) * 2)
W, H = max(w for w, h in screens), max(h for w, h in screens)
k = min(1, 4096 / W)  # wider than 4096 is too big for most video decoders
W, H = even(W * k), even(H * k)
main = max(screens, key=lambda s: s[0] * s[1])
ma, src = main[0] / main[1], vw / vh
# The part of the video the main screen shows.
rw, rh = (H * ma, H) if ma < W / H else (W, W / ma)
if fit == "fill":
    cw, ch = rw, rh
    content = f"scale={even(cw)}:{even(ch)}:force_original_aspect_ratio=increase:flags=lanczos,crop={even(cw)}:{even(ch)}"
else:
    stretch = min(max(ma / src, 0.85), 1.35) if fit == "stretch" else 1
    c = src * stretch
    cw, ch = (rw, rw / c) if c > rw / rh else (rh * c, rh)
    content = f"scale={even(cw)}:{even(ch)}:flags=lanczos"
covers = cw >= W - 2 and ch >= H - 2
if covers and abs(W / H - src) < 0.01 and abs(cw / ch - src) < 0.01:
    sys.exit()  # 16:9 screens: Omarchy shows the video as it is
others = sorted(f"{w}x{h}" for w, h in screens if (w, h) != main) if len(set(screens)) > 1 else []
name = "-".join([f"{main[0]}x{main[1]}"] + others)
if covers:
    f = f"{content},crop={W}:{H}"
else:  # blurred, darkened edges behind the picture
    bw, bh = even(W / 12), even(H / 12)
    f = (f"split[a][b];[a]scale={bw}:{bh}:force_original_aspect_ratio=increase,crop={bw}:{bh},"
         f"boxblur=6:2,scale={W}:{H},eq=brightness=-0.18:saturation=0.8[bg];"
         f"[b]{content}[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2")
print(W, H, name, f)
EOF
}

# Read --fit from anywhere in the arguments.
fit=stretch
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
  *) echo "--fit can be stretch, whole or fill (got \"$fit\")" >&2; exit 1 ;;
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

# Shape it for the screens, unless they're all 16:9.
play="$video"
mapfile -t sizes < <(screens)
if ((${#sizes[@]})) && command -v ffmpeg >/dev/null; then
  IFS=, read -r vw vh < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$video")
  shape=$(shape_filter "$fit" "$vw" "$vh" "${sizes[@]}")
  if [[ -n "$shape" ]]; then
    read -r w h name filter <<<"$shape"
    play="$videos/$key.$fit-$name.mp4"
    if [[ ! -f "$play" || "$play" -ot "$video" ]]; then
      echo "Shaping it for your screen$( ((${#sizes[@]} > 1)) && echo s) (${sizes[*]}, $fit)…"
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
