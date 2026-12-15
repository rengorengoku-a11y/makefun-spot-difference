// Pure game logic: modes, difficulties, campaign, rounds, hit testing, scoring
// and the headline WANDERING rule. No DOM here, so Node tests import it directly.
//
// THE WANDERING RULE: every wrong click relocates one still-unfound difference
// to a different object in the twin scene. Guessing rearranges the puzzle.
import { makeRng, hashSeed } from './rng.js';
import { sceneByIndex, catalogueTotals, MUTATION_LABEL } from './catalog.js';

export const DIFFICULTIES = {
  easy:   { id: 'easy',   name: 'Easy',   count: 5,  radius: 0.085, subtle: 0,    label: '5 differences, generous targets' },
  normal: { id: 'normal', name: 'Normal', count: 8,  radius: 0.070, subtle: 0.25, label: '8 differences' },
  hard:   { id: 'hard',   name: 'Hard',   count: 10, radius: 0.058, subtle: 0.5,  label: '10 differences, subtler changes' },
  expert: { id: 'expert', name: 'Expert', count: 12, radius: 0.047, subtle: 0.75, label: '12 differences, tiny targets' },
};

// Six modes, each with genuinely different rules (timer, lives, wandering,
// hints, scene flow). `wander:false` is Zen's gentle promise.
export const MODES = [
  { id: 'campaign', name: 'Campaign', icon: '★', blurb: '30 stages across all 12 themes. Earn stars, unlock the road.',
    time: 240, lives: 3, hints: 3, wander: true, difficulty: 'normal' },
  { id: 'daily', name: 'Daily Seed', icon: '☀', blurb: 'One seeded scene per day. Same puzzle for everyone, today only.',
    time: 300, lives: 3, hints: 2, wander: true, difficulty: 'hard' },
  { id: 'endless', name: 'Endless Hunt', icon: '∞', blurb: 'Scene after scene, one more difference each clear. How far?',
    time: 180, lives: 3, hints: 3, wander: true, difficulty: 'normal', endless: true },
  { id: 'blitz', name: 'Blitz 90', icon: '⚡', blurb: '90 seconds, score attack. Fast finds build a combo multiplier.',
    time: 90, lives: 99, hints: 1, wander: true, difficulty: 'normal', blitz: true },
  { id: 'zen', name: 'Zen Garden', icon: '❀', blurb: 'No timer, no lives, and nothing wanders. Just looking, slowly.',
    time: 0, lives: 99, hints: 99, wander: false, difficulty: 'easy' },
  { id: 'expert', name: 'Expert Hunt', icon: '◆', blurb: '12 subtle differences, small targets, every miss moves one.',
    time: 300, lives: 2, hints: 1, wander: true, difficulty: 'expert' },
];
export const modeById = id => MODES.find(m => m.id === id) || MODES[0];

// 30 campaign stages: a road through the catalogue, difficulty ramping.
export const CAMPAIGN = Array.from({ length: 30 }, (_, i) => ({
  stage: i + 1,
  sceneIndex: (i * 4 + Math.floor(i / 3)) % 120,
  difficulty: i < 8 ? 'easy' : i < 18 ? 'normal' : i < 26 ? 'hard' : 'expert',
  count: Math.min(12, 5 + Math.floor(i / 4)),
}));

export function dailySceneIndex(date = new Date()) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return hashSeed('daily:' + key) % 120;
}

// Create a round: pick `count` of the scene's 15 pooled differences (seeded).
export function createRound({ sceneIndex = 0, modeId = 'campaign', difficulty = null, seed = 1, count = null } = {}) {
  const mode = modeById(modeId);
  const diff = DIFFICULTIES[difficulty || mode.difficulty];
  const scene = sceneByIndex(sceneIndex);
  const rng = makeRng(hashSeed(`round:${seed}:${sceneIndex}:${modeId}`));
  const n = Math.min(count ?? diff.count, scene.differences.length);
  const chosen = rng.shuffle(scene.differences).slice(0, n)
    .map(d => ({ ...d, found: false, wandered: 0 }));
  return {
    sceneIndex, modeId, difficulty: diff.id, seed,
    active: chosen, total: n, foundCount: 0,
    score: 0, combo: 0, bestCombo: 0, mistakes: 0, wanderCount: 0,
    lives: mode.lives, hintsLeft: mode.hints, hintsUsed: 0,
    timeLeft: mode.time, elapsed: 0, status: 'playing', // playing|won|lost|paused
    radius: diff.radius, subtle: diff.subtle, wander: mode.wander,
    rngState: rng.state, lastEvent: null, hintTarget: null,
  };
}

