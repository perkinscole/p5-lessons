// Peak Hopper: a one-screen platformer students play as their own character. The teacher asked
// for a second game so the play time feels more like an arcade. It shares Trail Quest's play
// time and its two server calls (one when a run starts, one when it ends), so a class playing at
// once costs almost nothing. The rules and the level maker are in js/game/hopper.js.
import { h, clear, toast, attempt, modal } from '../ui.js';
import { app, render, refreshSession } from '../main.js';
import { getSettings } from '../settings.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { installSynth } from '../game/synth.js';
import { TILE, W, H, BODY_W, BODY_H, generateLevel, newBody, stepBody, standingOn, overlaps, levelScore, hopPowers, HOP_POWERS } from '../game/hopper.js';

const synth = installSynth({}, {});
const sfx = (name) => { if (getSettings().gameSound) { try { synth.playSound(name); } catch (_) { /* no audio here */ } } };
const VIEW_W = W * TILE;
const VIEW_H = H * TILE;
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const loadImage = (src) => new Promise((resolve) => { if (!src) { resolve(null); return; } const img = new Image(); img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = src; });

// Each band of levels has its own sky and ground, so going far looks like going somewhere.
const THEMES = {
  meadow: { sky: ['#8fd3ff', '#d8f3ff'], hill: '#9bd18b', top: '#5fbf57', dirt: '#8a5a3c', edge: '#6e452c', deep: '#3d8ad6' },
  sunset: { sky: ['#ff9e7a', '#ffe0a8'], hill: '#c9795f', top: '#d9a441', dirt: '#7a4a3a', edge: '#5c3528', deep: '#d6553d' },
  snow: { sky: ['#b9d6f2', '#f3f9ff'], hill: '#dfeaf5', top: '#ffffff', dirt: '#7d8fa8', edge: '#5f6f86', deep: '#5d8fc9' },
  night: { sky: ['#1b1740', '#3d2f6b'], hill: '#2c2757', top: '#7a6bd1', dirt: '#3a3170', edge: '#2a2354', deep: '#c0397a' },
};

const KEYMAP = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump' };

