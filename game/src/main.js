// UI wiring: screens (modes, 120-scene gallery, how-to, results, pause),
// mouse + keyboard input, timer, persistence and deterministic ?shot= states
// used for the entry screenshots. Logic lives in engine.js, art in scene-art.js.
import { THEMES, sceneByIndex, catalogueTotals } from './catalog.js';
import { MODES, CAMPAIGN, DIFFICULTIES, createRound, click, useHint, tick, remaining, starsFor, dailySceneIndex, modeById } from './engine.js';
import { drawPanel } from './render.js';
import { drawScene } from './scene-art.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || 7);

// ---- persistence (campaign unlocks, per-scene stars, best scores) ----
const SAVE_KEY = 'wandering-spots-v1';
let save = { stars: {}, campaignUnlocked: 1, best: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* fresh save */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } };

// ---- session state ----
let modeId = 'campaign';
let stage = Math.min(save.campaignUnlocked, 30);
let sceneIndex = CAMPAIGN[stage - 1].sceneIndex;
let round = null, scene = null, theme = null;
let seedCounter = seedParam;
let chainScore = 0, chainClears = 0;
const fx = { foundAt: {}, wrong: null, wanderAt: 0, crosshair: null };
const FROZEN_NOW = 10000;
const now = () => (shot ? FROZEN_NOW : performance.now());

