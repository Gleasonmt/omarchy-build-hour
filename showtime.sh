#!/usr/bin/env bash
# showtime.sh: for the host. Brings in every team's scene and starts the montage.
#
#   ./showtime.sh          list the submissions, merge the ones whose check
#                          passed (it asks first; say n to go one by one),
#                          update this copy, then start the montage
#   ./showtime.sh --list   only list the submissions
#   ./showtime.sh --yes    merge every submission that passed without asking
#
# Run it again whenever more teams submit: it only merges what's new.
# Needs the GitHub CLI, logged in as someone who can merge (gh auth login).

set -euo pipefail
cd "$(dirname "$0")"

mode=ask
case "${1:-}" in
  "") ;;
  --list) mode=list ;;
  --yes) mode=yes ;;
  *) echo "Usage: ./showtime.sh [--list | --yes]" >&2; exit 2 ;;
esac

if ! command -v gh >/dev/null || ! gh auth status >/dev/null 2>&1; then
  echo "This needs the GitHub CLI, logged in: sudo pacman -S github-cli, then gh auth login" >&2
  exit 1
fi
repo=$(gh repo view --json nameWithOwner -q .nameWithOwner)

# Ask a question. ask_yes defaults to yes, ask_no to no.
ask_yes() { local r; read -r -p "$1 [Y/n] " r; [[ -z "$r" || "$r" =~ ^[Yy] ]]; }
ask_no() { local r; read -r -p "$1 [y/N] " r; [[ "$r" =~ ^[Yy] ]]; }

# GitHub holds the check on a first pull request from someone new until the
# repo owner approves it. Approve those, so every team's check runs.
approve_waiting() {
  local ids id n=0
  ids=$(gh run list --repo "$repo" --workflow check-theme.yml --status action_required --limit 50 \
    --json databaseId -q '.[].databaseId' 2>/dev/null || true)
  for id in $ids; do
    gh api -X POST "repos/$repo/actions/runs/$id/approve" >/dev/null 2>&1 && n=$((n + 1))
  done
  if [[ $n -gt 0 ]]; then echo "Started $n check(s) that were waiting for your approval."; fi
}

# One line per open theme submission: number, state, folder, team, author, url.
# state is passed, failed, running or waiting. Pull requests that change
# anything outside a single themes/<team>/ folder aren't submissions.
submissions() {
  gh pr list --repo "$repo" --state open --limit 100 \
    --json number,title,files,statusCheckRollup,author,url | python3 -c '
import json, re, sys
for p in sorted(json.load(sys.stdin), key=lambda p: p["number"]):
    files = [f["path"] for f in p["files"]]
    folders = {f.split("/")[1] for f in files if re.match(r"themes/[a-z0-9][a-z0-9_-]*/", f)}
    if not files or len(folders) != 1 or not all(f.startswith("themes/") for f in files):
        continue
    checks = [c for c in p["statusCheckRollup"] if c.get("workflowName") == "Check theme" or c.get("name") == "check"]
    if not checks:
        state = "waiting"
    elif any(c.get("status") not in (None, "COMPLETED") for c in checks):
        state = "running"
    elif all(c.get("conclusion") == "SUCCESS" for c in checks):
        state = "passed"
    elif any(c.get("conclusion") == "ACTION_REQUIRED" for c in checks):
        state = "waiting"
    else:
        state = "failed"
    team = re.sub(r"^Theme: ", "", p["title"])
    print(p["number"], state, folders.pop(), team, p["author"]["login"], p["url"], sep="\t")
'
}

show() {
  local n state folder team who url
  while IFS=$'\t' read -r n state folder team who url; do
    printf "  #%-4s %-8s %s  (by %s)\n" "$n" "$state" "$team" "$who"
  done <<<"$1"
}
count() { [[ -z "$1" ]] && echo 0 || grep -c . <<<"$1"; }
with_state() { awk -F'\t' -v s="$1" '$2 == s' <<<"$2"; }

approve_waiting
list=$(submissions)
echo "Submissions in $repo:"
if [[ -z "$list" ]]; then
  echo "  none yet"
else
  show "$list"
fi
[[ $mode == list ]] && exit 0

# Give checks that are still going a few minutes to finish.
waited=0
while [[ $(count "$(with_state running "$list")$(with_state waiting "$list")") -gt 0 && $waited -lt 240 ]]; do
  if [[ $waited -eq 0 ]]; then echo "Waiting for the checks that are still running (up to 4 minutes, Ctrl+C to stop)..."; fi
  sleep 15
  waited=$((waited + 15))
  approve_waiting
  list=$(submissions)
done
if [[ $waited -gt 0 ]]; then echo "Now:"; show "$list"; fi

to_merge=()
passed=$(with_state passed "$list")
if [[ -n "$passed" ]]; then
  if [[ $mode == yes ]] || ask_yes "Merge all $(count "$passed") that passed?"; then
    while IFS=$'\t' read -r n _; do to_merge+=("$n"); done <<<"$passed"
  else
    # One at a time, to leave a scene out.
    while IFS=$'\t' read -r n state folder team who url; do
      if ask_yes "  Merge $team?" </dev/tty; then to_merge+=("$n"); fi
    done <<<"$passed"
  fi
fi
# Ones that didn't pass: the host decides, one at a time (never with --yes).
others=$(awk -F'\t' '$2 != "passed"' <<<"$list")
if [[ -n "$others" && $mode == ask ]]; then
  while IFS=$'\t' read -r n state folder team who url; do
    case "$state" in
      failed) why="its check failed" ;;
      running) why="its check is still running" ;;
      *) why="its check hasn't started" ;;
    esac
    echo "$team: $why. Details: $url"
    if ask_no "  Merge it anyway?" </dev/tty; then to_merge+=("$n"); fi
  done <<<"$others"
fi

for n in "${to_merge[@]}"; do
  gh pr merge "$n" --repo "$repo" --merge >/dev/null && echo "Merged #$n"
done

# Bring the merged scenes into this copy.
branch=$(git branch --show-current)
if [[ "$branch" != main ]]; then
  echo "This copy is on the branch $branch, not main. Run: git switch main, then ./showtime.sh again." >&2
  exit 1
fi
git pull --ff-only --quiet
python3 engine/list-themes.py >/dev/null
scenes=$(python3 -c 'import json; print(len(json.load(open("themes.json"))["themes"]))')
if [[ $scenes -eq 1 ]]; then echo "1 scene in the montage."; else echo "$scenes scenes in the montage."; fi
if [[ $scenes -eq 0 ]]; then
  echo "Nothing to play yet."
  exit 0
fi
./montage.sh
