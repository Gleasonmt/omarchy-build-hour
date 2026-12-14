#!/usr/bin/env python3
"""list-themes.py: writes themes.json, the list of themes the montage plays.

    python3 engine/list-themes.py [repo-dir]

Every folder in themes/ with a theme.js and a valid theme.json is listed, in
alphabetical order. Folders starting with "_" (like _example) are skipped.
montage.sh and the GitHub Pages deploy run this, so a new team folder shows up
in the montage with no extra work. READ-ONLY FOR TEAMS.
"""

import json
import os
import re
import sys

repo = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
themes_dir = os.path.join(repo, "themes")
themes, skipped = [], []

for name in sorted(os.listdir(themes_dir)):
    path = os.path.join(themes_dir, name)
    if name.startswith("_") or not os.path.isdir(path):
        continue
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", name):
        skipped.append(f"{name} (folder name must be lowercase letters, numbers, - or _)")
        continue
    if not os.path.isfile(os.path.join(path, "theme.js")):
        skipped.append(f"{name} (no theme.js)")
        continue
    try:
        with open(os.path.join(path, "theme.json")) as f:
            meta = json.load(f)
        team, members = meta["team"], meta["members"]
        assert isinstance(team, str) and team.strip() and isinstance(members, list)
    except (OSError, ValueError, KeyError, AssertionError):
        skipped.append(f"{name} (theme.json missing or invalid)")
        continue
    themes.append({"name": name, "team": team, "members": [str(m) for m in members]})

with open(os.path.join(repo, "themes.json"), "w") as f:
    json.dump({"themes": themes}, f, indent=2)
    f.write("\n")

print(f"themes.json: {len(themes)} theme(s): {', '.join(t['name'] for t in themes) or 'none'}")
for s in skipped:
    print(f"  skipped {s}", file=sys.stderr)
