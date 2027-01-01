# Omarchy Build Hour: The Classroom Challenge

A Pwnisher-style community challenge, in game form, for the DFW Omarchy meetup.
Every team gets the same 15-second scene with the same timing and positions:

> A character runs into a building, opens the classroom door, sits down, and a
> projector flicks on with an Omarchy reveal.

Each team gives it their own look. At the end, every version plays back to back
in one montage.

Format inspired by Clinton Jones (Pwnisher). Omarchy is created by David
Heinemeier Hansson (DHH).

## At the meetup

Bring a laptop with Omarchy (any Linux with Chrome or Chromium should work), a
GitHub account, and an AI coding agent you're signed in to: Claude Code, Codex,
OpenCode, Pi (it comes with Omarchy) or another. One laptop per team is enough.

**House rule: keep it library-friendly.** No nudity, gore or hate. Every scene
plays on the big screen.

```sh
git clone https://github.com/Gleasonmt/omarchy-build-hour
cd omarchy-build-hour
./ready.sh
```

`./ready.sh` checks the laptop and offers to install and log in to anything
that's missing. Then:

1. **Build.** Open your agent in this folder and tell it: *Read AGENTS.md and
   build a (your idea) theme for team (team-name).* It asks who's on the team,
   then gets to work.
2. **Watch it.** `./preview.sh <team-name>`
3. **Send it in.** `./submit.sh <team-name>` checks it and opens a pull
   request. Run it again after more changes and it updates the same one.

Every team's scene plays in the montage at the end of the night.

**Hosting?** `./showtime.sh` lists the submissions, merges the ones whose check
passed, and starts the montage. A team that can't submit can send its
`themes/<team>/` folder with LocalSend: drop it into `themes/` and run
`./montage.sh`.

## See what's possible

![Four moments from the showcase scene: a skater races through the rain, slides through a puddle, throws the door open, and the Omarchy logo lights up](docs/showcase.jpg)

`themes/_showcase/` is a finished scene, there to watch and take ideas from:

```sh
./preview.sh _showcase
```

It took much longer than a build hour and used paid AI image and video tools,
so nobody is expected to match it. Simple scenes drawn entirely in code look
great in the montage too. Start from `themes/_example/`, and make yours look
like nothing else.

## Run it

```sh
./preview.sh greybox
```

It opens the scene in its own window, in Chromium or Chrome (whichever the
laptop has), with no web server. Pages opened from files need
`--allow-file-access-from-files` to load their other files, so the window uses
a separate browser profile and your normal browser is left alone.

| `./preview.sh ...` | What you get |
| --- | --- |
| `greybox` | the grey-box blueprint |
| `_showcase` | the showcase scene |
| `<team>` | your theme |
| `<team> guides` | the fixed door/seat/screen positions drawn on top |
| `<team> hud` | time, beat, character pose and draw time per frame |
| `<team> t=5.2` | freeze on one moment |
| `<team> once` | play once instead of looping |

Keys: Space pause, ← → step 0.1s, R restart, G guides, H hud.

## The 15 seconds

| Beat | Time | What happens | Camera |
| --- | --- | --- | --- |
| Outside | 0–4s | Character runs up to the building | gentle follow |
| The door | 4–7s | Opens the door and goes in; fade to the classroom at 6.5s | push-in on the door |
| The seat | 7–10.5s | Walks to the desk and sits | wide shot of the room |
| The reveal | 10.5–15s | Projector flicks on at exactly 10.5s with the Omarchy logo | slow zoom on the screen |

**The loop:** from 13.5s the camera flies into the projector screen, and the next team's opening shot appears on it. At 15s the screen fills the frame, so every scene flows straight into the next one in the montage (and a single scene loops into itself). The engine does this; themes don't draw it.

Themes are silent. One music track plays over the whole montage.

## Make a theme

```sh
cp -r themes/_example themes/<your-team>
```

