// Node tests for the pure logic: catalogue totals, determinism, hit testing,
// scoring/combo, THE WANDERING RULE, hints, modes and a simulated full clear.
// Run: node --test tests/engine.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogueTotals, allScenes, sceneByIndex, THEMES } from '../game/src/catalog.js';
import { MODES, CAMPAIGN, createRound, click, useHint, tick, remaining, starsFor, totalsWithModes } from '../game/src/engine.js';

test('catalogue totals are the advertised counts', () => {
  const t = totalsWithModes();
  assert.equal(t.themes, 12);
  assert.equal(t.scenes, 120);
  assert.equal(t.differences, 1800);
  assert.equal(t.modes, 6);
  assert.equal(t.campaignStages, 30);
  assert.equal(t.props, 120 * 56);
  for (const s of allScenes()) {
    assert.equal(s.differences.length, 15);
    assert.equal(new Set(s.differences.map(d => d.propId)).size, 15, 'distinct target props');
    assert.ok(s.props.length >= 40, 'dense scene');
  }
  assert.equal(THEMES.length, 12);
  assert.equal(MODES.length, 6);
  assert.equal(CAMPAIGN.length, 30);
});

test('same seed rebuilds the identical round', () => {
  const a = createRound({ sceneIndex: 42, modeId: 'expert', seed: 99 });
  const b = createRound({ sceneIndex: 42, modeId: 'expert', seed: 99 });
  assert.deepEqual(a.active, b.active);
  assert.equal(a.total, 12);
  const c = createRound({ sceneIndex: 42, modeId: 'expert', seed: 100 });
  assert.notDeepEqual(a.active.map(d => d.propId), c.active.map(d => d.propId));
});

test('hit detection: clicking a difference finds it, empty sky misses', () => {
  const scene = sceneByIndex(4);
  const round = createRound({ sceneIndex: 4, modeId: 'campaign', difficulty: 'normal', seed: 7 });
  const target = round.active[0];
  const p = scene.props[target.propId];
  const ev = click(round, scene, p.x, p.y);
  assert.equal(ev.type, 'found');
  assert.equal(round.foundCount, 1);
  assert.equal(remaining(round), round.total - 1);
  const miss = click(round, scene, 0.5, 0.04); // sky: no props live up there
  assert.equal(miss.type, 'wrong');
  assert.equal(round.mistakes, 1);
  assert.equal(round.combo, 0, 'combo resets on a miss');
});

test('THE WANDERING RULE: a wrong click relocates one unfound difference', () => {
  const scene = sceneByIndex(92);
  const round = createRound({ sceneIndex: 92, modeId: 'expert', seed: 11 });
  // Find one first: found differences must never move.
  const first = round.active[0];
  const fp = scene.props[first.propId];
  click(round, scene, fp.x, fp.y);
  const foundProp = first.propId;
  const before = new Map(round.active.map(d => [d.id, d.propId]));
  const ev = click(round, scene, 0.5, 0.04); // deliberate wrong click
  assert.equal(ev.type, 'wrong');
  assert.ok(ev.wandered, 'a difference wandered');
  assert.notEqual(ev.wandered.to, ev.wandered.from, 'it moved to a new prop');
  assert.equal(first.propId, foundProp, 'found difference stayed put');
  const moved = round.active.filter(d => before.get(d.id) !== d.propId);
  assert.equal(moved.length, 1, 'exactly one difference relocated');
  assert.equal(moved[0].found, false, 'the wanderer was unfound');
  assert.equal(round.wanderCount, 1);
  // No two active differences ever share a prop after wandering.
  assert.equal(new Set(round.active.map(d => d.propId)).size, round.active.length);
  // Repeated wrong clicks keep wandering, count preserved.
  click(round, scene, 0.5, 0.04);
  assert.equal(round.wanderCount, 2);
  assert.equal(round.active.length, 12);
});

test('Zen mode: nothing wanders, no lives lost, no timeout', () => {
  const scene = sceneByIndex(70);
  const round = createRound({ sceneIndex: 70, modeId: 'zen', seed: 3 });
  const before = round.active.map(d => d.propId);
  const ev = click(round, scene, 0.5, 0.04);
  assert.equal(ev.wandered, null);
  assert.deepEqual(round.active.map(d => d.propId), before);
  assert.equal(round.lives, 99);
  tick(round, 100000);
  assert.equal(round.status, 'playing');
});

test('scoring: combo grows the reward, hints cost and are limited', () => {
  const scene = sceneByIndex(10);
  const round = createRound({ sceneIndex: 10, modeId: 'blitz', seed: 5 });
  let lastGain = 0;
  for (let i = 0; i < 3; i++) {
    const d = round.active.find(a => !a.found);
    const p = scene.props[d.propId];
    const ev = click(round, scene, p.x, p.y);
    assert.ok(ev.gained > lastGain, 'combo increases gain');
    lastGain = ev.gained;
  }
  assert.equal(round.combo, 3);
  const scoreBefore = round.score;
  const hint = useHint(round, scene);
  assert.ok(hint && hint.x >= 0 && hint.x <= 1);
  assert.equal(round.score, scoreBefore - 60);
  assert.equal(round.hintsLeft, 0, 'blitz has exactly one hint');
  assert.equal(useHint(round, scene), null, 'hint limit enforced');
});

test('simulated full clear wins, earns stars and time bonus', () => {
  const scene = sceneByIndex(31);
  const round = createRound({ sceneIndex: 31, modeId: 'campaign', difficulty: 'easy', seed: 21 });
  assert.equal(round.total, 5);
  for (const d of [...round.active]) {
    const p = scene.props[d.propId];
    click(round, scene, p.x, p.y);
  }
  assert.equal(round.status, 'won');
  assert.equal(remaining(round), 0);
  assert.equal(starsFor(round), 3, 'flawless clear = 3 stars');
  assert.ok(round.score > 500);
});

test('timer expiry loses; lives expiry loses', () => {
  const scene = sceneByIndex(0);
  const blitz = createRound({ sceneIndex: 0, modeId: 'blitz', seed: 1 });
  assert.equal(blitz.timeLeft, 90);
  tick(blitz, 91);
  assert.equal(blitz.status, 'lost');
  const expert = createRound({ sceneIndex: 0, modeId: 'expert', seed: 1 });
  click(expert, scene, 0.5, 0.04);
  const ev = click(expert, scene, 0.5, 0.04);
  assert.equal(ev.type, 'lost', 'expert has 2 lives');
  assert.equal(expert.status, 'lost');
});

test('difficulty scales count and shrinks targets', () => {
  const counts = ['easy', 'normal', 'hard', 'expert'].map(d =>
    createRound({ sceneIndex: 55, modeId: 'campaign', difficulty: d, seed: 2 }));
  assert.deepEqual(counts.map(r => r.total), [5, 8, 10, 12]);
  assert.ok(counts[0].radius > counts[3].radius);
  assert.ok(counts[3].subtle > counts[0].subtle);
});
