#!/usr/bin/env bash
# ready.sh: checks this laptop has everything the Build Hour needs, and offers
# to fix what's missing. Run it once, before you start.
#
#   ./ready.sh

set -uo pipefail
cd "$(dirname "$0")"

green=$'\e[32m' red=$'\e[31m' yellow=$'\e[33m' reset=$'\e[0m'
[[ -t 1 ]] || green='' red='' yellow='' reset=''
ok() { echo "  ${green}ok${reset}     $1"; }
warn() { echo "  ${yellow}note${reset}   $1"; }
bad() { echo "  ${red}needs${reset}  $1"; missing=$((missing + 1)); }
missing=0

# Ask a yes/no question (default yes). Without a terminal it answers no, so
# an AI agent running this only gets the advice.
ask() {
  [[ -t 0 ]] || return 1
  local reply
  read -r -p "         $1 [Y/n] " reply
  [[ -z "$reply" || "$reply" =~ ^[Yy] ]]
}

echo "Checking this laptop for the Build Hour"

if command -v git >/dev/null; then ok "git"; else bad "git: sudo pacman -S git"; fi
if command -v python3 >/dev/null; then ok "python3"; else bad "python3: sudo pacman -S python"; fi

browser=${BUILD_HOUR_BROWSER:-$(command -v chromium || command -v google-chrome-stable || command -v google-chrome || true)}
if [[ -n "$browser" ]]; then
  ok "browser: $(basename "$browser")"
else
  bad "Chromium or Chrome: sudo pacman -S chromium"
fi

# The scene plays in that browser (a quick run of the checker on the blueprint).
if [[ -n "$browser" ]] && command -v python3 >/dev/null; then
  tmp=$(mktemp -d)
  if python3 engine/check.py "$browser" "$PWD" greybox "$tmp/out" "$tmp/profile" >"$tmp/log" 2>&1; then
    ok "the scene plays in $(basename "$browser")"
  else
    bad "the scene didn't play in $(basename "$browser"). What it said:"
    sed 's/^/           /' "$tmp/log" | tail -5
  fi
  rm -rf "$tmp"
fi

# The GitHub CLI and a login, for ./submit.sh.
if ! command -v gh >/dev/null; then
  echo "  ${yellow}...${reset}    the GitHub CLI isn't installed (./submit.sh uses it to send your scene in)"
  if ask "Install it now? (sudo pacman -S github-cli)"; then
    sudo pacman -S --needed --noconfirm github-cli
  fi
fi
if command -v gh >/dev/null; then
  if ! gh auth status --hostname github.com >/dev/null 2>&1; then
    echo "  ${yellow}...${reset}    you're not logged in to GitHub yet (one person per team is enough)"
    if ask "Log in now? It shows a code, then opens GitHub in your browser."; then
      gh auth login --hostname github.com --git-protocol https --web
    fi
  fi
  if gh auth status --hostname github.com >/dev/null 2>&1; then
    ok "GitHub: logged in as $(gh api user -q .login 2>/dev/null || echo "you")"
  else
    bad "a GitHub login: gh auth login"
  fi
else
  bad "the GitHub CLI: sudo pacman -S github-cli, then gh auth login"
fi

# An AI coding agent (not required, but it's how most teams build).
agents=()
for a in claude codex opencode pi cursor-agent gemini copilot crush amp goose aider kimi qwen grok; do
  command -v "$a" >/dev/null && agents+=("$a")
done
if [[ ${#agents[@]} -gt 0 ]]; then
  ok "AI coding agent: ${agents[*]}"
  warn "make sure you're signed in to it (open it once before the build starts)"
else
  warn "no AI coding agent found. Omarchy menu > Install > AI > CLI, or: omarchy install ai cli claude"
fi

echo
if [[ $missing -eq 0 ]]; then
  echo "${green}Ready.${reset} Next: open your agent in this folder and tell it:"
  echo "  Read AGENTS.md and build a <your idea> theme for team <team-name>."
else
  echo "${red}$missing thing(s) to fix${reset} (above), then run ./ready.sh again."
  exit 1
fi
