// The puzzle itself: one ring that turns slowly, carrying six stars, and a
// faint constellation waiting in the sky. A star settles when the ring brings
// it close to its slot; once settled it stays in the sky, glowing, while the
// ring keeps turning with the stars that are left. No score, no timer, no
// fail state: the puzzle simply fills in, and then it is done.
import { LULLOCK_CONFIG } from './config.js';
import { mulberry32, wrapDegrees } from './random.js';

export function createPuzzle(seed) {
  const rand = mulberry32(seed);
  const count = LULLOCK_CONFIG.starCount;
  // Slots are spread around the dial with a little seeded unevenness, so the
  // constellation reads as a shape rather than a clock face.
  const slots = [];
  for (let i = 0; i < count; i++) {
    const base = (i / count) * 360;
    const jitter = (rand() - 0.5) * 26;
    slots.push((base + jitter + 360) % 360);
  }
  // The stars ride the ring at their own seeded offsets.
  const stars = slots.map((slot, i) => ({
    slotAngle: slot,
    ringOffset: (i * 137.5 + rand() * 40) % 360,
    settled: false,
  }));
  // The night never opens with a star already home: re-roll the opening
  // angle (still from the seeded stream, so a seed replays the same sky)
  // until no star sits within lock tolerance of its slot, so the first
  // settle always takes a turn of the ring. Capped so a pathological
  // seed can never spin here; the cap is far past the odds of needing it.
  let angle = rand() * 360;
  const withinLock = (a) =>
    stars.some(
      (star) =>
        Math.abs(wrapDegrees((a + star.ringOffset) % 360 - star.slotAngle)) <=
        LULLOCK_CONFIG.lockToleranceDeg,
    );
  for (let tries = 0; tries < 64 && withinLock(angle); tries++) {
    angle = rand() * 360;
  }
  const state = {
    angle,
    drift: LULLOCK_CONFIG.driftDegPerSec,
    stars,
    settledCount: 0,
    done: false,
  };
  return state;
}

// Turn the ring by a small step and let any star that has drifted onto its
// slot settle. Returns the indexes of stars that settled on this step.
export function turnPuzzle(state, deltaDeg) {
  if (state.done) return [];
  state.angle = (state.angle + deltaDeg) % 360;
  const settledNow = [];
  for (let i = 0; i < state.stars.length; i++) {
    const star = state.stars[i];
    if (star.settled) continue;
    const starAngle = (state.angle + star.ringOffset) % 360;
    if (Math.abs(wrapDegrees(starAngle - star.slotAngle)) <= LULLOCK_CONFIG.lockToleranceDeg) {
      star.settled = true;
      state.settledCount += 1;
      settledNow.push(i);
    }
  }
  if (state.settledCount === state.stars.length) state.done = true;
  return settledNow;
}

// How far along the wind-down is: 0 at the first turn, 1 when every star
// has settled and the breathing cue begins.
export function puzzleProgress(state) {
  return state.settledCount / state.stars.length;
}

// For the screenshots: jump straight to a mid-session or closing state.
export function presetPuzzle(state, preset) {
  if (preset === 'mid') {
    const half = Math.floor(state.stars.length / 2);
    for (let i = 0; i < half; i++) {
      state.stars[i].settled = true;
    }
    state.settledCount = half;
    state.angle = 140;
  } else if (preset === 'end') {
    for (const star of state.stars) star.settled = true;
    state.settledCount = state.stars.length;
    state.done = true;
    state.angle = 200;
  }
  return state;
}
