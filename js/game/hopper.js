// Peak Hopper: a one-screen platformer students play as their own character. This file holds the
// rules, the physics and the level maker, with no drawing, so tests can check that every level
// can be finished (tests/hopper.test.mjs). A level is exactly one screen, like a Trail Quest room:
// the teacher found a scrolling map slow and confusing.
//
// Platforms are one-way: you can jump up through one and land on top. That keeps every level
// fair, because an extra platform can never block a jump.

export const TILE = 16;
export const W = 30; // tiles across (480 dots)
export const H = 19; // tiles down (304 dots)

// How the player moves. Everything else about what is reachable follows from these.
export const RUN = 112; // dots a second
export const JUMP = 305; // upward speed at take-off
export const GRAVITY = 900;
export const BODY_W = 10;
export const BODY_H = 14;
export const COYOTE = 0.09; // a jump still works this long after walking off an edge
export const BUFFER = 0.11; // a jump pressed this early still happens on landing
// What the level maker may ask for. A jump clears about 3 tiles up and 4.5 across, so these leave room.
export const MAX_RISE = 2;
export const MAX_GAP = 3;

/**
 * What a character's gear does here. Levels are made, and tested, to be finished with none of it:
 * gear only makes a run easier, the same as in Trail Quest.
 */
export function hopPowers(av) {
  const a = av || {};
  const has = (slot) => !!a[slot] && a[slot] !== 'none';
  return {
    airJumps: has('cape') ? 1 : 0, // a second jump in the air
    hearts: 3 + (has('hat') ? 1 : 0),
    magnet: has('pet'), // coins near you fly to you
    smash: has('held'), // touching a blob squashes it, from any side
    saver: has('aura'), // the first fall on each level costs nothing
  };
}
export const HOP_POWERS = [
  { slot: 'cape', icon: '🦸', name: 'Cape', does: 'jump again in the air' },
  { slot: 'hat', icon: '🎩', name: 'Hat', does: 'gives an extra heart' },
  { slot: 'pet', icon: '🐾', name: 'Pet', does: 'pulls coins to you' },
  { slot: 'held', icon: '⚔️', name: 'Held item', does: 'squashes blobs from any side' },
  { slot: 'aura', icon: '✨', name: 'Glow', does: 'saves you from your first fall on each level' },
];

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** The one place that says what gets harder as levels go by. */
export function difficulty(depth) {
  const d = Math.max(1, depth);
  return {
    platforms: Math.min(7 + Math.floor(d * 0.8), 15),
    minWidth: d < 4 ? 4 : 3,
    maxWidth: Math.max(6, 8 - Math.floor(d / 4)),
    maxGap: d < 2 ? 1 : d < 5 ? 2 : MAX_GAP,
    floor: d < 3, // a safe floor under the first levels; after that a fall costs a heart
    spikes: d < 2 ? 0 : Math.min(1 + Math.floor((d - 1) / 2), 5),
    walkers: d < 3 ? 0 : Math.min(1 + Math.floor((d - 2) / 2), 4),
    walkerSpeed: Math.min(26 + d * 3, 55),
    theme: ['meadow', 'sunset', 'snow', 'night'][Math.floor((d - 1) / 3) % 4],
  };
}

/**
 * One level. Platforms run in a chain from the start to the flag; each is within one jump of the
 * one before. The chain snakes: it crosses the screen, steps up, and comes back.
 *   platforms: [{ x, y, w }] in tiles (y is the row the feet stand on top of)
 *   spikes: [{ x, y }]  a tile sitting on a platform
 *   walkers: [{ p, x, dir, speed }]  p is the platform it patrols; x in dots
 *   coins: [{ x, y }] in dots
 */