Then edit only `themes/<your-team>/`: `theme.js` (the draw functions),
`theme.json` (team name and members, which the engine shows as the credit tag)
and `CREDITS.md` (sources and licences for any assets you didn't make).

Using an AI agent? Point it at `AGENTS.md` (also linked as `CLAUDE.md`, so
Claude Code reads it automatically). It has every rule and the full theme API.
For example: "Read AGENTS.md and build a cyberpunk theme for team neon-owls."

Before submitting, run `./check.sh <your-team>`. It checks the folder, plays the
theme in a hidden browser, prints any errors, measures the drawing speed and
saves screenshots of the key moments.

## Submit a theme

```sh
./submit.sh <your-team>
```

It runs `./check.sh`, then opens a pull request that adds only
`themes/<your-team>/` (from your own fork if you can't push to this repo).
Run it again after more changes and it updates the same pull request. Needs
the GitHub CLI: `gh auth login`. Add `--dry-run` to see what would be sent.

On GitHub, every team's pull request is checked: it may change only one folder
in `themes/`, and that theme must pass `./check.sh`. The screenshots are attached
to the check's run.

## The montage

```sh
./montage.sh                  # every theme, with the title card
./montage.sh retro medieval   # just these, in this order
```

It lists the themes into `themes.json`, loads every one before playing, then
plays a title card, the grey-box blueprint (so everyone sees what each take
starts from) and each team's scene, flying from each projector screen into
the next scene and back to the title card at the end. Add `?blueprint=0` to
the montage URL to leave the blueprint out. Space starts it,
F goes fullscreen, ← → skip, H shows the draw time. Add a music track as
`music/montage.mp3` (see `music/README.md`).

At the meetup, the host runs `./showtime.sh` instead: it lists the
submissions, merges the ones whose check passed (asking first), updates this
copy and starts the montage. `./showtime.sh --list` only lists them.

On GitHub Pages the montage is at `<pages-url>/montage.html` and updates
itself a minute after each merge (`.github/workflows/pages.yml`). This is
skipped while the repo is private.

## Video wallpapers

```sh
./wallpaper.sh montage                      # the whole montage as your video wallpaper
./wallpaper.sh thundercat                   # one scene, looping
./wallpaper.sh thundercat reese lyle        # your own mix
./wallpaper.sh list                         # the scenes you can pick
./wallpaper.sh off                          # back to your normal wallpaper
```

It renders the video on your machine at your screen's size, so nothing needs
downloading. On Omarchy 4 the shell plays it (and pauses it on battery); on
older versions it uses mpvpaper, which it offers to install. Video
wallpapers use extra power on laptops: `./wallpaper.sh off` switches back.

The scenes are 16:9, and Omarchy fills every screen with the background,
cutting off whatever doesn't fit. So on an ultrawide, a 16:10 laptop or two
screens of different shapes, the script first makes a copy shaped for your
screens, so nothing is cut off. By default the picture is stretched to fill
your main (biggest) screen, up to 35% wider; past that, blurred edges fill
the rest. Add `--fit whole` for the unstretched picture with blurred edges,
or `--fit fill` to fill the screen by cutting off the edges.

To make a video file yourself (the grey-box one to show at the start, or
the montage to share afterwards):

```sh
python3 engine/export.py greybox.mp4 greybox    # the blueprint, 1920x1080
python3 engine/export.py montage.mp4            # everything, with the title card
python3 engine/export.py mix.mp4 a b --scale 2  # 2560x1440
```

Every frame is drawn at its exact time, so the videos loop perfectly.

## Repo layout

- `engine/`: shared timeline, layout, camera, grey-box and credits. Read-only for teams.
  - `layout.js`: the fixed door, seat and screen coordinates
  - `timeline.js`: what happens when, and where the character is
  - `engine.js`: loads a theme and draws each frame
  - `helpers.js`: easing, seeded random and `drawOmarchyLogo()` for themes to import
- `themes/_example/`: a working placeholder theme to copy
- `themes/_showcase/`: a finished scene to watch (it isn't in the montage)
- `themes/<team>/`: one folder per team
- `AGENTS.md` (and `CLAUDE.md`, a link to it): the rules and theme API for AI agents
- `ready.sh`: checks a laptop has what the Build Hour needs, and helps install it
- `preview.sh`: opens a scene in its own browser window
- `check.sh`: checks a theme and screenshots it (the browser part is `engine/check.py`, Python standard library only)
- `submit.sh`: sends a theme in as a pull request
- `showtime.sh`: for the host: merges the submissions that passed and starts the montage
- `montage.html`, `montage.sh` and `engine/montage.js`: every theme back to back; `engine/list-themes.py` writes the `themes.json` list
- `engine/export.py`: renders scenes or the montage into a looping video; `wallpaper.sh` sets one as your wallpaper
- `music/`: the montage's music track
- `.github/`: the pull request check, the GitHub Pages deploy and CODEOWNERS