function setMessage(text, alert = false) {
  const el = $('message'); el.textContent = text; el.classList.toggle('alert', alert);
}
function fmtTime(s) {
  if (!isFinite(s) || s >= 9000) return '∞';
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function startRound({ scene: idx, mode, difficulty = null, count = null, seed = null, keepScore = false, keepTime = null }) {
  modeId = mode; sceneIndex = idx;
  scene = sceneByIndex(idx); theme = THEMES[scene.themeIndex];
  round = createRound({ sceneIndex: idx, modeId: mode, difficulty, count, seed: seed ?? (++seedCounter * 131 + idx) });
  if (keepScore) round.score = chainScore;
  if (keepTime !== null) round.timeLeft = keepTime;
  fx.foundAt = {}; fx.wrong = null; fx.wanderAt = 0;
  hideOverlay(); syncHud();
}
function startMode(mode, idx = sceneIndex) {
  chainScore = 0; chainClears = 0;
  if (mode === 'campaign') {
    const st = CAMPAIGN[stage - 1];
    startRound({ scene: st.sceneIndex, mode, difficulty: st.difficulty, count: st.count });
    setMessage(`Campaign stage ${stage} of 30 — ${scene.name}. Find ${round.total} differences. Wrong clicks make one wander!`);
  } else if (mode === 'daily') {
    startRound({ scene: dailySceneIndex(), mode, seed: dailySceneIndex() * 977 + 13 });
    setMessage(`Daily Seed — ${scene.name}. Today's one seeded puzzle, same for everyone.`);
  } else {
    startRound({ scene: idx, mode });
    setMessage(`${modeById(mode).name} — ${scene.name}. ${modeById(mode).blurb}`);
  }
}

function syncHud() {
  if (!round) return;
  $('hud-mode').textContent = modeId === 'campaign' && stage ? `Campaign · Stage ${stage}/30` : modeById(modeId).name;
  $('hud-scene').textContent = `${theme.name}: ${scene.name}`;
  $('hud-found').textContent = `${round.foundCount}/${round.total}`;
  $('hud-remaining').textContent = remaining(round);
  const timeEl = $('hud-time');
  timeEl.textContent = round.timeLeft > 0 || modeById(modeId).time > 0 ? fmtTime(round.timeLeft) : '∞';
  timeEl.classList.toggle('low', round.timeLeft > 0 && round.timeLeft <= 15 && round.status === 'playing');
  $('hud-lives').textContent = round.lives > 90 ? '∞' : '♥'.repeat(Math.max(0, round.lives)) + '♡'.repeat(Math.max(0, modeById(modeId).lives - round.lives));
  $('hud-combo').textContent = `×${1 + round.combo}`;
  $('hud-score').textContent = round.score.toLocaleString('en-US');
  $('hint-count').textContent = round.hintsLeft > 90 ? '∞' : round.hintsLeft;
  $('btn-hint').disabled = round.hintsLeft <= 0 || round.status !== 'playing';
  $('sel-difficulty').value = round.difficulty;
}

function draw() {
  if (!round) return;
  const opts = { now: now(), foundAt: fx.foundAt, wrong: fx.wrong, wanderAt: fx.wanderAt, crosshair: fx.crosshair, hint: true };
  drawPanel($('panel-a'), theme, scene, round, { ...opts, twin: false });
  drawPanel($('panel-b'), theme, scene, round, { ...opts, twin: true });
  if (!shot) requestAnimationFrame(draw);
}

function onWin() {
  const stars = starsFor(round);
  if ((save.stars[sceneIndex] || 0) < stars) save.stars[sceneIndex] = stars;
  if (modeId === 'campaign' && stage >= save.campaignUnlocked && stage < 30) save.campaignUnlocked = stage + 1;
  if ((save.best[modeId] || 0) < round.score) save.best[modeId] = round.score;
  persist();
  chainScore = round.score; chainClears++;
  if (modeId === 'endless' || modeId === 'blitz') {
    setMessage(`Cleared! ${'★'.repeat(stars)} Next scene — ${chainClears} clear${chainClears > 1 ? 's' : ''} in this run.`, true);
    const keepTime = modeId === 'blitz' ? round.timeLeft : null;
    const nextCount = modeId === 'endless' ? Math.min(12, round.total + 1) : null;
    setTimeout(() => startRound({ scene: (sceneIndex + 37) % 120, mode: modeId, count: nextCount, keepScore: true, keepTime }), shot ? 0 : 1100);
    return;
  }
  showResults(true, stars);
}
function onLose(reason) {
  setMessage(reason === 'timeout' ? 'Time up!' : 'Out of lives — the wandering spots win this round.', true);
  showResults(false, 0);
}

function handleClick(twin, x, y) {
  if (!round || round.status !== 'playing' || !$('overlay').hidden) return;
  const ev = click(round, scene, x, y);
  if (ev.type === 'found' || ev.type === 'won') {
    fx.foundAt[ev.diff.id] = now();
    setMessage(ev.type === 'won' ? 'Every difference found!' :
      `Found one — it had ${ev.diff.mutation === 'missing' ? 'vanished' : 'changed'}! +${ev.gained} · ${remaining(round)} remaining.`);
    if (ev.type === 'won') onWin();
  } else if (ev.type === 'wrong' || ev.type === 'lost') {
    fx.wrong = { twin, x, y, at: now() };
    if (ev.wandered) {
      fx.wanderAt = now();
      setMessage('✗ Wrong guess — a difference just WANDERED to a new hiding spot! Guessing rearranges the puzzle.', true);
    } else {
      setMessage('✗ Not a difference. In Zen, nothing wanders — look again, slowly.', true);
    }
    if (ev.type === 'lost') onLose('lives');
  }
  syncHud();
}

function panelPoint(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) / r.width, y: (event.clientY - r.top) / r.height };
}
for (const [id, twin] of [['panel-a', false], ['panel-b', true]]) {
  $(id).addEventListener('pointerdown', e => { const p = panelPoint($(id), e); handleClick(twin, p.x, p.y); });
}

function doHint() {
  const hint = useHint(round, scene);
  if (hint) setMessage(`💡 Hint: look at the pulsing ring — something there ${hint.mutation}. (−60)`, true);
  syncHud();
}
$('btn-hint').addEventListener('click', doHint);

// ---- overlays ----
function showOverlay(html) { const o = $('overlay'); o.innerHTML = html; o.hidden = false; }
function hideOverlay() { $('overlay').hidden = true; }
const closeBtn = '<button class="close-x" data-act="close">✕ Close</button>';

