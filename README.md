# Omarchy Build Hour: The Classroom Challenge

A Pwnisher-style community challenge, in game form, for the DFW Omarchy meetup.
Every team gets the same 15-second scene with the same timing and positions:

> A character runs into a building, opens the classroom door, sits down, and a
> projector flicks on with an Omarchy reveal.

Each team gives it their own look. At the end, every version plays back to back
in one montage.

Format inspired by Clinton Jones (Pwnisher). Omarchy is created by David
Heinemeier Hansson (DHH).

## Run it

ES modules don't load from `file://`, so serve the folder:

```sh
python -m http.server 8000
# then open http://localhost:8000/index.html?theme=_example
```

| URL | What you get |
| --- | --- |
| `index.html?theme=greybox` | the grey-box blueprint |
| `index.html?theme=<team>` | your theme |
| `&guides=1` | the fixed door/seat/screen positions drawn on top |
| `&hud=1` | time, beat and character pose |
| `&t=5.2` | freeze on one moment |
| `&once=1` | play once instead of looping |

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

## Repo layout

- `engine/`: shared timeline, layout, camera, grey-box and credits. Read-only for teams.
  - `layout.js`: the fixed door, seat and screen coordinates
  - `timeline.js`: what happens when, and where the character is
  - `engine.js`: loads a theme and draws each frame
  - `helpers.js`: easing, seeded random and `drawOmarchyLogo()` for themes to import
- `themes/_example/`: a working placeholder theme to copy
- `themes/<team>/`: one folder per team
