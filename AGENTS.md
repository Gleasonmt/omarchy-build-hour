# AGENTS.md: instructions for AI agents

You are helping a team at the Omarchy Build Hour, a Pwnisher-style community
challenge. Every team gets the same 15-second scene with the same timing,
positions and camera moves, and gives it their own look:

> A character runs up to a building, opens the door and goes in, walks to a
> desk in a classroom and sits down. A projector flicks on and shows the
> Omarchy logo. Then the camera flies into the projector screen, which shows
> the next team's scene.

At the end of the event every team's version plays back to back as one
seamless montage on a big screen. Your job is to build this team's theme:
the art, nothing else.

The team has about 35 minutes. Get a complete, working version on screen
fast, then make it better. A finished simple theme beats an unfinished
ambitious one. If the team hasn't said what look they want, ask them once,
briefly, then start building.

## The rules

1. **Only create or edit files inside `themes/<team>/`.** Never modify
   `engine/`, `index.html`, `check.sh`, this file, the README, or any other
   team's folder. If something in the engine seems wrong, tell the team
   instead of changing it.
2. **Start by copying the example:** `cp -r themes/_example themes/<team>`.
   The folder name must be lowercase letters, numbers, `-` or `_`.
3. **Use the same draw functions as `themes/_example/theme.js`**, with the
   same names and signatures. The list is below.
4. **Same path, same speed, totally different character.** `s.char.x,
   s.char.y` is the point on the ground under the character, and every team's
   character is at that spot at that moment. Never change its path or timing.
   Who they are and how they move is yours to invent, and it should look like
   nobody else's. See "The character" below.
5. **Keep the fixed positions:** the exterior door, the classroom door, the
   projector screen and the seat must line up with `engine/layout.js`. Your
   art can look like anything around them.
6. **Show the Omarchy logo on the projector screen during the reveal**, from
   10.5s until the next scene takes over at 13.7s. Give it your own spin
   (neon, carved, pixel art, woven into a tapestry, typed out on a terminal,
   glitching), but it must still read as the Omarchy wordmark.
7. **No sound.** Themes are silent. One music track plays over the whole
   montage.
8. **No internet at runtime.** Everything your theme uses (images, fonts,
   libraries, data) must be a file inside your folder. No CDN links, no
   `fetch('https://...')`, no web fonts from Google's servers. Download
   them into your folder instead.
9. **Only use assets you're allowed to use**, and list every one you didn't
   make (source and licence) in `themes/<team>/CREDITS.md`. Generated art is
   fine: note which tool made it.
10. **Fill in `theme.json`** with the team name and every member's name or
    GitHub handle. Ask the team who's in it: don't guess from the git config,
    which only knows whose laptop it is. The engine draws this credit tag for
    you. Don't draw your own.
11. **Keep it work-friendly.** It plays on a big screen at a meetup.
12. **Keep every file under 50 MB** (GitHub refuses files over 100 MB).
    Compress big images.
13. **Run `./check.sh <team>` and look at the screenshots** before you say
    you're done. Fix every FAIL line.

## The showcase scene

`themes/_showcase/` is a finished scene that shows how far this can go. Play
it with `?theme=_showcase`, or look at `docs/showcase.jpg`. Take the lessons,
not the look:

- **Every beat has an idea.** A leap into a slide, arms thrown wide to open the
  door, a spin onto the stool, an owl that bursts into the logo.
- **Everything shares one light.** The neon, the projector and the wet street
  all colour the character.
- **The world is alive.** Rain, reflections, people in the windows, classmates
  who react to the reveal.

Don't copy its style, character, moves or files, and don't start from it: copy
`themes/_example/`. Don't read its code from top to bottom either. It's long,
it was built with paid image and video tools over far more than 35 minutes, and
it draws close to the speed limit. If you want one effect, read that part only
(`rain.js` for rain and splashes, `wheelTrails` in `cast.js` for light trails).

## How the scene works

The engine runs a canvas that is always 1280x720. Every frame it works out
the state at time `t` and calls your draw functions as `fn(ctx, s)`.