function showModes() {
  const totals = catalogueTotals();
  showOverlay(`${closeBtn}<h2>Choose a mode</h2>
    <p class="sub">6 modes · ${totals.scenes} scenes · ${totals.differences.toLocaleString('en-US')} differences · ${totals.themes} themes · 30 campaign stages. Every wrong click moves one unfound difference — except in Zen.</p>
    <div class="mode-grid">${MODES.map(m => `
      <button class="mode-card" data-mode="${m.id}">
        <div class="icon">${m.icon}</div><h3>${m.name}</h3><p>${m.blurb}</p>
        <div class="meta">${m.time ? fmtTime(m.time) : 'No timer'} · ${m.lives > 90 ? '∞ lives' : m.lives + ' lives'} · ${DIFFICULTIES[m.difficulty].label}${m.wander ? ' · wandering ON' : ' · wandering OFF'}${save.best[m.id] ? ` · best ${save.best[m.id]}` : ''}</div>
      </button>`).join('')}</div>`);
  $('overlay').querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => startMode(b.dataset.mode)));
  wireClose();
}

function showScenes() {
  const cleared = Object.keys(save.stars).length;
  const starTotal = Object.values(save.stars).reduce((a, b) => a + b, 0);
  showOverlay(`${closeBtn}<h2>Scene gallery — 120 scenes, 12 themes</h2>
    <p class="sub">Cleared ${cleared}/120 scenes · ${starTotal} stars collected · campaign unlocked to stage ${save.campaignUnlocked}/30. Pick any scene to play it in ${modeById(modeId).name}.</p>
    ${THEMES.map((t, ti) => `<div class="theme-block"><h3>${ti + 1}. ${t.name}</h3><div class="scene-grid">
      ${t.scenes.map((name, si) => { const idx = ti * 10 + si, st = save.stars[idx] || 0;
        return `<button class="scene-btn ${st ? 'cleared' : ''}" data-scene="${idx}" title="${name}">${idx + 1}. ${name}<span class="stars">${st ? '★'.repeat(st) + '☆'.repeat(3 - st) : '· · ·'}</span></button>`; }).join('')}
    </div></div>`).join('')}`);
  $('overlay').querySelectorAll('[data-scene]').forEach(b =>
    b.addEventListener('click', () => { chainScore = 0; startRound({ scene: Number(b.dataset.scene), mode: modeId === 'campaign' ? 'zen' : modeId }); setMessage(`${scene.name} — find ${round.total} differences.`); }));
  wireClose();
}

function showHow() {
  showOverlay(`${closeBtn}<h2>How to play</h2>
    <p class="sub">Two scenes, almost identical. One of them is lying in a few places.</p>
    <div class="how-cols"><ul>
      <li><b>Click</b> either panel where the scenes differ. Found spots ring green on both panels.</li>
      <li><b>The wandering rule:</b> every <b>wrong click</b> moves one still-unfound difference to a different object in the twin scene. You will see the shuffle flash — but not where it went. Guessing rearranges the puzzle.</li>
      <li>Differences can change colour, vanish, gain a twin, shift place, grow, flip, gain stripes, or start glowing.</li>
      <li>Chain finds without a miss to build your <b>combo multiplier</b>. Hints pulse a ring, for −60 points.</li>
    </ul><ul>
      <li><b>120 scenes</b> in <b>12 themes</b>, each holding a pool of 15 differences — <b>1,800</b> in the catalogue. A round draws 5–12 of them by difficulty.</li>
      <li><b>6 modes:</b> Campaign (30 stages), Daily Seed, Endless Hunt, Blitz 90, Zen Garden (nothing wanders), Expert Hunt.</li>
      <li><b>Keyboard:</b> arrow keys move the crosshair, Enter marks a spot, Tab switches panel, H = hint, Esc = pause.</li>
      <li>Stars, unlocks and best scores are saved on this device.</li>
    </ul></div>`);
  wireClose();
}