/** Runs one play session on a canvas until the time or the hearts run out. Returns { stop, finish, peek }. */
export function startHop({ canvas, seed, heroImg, seconds, onHud, onEnd, fromDepth = 1, powers = hopPowers({}) }) {
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  let depth = fromDepth;
  let level;
  let body;
  let walkers;
  let coins;
  let checkpoint;
  let levelTime;
  const MAX_HEARTS = powers.hearts;
  let hearts = MAX_HEARTS;
  let saverLeft = false; // the glow's one free fall, given again on every level
  let score = 0;
  let left = seconds;
  let safe = 0; // seconds of not being hurt again
  let banner = '';
  let bannerT = 0;
  let over = false;
  let raf = 0;
  let last = performance.now();
  let shownLeft = -1;
  let tick = 0;
  const keys = new Set();
  let pressed = false;
  const sparks = [];

  const say = (text) => { banner = text; bannerT = 1.6; };
  const hud = () => onHud({ hearts, max: MAX_HEARTS, depth, score, left, par: Math.max(0, level.par - levelTime), parMax: level.par, note: bannerT > 0 ? banner : '' });
  function load() {
    level = generateLevel(seed, depth);
    body = newBody(level);
    walkers = level.walkers.map((w) => ({ ...w, alive: true }));
    coins = level.coins.map((c) => ({ ...c, got: false }));
    checkpoint = 0;
    levelTime = 0;
    safe = 1; // arriving is safe for a moment
    saverLeft = powers.saver;
  }
  const burst = (x, y, color, n = 6) => { for (let i = 0; i < n; i++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 90, t: 0.5, color }); };
  function respawn() {
    const p = level.platforms[checkpoint];
    Object.assign(body, newBody(level), { x: (p.x + p.w / 2) * TILE, y: p.y * TILE, onGround: true });
    // Step off a spike or walker that shares the checkpoint: checkpoints are only set on clear platforms.
  }
  function hurt(why) {
    if (safe > 0 || over) return;
    hearts -= 1;
    sfx('hurt');
    burst(body.x, body.y - 8, '#ff5d6c', 10);
    if (hearts <= 0) { say('Out of hearts'); hud(); finish(); return; }
    say(why);
    safe = 1.4;
    respawn();
    hud();
  }

  const onDown = (e) => {
    const k = KEYMAP[e.key] || KEYMAP[String(e.key).toLowerCase()];
    if (!k || e.target.closest?.('input, textarea, select')) return;
    e.preventDefault();
    if (k === 'jump' && !keys.has('jump')) pressed = true;
    keys.add(k);
  };
  const onUp = (e) => { const k = KEYMAP[e.key] || KEYMAP[String(e.key).toLowerCase()]; if (k) keys.delete(k); };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);

  function update(dt) {
    tick += dt;
    left -= dt;
    levelTime += dt;
    if (safe > 0) safe -= dt;
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) hud(); }
    const feetBefore = body.y;
    const out = stepBody(body, { left: keys.has('left'), right: keys.has('right'), jump: keys.has('jump'), pressed }, level, dt, powers.airJumps);
    pressed = false;
    if (body.jumped) sfx('jump');
    if (out === 'fell') {
      // A glow catches the first fall on each level.
      // Falling again while still blinking from a hit costs nothing.
      if (safe > 0) { respawn(); return; }
      if (saverLeft) { saverLeft = false; safe = 1.2; sfx('coin'); say('✨ Your glow caught you!'); respawn(); hud(); return; }
      hurt('You fell');
      return;
    }

    // A platform with nothing on it that hurts becomes the place to come back to.
    const on = standingOn(level, body);
    if (on >= 0 && !level.spikes.some((s) => s.p === on) && !walkers.some((w) => w.alive && w.p === on)) checkpoint = on;

    for (const w of walkers) {
      if (!w.alive) continue;
      const p = level.platforms[w.p];
      w.x += w.dir * w.speed * dt;
      if (w.x < p.x * TILE + 7) { w.x = p.x * TILE + 7; w.dir = 1; }
      if (w.x > (p.x + p.w) * TILE - 7) { w.x = (p.x + p.w) * TILE - 7; w.dir = -1; }
      const top = p.y * TILE - 11;
      if (!overlaps(body, w.x - 6, top, 12, 11)) continue;
      // Landing on it from above squashes it and bounces you. Touching its side hurts.
      if (powers.smash || (body.vy > 0 && feetBefore <= top + 5)) {
        w.alive = false;
        if (body.vy > 0 && feetBefore <= top + 5) { body.vy = -230; body.onGround = false; }
        score += 20;
        sfx('coin');
        burst(w.x, top + 4, '#b96bff', 8);
        hud();
      } else hurt('Ouch! Jump on it from above');
    }
    for (const s of level.spikes) if (overlaps(body, s.x * TILE + 3, s.y * TILE + 7, TILE - 6, TILE - 7)) hurt('Spikes! Jump over them');
    for (const c of coins) {
      if (c.got) continue;
      // A pet pulls in coins that are close.
      if (powers.magnet) {
        const dx = body.x - c.x;
        const dy = body.y - BODY_H / 2 - c.y;
        const far = Math.hypot(dx, dy);
        if (far < 52 && far > 1) { c.x += (dx / far) * 150 * dt; c.y += (dy / far) * 150 * dt; }
      }
      if (Math.abs(c.x - body.x) > 10 || Math.abs(c.y - (body.y - BODY_H / 2)) > 12) continue;
      c.got = true;
      score += 10;
      sfx('coin');
      burst(c.x, c.y, '#ffd23f', 4);
      hud();
    }
    if (overlaps(body, level.flag.x * TILE + 2, level.flag.y * TILE - TILE, TILE - 4, TILE * 2)) {
      const fast = levelTime <= level.par;
      score += levelScore(0, fast);
      hearts = Math.min(MAX_HEARTS, hearts + 1);
      sfx('win');
      depth += 1;
      load();
      say(fast ? `Level ${depth}  ·  ⚡ Speed bonus!` : `Level ${depth}`);
      hud();
    }
    for (const sp of sparks) { sp.t -= dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 500 * dt; }
    while (sparks.length && sparks[0].t <= 0) sparks.shift();
  }

  function draw() {
    const th = THEMES[level.theme] || THEMES.meadow;
    const sky = g.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, th.sky[0]);
    sky.addColorStop(1, th.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    // Far hills, the same for a whole level.
    g.fillStyle = th.hill;
    for (let i = 0; i < 5; i++) {
      const cx = ((level.seed * 37 + i * 131 + depth * 53) % (VIEW_W + 120)) - 60;
      const r = 60 + ((level.seed + i * 17) % 50);
      g.beginPath();
      g.arc(cx, VIEW_H + 10, r + 40, Math.PI, 0);
      g.fill();
    }
    if (level.theme === 'night') { g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) g.fillRect((i * 97 + level.seed) % VIEW_W, (i * 53) % 150, 1, 1); }

    const block = (tx, ty) => {
      const x = tx * TILE;
      const y = ty * TILE;
      g.fillStyle = th.dirt;
      g.fillRect(x, y, TILE, TILE);
      g.fillStyle = th.edge;
      g.fillRect(x, y + TILE - 3, TILE, 3);
      g.fillRect(x + ((tx * 7) % 9) + 2, y + 8, 3, 2);
      g.fillStyle = th.top;
      g.fillRect(x, y, TILE, 5);
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.fillRect(x, y, TILE, 1);
    };
    // The floor, or what waits below once the floor is gone.
    if (level.floor) for (let tx = 0; tx < W; tx++) block(tx, H - 1);
    else {
      g.fillStyle = th.deep;
      for (let x = 0; x < VIEW_W; x += 8) g.fillRect(x, VIEW_H - 9 + Math.round(Math.sin(tick * 3 + x * 0.12) * 2), 8, 12);
    }
    for (const p of level.platforms) {
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(p.x * TILE + 2, p.y * TILE + TILE, p.w * TILE, 3);
      for (let tx = p.x; tx < p.x + p.w; tx++) block(tx, p.y);
    }
    for (const s of level.spikes) {
      const x = s.x * TILE;
      const y = s.y * TILE;
      // Pale with a dark edge, so they show on snow and at night alike.
      g.fillStyle = '#eef1f7';
      g.strokeStyle = '#2b2350';
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 0.5 + k * 5, y + TILE); g.lineTo(x + 3 + k * 5, y + 5.5); g.lineTo(x + 5.5 + k * 5, y + TILE); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = '#2b2350';
      g.fillRect(x + 1, y + TILE - 2, 14, 2);
    }
    // The flag.
    const fx = level.flag.x * TILE + 7;
    const fy = level.flag.y * TILE;
    g.fillStyle = '#f5f5f5';
    g.fillRect(fx, fy - 14, 2, 30);
    g.fillStyle = '#ff4d5e';
    const wave = Math.round(Math.sin(tick * 6) * 1.5);
    g.beginPath(); g.moveTo(fx + 2, fy - 14); g.lineTo(fx + 13, fy - 9 + wave); g.lineTo(fx + 2, fy - 4); g.fill();
    for (const c of coins) {
      if (c.got) continue;
      const wide = 2 + Math.abs(Math.sin(tick * 4 + c.x)) * 3;
      const y = c.y + Math.sin(tick * 3 + c.x) * 1.5;
      g.fillStyle = '#b8860b';
      g.beginPath(); g.ellipse(c.x, y, wide + 1, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd23f';
      g.beginPath(); g.ellipse(c.x, y, wide, 5, 0, 0, Math.PI * 2); g.fill();
    }
    // Walkers: small round creatures of our own.
    for (const w of walkers) {
      if (!w.alive) continue;
      const y = level.platforms[w.p].y * TILE;
      const squish = Math.round(Math.sin(tick * 10 + w.x) * 1);
      g.fillStyle = '#7b3fd1';
      g.fillRect(Math.round(w.x) - 6, y - 10 - squish, 12, 10 + squish);
      g.fillStyle = '#9b5cf0';
      g.fillRect(Math.round(w.x) - 5, y - 11 - squish, 10, 3);
      g.fillStyle = '#fff';
      g.fillRect(Math.round(w.x) - 4 + (w.dir > 0 ? 2 : 0), y - 8 - squish, 3, 3);
      g.fillRect(Math.round(w.x) + 1 + (w.dir > 0 ? 1 : -1), y - 8 - squish, 3, 3);
      g.fillStyle = '#1b1530';
      g.fillRect(Math.round(w.x) - 3 + (w.dir > 0 ? 3 : 0), y - 7 - squish, 1, 2);
      g.fillRect(Math.round(w.x) + 2 + (w.dir > 0 ? 2 : -1), y - 7 - squish, 1, 2);
    }
    // The player: their own character, blinking while it cannot be hurt.
    if (!(safe > 0 && Math.floor(tick * 12) % 2)) {
      const x = Math.round(body.x);
      const y = Math.round(body.y);
      g.fillStyle = 'rgba(0,0,0,.25)';
      if (body.onGround) g.fillRect(x - 6, y - 1, 12, 2);
      if (heroImg) {
        g.save();
        g.translate(x, y - 16);
        if (body.face < 0) g.scale(-1, 1);
        g.drawImage(heroImg, 0, 0, 16, 16, -8, 0, 16, 16);
        g.restore();
      } else { g.fillStyle = '#ff7ab8'; g.fillRect(x - BODY_W / 2, y - BODY_H, BODY_W, BODY_H); }
    }
    for (const sp of sparks) { g.fillStyle = sp.color; g.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2); }
  }

  function frame(now) {
    if (over) return;
    // A hidden tab pauses the run, since a frame never counts for more than a twentieth of a second.
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Two small steps a frame keep landings exact on a slow Chromebook.
    for (let n = 0; n < 2 && !over; n++) update(dt / 2);
    if (over) return;
    draw();
    if (Math.ceil(left) !== shownLeft || Math.floor(levelTime * 4) !== Math.floor((levelTime - dt) * 4)) { shownLeft = Math.ceil(left); hud(); }
    if (left <= 0) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    over = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', onBlur);
  }
  function finish() {
    if (over) return;
    stop();
    draw();
    onEnd({ game: 'hop', seconds: Math.round(seconds - Math.max(0, left)), level: depth, score, knocked: hearts <= 0 });
  }
  load();
  hud();
  draw();
  raf = requestAnimationFrame(frame);
  // peek and press are for tests/hopper.html, which can look at any level.
  return { stop, finish, peek: () => ({ x: body.x, y: body.y, depth, hearts, score, level }) };
}