export const remaining = round => round.total - round.foundCount;
export function propOf(scene, diff) { return scene.props[diff.propId]; }

// Nearest unfound difference within the hit radius of a panel-space point
// (x,y in 0..1 across one panel), or null. Aspect-corrected by the caller.
export function hitTest(round, scene, x, y) {
  let best = null, bestD = Infinity;
  for (const d of round.active) {
    if (d.found) continue;
    const p = propOf(scene, d);
    const dist = Math.hypot(p.x - x, (p.y - y) * 0.78);
    if (dist <= round.radius * (0.7 + p.s * 0.45) && dist < bestD) { best = d; bestD = dist; }
  }
  return best;
}

// THE WANDERING RULE in code: move one unfound difference onto a prop that
// carries no active difference. Found differences never move. Returns the
// moved difference, or null when nothing can wander (Zen, or all found).
export function wanderOne(round, scene) {
  if (!round.wander) return null;
  const unfound = round.active.filter(d => !d.found);
  if (!unfound.length) return null;
  const rng = makeRng(1); rng.state = round.rngState;
  const moving = unfound[Math.floor(rng.next() * unfound.length)];
  const occupied = new Set(round.active.map(d => d.propId));
  const free = scene.props.filter(p => !occupied.has(p.id));
  if (!free.length) return null;
  const from = moving.propId;
  moving.propId = free[Math.floor(rng.next() * free.length)].id;
  moving.wandered++;
  round.wanderCount++;
  round.rngState = rng.state;
  return { diff: moving, from, to: moving.propId };
}

// One click on either panel. Returns an event describing what happened.
export function click(round, scene, x, y) {
  if (round.status !== 'playing') return { type: 'ignored' };
  const hit = hitTest(round, scene, x, y);
  if (hit) {
    hit.found = true;
    round.foundCount++;
    round.combo++;
    round.bestCombo = Math.max(round.bestCombo, round.combo);
    const gained = 100 + (round.combo - 1) * 25 + Math.round(round.subtle * 80);
    round.score += gained;
    if (round.hintTarget === hit.id) round.hintTarget = null;
    const won = round.foundCount >= round.total;
    if (won) { round.status = 'won'; round.score += Math.max(0, Math.floor(round.timeLeft)) * 2 + round.lives * 50; }
    round.lastEvent = { type: won ? 'won' : 'found', diff: hit, gained, x, y };
    return round.lastEvent;
  }
  // Wrong click: mistake, combo reset, a life (where lives apply) — and the
  // puzzle rearranges: one unfound difference wanders to a new hiding spot.
  round.mistakes++;
  round.combo = 0;
  if (round.lives < 90) round.lives--;
  round.score = Math.max(0, round.score - 40);
  const wandered = wanderOne(round, scene);
  if (round.lives <= 0) round.status = 'lost';
  round.lastEvent = { type: round.status === 'lost' ? 'lost' : 'wrong', wandered, x, y };
  return round.lastEvent;
}

// Spend a hint: reveal the quadrant + exact prop of one unfound difference
// (the UI pulses a ring there). Limited per mode; Zen hints are free.
export function useHint(round, scene) {
  if (round.status !== 'playing' || round.hintsLeft <= 0) return null;
  const unfound = round.active.filter(d => !d.found);
  if (!unfound.length) return null;
  const rng = makeRng(1); rng.state = round.rngState;
  const target = unfound[Math.floor(rng.next() * unfound.length)];
  round.rngState = rng.state;
  if (round.hintsLeft < 90) round.hintsLeft--;
  round.hintsUsed++;
  round.score = Math.max(0, round.score - 60);
  round.hintTarget = target.id;
  const p = propOf(scene, target);
  return { diff: target, x: p.x, y: p.y, mutation: MUTATION_LABEL[target.mutation] };
}

// Advance the clock one second. Zen (time 0) never times out.
export function tick(round, seconds = 1) {
  if (round.status !== 'playing') return round.status;
  round.elapsed += seconds;
  if (round.timeLeft > 0) {
    round.timeLeft -= seconds;
    if (round.timeLeft <= 0) { round.timeLeft = 0; round.status = 'lost'; round.lastEvent = { type: 'timeout' }; }
  }
  return round.status;
}

// 1-3 stars for a cleared round: speed, accuracy and no-hint play earn them.
export function starsFor(round) {
  if (round.status !== 'won') return 0;
  let stars = 1;
  if (round.mistakes <= 2) stars++;
  if (round.hintsUsed === 0 && round.mistakes <= 1) stars++;
  return stars;
}

export function totalsWithModes() {
  return { ...catalogueTotals(), modes: MODES.length, campaignStages: CAMPAIGN.length };
}
