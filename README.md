# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/daring-falcon-58/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/daring-falcon-58/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No install, no network, no build step:

```sh
node serve.ts
# then open http://localhost:8080
```

Drag the ring with the mouse, or turn it with the ← → arrow keys. Hold the glowing petal in the moonbeam until it settles. After the seventh petal, breathe with the moon. Press any key to begin again.

## The game, measured

One slow rotating puzzle: a brass ring with seven petal notches drifts over a night pond at **3°/s** (one full turn in two minutes). The player can turn it no faster than **18°/s**, and the ring relaxes back to its drift when let go. A petal settles only when it sits inside the moonbeam (±6°) with the ring nearly still (≤2°/s), held there for **1.2 s** — a petal that sweeps through the beam never settles, and the moonbeam only stills the ring while the player's hand is on it, so the session cannot play itself (verified: 300 s of no input settles 0 petals; a full autopilot session takes **74.2 s** of slow play to lock).

Dimming and quieting, both measured in code (`ring.js`: `lightLevel()`, `volumeLevel()`, `displayLight()`):

| settled | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| light | 1.00 | 0.95 | 0.84 | 0.68 | 0.50 | 0.34 | 0.23 | 0.18 |
| hum volume | 0.50 | 0.44 | 0.37 | 0.31 | 0.25 | 0.19 | 0.13 | 0.08 |

The seen light eases toward each target over a few seconds (largest per-frame change measured: **0.0023**), and the hum's volume ramps over 2 s per step — no sudden jump in light or volume anywhere. The sound is a generated Web Audio pad (two low sines through a slow filter wobble) plus a soft bell per settle; no audio files, nothing fetched.

The closing cue is three slow breaths — in 4 s, hold 4 s, out 6 s, **42 s** total — with the moon swelling from 0.82× to 1.22× as you breathe in, then "Goodnight."

No score, no timer, no fail state, no fast action. The only progress shown is seven small dots under the ring.

## Checks run before submit

- `node test-logic.mjs` — 13 headless checks on the rules (settle, lock, dim/quiet curves, no-input, speed caps, breath timing): all pass.
- `node playtest.mjs` — headless Chromium, real keyboard + mouse: title → play → two petals settled by dragging → light 0.84 → no page errors: 7/7 pass.
- `node take-shots.mjs` — the 4 screenshots in `screenshots/`, each a real render of the app's own code at 1280×720, all under 256 KiB: start (bright dusk), 3 settled, 6 settled (nearly dark), breathing cue.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — builds `dossier.json` locally; gate caps verified (see SUBMIT-READY.md).

## Files

| file | one job |
|---|---|
| `game/index.html` | page shell: canvas + status line |
| `game/src/config.js` | every tuning number, colour and timing |
| `game/src/random.js` | seeded random (stars, fireflies, starting turn) |
| `game/src/ring.js` | the puzzle: turning, settling, dim/quiet curves |
| `game/src/breath.js` | the closing breathing cue (3 × in 4 / hold 4 / out 6) |
| `game/src/sound.js` | the generated night hum and settle chime |
| `game/src/render.js` | the painting: sky, moon, pond, ring, petals, text |
| `game/src/input.js` | pointer drag + arrow keys |
| `game/src/shots.js` | the `?shot=` scenes (autopilot plays the real rules) |
| `game/src/main.js` | boot, the one loop, the four screens |
| `main.ts` | the hand-in program: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | the dossier house's library, unchanged from the kit |

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>
