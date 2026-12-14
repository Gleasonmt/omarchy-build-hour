#!/usr/bin/env bash
# submit.sh: send your theme in as a pull request.
#
#   ./submit.sh <team>            check it, then open (or update) your pull request
#   ./submit.sh <team> --dry-run  check it and show what would be sent, without sending
#
# It runs ./check.sh first and stops if anything fails. The pull request adds
# only themes/<team>/: nothing else in your copy of the repo is sent, and your
# own branch and files are left exactly as they are. Run it again after more
# changes and it updates the same pull request.
#
# Needs the GitHub CLI, logged in: gh auth login

set -euo pipefail
cd "$(dirname "$0")"

team="${1:-}"
dry_run=0
[[ "${2:-}" == "--dry-run" ]] && dry_run=1
if [[ -z "$team" || "$team" == -* ]]; then
  echo "Usage: ./submit.sh <team> [--dry-run]   (the folder name inside themes/)"
  exit 2
fi
if [[ ! "$team" =~ ^[a-z0-9][a-z0-9_-]*$ || ! -d "themes/$team" ]]; then
  echo "There is no themes/$team folder. Use the folder name, e.g. ./submit.sh neon-owls" >&2
  exit 1
fi

# 1. The theme must pass the checks.
if ! ./check.sh "$team"; then
  echo
  echo "Not submitted: fix the FAIL lines above, then run ./submit.sh $team again."
  exit 1
fi
echo

# 2. Build a commit: the latest main, plus your theme folder, nothing else.
remote=origin
git fetch --quiet "$remote"
base_branch=$(git symbolic-ref --short "refs/remotes/$remote/HEAD" 2>/dev/null | sed "s|^$remote/||")
base_branch=${base_branch:-main}
base="$remote/$base_branch"

index=$(mktemp)
trap 'rm -f "$index"' EXIT
export GIT_INDEX_FILE="$index"
git read-tree "$base"
git rm -r --cached --quiet --ignore-unmatch -- "themes/$team"
git add -- "themes/$team"
tree=$(git write-tree)
unset GIT_INDEX_FILE

if [[ "$tree" == "$(git rev-parse "$base^{tree}")" ]]; then
  echo "Nothing to submit: themes/$team is already the same on $base_branch."
  exit 0
fi

team_name=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["team"])' "themes/$team/theme.json")
members=$(python3 -c 'import json,sys; print(", ".join(json.load(open(sys.argv[1]))["members"]))' "themes/$team/theme.json")
# git needs a name for the commit; borrow the team's if this laptop has none.
who=()
git config user.email >/dev/null || who=(-c "user.name=$team_name" -c "user.email=$team@build-hour.invalid")
commit=$(git "${who[@]}" commit-tree "$tree" -p "$base" -m "Theme: $team_name ($team)" -m "Members: $members")

echo "Your pull request will contain:"
git diff --stat "$base" "$commit" | sed 's/^/  /'
outside=$(git diff --name-only "$base" "$commit" | grep -v "^themes/$team/" || true)
if [[ -n "$outside" ]]; then
  echo "Something outside themes/$team would be sent, which shouldn't happen:" >&2
  echo "$outside" >&2
  exit 1
fi
if [[ $dry_run -eq 1 ]]; then
  echo
  echo "Dry run: nothing was sent. Run ./submit.sh $team to send it."
  exit 0
fi

# 3. Push it and open the pull request.
if ! command -v gh >/dev/null; then
  echo "This needs the GitHub CLI: install it (sudo pacman -S github-cli), then run gh auth login" >&2
  exit 1
fi
if ! gh auth status >/dev/null 2>&1; then
  echo "Log in to GitHub first: gh auth login   (then run ./submit.sh $team again)" >&2
  exit 1
fi

upstream=$(gh repo view --json nameWithOwner -q .nameWithOwner)
permission=$(gh repo view --json viewerPermission -q .viewerPermission)
branch="theme/$team"

if [[ "$permission" =~ ^(ADMIN|MAINTAIN|WRITE)$ ]]; then
  push_to="$remote"
  head="$branch"
  head_owner="${upstream%%/*}"
else
  # No write access: push to your own fork (made for you if needed).
  echo "Using your fork of $upstream…"
  fork=$(gh api -X POST "repos/$upstream/forks" -q .full_name)
  gh auth setup-git >/dev/null 2>&1 || true
  push_to="https://github.com/$fork.git"
  head_owner="${fork%%/*}"
  head="$head_owner:$branch"
fi

# A new fork can take a few seconds to be ready.
for attempt in 1 2 3 4 5 6; do
  if git push --quiet --force "$push_to" "$commit:refs/heads/$branch"; then break; fi
  if [[ $attempt -eq 6 ]]; then echo "Couldn't push to $push_to." >&2; exit 1; fi
  sleep 5
done

existing=$(gh pr list --repo "$upstream" --state open --head "$branch" --json url,headRepositoryOwner \
  -q ".[] | select(.headRepositoryOwner.login == \"$head_owner\") | .url" | head -1)
if [[ -n "$existing" ]]; then
  echo "Updated your pull request: $existing"
  exit 0
fi

body="Adds \`themes/$team/\`.

- **Team:** $team_name
- **Members:** $members

\`./check.sh $team\` passed. Sent with \`./submit.sh\`."
url=$(gh pr create --repo "$upstream" --base "$base_branch" --head "$head" \
  --title "Theme: $team_name ($team)" --body "$body")
echo "Submitted: $url"
echo "The check runs on GitHub now. Once it's merged, your scene is in the montage."