- `ctx` is a `CanvasRenderingContext2D`. The camera is already applied, so
  you draw in **world coordinates**: each set is a 1280x720 world with (0,0)
  at the top-left and y going down. The engine does all camera moves (the
  follow, the push-in on the door, the zoom into the screen). Don't add your
  own camera transform.
- `s` is the state: everything you need to know about this moment.

### The 15 seconds

| Beat | Time | What happens | Camera |
| --- | --- | --- | --- |
| `outside` | 0–4s | Character runs in from the left to the building door | gentle follow, zoom 1.12 |
| `door` | 4–7s | Opens the door (4.4–5.3s), walks in (5.3–6.5s); fade to black and cut to the classroom at 6.5s | push-in on the door, up to zoom 2 |
| `seat` | 7–10.5s | Walks to the seat (7.2–9.4s), sits (9.4–10.5s) | wide shot of the whole classroom, zoom 1 |
| `reveal` | 10.5–15s | Projector flicks on at exactly 10.5s. Your logo shows. From 13.5s the camera flies into the screen; from 13.7s the engine fades the next scene onto it; at 15s the screen fills the frame | slow zoom, then into the screen (zoom 2.67) |

The scene is made of two sets: the **exterior** (0 to 6.5s) and the
**classroom** (6.5 to 15s).

### The draw functions

Called every frame, in this order, each wrapped in `ctx.save()`/`ctx.restore()`:

| Set | Order |
| --- | --- |
| exterior (0–6.5s) | `drawBackground`, `drawBuilding`, `drawDoor`, `drawCharacter`, `drawForeground`* |
| classroom (6.5–15s) | `drawClassroom`, `drawProjector`, `drawCharacter`, `drawForeground`* |
| both, after the camera is removed | `drawOverlay`* |

- **`drawBackground`**: sky and street. Fill the whole 1280x720 set.
- **`drawBuilding`**: the building the door belongs to.
- **`drawDoor`**: the front door. It must fill `s.layout.exterior.door`.
  `s.door.open` goes from 0 (closed) to 1 (open).
- **`drawClassroom`**: walls, floor, the classroom door (must fill
  `s.layout.classroom.door`, opening with `s.classroomDoor.open`), desks,
  classmates and props.
- **`drawProjector`**: the projector screen (must fill
  `s.layout.classroom.screen`), plus the beam and glow if you like. Off before
  10.5s; on, with your logo, after.
- **`drawCharacter`**: the character, in both sets.
- **`drawForeground`** (optional): things in front of the character, like
  lamp posts, chair backs or rain.
- **`drawOverlay`** (optional): screen-space effects drawn last, in screen
  coordinates with no camera: vignettes, colour grading, film grain, scanlines.
- **`setup`** (optional, async): runs once before playback. Load every image,
  font and sprite sheet here. Details below.

Any required function you leave out, or that throws an error, is replaced by
the grey-box version, so the scene always plays. `./check.sh` prints those
errors.

### The state `s`

| Field | Meaning |
| --- | --- |
| `s.t` | seconds since the start, 0 to 15 |
| `s.scene` | `'exterior'` or `'classroom'` |
| `s.beat` | `{ name, index, p }`: `name` is `outside`, `door`, `seat` or `reveal`; `p` is 0..1 through that beat |
| `s.char` | `{ x, y, pose, p, distance, speed, phase, facing }`: see the character section |
| `s.door.open` | 0..1, the exterior door |
| `s.classroomDoor.open` | 0..1, the classroom door (open when the character appears, then closes) |
| `s.projector` | `{ on, time, p }`: `on` from exactly 10.5s; `time` is seconds since it turned on; `p` is 0..1 through the reveal |
| `s.handoff` | 0..1, how much of the next scene the engine is showing on the screen (13.7–14.4s). You don't need it; it's there if you want to dim effects on the screen |
| `s.camera` | `{ x, y, zoom }`, already applied for you |
| `s.layout` | everything in `engine/layout.js` |
| `s.fade` | 0..1, the black fade between the sets (the engine draws it) |

### The fixed positions

All in `engine/layout.js` (read it) and in `s.layout`. Rectangles are
`{ x, y, w, h }` with x, y at the top-left.