export function generateLevel(seed, depth) {
  const rand = rng(seed * 7919 + depth * 104729);
  const pick = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const diff = difficulty(depth);
  const platforms = [{ x: 1, y: 16, w: 5 }];
  let dir = 1;
  // Each crossing of the screen keeps to its own band of three rows, with a clear row between
  // bands, so platforms from different crossings never touch or sit on top of each other.
  let low = 16;
  let high = 14;
  while (platforms.length < diff.platforms) {
    const prev = platforms[platforms.length - 1];
    const w = pick(diff.minWidth, diff.maxWidth);
    let rise = rand() < 0.5 ? pick(1, MAX_RISE) : rand() < 0.5 ? 0 : -pick(1, 2);
    rise = Math.max(prev.y - low, Math.min(prev.y - high, rise));
    // A full rise gets a shorter gap, so the jump is never at the edge of what is possible.
    const gap = Math.min(pick(1, diff.maxGap), rise >= MAX_RISE ? 2 : MAX_GAP);
    const x = dir > 0 ? prev.x + prev.w + gap : prev.x - gap - w;
    if (x >= 1 && x + w <= W - 1) { platforms.push({ x, y: prev.y - rise, w }); continue; }
    // No room left on this side: climb to the next band and turn around. The steps sit over the
    // outer end of the last platform, so each is a jump straight up through it.
    let top = prev.y - MAX_RISE;
    while (top > high - 2) top -= MAX_RISE;
    if (top < 4) break;
    const stepW = Math.max(3, Math.min(5, prev.w - 1));
    const stepX = dir > 0 ? prev.x + prev.w - stepW : prev.x;
    for (let y = prev.y - MAX_RISE; ; y -= MAX_RISE) {
      platforms.push({ x: stepX, y, w: stepW, turn: true });
      if (y <= top) { low = y; high = Math.max(2, y - 2); break; }
    }
    dir = -dir;
  }
  const last = platforms.length - 1;
  const end = platforms[last];
  // The flag stands at the far end of the last platform, in the direction of travel.
  const flag = { x: dir > 0 || end.turn ? end.x + end.w - 1 : end.x, y: end.y - 1 };

  // Hazards never sit on the first or last platform, or on a turn (where you land from below).
  // A spike keeps two clear tiles on each side, so there is room to land and to jump it.
  const free = platforms.map((p, i) => i).filter((i) => i > 0 && i < last && !platforms[i].turn && platforms[i].w >= 5);
  const take = () => (free.length ? free.splice(Math.floor(rand() * free.length), 1)[0] : -1);
  const spikes = [];
  const walkers = [];
  // Taken in turn, so a level short of wide platforms still gets some of each.
  for (let n = 0; n < Math.max(diff.spikes, diff.walkers); n++) {
    if (n < diff.walkers) {
      const i = take();
      if (i >= 0) walkers.push({ p: i, x: (platforms[i].x + platforms[i].w / 2) * TILE, dir: rand() < 0.5 ? -1 : 1, speed: diff.walkerSpeed });
    }
    if (n < diff.spikes) {
      const i = take();
      if (i >= 0) spikes.push({ x: platforms[i].x + pick(2, platforms[i].w - 3), y: platforms[i].y - 1, p: i });
    }
  }
  const coins = [];
  platforms.forEach((p, i) => {
    if (i === 0) return;
    const n = Math.min(p.w - 1, pick(1, 3));
    const from = p.x + Math.floor((p.w - n) / 2);
    for (let k = 0; k < n; k++) {
      const tx = from + k;
      if (spikes.some((s) => s.x === tx && s.p === i)) continue;
      // At head height, so a coin never sits inside a platform of the band above.
      coins.push({ x: tx * TILE + TILE / 2, y: (p.y - 1) * TILE + 5 });
    }
  });
  return {
    seed, depth, theme: diff.theme, floor: diff.floor, platforms, spikes, walkers, coins, flag,
    start: { x: (platforms[0].x + 1.5) * TILE, y: platforms[0].y * TILE },
    par: Math.round(platforms.length * 1.9 + 5),
  };
}

/** The top of whatever is under a span of dots at a height, or null. Platforms, then the floor. */
export function groundUnder(level, left, right, fromY, toY) {
  let best = null;
  const tops = level.platforms.map((p) => ({ x0: p.x * TILE, x1: (p.x + p.w) * TILE, y: p.y * TILE }));
  if (level.floor) tops.push({ x0: 0, x1: W * TILE, y: (H - 1) * TILE });
  for (const t of tops) {
    if (right <= t.x0 || left >= t.x1) continue;
    if (fromY <= t.y + 0.01 && toY >= t.y && (best === null || t.y < best)) best = t.y;
  }
  return best;
}

export const newBody = (level) => ({ x: level.start.x, y: level.start.y, vx: 0, vy: 0, onGround: true, coyote: 0, buffer: 0, face: 1, jumped: false, air: 0 });

/**
 * Move a body for one frame. x is its middle and y its feet. input: { left, right, jump (held),
 * pressed (jump went down this frame) }. Returns 'fell' when it drops off the bottom.
 */
export function stepBody(b, input, level, dt, airJumps = 0) {
  const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  b.vx = move * RUN;
  if (move) b.face = move;
  b.coyote = b.onGround ? COYOTE : Math.max(0, b.coyote - dt);
  b.buffer = input.pressed ? BUFFER : Math.max(0, b.buffer - dt);
  b.jumped = false;
  if (b.buffer > 0 && b.coyote > 0) {
    b.vy = -JUMP;
    b.onGround = false;
    b.coyote = 0;
    b.buffer = 0;
    b.jumped = true;
  } else if (input.pressed && !b.onGround && b.coyote <= 0 && b.air < airJumps) {
    // A cape gives a second jump in the air. It is counted, and landing gives it back.
    b.vy = -JUMP * 0.9;
    b.air += 1;
    b.buffer = 0;
    b.jumped = true;
  }
  // Letting go early makes a short hop.
  if (!input.jump && b.vy < -120) b.vy = -120;
  b.vy = Math.min(b.vy + GRAVITY * dt, 520);
  b.x = Math.max(BODY_W / 2, Math.min(W * TILE - BODY_W / 2, b.x + b.vx * dt));
  const before = b.y;
  b.y += b.vy * dt;
  b.onGround = false;
  if (b.vy >= 0) {
    const top = groundUnder(level, b.x - BODY_W / 2, b.x + BODY_W / 2, before, b.y);
    if (top !== null) { b.y = top; b.vy = 0; b.onGround = true; b.air = 0; }
  }
  return b.y > H * TILE + 40 ? 'fell' : '';
}

/** Which platform a body is standing on, or -1. */
export function standingOn(level, b) {
  if (!b.onGround) return -1;
  return level.platforms.findIndex((p) => Math.abs(p.y * TILE - b.y) < 0.5 && b.x + BODY_W / 2 > p.x * TILE && b.x - BODY_W / 2 < (p.x + p.w) * TILE);
}

export const overlaps = (b, x, y, w, h) => b.x + BODY_W / 2 > x && b.x - BODY_W / 2 < x + w && b.y > y && b.y - BODY_H < y + h;

/** Points for a finished level: coins count, and beating the clock pays a bonus. */
export const levelScore = (coins, fast) => coins * 10 + 50 + (fast ? 50 : 0);
