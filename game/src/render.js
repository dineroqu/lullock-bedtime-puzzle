// What the player sees: a quiet night sky, a moon dial turning slowly, and
// a faint constellation waiting to be filled in. The scene is drawn on one
// canvas; as stars settle, a soft darkness slides over everything, so the
// opening is the brightest the session ever is and the end the dimmest.
import { LULLOCK_CONFIG } from './config.js';
import { mulberry32 } from './random.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const palette = LULLOCK_CONFIG.palette;
  const skyStars = [];
  const skyRand = mulberry32(20261129);
  for (let i = 0; i < 90; i++) {
    skyStars.push({
      x: skyRand(),
      y: skyRand() * 0.85,
      r: 0.6 + skyRand() * 1.3,
      twinkle: skyRand() * Math.PI * 2,
    });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawScene(puzzle, progress, timeSec, soundOn) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cx = w / 2;
    const cy = h / 2 - 10;
    const radius = Math.min(w, h) * 0.36;

    // Night sky, darker at the top.
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, palette.skyTop);
    sky.addColorStop(0.55, palette.skyMid);
    sky.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Background stars, twinkling almost too slowly to notice.
    for (const star of skyStars) {
      const alpha = 0.35 + 0.3 * Math.sin(timeSec * 0.25 + star.twinkle);
      ctx.globalAlpha = Math.max(0.08, alpha);
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon dial: a soft halo, then the ring the stars ride on.
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 1.7);
    halo.addColorStop(0, palette.moonHalo);
    halo.addColorStop(1, 'rgba(242, 231, 201, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // The constellation's ghost: faint lines joining the slots, so the shape
    // the stars are settling into is always visible, never guessed at.
    ctx.strokeStyle = palette.ghostLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    puzzle.stars.forEach((star, i) => {
      const a = ((star.slotAngle - 90) * Math.PI) / 180;
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();

    // Settled stars glow where they belong; the rest ride the turning ring.
    for (const star of puzzle.stars) {
      const a = ((star.slotAngle - 90) * Math.PI) / 180;
      const sx = cx + Math.cos(a) * radius;
      const sy = cy + Math.sin(a) * radius;
      if (star.settled) {
        drawSettledStar(sx, sy, timeSec);
      } else {
        ctx.strokeStyle = 'rgba(190, 200, 235, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const star of puzzle.stars) {
      if (star.settled) continue;
      const a = (((puzzle.angle + star.ringOffset) % 360) - 90) * (Math.PI / 180);
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius;
      drawStar(x, y, 6.5, palette.star, 0.95);
    }

    // Title and the one quiet instruction, then the puzzle's own progress:
    // small moons that fill in as stars settle.
    ctx.fillStyle = palette.text;
    ctx.textAlign = 'center';
    ctx.font = '300 30px Georgia, serif';
    ctx.fillText('Lullock', cx, 52);
    ctx.fillStyle = palette.softText;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(puzzle.done ? 'the stars have settled' : 'drag slowly to turn the dial — or use the arrow keys', cx, 82);
    const dotGap = 26;
    const dotsW = (puzzle.stars.length - 1) * dotGap;
    puzzle.stars.forEach((star, i) => {
      const x = cx - dotsW / 2 + i * dotGap;
      const y = h - 46;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      if (star.settled) {
        ctx.fillStyle = palette.lockedStar;
        ctx.fill();
      } else {
        ctx.strokeStyle = palette.softText;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });
    ctx.fillStyle = palette.softText;
    ctx.font = '13px Georgia, serif';
    ctx.fillText(soundOn ? 'sound on · M to hush' : 'sound off · M for sound', cx, h - 18);

    // The wind-down itself: darkness that deepens with every settled star.
    if (progress > 0) {
      ctx.fillStyle = `rgba(8, 10, 24, ${(progress * LULLOCK_CONFIG.dimMaxAlpha).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // A settled star breathes almost imperceptibly, so the finished
  // constellation feels alive rather than frozen.
  function drawSettledStar(x, y, timeSec) {
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 0.8);
    drawStar(x, y, 9, palette.lockedStar, 0.85 * pulse);
  }

  function drawStar(x, y, r, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.42;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return { resize, drawScene };
}