| What | Where | Notes |
| --- | --- | --- |
| Exterior ground | `exterior.groundY` = 600 | the character's feet touch this line |
| Exterior door | `exterior.door` = `{ x: 860, y: 420, w: 110, h: 180 }` | **fixed**. The camera pushes in on it |
| Building | `exterior.building` = `{ x: 520, y: 120, w: 620, h: 480 }` | suggested only; any shape, as long as the door is part of it |
| Classroom floor | `classroom.floorY` = 620; the back wall ends at `wallBottomY` = 470 | |
| Classroom door | `classroom.door` = `{ x: 60, y: 380, w: 110, h: 240 }` | **fixed**. The character appears here |
| Projector screen | `classroom.screen` = `{ x: 400, y: 70, w: 480, h: 270 }` | **fixed**, 16:9. The logo goes inside it |
| Seat | `classroom.seat` = `{ x: 700, y: 620 }` | **fixed**. x is the chair's centre, y the floor |
| Other desks | `classroom.desks` (x = 340, 520, 700, 880, 1060) | suggested; the middle one is the seat |
| Projector | `classroom.projector` = `{ x: 640, y: 700 }` | suggested: where the beam comes from |

Turn on the guides to check your art lines up: `?theme=<team>&guides=1`.

### The character

The character is the star: it's what people compare when the scenes play back
to back. Everyone's gets from A to B at the same speed, so the fun is in
**how**. A generic person with swinging legs in a new costume is the one thing
to avoid.

**Decide these before you write any drawing code**, and tell the team in a
line or two:

1. **Who is it?** Someone or something that belongs in this world. It doesn't
   have to be human, or have legs.
2. **How do they travel?** Pick a way of moving that isn't a normal run:
   gallop, hop, roll, glide, hover, flap, slither, skate, scuttle, stomp,
   tiptoe, cartwheel, ride something, get dragged by a dog.
3. **What's their rhythm?** Heavy and slow, quick and twitchy, floaty, bouncy,
   or snapping between a few held poses like a sprite or stop-motion puppet.
4. **What trails along?** Something that reacts a moment later: a cape, ears,
   a tail, a bag, sparks, dust, a light trail.
5. **Their three moments:** how they open the door, how they go in, and how
   they sit down. Each is a chance for a joke or a flourish.

`(s.char.x, s.char.y)` is the anchor: the point on the ground under the middle
of the character. Draw upwards from it. They can jump, bob, lean, spin and
stretch around it, but they must stay over it. Suggested heights: 130px outside
(`s.layout.exterior.characterHeight`) and 160px in the classroom
(`s.layout.classroom.characterHeight`, the camera is closer). Whatever they
ride or carry can make them bigger.

The pose names say what happens in the story, not how to draw it:

| `s.char.pose` | When | What has to happen |
| --- | --- | --- |
| `run` | 0–4s | they hurry to the building, moving right, braking at the end |
| `stop` | 4–4.4s | they arrive at the door |
| `open` | 4.4–5.3s | they make the door open (push, kick, knock, zap, bow) |
| `enter` | 5.3–6.5s | they go through the doorway and are gone by the end, using `s.char.p` |
| `stand` | 6.5–7.2s | they appear just inside the classroom door |
| `walk` | 7.2–9.4s | they cross the room to the seat, moving right |
| `sit` | 9.4–10.5s | they get into the seat and end up with their back to the camera |
| `seated` | 10.5–15s | they watch the screen, back to the camera |

- `s.char.p` is 0..1 through the current pose.
- `s.char.distance` is how far they've travelled in this run or walk, in
  pixels, and `s.char.speed` is how fast they're going. **Drive legs, wheels
  and hops from `distance`**, so feet stay planted and wheels don't skid.
- `s.char.facing` is `'right'` (side-on, moving right) or `'away'` (back to
  the camera).
- `s.char.phase` is a steady clock in strides. It ignores the braking, so it
  makes feet slide. Use it for things that keep their own beat.

Some ways to move, all from the same `distance`:

