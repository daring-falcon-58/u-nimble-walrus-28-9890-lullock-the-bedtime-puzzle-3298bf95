// The screenshot scenes behind ?shot=start|settle|late|breath.
//
// Each scene plays the real rules forward from a fresh session for a
// fixed time, steered by a simple autopilot: turn the ring toward the
// beam at a gentle pace, brake to nearly still inside it, and hold the
// petal there until it settles — exactly what a calm player does. So
// every frame is what a real session looks like at that moment, and the
// same seed always gives the same frame.
//
//   start  — the opening: bright dusk, the ring turning, nothing settled
//   settle — three petals settled, the scene a third dimmed
//   late   — six petals settled, the garden nearly dark
//   breath — the ring locked, the first breath swelling the moon
import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const MAX_SIM_SECONDS = 600;

/**
 * Turn the ring toward the beam the way a calm player would: a gentle
 * speed proportional to the error, capped slow, then stillness in the beam.
 */
function autopilotSteer(ring) {
  const error = ring.state.errorDeg;
  const velocity = ring.state.velocityDegPerSec;
  // In the beam and nearly still: hold the ring there, hand steady.
  if (Math.abs(error) <= 6 && Math.abs(velocity) <= 2) return { dragDegPerSec: 0 };
  // The error shrinks when the ring turns against it: negative velocity
  // for a positive error.
  const wanted = Math.max(-8, Math.min(8, -error * 0.5));
  return { dragDegPerSec: wanted };
}

/** Step the session until `settled` petals have settled, or time runs out. */
function settleUntil(ring, target) {
  let seconds = 0;
  while (ring.state.settled < target && seconds < MAX_SIM_SECONDS) {
    ring.step(autopilotSteer(ring));
    seconds += STEP;
  }
  // Let the seen light ease to its settled level before the frame is taken.
  for (let seconds = 0; seconds < 6; seconds += STEP) ring.step({});
  return ring.state.settled;
}

/**
 * Set the session to the named scene and return the screen to draw.
 * Any other name is the start scene.
 */
export function stageShot(name, session) {
  const { ring, breath } = session;
  if (name === 'settle') {
    settleUntil(ring, 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'late') {
    settleUntil(ring, 6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    settleUntil(ring, 7);
    // Nine seconds into the cue: the first breath is breathing out and
    // the moon is at its fullest, mid-swell.
    for (let seconds = 0; seconds < 9; seconds += STEP) breath.step(STEP);
    return { screen: SCREEN_BREATH };
  }
  // start: let the ring drift a few seconds, bright, nothing settled.
  for (let seconds = 0; seconds < START_SECONDS; seconds += STEP) ring.step({});
  return { screen: SCREEN_TITLE };
}
