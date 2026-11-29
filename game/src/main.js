// Boot and the one loop: input is read every frame, the ring and the
// breathing cue advance in fixed 1/60 s steps (several in a slow frame,
// none in a fast one), and the renderer paints what is there. The session
// moves through four screens: title, play, breathing cue, goodnight.
//
// ?seed=N fixes the garden (stars, fireflies, the ring's starting turn).
// ?shot=start|settle|late|breath (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP, TIMING } from './config.js';
import { createRandom } from './random.js';
import { createRing } from './ring.js';
import { createBreath } from './breath.js';
import { createSound } from './sound.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const ring = createRing(random);
const breath = createBreath();
const sound = createSound();
const renderer = createRenderer(canvas, random);

function createSession() {
  return { ring, breath };
}

function runShot(name) {
  const scene = stageShot(name, createSession());
  const view = {
    ring,
    breath,
    screen: scene.screen,
    light: ring.displayLight(),
    timeSec: 0,
  };
  let painted = 0;
  function paint() {
    // A breath still moves on its own clock; the shot holds one moment.
    view.timeSec += 1 / 60;
    renderer.draw(view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let elapsedSec = 0;
  let titleSec = 0;

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each settle.
  function announce(message) {
    status.textContent = message;
  }

  function beginPlay() {
    screen = SCREEN_PLAY;
    titleSec = 0;
    announce('Playing. Turn the ring, hold the glowing petal in the moonlight.');
  }

  function beginBreath() {
    screen = SCREEN_BREATH;
    breath.reset();
    announce('The ring is asleep. Breathe in.');
  }

  function beginGoodnight() {
    screen = SCREEN_GOODNIGHT;
    announce('Goodnight. Press any key to begin again.');
  }

  function beginAgain() {
    ring.reset(random);
    breath.reset();
    screen = SCREEN_TITLE;
    titleSec = 0;
    announce('Lullock. A bedtime puzzle that dims you to sleep.');
  }

  const input = createInput(canvas, {
    onFirstGesture() {
      sound.ensure();
    },
    onConfirm() {
      if (screen === SCREEN_TITLE) beginPlay();
      else if (screen === SCREEN_GOODNIGHT) beginAgain();
    },
  });

  function frame(now) {
    const frameSec = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += frameSec;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      elapsedSec += STEP;
      if (screen === SCREEN_TITLE) {
        titleSec += STEP;
        ring.step({});
        if (titleSec >= TIMING.titleDriftSec) {
          // The title never rushes the player; it simply waits.
        }
      } else if (screen === SCREEN_PLAY) {
        const result = ring.step(input.steer());
        if (result) {
          sound.chime();
          sound.setVolume(ring.volumeLevel());
          if (result.event === 'locked') {
            beginBreath();
          } else {
            announce(`A petal settles. ${ring.state.settled} of seven.`);
          }
        }
      } else if (screen === SCREEN_BREATH) {
        sound.setBreathSwell(breath.moonScale() - 0.82);
        if (breath.step(STEP)) beginGoodnight();
      }
    }

    renderer.draw({
      ring,
      breath,
      screen,
      light: ring.displayLight(),
      timeSec: elapsedSec,
    });
    requestAnimationFrame(frame);
  }

  announce('Lullock. A bedtime puzzle that dims you to sleep.');
  requestAnimationFrame(frame);

  // A handle for the playtest, so a headless browser can watch the session.
  window.__lullock = {
    get screen() { return screen; },
    ring,
    breath,
    light: () => ring.displayLight(),
    settled: () => ring.state.settled,
  };
}

if (shot) runShot(shot);
else runGame();
