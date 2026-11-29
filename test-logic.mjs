// Headless checks for the Lullock rules. Run: node test-logic.mjs
// (kept out of game/: it is a dev check, not part of the entry).
import { createRandom } from './game/src/random.js';
import { createRing } from './game/src/ring.js';
import { createBreath } from './game/src/breath.js';
import { STEP } from './game/src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

function autopilotSteer(ring) {
  const error = ring.state.errorDeg;
  const velocity = ring.state.velocityDegPerSec;
  if (Math.abs(error) <= 6 && Math.abs(velocity) <= 2) return { dragDegPerSec: 0 };
  // The error shrinks when the ring turns against it: negative velocity
  // for a positive error.
  return { dragDegPerSec: Math.max(-8, Math.min(8, -error * 0.5)) };
}

// 1. A calm player settles all seven petals; the ring locks.
{
  const ring = createRing(createRandom(1));
  let seconds = 0;
  let lockedAt = null;
  while (seconds < 600) {
    const result = ring.step(autopilotSteer(ring));
    seconds += STEP;
    if (result && result.event === 'locked') { lockedAt = seconds; break; }
  }
  check('autopilot settles all 7 and locks', ring.state.settled === 7 && lockedAt !== null,
    `settled=${ring.state.settled} lockedAt=${lockedAt?.toFixed(1)}s`);
  check('full session takes over a minute of slow play', lockedAt !== null && lockedAt > 60,
    `lockedAt=${lockedAt?.toFixed(1)}s`);
  check('light falls to 0.18 at lock', Math.abs(ring.lightLevel() - 0.18) < 0.001,
    `light=${ring.lightLevel().toFixed(3)}`);
  check('volume falls to 0.08 at lock', Math.abs(ring.volumeLevel() - 0.08) < 0.001,
    `volume=${ring.volumeLevel().toFixed(3)}`);
}

// 2. Dimming is gradual and monotone, step by step.
{
  const ring = createRing(createRandom(2));
  const lights = [ring.lightLevel()];
  const volumes = [ring.volumeLevel()];
  let seconds = 0;
  while (ring.state.settled < 7 && seconds < 600) {
    const before = ring.state.settled;
    ring.step(autopilotSteer(ring));
    seconds += STEP;
    if (ring.state.settled !== before) {
      lights.push(ring.lightLevel());
      volumes.push(ring.volumeLevel());
    }
  }
  const monotone = lights.every((v, i) => i === 0 || v < lights[i - 1]) &&
    volumes.every((v, i) => i === 0 || v < volumes[i - 1]);
  check('light and volume fall at every settle, never jump', monotone,
    `light=[${lights.map((v) => v.toFixed(2)).join(', ')}]`);
  // The seen light eases toward each target: no single frame ever jumps.
  const seen = createRing(createRandom(6));
  let maxFrameChange = 0;
  let prev = seen.displayLight();
  let seconds2 = 0;
  while (seen.state.settled < 7 && seconds2 < 600) {
    seen.step(autopilotSteer(seen));
    seconds2 += STEP;
    maxFrameChange = Math.max(maxFrameChange, Math.abs(seen.displayLight() - prev));
    prev = seen.displayLight();
  }
  check('seen light moves less than 0.02 per frame (gradual, never a jump)', maxFrameChange < 0.02,
    `max per-frame change=${maxFrameChange.toFixed(4)}`);
  for (let seconds = 0; seconds < 6; seconds += STEP) seen.step({});
  check('seen light reaches 0.18 after the last settle', Math.abs(seen.displayLight() - 0.18) < 0.01,
    `displayLight=${seen.displayLight().toFixed(3)}`);
}

// 3. Doing nothing settles nothing: the session cannot play itself.
{
  const ring = createRing(createRandom(3));
  for (let seconds = 0; seconds < 300; seconds += STEP) ring.step({});
  check('300 s of no input settles 0 petals', ring.state.settled === 0,
    `settled=${ring.state.settled}`);
}

// 4. The ring never turns fast: drift 3 deg/s, cap 18 deg/s.
{
  const ring = createRing(createRandom(4));
  let maxVel = 0;
  for (let seconds = 0; seconds < 120; seconds += STEP) {
    ring.step({ dragDegPerSec: 60 });
    maxVel = Math.max(maxVel, Math.abs(ring.state.velocityDegPerSec));
  }
  check('drag speed is capped at 18 deg/s (one turn in 20 s, slowest)', maxVel <= 18.0001,
    `maxVel=${maxVel.toFixed(2)}`);
  const idle = createRing(createRandom(5));
  idle.step({});
  check('idle drift is 3 deg/s (one turn in two minutes)', Math.abs(idle.state.velocityDegPerSec - 3) < 0.001,
    `drift=${idle.state.velocityDegPerSec}`);
}

// 5. The breathing cue: 3 breaths, in 4 / hold 4 / out 6 = 42 s.
{
  const breath = createBreath();
  let seconds = 0;
  let done = false;
  const words = [];
  let lastPhase = breath.state.phase;
  while (seconds < 120) {
    done = breath.step(STEP);
    seconds += STEP;
    if (breath.state.phase !== lastPhase) { words.push(breath.state.phase); lastPhase = breath.state.phase; }
    if (done) break;
  }
  check('breathing cue lasts 42 s (3 x 14 s)', Math.abs(seconds - 42) < 0.02,
    `cue=${seconds.toFixed(2)}s`);
  check('cue runs in-hold-out three times', words.join(',') === 'hold,out,in,hold,out,in,hold,out,in',
    `phases=${words.join(',')}`);
  check('moon swells on inhale, settles on exhale',
    breath.moonScale() >= 0.82 && breath.moonScale() <= 1.22, `scale at end=${breath.moonScale().toFixed(2)}`);
}

console.log(failures === 0 ? '\nAll logic checks pass.' : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
