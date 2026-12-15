// Panel rendering: the scene, found-difference rings on both panels, hint
// pulse, wrong-click cross, the wandering shuffle flash and the keyboard
// crosshair. All feedback is visual (the game is sound-free by design).
import { drawScene } from './scene-art.js';

export function mutationMap(round) {
  const map = new Map();
  for (const d of round.active) if (!d.found) map.set(d.propId, d.mutation);
  return map;
}

function ring(c, x, y, r, color, width, dash) {
  c.beginPath(); c.arc(x, y, r, 0, 7);
  c.strokeStyle = color; c.lineWidth = width;
  if (dash) c.setLineDash(dash);
  c.stroke(); c.setLineDash([]);
}

export function drawPanel(canvas, theme, scene, round, opts = {}) {
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const mutations = opts.twin ? mutationMap(round) : null;
  drawScene(c, w, h, theme, scene, mutations, round.subtle);
  const now = opts.now ?? 0;

  // Found markers ring the same spot on BOTH panels, with a pop-in scale.
  for (const d of round.active) {
    if (!d.found) continue;
    const p = scene.props[d.propId];
    const x = p.x * w, y = p.y * h;
    const age = opts.foundAt && opts.foundAt[d.id] ? Math.min(1, (now - opts.foundAt[d.id]) / 320) : 1;
    const r = (16 + p.s * 13) * (0.6 + 0.4 * age) * (1 + 0.25 * Math.sin(age * Math.PI));
    ring(c, x, y, r, 'rgba(20,16,40,0.55)', 7);
    ring(c, x, y, r, '#2ee66b', 4);
    c.beginPath(); c.moveTo(x - r * 0.42, y); c.lineTo(x - r * 0.12, y + r * 0.34); c.lineTo(x + r * 0.48, y - r * 0.36);
    c.strokeStyle = '#eaffea'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }

  // Hint: a pulsing dashed ring (never a permanent giveaway marker).
  if (opts.hint && round.hintTarget !== null) {
    const d = round.active.find(a => a.id === round.hintTarget && !a.found);
    if (d) {
      const p = scene.props[d.propId];
      const pulse = 30 + Math.sin(now / 160) * 7;
      ring(c, p.x * w, p.y * h, pulse, 'rgba(255,210,63,0.95)', 4, [9, 7]);
      ring(c, p.x * w, p.y * h, pulse * 0.55, 'rgba(255,210,63,0.6)', 3);
    }
  }

  // Wrong click: red cross where the player guessed.
  if (opts.wrong && now - opts.wrong.at < 750 && opts.wrong.twin === !!opts.twin) {
    const x = opts.wrong.x * w, y = opts.wrong.y * h, r = 15;
    c.strokeStyle = '#ff4757'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke();
    ring(c, x, y, r + 9, 'rgba(255,71,87,0.7)', 3);
  }

  // The wander flash: shuffle arrows sweep the TWIN panel (the new hiding
  // spot itself is never revealed — only that the puzzle rearranged).
  if (opts.twin && opts.wanderAt && now - opts.wanderAt < 1100) {
    const t = (now - opts.wanderAt) / 1100;
    c.save();
    c.globalAlpha = Math.sin(t * Math.PI) * 0.9;
    c.fillStyle = 'rgba(88,40,160,0.28)'; c.fillRect(0, 0, w, h);
    c.font = `bold ${Math.round(h * 0.085)}px system-ui, sans-serif`;
    c.textAlign = 'center';
    c.fillStyle = '#ffffff';
    c.shadowColor = 'rgba(40,0,80,0.8)'; c.shadowBlur = 12;
    c.fillText('⇄ a difference wandered! ⇄', w / 2, h * 0.5);
    c.restore();
  }

  // Keyboard crosshair.
  if (opts.crosshair && opts.crosshair.twin === !!opts.twin) {
    const x = opts.crosshair.x * w, y = opts.crosshair.y * h;
    ring(c, x, y, 17, '#ffffff', 3);
    ring(c, x, y, 17, 'rgba(20,16,40,0.6)', 1);
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 26, y); c.lineTo(x - 9, y); c.moveTo(x + 9, y); c.lineTo(x + 26, y);
    c.moveTo(x, y - 26); c.lineTo(x, y - 9); c.moveTo(x, y + 9); c.lineTo(x, y + 26);
    c.stroke();
  }
}