function campaignRoad() {
  return `<div class="campaign-road">${CAMPAIGN.map(st => {
    const cls = st.stage < save.campaignUnlocked ? 'done' : st.stage === save.campaignUnlocked ? 'current' : 'locked';
    return `<div class="stage-dot ${cls}" title="Stage ${st.stage}">${st.stage < save.campaignUnlocked ? '★' : st.stage}</div>`;
  }).join('')}</div>`;
}
function showResults(won, stars) {
  showOverlay(`<div class="results">
    <h2>${won ? 'Scene cleared!' : 'The spots outwandered you'}</h2>
    <p class="sub">${theme.name}: ${scene.name} · ${modeById(modeId).name}${modeId === 'campaign' ? ` · Stage ${stage}/30` : ''}</p>
    <div class="big-stars">${won ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆'}</div>
    <table>
      <tr><td>Found</td><td>${round.foundCount}/${round.total}</td></tr>
      <tr><td>Score</td><td>${round.score.toLocaleString('en-US')}</td></tr>
      <tr><td>Best combo</td><td>×${1 + round.bestCombo}</td></tr>
      <tr><td>Wrong clicks</td><td>${round.mistakes}</td></tr>
      <tr><td>Differences that wandered</td><td>${round.wanderCount}</td></tr>
      <tr><td>Hints used</td><td>${round.hintsUsed}</td></tr>
    </table>
    ${modeId === 'campaign' ? `<p class="sub">Campaign road — 30 stages</p>${campaignRoad()}` : ''}
    <div class="overlay-actions">
      ${won && modeId === 'campaign' && stage < 30 ? '<button class="primary" data-act="next">Next stage →</button>' : ''}
      <button data-act="retry">↻ Play again</button>
      <button data-act="scenes">120 Scenes</button>
      <button data-act="modes">6 Modes</button>
    </div></div>`);
  $('overlay').querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.act === 'next') { stage = Math.min(30, stage + 1); startMode('campaign'); }
    else if (b.dataset.act === 'retry') startMode(modeId);
    else if (b.dataset.act === 'scenes') showScenes();
    else if (b.dataset.act === 'modes') showModes();
  }));
}
function showPause() {
  if (!round || round.status !== 'playing') return;
  round.status = 'paused';
  showOverlay(`<div class="results"><h2>Paused</h2>
    <p class="sub">${theme.name}: ${scene.name} · ${remaining(round)} differences remaining. Nothing wanders while you rest.</p>
    <div class="overlay-actions"><button class="primary" data-act="resume">▶ Resume</button>
    <button data-act="modes">6 Modes</button><button data-act="how">How to Play</button></div></div>`);
  $('overlay').querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.act === 'resume') { round.status = 'playing'; hideOverlay(); }
    else if (b.dataset.act === 'modes') { round.status = 'playing'; showModes(); }
    else showHow();
  }));
}
function wireClose() {
  $('overlay').querySelectorAll('[data-act="close"]').forEach(b => b.addEventListener('click', hideOverlay));
}

$('btn-modes').addEventListener('click', showModes);
$('btn-scenes').addEventListener('click', showScenes);
$('btn-how').addEventListener('click', showHow);
$('btn-pause').addEventListener('click', showPause);
$('btn-new').addEventListener('click', () => { chainScore = 0; startRound({ scene: (sceneIndex + 37) % 120, mode: modeId, difficulty: $('sel-difficulty').value }); setMessage(`${scene.name} — find ${round.total} differences. Wrong clicks make one wander!`); });
$('sel-difficulty').addEventListener('change', e => { chainScore = 0; startRound({ scene: sceneIndex, mode: modeId, difficulty: e.target.value }); });

