// Pointer and keyboard input: drag the ring, or turn it with the arrow
// keys. Dragging measures the pointer's angle around the ring's centre,
// so the ring follows the hand; releasing lets the ring relax back to
// its own slow drift. Any key or click also wakes the title screen and
// the goodnight screen.
import { RING, TURN } from './config.js';

export function createInput(canvas, hooks) {
  let dragging = false;
  let lastPointerAngle = 0;
  let lastMoveAt = 0;
  let dragDegPerSec = 0;
  let keyDir = 0;
  const keysHeld = new Set();

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280 - RING.centreX;
    const y = ((event.clientY - rect.top) / rect.height) * 720 - RING.centreY;
    // Degrees clockwise from the top, matching the ring's own angles.
    return (Math.atan2(x, -y) * 180) / Math.PI;
  }

  function wrapDelta(delta) {
    let wrapped = delta % 360;
    if (wrapped >= 180) wrapped -= 360;
    if (wrapped < -180) wrapped += 360;
    return wrapped;
  }

  function onPointerDown(event) {
    hooks.onFirstGesture();
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    lastMoveAt = performance.now();
    dragDegPerSec = 0;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const now = performance.now();
    const angle = pointerAngle(event);
    const delta = wrapDelta(angle - lastPointerAngle);
    const dtSec = Math.max(0.001, (now - lastMoveAt) / 1000);
    dragDegPerSec = delta / dtSec;
    lastPointerAngle = angle;
    lastMoveAt = now;
  }

  function onPointerUp() {
    dragging = false;
    dragDegPerSec = 0;
  }

  function recomputeKeyDir() {
    const left = keysHeld.has('ArrowLeft') || keysHeld.has('KeyA');
    const right = keysHeld.has('ArrowRight') || keysHeld.has('KeyD');
    keyDir = (right ? 1 : 0) - (left ? 1 : 0);
  }

  function onKeyDown(event) {
    hooks.onFirstGesture();
    if (event.repeat) return;
    keysHeld.add(event.code);
    recomputeKeyDir();
    hooks.onConfirm(event.code);
  }

  function onKeyUp(event) {
    keysHeld.delete(event.code);
    recomputeKeyDir();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  /**
   * What the ring should do this frame: the drag speed while the hand
   * is down, the key direction while a key is held, or nothing — the
   * ring then drifts on its own. A hand held still is a speed of zero:
   * if the pointer has not moved for a moment, the drag speed is zero,
   * so the player can hold the ring still in the beam. The key speed
   * is capped by the ring itself, so the keys can never rush it.
   */
  function steer() {
    if (dragging) {
      if (performance.now() - lastMoveAt > 60) dragDegPerSec = 0;
      return { dragDegPerSec };
    }
    if (keyDir !== 0) return { keyDir };
    return {};
  }

  function isDragging() {
    return dragging;
  }

  return { steer, isDragging };
}

// Re-exported for the shots module, which steers the ring itself.
export const KEY_TURN_DEG_PER_SEC = TURN.keyDegPerSec;
