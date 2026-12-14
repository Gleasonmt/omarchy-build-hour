# Credits: Neon Owls (AI art), the showcase scene

## AI-generated pictures

Everything in `img/` was made for this theme with AI tools, through OpenRouter:

- **Google Gemini "Nano Banana 2.1"** (`google/gemini-nano-banana-2.1`) painted
  the still pictures and the key poses.
- **Alibaba Wan 3.0 Prime** (`alibaba/wan-3.0-prime`) animated the key poses
  into short clips, on a green screen (or on black for the water).

The clips were then cut out, recoloured, timed to the scene and packed into
sheets of drawings with Python and ffmpeg.

| File | What it is | Made with |
| --- | --- | --- |
| `cast-*.webp`, `cast.json` | the skater: 368 drawings from six clips, with motion blur | Gemini, then Wan |
| `mates-*.webp`, `mates.json` | the four classmates | Gemini, then Wan |
| `water-*.jpg`, `water.json` | the splash | Gemini, then Wan |
| `homes-*.webp`, `homes.json` | the people in the tower's windows | Gemini, then Wan |
| `stream.jpg` | the water running along the curb | Gemini, then Wan |
| `splash.png` | five tiny raindrop splashes | Gemini |
| `building.webp`, `city.jpg` | the tower, and the city behind it | Gemini |
| `door.jpg`, `hall.jpg` | the front door, and the corridor behind it | Gemini |
| `owl-sign.jpg` | the neon owl | Gemini |
| `hall-room.jpg` | the classroom | Gemini |
| `desk.webp`, `stool.webp`, `props.json` | the skater's desk and stool | Gemini |
| `owl-bits.json` | where each block of light starts (the owl) and ends (the logo) | worked out from `owl-sign.jpg` and the Omarchy logo |

None of the characters is a real person.

## Drawn in code

The light on the characters, their reflections, wheel trails, rain, mist, the
light running down the portal, the door opening, the light ribbons, bloom and
film grain, and everything on the projector screen. The Omarchy logo comes from
`drawOmarchyLogo` in the engine.
