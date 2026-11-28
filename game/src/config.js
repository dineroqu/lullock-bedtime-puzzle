// Lullock tuning: one place holds every number that shapes the session's
// pace, palette and sound, so the feel can be retuned without touching logic.
export const LULLOCK_CONFIG = {
  // The puzzle: one ring, six stars, one slow turn.
  // The screenshot seed replays the same opening sky, so the cover image is
  // reproducible from the same address.
  starCount: 6,
  // A star settles when it drifts within this many degrees of its slot.
  lockToleranceDeg: 7,
  // The ring's own drift, degrees per second: slow enough to feel unhurried.
  driftDegPerSec: 1.4,
  // Dragging turns the ring, but never fast: the drag is damped to this cap.
  maxDragDegPerSec: 42,
  // Arrow keys turn the ring at this gentle rate.
  keyTurnDegPerSec: 16,
  // The scene's darkness grows with settled stars, up to this overlay alpha.
  dimMaxAlpha: 0.55,
  // The sound quiets with the light: master gain falls to this floor.
  quietGainFloor: 0.25,
  // The closing breath: seconds in, seconds out, how many breaths.
  breathInSec: 4,
  breathOutSec: 6,
  breathCount: 3,
  // Palette: a low-contrast night that stays readable as it darkens.
  palette: {
    skyTop: '#1b2340',
    skyMid: '#232c52',
    skyBottom: '#2e3a63',
    moon: '#f2e7c9',
    moonHalo: 'rgba(242, 231, 201, 0.16)',
    ring: 'rgba(214, 222, 245, 0.55)',
    ghostLine: 'rgba(190, 200, 235, 0.28)',
    star: '#f7f3e3',
    lockedStar: '#ffe9a8',
    text: '#e8e4d5',
    softText: 'rgba(232, 228, 213, 0.72)',
  },
};