```js
// Legs: feet stay planted, knees bend properly. Change the stride length,
// lift and duty and it becomes a different creature.
const [near, far] = gait(s.char.distance, 150, { lift: 0.25, duty: 0.3 });
const knee = joint(0, hipY, near.x, near.y, thigh, shin);

// Hops: one arc every 110px, squashed on landing.
const hop = (s.char.distance / 110) % 1;
const height = Math.sin(Math.PI * hop) * 40;

// Wheels: they roll exactly as far as they travel.
const angle = s.char.distance / wheelRadius;

// Stop-motion or sprites: hold each pose, 8 a second.
const held = Math.floor(s.t * 8) / 8;
```

For characters made from pictures, draw the body, head, limbs and props as
separate images and move each one, or use a sprite sheet. One picture sliding
along looks like a sticker.

## Keep it fast

The montage plays every theme back to back on an ordinary laptop, so each
frame has to draw quickly. Aim for **under 8 ms per frame** in a real
window. `./check.sh` measures it for you and fails a theme that's too slow.
A person previewing in a window can also add `&hud=1` and watch the "draw"
line (green is fine, yellow is borderline, red is too slow). Screenshots
can't show the draw time: their clock is frozen.

- **Don't use `ctx.filter`** (blur, brightness, etc.) in draw functions. It is
  many times slower than anything else on the canvas. To darken something,
  draw it with a lower `globalAlpha` or draw a dark shape over it.
- **Use `shadowBlur` sparingly** for glows: a few shapes, not hundreds. For
  lots of glowing things, pre-render one glowing sprite in `setup()` and
  stamp it with `drawImage`.
- **Pre-render anything that doesn't move** (skyline, brick walls, posters)
  once in `setup()` into an off-screen canvas, and draw that each frame.
- Keep particle counts sensible: hundreds, not tens of thousands.

## Three things that break the montage

1. **Draw every frame from `s` alone.** The engine may draw any moment in any
   order: a frozen `?t=`, the opening shot shown on the previous team's
   screen, the montage. Don't keep state that advances each frame (like a
   particle system you step forward). Work positions out from `s.t` instead.
2. **No `Math.random()` for anything you place in the scene.** It changes
   every frame. Use the seeded `rng(seed)` from `engine/helpers.js`, so stars,
   rain and crowds are the same every time.
3. **Load everything in `setup()`.** Your opening frame (t = 0) is captured
   and shown on the previous team's projector screen. If an image is still
   loading when that happens, the handoff will show a gap.

Also: don't use `performance.now()`, `Date.now()` or your own timers for
animation. Use `s.t`.

## Tools you can use

### helpers.js

```js
import { lerp, clamp, progress, easeIn, easeOut, easeInOut, rng, gait, joint,
         drawOmarchyLogo, LOGO_WIDTH, LOGO_HEIGHT } from '../../engine/helpers.js';
```

- `lerp(a, b, p)`, `clamp(v, a, b)`, `progress(t, start, end)` (0..1),
  and the easing functions.
- `rng(seed)` returns a function that gives the same random numbers every time.
- `gait(distance, strideLength, { lift, duty })` gives two feet that never
  slide, and `joint(x0, y0, x1, y1, a, b, bend)` gives the knee or elbow
  between two points. See "The character".
- `drawOmarchyLogo(ctx, cx, cy, width, fill)` draws the logo centred on
  (cx, cy). `fill` can be any canvas fill: a colour, a gradient or a pattern
  made from an image. Set `ctx.shadowBlur` and `ctx.shadowColor` first for a
  glow, or `ctx.globalAlpha` to fade it. The logo is 1215x285 (about 4.3:1).
- `engine/omarchy-logo.svg` is the same logo as a file, for styling it in an
  image tool and bringing the result back as a picture.

### setup()

```js
let sky, font;
export async function setup({ loadImage, loadFont, loadJSON, url, layout }) {
  sky = await loadImage('img/sky.png');            // themes/<team>/img/sky.png
  await loadFont('Pixel', 'fonts/pixel.woff2');    // then ctx.font = '24px Pixel'
}
```

Paths are relative to your theme folder. The engine waits for `setup()` to
finish before the scene starts.

### Bigger effects

- **Images:** load them with `loadImage()` in `setup()` and draw them with
  `ctx.drawImage`. Use ordinary image files: **WebP or JPEG** for paintings
  and backgrounds, **PNG** for sprites that need transparency. Don't build
  your own loader or pack pixels into a custom file format; `loadImage()`
  and `./check.sh` already handle big images. Resize images to the size they
  are drawn at (a full-set background is 1280x720, or 2560x1440 to stay sharp
  in the push-in) instead of shipping 4K originals.
