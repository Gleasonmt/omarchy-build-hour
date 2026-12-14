#!/usr/bin/env python3
"""export.py: renders the montage, or chosen scenes, into a looping video.

    python3 engine/export.py <out.mp4> [options] [theme ...]

    python3 engine/export.py montage.mp4                    every theme, with the title card
    python3 engine/export.py retro.mp4 green-screen         one scene, looping into itself
    python3 engine/export.py mix.mp4 neon-owls round-table  these scenes, looping round
    python3 engine/export.py greybox.mp4 greybox            the blueprint

Options:
    --fps N          frames per second (default 30; wallpapers don't need 60)
    --scale S        size: 1 = 1280x720, 1.5 = 1920x1080 (default), 2 = 2560x1440,
                     3 = 3840x2160. Themes are redrawn at that size, not stretched
    --title / --no-title
                     the title card (default: on for every theme, off when you
                     name the themes)
    --stills DIR --at 1,7.5,20
                     save PNG frames at these montage times instead of a video

Every frame is drawn exactly at its time (no screen recording), so the video
loops perfectly: its last frame flows into its first. Needs Chromium or Chrome
and ffmpeg. READ-ONLY FOR TEAMS.
"""

import argparse
import base64
import os
import shutil
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import start_browser  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


def find_browser():
    for name in ("chromium", "google-chrome-stable", "google-chrome"):
        path = shutil.which(name)
        if path:
            return path
    sys.exit("No Chromium or Chrome found.")


def main():
    ap = argparse.ArgumentParser(description="Render the montage or chosen scenes into a looping video.")
    ap.add_argument("out", help="the video file to write (.mp4), or ignored with --stills")
    ap.add_argument("themes", nargs="*", help="theme folders to include (default: all, from themes.json)")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--title", dest="title", action="store_true", default=None)
    ap.add_argument("--no-title", dest="title", action="store_false")
    ap.add_argument("--stills", metavar="DIR")
    ap.add_argument("--at", default="")
    ap.add_argument("--scale", type=float, default=1.5)
    ap.add_argument("--crf", type=int, default=20, help="video quality, lower is better (default 20)")
    args = ap.parse_args()

    title = args.title if args.title is not None else not args.themes
    query = ["export=1", f"title={1 if title else 0}", f"scale={args.scale:g}"]
    if args.themes:
        query.append("only=" + ",".join(args.themes))
    else:
        subprocess.run([sys.executable, os.path.join(REPO, "engine", "list-themes.py"), REPO], check=True)
    if not args.stills and not shutil.which("ffmpeg"):
        sys.exit("ffmpeg is needed to make the video (Omarchy ships it; otherwise: sudo pacman -S ffmpeg).")

    profile = tempfile.mkdtemp(prefix="build-hour-export-")
    proc, dt = start_browser(find_browser(), profile)
    try:
        target = dt.call("Target.createTarget", {"url": "about:blank"})["targetId"]
        session = dt.call("Target.attachToTarget", {"targetId": target, "flatten": True})["sessionId"]
        dt.call("Runtime.enable", session=session)
        dt.call("Page.navigate", {"url": f"file://{REPO}/montage.html?{'&'.join(query)}"}, session=session)

        deadline = time.time() + 300
        state = None
        while time.time() < deadline:
            try:
                state = dt.evaluate("window.buildHour && {status: buildHour.status, errors: buildHour.errors,"
                                    " skipped: buildHour.skipped, themes: buildHour.themes,"
                                    " duration: buildHour.duration}", session)
            except RuntimeError:
                state = None
            if state and state["status"] in ("ready", "error"):
                break
            time.sleep(0.25)
        if not state or state["status"] != "ready":
            sys.exit("The montage didn't load: " + "; ".join((state or {}).get("errors") or ["timed out"]))
        for s in state["skipped"]:
            print(f"  skipped {s}", file=sys.stderr)
        duration = state["duration"]
        print(f"{', '.join(state['themes'])}: {duration:g} s{' with the title card' if title else ''}")

        if args.stills:
            os.makedirs(args.stills, exist_ok=True)
            for t in [float(x) for x in args.at.split(",") if x.strip()]:
                url = dt.evaluate(f"buildHourExport.frame({t}, 'image/png')", session)
                path = os.path.join(args.stills, f"m{t}.png")
                with open(path, "wb") as f:
                    f.write(base64.b64decode(url.split(",", 1)[1]))
                print(f"  {path}")
            return 0

        frames = round(duration * args.fps)
        ffmpeg = subprocess.Popen(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(args.fps),
             "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", str(args.crf),
             "-pix_fmt", "yuv420p", "-movflags", "+faststart", args.out],
            stdin=subprocess.PIPE)
        started = time.time()
        for k in range(frames):
            url = dt.evaluate(f"buildHourExport.frame({k / args.fps})", session)
            ffmpeg.stdin.write(base64.b64decode(url.split(",", 1)[1]))
            if k % (args.fps * 5) == 0 or k == frames - 1:
                print(f"\r  frame {k + 1} of {frames}", end="", flush=True)
        ffmpeg.stdin.close()
        if ffmpeg.wait() != 0:
            sys.exit("ffmpeg failed")
        print(f"\r  {frames} frames in {time.time() - started:.0f} s -> {args.out}")
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
