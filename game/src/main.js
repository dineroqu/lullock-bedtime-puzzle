// Lullock's wiring: read the shot and seed from the address bar, build the
// puzzle, and run one calm frame loop. The ring drifts on its own; the
// player's drags and arrow keys turn it; each settled star dims the scene
// and quiets the sound a little; when the last star settles, the breathing
// cue takes over and the session ends on "goodnight."
import { LULLOCK_CONFIG } from './config.js';
import { createLullockAudio } from './audio.js';
import { createBreathing } from './breathing.js';
import { createInput } from './input.js';
import { createPuzzle, presetPuzzle, puzzleProgress, turnPuzzle } from './puzzle.js';
import { createRenderer } from './render.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createLullockAudio();
const breathing = createBreathing();

let puzzle = createPuzzle(seed);
let soundOn = true;
let lastTime = performance.now() / 1000;
let announced = '';

if (shot === 'mid' || shot === 'end') presetPuzzle(puzzle, shot);
if (shot === 'end') {
  // The closing screenshot shows a breath already under way.
  breathing.start(-6);
  audio.setProgress(1);
}

function announce(text) {
  if (text === announced) return;
  announced = text;
  statusLine.textContent = text;
}

function settleStars(indexes) {
  if (indexes.length === 0) return;
  for (const i of indexes) {
    audio.chime(puzzle.settledCount - 1);
  }
  audio.setProgress(puzzleProgress(puzzle));
  if (puzzle.done) {
    breathing.start(performance.now() / 1000);
    announce('All six stars have settled. Breathe in, breathe out.');
  } else {
    announce(`${puzzle.settledCount} of six stars settled.`);
  }
}

const input = createInput(canvas, {
  onFirstGesture() {
    audio.ensureStarted();
  },
  onTurn(deltaDeg) {
    settleStars(turnPuzzle(puzzle, deltaDeg));
  },
  onToggleSound() {
    soundOn = !soundOn;
    audio.setEnabled(soundOn);
    announce(soundOn ? 'Sound on.' : 'Sound off.');
  },
  onRestart() {
    puzzle = createPuzzle((seed + Date.now()) % 2147483647);
    breathing.reset();
    audio.setProgress(0);
    announce('A new quiet night begins. Drag slowly to turn the dial.');
  },
});

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(now - lastTime, 0.1);
  lastTime = now;

  // The ring's own slow drift, plus whatever the arrow keys are asking for.
  if (!puzzle.done) {
    const drift = puzzle.drift + input.keyTurnPerSecond();
    settleStars(turnPuzzle(puzzle, drift * dt));
  }
  const swell = breathing.dueSwell(now);
  if (swell !== null) audio.breatheSwell(LULLOCK_CONFIG.breathInSec, LULLOCK_CONFIG.breathOutSec);

  renderer.drawScene(puzzle, puzzleProgress(puzzle), now, soundOn);
  breathing.draw(canvas.getContext('2d'), canvas.clientWidth, canvas.clientHeight, now);
  requestAnimationFrame(frame);
}

function resize() {
  renderer.resize();
}

window.addEventListener('resize', resize);
resize();
announce('Lullock. Drag slowly to turn the dial and settle the stars.');
requestAnimationFrame(frame);