- **Sharpness:** the camera zooms in up to 2x on the door and 2.67x on the
  projector screen, so whatever appears there needs the extra resolution: a
  screen image should be at least 1280x720.
- **AI-generated art:** great, but generate a handful of images, not dozens,
  and keep the originals outside your theme folder. Ask for no text in the
  image and draw any lettering in code so it stays crisp. Note the tool in
  `CREDITS.md`.
- **Sprite sheets** work better than video: pick the frame from `s.t`.
- **Pre-render static layers** (a detailed background) once in `setup()` into
  an off-screen canvas, then draw that each frame. Keep each frame quick; the
  montage runs on an ordinary laptop.
- **WebGL, three.js, PixiJS or shaders:** in `setup()`, create your own canvas
  (`document.createElement('canvas')`), set up the library on it, then in a
  draw function render your frame for `s.t` and copy it in with
  `ctx.drawImage(glCanvas, ...)`. Download the library's ES module build
  into your folder and import it by relative path
  (`import * as THREE from './lib/three.module.min.js'`). Never load it from
  a CDN.

### The last 1.5 seconds

From 13.5s the camera flies into the projector screen. From 13.7s the engine
fades the next team's opening shot onto your screen, and at 15s the screen
fills the frame. You don't draw any of this. Keep your logo on the screen
until then, and don't draw things in front of the screen (in
`drawForeground`) that would block it during the dive.

## Previewing

Open the scene in a browser window, with no web server needed:

```sh
chromium --app="file://$PWD/index.html?theme=<team>" \
  --allow-file-access-from-files --user-data-dir="$HOME/.cache/build-hour-preview"
```

(`google-chrome-stable` works the same way.) The separate `--user-data-dir`
keeps this setting out of the team's normal browser.

| Add to the URL | What you get |
| --- | --- |
| `&guides=1` | the fixed positions drawn on top of your art |
| `&hud=1` | the time, beat, character pose and draw time per frame |
| `&t=5.2` | freeze on one moment |
| `&once=1` | play once instead of looping |

`?theme=greybox` plays the blueprint. Keys: Space pause, ← → step 0.1s,
R restart, G guides, H hud.

## Checking your work

```sh
./check.sh <team>
```

It checks the folder (name, `theme.json`, `CREDITS.md`, file sizes, no
internet URLs), then plays the theme in a hidden browser once it has fully
loaded, images included. It prints any errors your draw functions throw,
flags blank frames and frames that change each time they're drawn, measures
the drawing speed, and saves screenshots of six key moments (with the time,
pose and draw time in the corner). **Open the
screenshots and look at them**: check that the character stands on the
ground, the door and screen line up, the logo is on the screen at 11s, and
nothing grey from the blueprint is showing through.

Then open `character.png`: close-ups of your character running, at the door,
and walking to the seat, one moment after another. Ask yourself: could you
tell who this is from the outline alone? Does the pose really change from one
picture to the next? Would another team's character move like this? If it
looks like a person jogging, go back and give them their own way of moving.

Fix problems, run it again, and only call the theme done when it says PASS.

## Submitting

When the team is happy, they submit with:

```sh
./submit.sh <team>             # checks it, then opens (or updates) the pull request
./submit.sh <team> --dry-run   # shows what would be sent, sends nothing
```

It runs `./check.sh` first, and the pull request contains only
`themes/<team>/`, even if other files in the repo were changed. It needs the
GitHub CLI logged in (`gh auth login`; the team does that themselves). Only
run `./submit.sh` (without `--dry-run`) when the team asks you to submit, and
don't commit or push any other way. Running it again updates the same pull
request.

GitHub then checks the pull request: it must change only one folder in
`themes/`, and that theme must pass `./check.sh`.

## Ideas for the extra mile

- Weather, particles, lighting, colour grading and a distinct art style.
- Classmates with personality, props on the desks, posters on the walls.
- A small hidden Easter egg (a cat in a window, a joke poster), as long as
  it doesn't change any timing or positions.
