// The closing cue: once every star has settled, the dial rests and one
// soft circle breathes with the player — slow in, slower out — for a few
// breaths, then the session ends on a single quiet word. Nothing here can
// be failed or hurried; it is only a pace to follow.
import { LULLOCK_CONFIG } from './config.js';

export function createBreathing() {
  const { breathInSec, breathOutSec, breathCount } = LULLOCK_CONFIG;
  const cycleSec = breathInSec + breathOutSec;
  let startedAt = null;
  let swelledBreath = -1;

  function start(nowSec) {
    startedAt = nowSec;
    swelledBreath = -1;
  }

  // Back to waiting: the cue has not begun (a fresh night after R).
  function reset() {
    startedAt = null;
    swelledBreath = -1;
  }

  // 0 while waiting; afterwards the breath number (1-based) and whether the
  // player is breathing in, plus how far through that half-breath they are.
  function phase(nowSec) {
    if (startedAt === null) return { active: false, breath: 0, inhale: true, t: 0, finished: false };
    const elapsed = nowSec - startedAt;
    const breath = Math.floor(elapsed / cycleSec) + 1;
    if (breath > breathCount) return { active: true, breath: breathCount, inhale: false, t: 1, finished: true };
    const within = elapsed % cycleSec;
    const inhale = within < breathInSec;
    const t = inhale ? within / breathInSec : (within - breathInSec) / breathOutSec;
    return { active: true, breath, inhale, t, finished: false };
  }

  // The breath whose swell the sound has not played yet, if one is due.
  function dueSwell(nowSec) {
    const p = phase(nowSec);
    if (!p.active || p.finished || p.breath === swelledBreath) return null;
    swelledBreath = p.breath;
    return p.breath;
  }

  function draw(ctx, w, h, nowSec) {
    const p = phase(nowSec);
    if (!p.active) return;
    const cx = w / 2;
    const cy = h / 2 - 10;
    const base = Math.min(w, h) * 0.16;
    // The circle swells as the breath comes in and settles as it goes out,
    // eased so the turn at each end is gentle, never a snap.
    const eased = p.inhale ? easeInOut(p.t) : 1 - easeInOut(p.t);
    const r = base * (0.55 + 0.45 * eased);
    const palette = LULLOCK_CONFIG.palette;
    ctx.strokeStyle = 'rgba(242, 231, 201, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(242, 231, 201, 0.10)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.text;
    ctx.textAlign = 'center';
    ctx.font = '300 26px Georgia, serif';
    if (p.finished) {
      ctx.fillText('goodnight.', cx, cy + 8);
      ctx.fillStyle = palette.softText;
      ctx.font = '15px Georgia, serif';
      ctx.fillText('press R to begin another quiet night', cx, cy + 42);
    } else {
      ctx.fillText(p.inhale ? 'breathe in…' : 'breathe out…', cx, cy + 8);
      ctx.fillStyle = palette.softText;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(`breath ${p.breath} of ${breathCount}`, cx, cy + 42);
    }
  }

  function easeInOut(t) {
    return t * t * (3 - 2 * t);
  }

  return { start, reset, phase, dueSwell, draw };
}
