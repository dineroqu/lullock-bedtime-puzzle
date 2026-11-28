// Lullock's sound is made, not played back: two low sine voices hum under
// the session and a soft chime answers each star that settles. Nothing is
// loaded from disk, so the app stays silent on the network. The sound only
// starts after the player's first gesture, and it quiets as the scene dims.
import { LULLOCK_CONFIG } from './config.js';

// A calm little ladder: each settled star chimes one step higher.
const CHIME_STEPS_HZ = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25];

export function createLullockAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let enabled = true;
  let started = false;

  function ensureStarted() {
    if (started) return;
    started = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.5 : 0;
    master.connect(ctx.destination);
    // The bedtime hum: two soft voices a fifth apart, kept very low.
    padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    padGain.connect(filter);
    filter.connect(master);
    for (const [freq, gain] of [[110.0, 0.5], [164.81, 0.32]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const voice = ctx.createGain();
      voice.gain.value = gain;
      osc.connect(voice);
      voice.connect(padGain);
      osc.start();
    }
  }

  // The player may hush the app entirely; the hum resumes just as soft.
  function setEnabled(on) {
    enabled = on;
    if (master && ctx) {
      master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.4);
    }
  }

  // As stars settle, the light and the sound fall together, smoothly.
  function setProgress(progress) {
    if (!ctx || !master || !padGain) return;
    const floor = LULLOCK_CONFIG.quietGainFloor;
    const level = 1 - progress * (1 - floor);
    master.gain.setTargetAtTime(0.5 * level, ctx.currentTime, 1.2);
    padGain.gain.setTargetAtTime(0.05 * level, ctx.currentTime, 1.2);
  }

  // One soft bell for one settled star; higher steps as the puzzle fills.
  function chime(stepIndex) {
    if (!ctx || !master || !enabled) return;
    const freq = CHIME_STEPS_HZ[stepIndex % CHIME_STEPS_HZ.length];
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const voice = ctx.createGain();
    const now = ctx.currentTime;
    voice.gain.setValueAtTime(0.0, now);
    voice.gain.linearRampToValueAtTime(0.22, now + 0.03);
    voice.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(voice);
    voice.connect(master);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  // A low swell that follows one slow breath, in and out.
  function breatheSwell(inSec, outSec) {
    if (!ctx || !master || !enabled) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 87.31;
    const voice = ctx.createGain();
    const now = ctx.currentTime;
    voice.gain.setValueAtTime(0.0, now);
    voice.gain.linearRampToValueAtTime(0.12, now + inSec);
    voice.gain.linearRampToValueAtTime(0.0, now + inSec + outSec);
    osc.connect(voice);
    voice.connect(master);
    osc.start(now);
    osc.stop(now + inSec + outSec + 0.1);
  }

  return { ensureStarted, setEnabled, setProgress, chime, breatheSwell };
}
