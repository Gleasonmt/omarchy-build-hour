// layout.js: the fixed positions every theme must line up with.
//
// READ-ONLY FOR TEAMS. Your art can look like anything, but the door, the seat
// and the projector screen must sit exactly where these numbers say.
//
// The scene is made of two "sets". Each set is its own 1280x720 world, and both
// use the same coordinate system as the canvas: (0,0) is the top-left corner,
// x grows to the right and y grows downwards.
//
//   EXTERIOR (0s to 6.5s)                CLASSROOM (6.5s to 15s)
//   +---------------------------+        +---------------------------+
//   |  sky                      |        |   +-------------------+   |
//   |        +-------------+    |        |   |  PROJECTOR SCREEN |   |
//   |        |  building   |    |        |   +-------------------+   |
//   |        |      +----+ |    |        | +--+                      |
//   |        |      |DOOR| |    |        | |  |  desk desk SEAT desk |
//   |  o->   |      |    | |    |        | |  |   o->               |
//   +========+======+====+=+====+        +=+==+======================+
//            street / ground                classroom floor
//
// Units are canvas pixels. A rectangle is { x, y, w, h } with x,y at its
// top-left corner.

export const WIDTH = 1280;
export const HEIGHT = 720;
export const DURATION = 15; // seconds, exactly

// Exterior set (0s to 6.5s)
export const exterior = {
  // y of the street/sidewalk surface. The character's feet touch this line.
  groundY: 600,

  // The building facade. Suggested size only: your building can be any shape,
  // but the door below must be part of it.
  building: { x: 520, y: 120, w: 620, h: 480 },

  // FIXED: the front door. The character stops at its centre (doorX) and
  // walks through it. The camera pushes in on this rectangle from 4s to 6.5s.
  door: { x: 860, y: 420, w: 110, h: 180 },

  // The character starts off-screen to the left at this x.
  startX: -60,

  // Suggested character height in this set (feet to top of head). Not fixed,
  // but staying close keeps the door and character in proportion.
  characterHeight: 130,
};

// Centre of the exterior door, where the character stops.
export const doorX = exterior.door.x + exterior.door.w / 2; // 915

// Classroom set (6.5s to 15s)
export const classroom = {
  // y of the classroom floor. The character's feet touch this line.
  floorY: 620,

  // The back wall runs from y=0 down to here. The floor runs from here to floorY
  // and beyond.
  wallBottomY: 470,

  // Suggested character height in this set (the camera is closer indoors).
  characterHeight: 160,

  // FIXED: the classroom door on the left wall. The character appears here
  // at 6.5s and starts walking at 7.2s.
  door: { x: 60, y: 380, w: 110, h: 240 },

  // FIXED: the projector screen on the back wall. The Omarchy logo goes inside
  // this rectangle during the reveal (10.5s to 15s).
  screen: { x: 400, y: 70, w: 480, h: 270 },

  // FIXED: the seat the character sits in. x is the centre of the chair. y is
  // the floor line, where the chair's legs (and the character's feet) touch.
  seat: { x: 700, y: 620 },

  // Suggested positions for the other desks and classmates. These are not
  // fixed, but using them keeps every version recognisably the same room.
  // The middle one is the character's seat.
  desks: [
    { x: 340, y: 620 },
    { x: 520, y: 620 },
    { x: 700, y: 620, isSeat: true },
    { x: 880, y: 620 },
    { x: 1060, y: 620 },
  ],

  // Where the projector machine itself hangs or sits (the light comes from
  // here). Suggested only.
  projector: { x: 640, y: 700 },
};

// Centre of the classroom door, where the character enters.
export const classroomDoorX = classroom.door.x + classroom.door.w / 2; // 115
