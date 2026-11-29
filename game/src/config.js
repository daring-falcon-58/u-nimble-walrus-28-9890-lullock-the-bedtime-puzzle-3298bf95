// Lullock — every tuning number and colour in one place.
//
// The session is one slow rotating puzzle: a brass ring over a night pond
// turns at a gentle pace, the player holds each glowing petal in the
// moonbeam until it settles, and every settle dims the scene and quiets
// the hum one step. After the seventh settle the ring locks and three
// slow breaths close the session. No score, no timer, no fail state.
//
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever
// the display's rate.
export const STEP = 1 / 60;

// The ring: its centre, its radius, and the seven petal notches around it.
export const RING = {
  centreX: 640,
  centreY: 380,
  radius: 190,
  petals: 7,
};

// How the ring turns, in degrees per second. The ring drifts on its own at
// DRIFT — one full turn in two unhurried minutes — and the player can turn
// it no faster than MAX_TURN, so nothing ever whips around.
export const TURN = {
  driftDegPerSec: 3,
  maxTurnDegPerSec: 18,
  // How quickly the ring's speed relaxes back to the drift when the player
  // lets go: a heavy, calm ring, not a spinning top.
  relaxPerSec: 1.4,
  // Arrow keys turn the ring at this speed while held.
  keyDegPerSec: 10,
};

// Settling: the glowing petal must sit inside the moonbeam (top of the
// ring) within SETTLE_WINDOW_DEG, with the ring nearly still
// (SETTLE_STILL_DEG_PER_SEC), held there for SETTLE_HOLD_SEC. A petal
// that sweeps through the beam never settles: the player has to slow the
// ring down and hold it there, on purpose. The moonbeam only stills the
// ring while the player's hand is on it (a drag, or a key pressed in the
// last 3 s): left alone, the ring drifts through the beam at its own
// pace and nothing settles, so the session cannot play itself.
export const SETTLE = {
  windowDeg: 6,
  stillDegPerSec: 2,
  holdSec: 1.2,
};

// Dimming and quieting, both measured in code, never jumped:
// brightness falls from 1.00 to 0.18 across the seven settles, and the
// hum's volume from 0.50 to 0.08. The settle targets, step by step
// (smoothstep over the seven settles), and the seen light eases toward
// each target over a few seconds, so no settle ever jumps the scene:
//   settled:  0     1     2     3     4     5     6     7
//   light:  1.00  0.95  0.84  0.68  0.50  0.34  0.23  0.18
//   volume: 0.50  0.44  0.37  0.31  0.25  0.19  0.13  0.08
export const DIM = {
  lightFloor: 0.18,
  volumeStart: 0.5,
  volumeFloor: 0.08,
};

// The closing breathing cue: three slow breaths. In 4 s, hold 4 s, out 6 s.
// 3 x 14 s = 42 s, then "Goodnight."
export const BREATH = {
  inSec: 4,
  holdSec: 4,
  outSec: 6,
  breaths: 3,
};

// How long the title screen lets the ring drift before play begins, and
// how long a settle's glow lingers.
export const TIMING = {
  titleDriftSec: 5,
  settleGlowSec: 2.5,
};

export const PALETTE = {
  skyTop: '#232c4a',
  skyBottom: '#0d1122',
  pond: '#10182e',
  pondShine: '#1c2947',
  moon: '#f4ead2',
  moonGlow: '#e8d9ae',
  brass: '#b08d57',
  brassDark: '#6e5836',
  petal: '#ffd9a0',
  petalSettled: '#ffcf7d',
  beam: '#f7ecc8',
  star: '#dfe6ff',
  firefly: '#ffe9a8',
  text: '#f2e8d5',
  muted: '#9aa3b8',
  ringShadow: '#05070f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
