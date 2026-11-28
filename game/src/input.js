// How the player turns the dial: drag the ring with mouse or touch, or hold
// the arrow keys. Dragging never hurries the ring: the turn is damped, so
// even a fast flick stays gentle. M hushes the sound; R starts a new night.
import { LULLOCK_CONFIG } from './config.js';

export function createInput(canvas, handlers) {
  let dragging = false;
  let lastAngle = 0;
  let keyDirection = 0;
  const keys = new Set();

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI;
  }

  function onPointerDown(event) {
    dragging = true;
    lastAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
    handlers.onFirstGesture();
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const angle = pointerAngle(event);
    let delta = angle - lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    // Damp the drag so the ring can never be whipped around.
    const cap = LULLOCK_CONFIG.maxDragDegPerSec / 60;
    delta = Math.max(-cap, Math.min(cap, delta));
    lastAngle = angle;
    handlers.onTurn(delta);
  }

  function onPointerUp() {
    dragging = false;
  }

  function onWheel(event) {
    // A slow scroll nudges the dial a degree at a time: another calm way in.
    event.preventDefault();
    handlers.onFirstGesture();
    const step = event.deltaY > 0 ? 1.2 : -1.2;
    handlers.onTurn(step);
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      keys.add(event.key);
      keyDirection = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      handlers.onFirstGesture();
    } else if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleSound();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.key);
    keyDirection = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
  }

  // The frame loop asks how the keys are turning the ring right now.
  function keyTurnPerSecond() {
    return keyDirection * LULLOCK_CONFIG.keyTurnDegPerSec;
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return { keyTurnPerSecond };
}
