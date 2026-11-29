// The puzzle itself: one brass ring, seven petal notches, one moonbeam.
//
// The ring drifts slowly on its own. The player turns it with a drag or
// the arrow keys. The next petal to settle glows; when it sits inside the
// moonbeam at the top of the ring, with the ring nearly still, held there
// for a slow count, it settles: a soft chime, a warm glow, and the whole
// scene dims and quiets one step. Seven settles lock the ring and the
// session moves to the breathing cue.
//
// Angles are measured in degrees clockwise from the top of the ring
// (the moonbeam), so the beam is always at 0 and a notch's distance to
// the beam is a plain wrapped difference. No score, no timer, no fail:
// a petal that is not held in the beam simply waits.
import { BREATH, DIM, RING, SETTLE, STEP, TURN } from './config.js';

const FULL_TURN = 360;
const STEP_ANGLE = FULL_TURN / RING.petals;

/** Wrap an angle in degrees into [-180, 180). */
export function wrapDeg(angle) {
  let wrapped = angle % FULL_TURN;
  if (wrapped >= 180) wrapped -= FULL_TURN;
  if (wrapped < -180) wrapped += FULL_TURN;
  return wrapped;
}

/** Smoothstep 0..1: the dimming eases in and out, it never jumps. */
export function smooth01(t) {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function createRing(random) {
  // The notches start turned away from the beam, so the first thing the
  // player does is turn the ring toward the light.
  const state = {
    angleDeg: 100 + random() * 80,
    velocityDegPerSec: TURN.driftDegPerSec,
    settled: 0,
    holdSec: 0,
    locked: false,
    glowSec: 0,
    dragging: false,
    // The light the player actually sees: it eases toward the target
    // light over a few seconds, so a settle dims the scene gradually
    // instead of jumping it darker in one frame.
    displayLight: 1,
    // Seconds of attention left: set to 3 whenever the player steers the
    // ring, then draining. The moonbeam only stills the ring while the
    // player is holding it — a petal left to drift through the beam on
    // its own never settles, so the session cannot play itself.
    engageSec: 0,
    // The angle, in degrees, of the next petal to settle, relative to the
    // beam: 0 means it sits in the moonlight.
    errorDeg: 0,
  };
  state.errorDeg = wrapDeg(state.angleDeg);

  /** The petal now glowing: the first one not yet settled. */
  function nextPetalIndex() {
    return state.settled;
  }

  /**
   * Step the ring one fixed step. `steer` is what the player is doing:
   * `{ dragDegPerSec }` while dragging, `{ keyDir }` (-1, 0, 1) while a
   * key is held, or `{}` when the ring is left alone. Returns
   * `'settled'` with the petal index when a petal settles, `'locked'`
   * when the seventh settles, or null.
   */
  function step(steer) {
    // The seen light eases toward its target every step, locked or not,
    // so the dimming is always gradual; the settle glow fades the same way.
    const targetLight = lightLevel();
    state.displayLight += (targetLight - state.displayLight) * Math.min(1, 0.8 * STEP);
    if (state.glowSec > 0) state.glowSec -= STEP;
    if (state.locked) return null;
    const dt = STEP;

    // Attention: any steering renews it; it drains away when the ring
    // is left alone.
    if (steer.dragDegPerSec !== undefined || steer.keyDir) state.engageSec = 3;
    else state.engageSec = Math.max(0, state.engageSec - dt);

    // Is the glowing petal in the beam? Checked before the move, so the
    // beam can catch the ring as it arrives.
    const target = nextPetalIndex() * STEP_ANGLE;
    state.errorDeg = wrapDeg(state.angleDeg + target);
    const inBeam = Math.abs(state.errorDeg) <= SETTLE.windowDeg;
    const engaged = state.engageSec > 0;

    // The ring's speed: dragged at the player's hand, keyed at a gentle
    // pace, otherwise relaxing — back to its own slow drift, unless the
    // glowing petal is in the beam and the player's hand is on the ring,
    // in which case the moonbeam stills it so the petal can settle.
    if (steer.dragDegPerSec !== undefined) {
      state.velocityDegPerSec = Math.max(
        -TURN.maxTurnDegPerSec,
        Math.min(TURN.maxTurnDegPerSec, steer.dragDegPerSec),
      );
    } else if (steer.keyDir) {
      state.velocityDegPerSec = steer.keyDir * TURN.keyDegPerSec;
    } else {
      const rest = inBeam && engaged ? 0 : TURN.driftDegPerSec;
      const pull = rest - state.velocityDegPerSec;
      state.velocityDegPerSec += pull * Math.min(1, TURN.relaxPerSec * dt);
    }
    state.angleDeg = (state.angleDeg + state.velocityDegPerSec * dt) % FULL_TURN;

    // Is the glowing petal in the beam, with the ring nearly still?
    state.errorDeg = wrapDeg(state.angleDeg + target);
    const still = Math.abs(state.velocityDegPerSec) <= SETTLE.stillDegPerSec;
    if (inBeam && still) {
      state.holdSec += dt;
      if (state.holdSec >= SETTLE.holdSec) {
        const settledIndex = state.settled;
        state.settled += 1;
        state.holdSec = 0;
        state.glowSec = 2.5;
        if (state.settled >= RING.petals) {
          state.locked = true;
          return { event: 'locked', petal: settledIndex };
        }
        return { event: 'settled', petal: settledIndex };
      }
    } else {
      state.holdSec = 0;
    }
    return null;
  }

  /** How far through the session the player is: 0 at the start, 1 locked. */
  function progress() {
    return state.settled / RING.petals;
  }

  /** The light level: 1.00 bright at the start, 0.18 by the last settle. */
  function lightLevel() {
    return 1 - (1 - DIM.lightFloor) * smooth01(progress());
  }

  /** The light the player sees right now, easing toward lightLevel(). */
  function displayLight() {
    return state.displayLight;
  }

  /** The hum's volume: 0.50 at the start, 0.08 by the last settle. */
  function volumeLevel() {
    return DIM.volumeStart - (DIM.volumeStart - DIM.volumeFloor) * smooth01(progress());
  }

  /** World angle (degrees from the top) of petal `index` right now. */
  function petalAngleDeg(index) {
    return wrapDeg(state.angleDeg + index * STEP_ANGLE);
  }

  function reset(randomFn) {
    state.angleDeg = 100 + randomFn() * 80;
    state.velocityDegPerSec = TURN.driftDegPerSec;
    state.settled = 0;
    state.holdSec = 0;
    state.locked = false;
    state.glowSec = 0;
    state.dragging = false;
    state.engageSec = 0;
    state.displayLight = 1;
    state.errorDeg = wrapDeg(state.angleDeg);
  }

  return { state, step, progress, lightLevel, displayLight, volumeLevel, petalAngleDeg, nextPetalIndex, reset };
}

/** The breathing cue's own numbers, kept beside the ring for the shots. */
export const BREATH_TIMING = BREATH;
