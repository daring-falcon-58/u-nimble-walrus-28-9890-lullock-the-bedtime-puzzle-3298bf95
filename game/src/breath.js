// The closing breathing cue: three slow breaths, then goodnight.
//
// In 4 s, hold 4 s, out 6 s, three times — 42 seconds of nothing but the
// moon swelling and shrinking. The cue is a state machine, not a timer
// display: there is no countdown anywhere on screen, only the words
// "Breathe in", "Hold", "Breathe out" and the moon's slow swell.
import { BREATH } from './config.js';

export const BREATH_PHASES = ['in', 'hold', 'out'];

export function createBreath() {
  const state = {
    breath: 0,
    phase: 'in',
    phaseSec: 0,
    done: false,
  };

  function phaseLengthSec(phase) {
    if (phase === 'in') return BREATH.inSec;
    if (phase === 'hold') return BREATH.holdSec;
    return BREATH.outSec;
  }

  /** Step the cue one fixed step; returns true the moment it finishes. */
  function step(dt) {
    if (state.done) return true;
    state.phaseSec += dt;
    if (state.phaseSec >= phaseLengthSec(state.phase)) {
      // Carry the overshoot into the next phase: the cue keeps true time.
      state.phaseSec -= phaseLengthSec(state.phase);
      if (state.phase === 'in') state.phase = 'hold';
      else if (state.phase === 'hold') state.phase = 'out';
      else {
        state.phase = 'in';
        state.breath += 1;
        if (state.breath >= BREATH.breaths) {
          state.done = true;
          return true;
        }
      }
    }
    return false;
  }

  /** 0..1 through the current phase, eased, for the moon's swell. */
  function phaseProgress() {
    return Math.min(1, state.phaseSec / phaseLengthSec(state.phase));
  }

  /** The moon's size factor: swells as the breath comes in, settles out. */
  function moonScale() {
    const t = phaseProgress();
    if (state.phase === 'in') return 0.82 + 0.4 * t * t * (3 - 2 * t);
    if (state.phase === 'hold') return 1.22;
    return 1.22 - 0.4 * t * t * (3 - 2 * t);
  }

  /** The words on screen for this phase. */
  function words() {
    if (state.phase === 'in') return 'Breathe in';
    if (state.phase === 'hold') return 'Hold';
    return 'Breathe out';
  }

  /** "Breath one of three", for the quiet line under the moon. */
  function countWords() {
    const names = ['one', 'two', 'three'];
    return `Breath ${names[Math.min(state.breath, BREATH.breaths - 1)]} of three`;
  }

  function reset() {
    state.breath = 0;
    state.phase = 'in';
    state.phaseSec = 0;
    state.done = false;
  }

  return { state, step, phaseProgress, moonScale, words, countWords, reset };
}