// ---- keyboard: crosshair + Enter, H hint, Esc pause, Tab panel switch ----
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('overlay').hidden) hideOverlay(); else showPause(); return; }
  if (!$('overlay').hidden || !round || round.status !== 'playing') return;
  if (!fx.crosshair) fx.crosshair = { twin: true, x: 0.5, y: 0.55 };
  const step = e.shiftKey ? 0.012 : 0.045;
  if (e.key === 'ArrowLeft') fx.crosshair.x = Math.max(0.01, fx.crosshair.x - step);
  else if (e.key === 'ArrowRight') fx.crosshair.x = Math.min(0.99, fx.crosshair.x + step);
  else if (e.key === 'ArrowUp') fx.crosshair.y = Math.max(0.01, fx.crosshair.y - step);
  else if (e.key === 'ArrowDown') fx.crosshair.y = Math.min(0.99, fx.crosshair.y + step);
  else if (e.key === 'Tab') { fx.crosshair.twin = !fx.crosshair.twin; e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === ' ') { handleClick(fx.crosshair.twin, fx.crosshair.x, fx.crosshair.y); e.preventDefault(); }
  else if (e.key === 'h' || e.key === 'H') doHint();
  else return;
  e.preventDefault();
});

// ---- timer ----
if (!shot) setInterval(() => {
  if (!round || round.status !== 'playing' || !$('overlay').hidden) return;
  const before = round.status;
  tick(round, 0.25);
  if (before === 'playing' && round.status === 'lost') onLose('timeout');
  syncHud();
}, 250);

// ---- banner counts, computed from the catalogue ----
{
  const t = catalogueTotals();
  $('counts').innerHTML = [
    `<span class="count-pill"><b>${t.scenes}</b> scenes</span>`,
    `<span class="count-pill"><b>${t.differences.toLocaleString('en-US')}</b> differences</span>`,
    `<span class="count-pill"><b>${t.themes}</b> themes</span>`,
    `<span class="count-pill"><b>${MODES.length}</b> modes</span>`,
    `<span class="count-pill"><b>${CAMPAIGN.length}</b> campaign stages</span>`,
  ].join('');
}

// ---- deterministic screenshot states (?shot=1..4) ----
function preFind(n) {
  for (let i = 0; i < n && i < round.active.length; i++) {
    round.active[i].found = true; round.foundCount++;
    fx.foundAt[round.active[i].id] = FROZEN_NOW - 1000;
  }
}
function setupShot() {
  if (shot === '1') { // cover: harbor, mid-round, wandering rule in the message
    stage = 6;
    startRound({ scene: 4, mode: 'campaign', difficulty: 'normal', count: 8, seed: seedParam });
    preFind(3); round.score = 475; round.combo = 3; round.bestCombo = 3; round.timeLeft = 187; round.wanderCount = 1; round.mistakes = 1; round.lives = 2;
    setMessage('✗ Wrong guess — a difference just WANDERED to a new hiding spot! 5 remaining. Guessing rearranges the puzzle.', true);
  } else if (shot === '2') { // expert festival under time pressure
    startRound({ scene: 92, mode: 'expert', seed: seedParam + 3 });
    preFind(5); round.score = 1240; round.combo = 5; round.bestCombo = 5; round.timeLeft = 37; round.lives = 1; round.wanderCount = 2; round.mistakes = 1;
    setMessage('Expert Hunt: 12 subtle differences, tiny targets — and every miss moves one. 7 remaining!', true);
  } else if (shot === '3') { // scene gallery with progress
    startRound({ scene: 31, mode: 'campaign', difficulty: 'normal', seed: seedParam });
    for (let i = 0; i < 34; i++) save.stars[(i * 3) % 120] = 1 + (i % 3);
    save.campaignUnlocked = 13;
    showScenes();
  } else if (shot === '4') { // results + campaign road
    stage = 12; save.campaignUnlocked = 13;
    startRound({ scene: CAMPAIGN[11].sceneIndex, mode: 'campaign', difficulty: CAMPAIGN[11].difficulty, count: CAMPAIGN[11].count, seed: seedParam });
    preFind(round.total); round.status = 'won'; round.score = 1860; round.bestCombo = 7; round.mistakes = 1; round.wanderCount = 1; round.timeLeft = 96;
    save.stars[sceneIndex] = 3;
    setMessage('Scene cleared!');
    showResults(true, 3);
  }
  syncHud(); draw();
}

if (shot) setupShot();
else { startMode('campaign'); draw(); }