// The page -------------------------------------------------------------------------------------------
export async function viewHopper() {
  const [, state] = await Promise.all([refreshSession(), app.store.worldState()]);
  if (!state) { toast('Peak Hopper could not load.', 'error'); return h('p.muted', 'Peak Hopper could not load.'); }
  const student = app.session.student;
  const avatar = { ...defaultAvatar(student.id), ...(student.avatar || {}) };
  const has = (slot) => avatar[slot] && avatar[slot] !== 'none';
  const powers = hopPowers(avatar);
  const root = h('div.quest');
  let run = null;
  app.cleanup = () => { if (run) run.stop(); };

  function lobby(s) {
    const earned = s.mode === 'earned';
    const canPlay = s.mode === 'free' || (earned && s.seconds_left >= 5);
    const mine = s.hop || { level: 0, score: 0 };
    const board = s.hop_board || [];
    clear(root).append(
      h('div.quest-lobby',
        h('section.card.stack.quest-me',
          h('img.avatar-big', { src: avatarURL(avatar, 8), alt: 'Your character' }),
          !s.mode ? h('p', h('strong', '🔒 The games are closed. '), 'Your teacher opens them.')
            : earned ? h('p.quest-time', h('strong', clock(s.seconds_left)), ' of play time')
              : h('p.quest-time', h('strong', 'Open play'), ` · ${clock(s.run_max)} runs`),
          s.mode && h('button.btn.primary.big', { disabled: !canPlay, onclick: play }, canPlay ? '▶ Start a run' : 'No play time yet'),
          earned && !canPlay && h('p.small', `Submit a lesson to earn ${s.mins} minutes. `, h('a', { href: '#/' }, 'Go to your lesson')),
          earned && h('p.muted.small', 'Peak Hopper and Trail Quest share your play time.'),
          h('p.muted.small', 'Move with the arrow keys or A and D. Jump with Space or the up arrow.')),
        h('section.card.stack',
          h('h2', 'Your powers'),
          h('ul.quest-powers', HOP_POWERS.map((pw) => h('li', { class: has(pw.slot) ? 'on' : 'off' },
            h('span.quest-power-icon', pw.icon), h('span', h('strong', pw.name), ` ${pw.does}`), !has(pw.slot) && h('span.quest-lock', '🔒')))),
          HOP_POWERS.some((pw) => !has(pw.slot)) && h('a.btn.small', { href: '#/character' }, 'Get more gear'),
          h('h3', 'How to play'),
          h('ul.quest-how',
            h('li', 'Jump from platform to platform and reach the 🚩 flag. Every level is new, and harder.'),
            h('li', 'Hold jump for a high jump. Tap it for a short hop.'),
            h('li', 'You can jump up through a platform and land on top.'),
            h('li', 'Land on a purple blob to squash it. Do not touch its side, or the spikes.'),
            h('li', 'Beat the ⚡ bar for a speed bonus. Each flag gives a heart back.'))),
        h('section.card.stack',
          h('h2', 'Best climbs'),
          board.length ? h('ol.quest-board', board.map((b) => h('li', { class: b.id === student.id ? 'me' : '' },
            h('img', { src: avatarURL(b.avatar || defaultAvatar(b.id), 2), alt: '' }), h('span', { translate: 'no' }, b.display_name), h('strong', `Level ${b.level} · ${b.score}`))))
            : h('p.muted', 'Nobody has played yet. Be the first!'),
          mine.score > 0 && h('p.small', `Your best: ${mine.score} points · Highest level: ${mine.level}`))),
    );
  }

  async function play() {
    const entry = await attempt(() => app.store.worldEnter());
    if (!entry) { const fresh = await attempt(() => app.store.worldState()); if (fresh) lobby(fresh); return; }
    const heroImg = await loadImage(avatarURL({ ...avatar, pet: 'none' }, 1));
    const canvas = h('canvas.quest-canvas.hop-canvas', { width: VIEW_W, height: VIEW_H, tabindex: '0', 'aria-label': 'Peak Hopper game' });
    const hearts = h('span.quest-hearts');
    const levelBox = h('strong', '1');
    const scoreBox = h('strong', '0');
    const parFill = h('div.quest-par-fill');
    const timeBox = h('strong', clock(entry.run_seconds));
    const note = h('div.quest-note', { 'aria-live': 'polite' });
    const end = h('button.btn.small', { onclick: () => run && run.finish() }, 'End run');
    clear(root).append(h('div.quest-play',
      h('div.quest-hud', hearts, h('span', 'Level ', levelBox), h('span.quest-par', { title: 'Reach the flag before this runs out for a speed bonus' }, '⚡', h('div.quest-par-bar', parFill)),
        h('span', '⭐ ', scoreBox), h('span', '⏱ ', timeBox), end),
      h('div.quest-stage.hop-stage', canvas, note)));
    canvas.focus();
    run = startHop({
      canvas, seed: 1 + Math.floor(Math.random() * 999999), heroImg, seconds: entry.run_seconds, powers,
      onHud: (v) => {
        hearts.textContent = '❤️'.repeat(Math.max(0, v.hearts)) + '🖤'.repeat(Math.max(0, v.max - v.hearts));
        levelBox.textContent = v.depth;
        scoreBox.textContent = v.score;
        parFill.style.width = `${Math.round((v.par / v.parMax) * 100)}%`;
        timeBox.textContent = clock(Math.ceil(v.left));
        timeBox.className = v.left <= 20 ? 'warn' : '';
        note.textContent = v.note;
      },
      onEnd: async (result) => {
        run = null;
        const before = state.hop || { level: 0, score: 0 };
        const after = await attempt(() => app.store.worldRun(result));
        if (after) { state.hop = after.hop; lobby(after); } else render();
        modal((close) => h('div.stack.celebrate',
          h('p.eyebrow', result.knocked ? 'Out of hearts' : 'Run complete'),
          h('h2', `Level ${result.level} · ${result.score} points`),
          after && result.level > before.level && result.level > 1 && h('p.rankup', 'Your highest level yet!'),
          after && result.score > before.score && result.score > 0 && h('p.rankup', 'New personal best!'),
          h('p', after && after.mode === 'earned' ? `${clock(after.seconds_left)} of play time left.` : ''),
          h('div.row.end', h('button.btn.primary', { onclick: close }, 'OK'))));
      },
    });
  }

  lobby(state);
  return h('div.stack', h('div', h('h1', '🏔️ Peak Hopper'), h('p.muted', 'Hop your way up as many levels as you can.')), root);
}
