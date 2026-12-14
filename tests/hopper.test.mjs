// Peak Hopper's levels must always be finishable. A simple player that only runs and jumps, using
// the game's own physics, has to reach the flag on every level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE, W, H, BODY_W, MAX_RISE, MAX_GAP, generateLevel, difficulty, newBody, stepBody, standingOn, overlaps, levelScore } from '../js/game/hopper.js';

/** Plays one level with hazards ignored. Returns the seconds it took, or -1. */
function botRun(level) {
  const b = newBody(level);
  const dt = 1 / 60;
  let reached = 0;
  for (let t = 0; t < 90; t += dt) {
    const on = standingOn(level, b);
    if (on >= 0) reached = on;
    if (overlaps(b, level.flag.x * TILE, level.flag.y * TILE, TILE, TILE)) return t;
    const here = level.platforms[reached];
    const lastOne = reached === level.platforms.length - 1;
    const goal = lastOne ? null : level.platforms[reached + 1];
    const aim = lastOne ? level.flag.x * TILE + TILE / 2 : Math.max(goal.x * TILE + 8, Math.min((goal.x + goal.w) * TILE - 8, b.x));
    const input = { left: aim < b.x - 2, right: aim > b.x + 2, jump: false, pressed: false };
    if (goal) {
      const above = goal.y < here.y;
      const under = b.x > goal.x * TILE + 4 && b.x < (goal.x + goal.w) * TILE - 4;
      const atEdge = b.x < here.x * TILE + 3 || b.x > (here.x + here.w) * TILE - 3;
      // Jump from the edge nearest the next platform, or straight up when it is overhead.
      const want = !b.onGround || (under ? above : atEdge);
      input.jump = want;
      input.pressed = want && b.onGround;
    }
    if (stepBody(b, input, level, dt) === 'fell') { Object.assign(b, newBody(level)); reached = 0; }
  }
  return -1;
}

test('every Peak Hopper level can be finished by running and jumping', () => {
  for (let depth = 1; depth <= 24; depth++) {
    for (let seed = 1; seed <= 40; seed++) {
      const level = generateLevel(seed, depth);
      const took = botRun(level);
      assert.ok(took > 0, `seed ${seed} depth ${depth} could not be finished`);
      assert.ok(took < level.par * 3, `seed ${seed} depth ${depth} took ${took.toFixed(1)}s against a par of ${level.par}`);
    }
  }
});

test('each platform is within one jump of the one before, and inside the screen', () => {
  for (let depth = 1; depth <= 30; depth++) {
    for (let seed = 1; seed <= 60; seed++) {
      const { platforms, flag } = generateLevel(seed, depth);
      assert.ok(platforms.length >= 4, `seed ${seed} depth ${depth}`);
      platforms.forEach((p, i) => {
        assert.ok(p.x >= 1 && p.x + p.w <= W - 1 && p.y >= 2 && p.y <= 16 && p.w >= 3, `platform off screen: seed ${seed} depth ${depth}`);
        if (!i) return;
        const a = platforms[i - 1];
        const gap = Math.max(p.x - (a.x + a.w), a.x - (p.x + p.w), 0);
        assert.ok(a.y - p.y <= MAX_RISE, `too high: seed ${seed} depth ${depth} platform ${i}`);
        assert.ok(gap <= MAX_GAP, `too far: seed ${seed} depth ${depth} platform ${i}`);
        if (a.y - p.y === MAX_RISE) assert.ok(gap <= 2, `too far for a full rise: seed ${seed} depth ${depth}`);
      });
      platforms.forEach((p, i) => platforms.forEach((q, k) => { if (k < i - 1 && !p.turn && !q.turn) assert.ok(Math.abs(p.y - q.y) > 1 || p.x > q.x + q.w || q.x > p.x + p.w, `platforms touch: seed ${seed} depth ${depth}`); }));
      const end = platforms[platforms.length - 1];
      assert.ok(flag.y === end.y - 1 && flag.x >= end.x && flag.x < end.x + end.w);
    }
  }
});

test('hazards leave room to land, and the start and the flag are safe', () => {
  for (let depth = 1; depth <= 30; depth++) {
    for (let seed = 1; seed <= 60; seed++) {
      const level = generateLevel(seed, depth);
      const last = level.platforms.length - 1;
      const used = new Set();
      level.spikes.forEach((s) => {
        const p = level.platforms[s.p];
        assert.ok(s.p > 0 && s.p < last && !p.turn);
        assert.ok(s.x - p.x >= 2 && p.x + p.w - 1 - s.x >= 2, `spike too near an edge: seed ${seed} depth ${depth}`);
        assert.ok(!used.has(s.p));
        used.add(s.p);
      });
      level.walkers.forEach((w) => {
        assert.ok(w.p > 0 && w.p < last && !level.platforms[w.p].turn && level.platforms[w.p].w >= 5);
        assert.ok(w.x > level.platforms[w.p].x * TILE && w.x < (level.platforms[w.p].x + level.platforms[w.p].w) * TILE);
        assert.ok(!used.has(w.p), 'a platform has one hazard at most');
        used.add(w.p);
      });
      level.coins.forEach((c) => assert.ok(c.x > 0 && c.x < W * TILE && c.y > 0 && c.y < H * TILE));
      assert.ok(level.start.x > BODY_W && level.par >= 10);
    }
  }
  assert.equal(difficulty(1).spikes + difficulty(1).walkers, 0, 'the first level has nothing that hurts');
  assert.ok(difficulty(1).floor && !difficulty(5).floor);
  assert.deepEqual(generateLevel(7, 3), generateLevel(7, 3));
  assert.ok(levelScore(3, true) > levelScore(3, false));
});

test('gear powers only help: a cape adds one jump in the air, and landing gives it back', async () => {
  const { hopPowers, HOP_POWERS, JUMP } = await import('../js/game/hopper.js');
  const none = hopPowers({});
  assert.deepEqual(none, { airJumps: 0, hearts: 3, magnet: false, smash: false, saver: false });
  const all = hopPowers({ cape: 'red', hat: 'cap', pet: 'cat', held: 'sword', aura: 'gold' });
  assert.deepEqual(all, { airJumps: 1, hearts: 4, magnet: true, smash: true, saver: true });
  assert.equal(hopPowers({ cape: 'none' }).airJumps, 0);
  assert.equal(new Set(HOP_POWERS.map((p) => p.slot)).size, 5);

  const level = generateLevel(3, 1);
  const jumps = (air) => {
    const b = newBody(level);
    let n = 0;
    const press = () => { stepBody(b, { jump: true, pressed: true }, level, 1 / 60, air); if (b.jumped) n++; };
    press();
    for (let i = 0; i < 12; i++) stepBody(b, { jump: true }, level, 1 / 60, air);
    press();
    for (let i = 0; i < 6; i++) stepBody(b, { jump: true }, level, 1 / 60, air);
    press();
    return { n, b };
  };
  assert.equal(jumps(0).n, 1, 'no cape, one jump');
  const caped = jumps(1);
  assert.equal(caped.n, 2, 'a cape gives one more, not two');
  for (let i = 0; i < 240; i++) stepBody(caped.b, {}, level, 1 / 60, 1);
  assert.ok(caped.b.onGround && caped.b.air === 0);
  assert.ok(JUMP > 0);
});
