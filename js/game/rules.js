// Points, ranks, and badges. All derived from a student's record, never stored,
// so changing a rule here updates every student. Grades are deliberately NOT an input:
// everything here is visible to classmates, and grades must stay private.

// step: each step of a lesson whose check passes, counted as the student works, not only at the end.
export const XP = { step: 5, submit: 50, submitUnchecked: 25, approved: 50, stretch: 10, award: 25, rating: 10 };

export const RANKS = [
  { name: 'Spark', xp: 0 },
  { name: 'Doodler', xp: 100 },
  { name: 'Tinkerer', xp: 300 },
  { name: 'Coder', xp: 600 },
  { name: 'Builder', xp: 1000 },
  { name: 'Engineer', xp: 1400 },
  { name: 'Architect', xp: 1800 },
  { name: 'Game Master', xp: 2300 },
];

const ROAD = { platformer: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'], adventure: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'], arcade: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'], mind: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'] };

const any = (...ids) => (r) => ids.some((id) => r.done.has(id));
const all = (ids) => (r) => ids.every((id) => r.done.has(id));

export const BADGES = [
  { id: 'first-draw', icon: '🎨', name: 'First Canvas', desc: 'Finished your first lesson', earned: any('t1') },
  { id: 'memory', icon: '🧠', name: 'Total Recall', desc: 'Learned variables', earned: any('t3') },
  { id: 'decider', icon: '🔀', name: 'The Decider', desc: 'Learned conditionals', earned: any('t5') },
  { id: 'first-game', icon: '⭐', name: 'Game Maker', desc: 'Finished your first full game', earned: any('t6') },
  { id: 'trailblazer', icon: '🥾', name: 'Trailblazer', desc: 'Chose your own road', earned: (r) => !!r.path },
  { id: 'function', icon: '🪄', name: 'Spell Caster', desc: 'Wrote your own functions', earned: any('c1') },
  { id: 'artist', icon: '🖌️', name: 'Pixel Artist', desc: 'Put your own sprite in your game', earned: any('c2') },
  { id: 'loops', icon: '🔁', name: 'Loop Master', desc: 'Used for loops in your game', earned: any('p4', 'a4', 's4', 'm4') },
  { id: 'arrays', icon: '📚', name: 'List Keeper', desc: 'Used arrays and objects', earned: any('p5', 'a5', 's5', 'm5') },
  { id: 'classes', icon: '🏛️', name: 'Blueprint', desc: 'Wrote your own class', earned: any('c3') },
  { id: 'states', icon: '🎬', name: 'The Director', desc: 'Added title and ending screens', earned: any('c4') },
  { id: 'algorithm', icon: '🧩', name: 'Algorithmist', desc: 'Wrote your first real algorithm', earned: any('p8', 'a8', 's8', 'm5', 'c5') },
  { id: 'sorter', icon: '📊', name: 'The Sorter', desc: 'Wrote a sorting algorithm', earned: any('c5') },
  { id: 'composer', icon: '🎵', name: 'Composer', desc: 'Wrote a theme song for your game', earned: any('e2') },
  { id: 'low-poly', icon: '🔺', name: 'Polygon Pioneer', desc: 'Built a whole 3D world', earned: all(['d1', 'd2', 'd3', 'd4', 'd5']) },
  { id: 'high-road', icon: '⛰️', name: 'High Road Hero', desc: 'Finished every High Road lesson', earned: all(ROAD.platformer) },
  { id: 'wild-road', icon: '🌲', name: 'Wild Road Hero', desc: 'Finished every Wild Road lesson', earned: all(ROAD.adventure) },
  { id: 'star-road', icon: '🚀', name: 'Star Road Hero', desc: 'Finished every Star Road lesson', earned: all(ROAD.arcade) },
  { id: 'mind-road', icon: '🤖', name: 'Mind Road Hero', desc: 'Finished every Mind Road lesson', earned: all(ROAD.mind) },
  { id: 'trainer', icon: '📷', name: 'Model Trainer', desc: 'Trained a machine learning model', earned: any('m3') },
  { id: 'beyond', icon: '🌌', name: 'Beyond the Summit', desc: 'Kept going after the Summit', earned: any('p6', 'a6', 's6', 'm6') },
  { id: 'summit', icon: '🏔️', name: 'Summit!', desc: 'Reached the end of the trail', earned: any('c6') },
  // Detours: one badge each, one for the first and one for all four.
  { id: 'off-trail', icon: '🧭', name: 'Off the Trail', desc: 'Took your first detour', earned: any('x1', 't2', 'x2', 'x3', 'x4', 'x5') },
  { id: 'shapes', icon: '📐', name: 'Shape Shifter', desc: 'Finished the Shape Lab detour', earned: any('x1') },
  { id: 'monster', icon: '👾', name: 'Monster Maker', desc: 'Finished the Monster Maker detour', earned: any('t2') },
  { id: 'sound-check', icon: '🔊', name: 'Sound Check', desc: 'Finished the Sound Check detour', earned: any('x2') },
  { id: 'pixel-pal', icon: '🐾', name: 'Pixel Pal', desc: 'Finished the Pixel Pal detour', earned: any('x3') },
  { id: 'beat', icon: '🎶', name: 'Beat Maker', desc: 'Finished the Background Beat detour', earned: any('x4') },
  { id: 'mask', icon: '🎭', name: 'Masquerade', desc: 'Finished the Face Mask detour', earned: any('x5') },
  { id: 'explorer', icon: '🗺️', name: 'Explorer', desc: 'Finished every detour', earned: all(['x1', 't2', 'x2', 'x3', 'x4', 'x5']) },
  { id: 'stretch-5', icon: '💪', name: 'Stretching Out', desc: 'Finished 5 stretch goals', earned: (r) => r.stretch >= 5 },
  { id: 'stretch-20', icon: '🏋️', name: 'Going Further', desc: 'Finished 20 stretch goals', earned: (r) => r.stretch >= 20 },
  { id: 'shared-sprite', icon: '🎁', name: 'Sprite Sharer', desc: 'Shared a sprite with your class', earned: (r) => r.spritesShared > 0 },
  { id: 'published', icon: '🕹️', name: 'Published', desc: 'Shared a game in the Arcade', earned: (r) => r.shared > 0 },
];

/** Badges only a teacher can hand out, for things code can't detect. */
export const TEACHER_BADGES = [
  // These two are also given by the Arcade itself, to whoever made the most-liked game.
  { id: 'arcade-champ', icon: '🏆', name: 'Arcade Champion', desc: 'Made the most-liked game in the whole Arcade' },
  { id: 'class-champ', icon: '👑', name: 'Class Champion', desc: 'Made the most-liked game in your class' },
  { id: 'helper', icon: '🤝', name: 'Helping Hand', desc: 'Helped a classmate get unstuck' },
  { id: 'debugger', icon: '🔍', name: 'Bug Detective', desc: 'Tracked down a tricky bug' },
  { id: 'creative', icon: '✨', name: 'Bright Idea', desc: 'Did something creative and surprising' },
  { id: 'persistent', icon: '🧗', name: 'Never Quit', desc: 'Kept going when it got hard' },
  { id: 'teamwork', icon: '🎮', name: 'Great Playtester', desc: 'Gave useful, kind feedback' },
];

export const badgeById = (id) => BADGES.find((b) => b.id === id) || TEACHER_BADGES.find((b) => b.id === id);

/** Turn a student's record into XP, rank, and badges. `s` comes from classBoard(). */
export const isBonus = (a) => /^xp:\d{1,3}$/.test(String(a && a.badge_id));
export const bonusOf = (a) => (isBonus(a) ? Math.min(100, Number(String(a.badge_id).slice(3))) : 0);

export function statsFor(s) {
  const works = s.works || [];
  const done = new Set(works.filter((w) => w.status === 'submitted' || w.status === 'approved' || w.status === 'returned').map((w) => w.lesson_id));
  let xp = 0;
  let stretch = 0;
  for (const w of works) {
    // The app's own step checks, not a teacher's grade. Counted for lessons still in progress too.
    xp += Math.min(w.checks_passed || 0, 12) * XP.step;
    if (w.status === 'in_progress') continue;
    xp += w.auto_ok ? XP.submit : XP.submitUnchecked;
    if (w.status === 'approved') xp += XP.approved;
    const n = Math.min(w.stretch_done || 0, 3);
    xp += n * XP.stretch;
    stretch += n;
  }
  // An award is a badge from the teacher, or bonus XP ("xp:25"): given by the teacher, or earned by a
  // class wizard for helping. Neither comes from a grade.
  const all = s.awards || [];
  const awards = all.filter((a) => !isBonus(a));
  xp += awards.length * XP.award;
  xp += all.filter(isBonus).reduce((sum, a) => sum + bonusOf(a), 0);
  // Telling the teacher what you thought of a lesson earns a little, whatever you said.
  xp += (s.rated || 0) * XP.rating;
  const record = { done, path: s.path, stretch, spritesShared: s.sprites_shared || 0, shared: works.filter((w) => w.shared).length };
  const earned = BADGES.filter((b) => b.earned(record)).map((b) => b.id);
  const awarded = awards.map((a) => a.badge_id);
  let rankIndex = 0;
  RANKS.forEach((r, i) => { if (xp >= r.xp) rankIndex = i; });
  const rank = RANKS[rankIndex];
  const next = RANKS[rankIndex + 1] || null;
  return {
    xp, rank, rankIndex, next, done,
    badges: [...new Set([...earned, ...awarded])],
    toNext: next ? (xp - rank.xp) / (next.xp - rank.xp) : 1,
  };
}

/** Lessons completed for gating progress. "returned" still counts: students keep moving. */
export const isDone = (w) => w && w.status !== 'in_progress';

/**
 * Recent wins across a class, newest first. Replays each student's lessons in the order they
 * were turned in to find when each badge and rank was reached. Badges a teacher gave have dates.
 */
export function recentAchievements(board, days = 7) {
  const cutoff = Date.now() - days * 86400000;
  const events = [];
  for (const s of board) {
    const add = (when, priority, icon, text) => {
      const time = Date.parse(when);
      if (time >= cutoff) events.push({ student_id: s.id, name: s.display_name, avatar: s.avatar, time, priority, icon, text });
    };
    const turnedIn = (s.works || []).filter((w) => w.status !== 'in_progress' && w.submitted_at).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
    let before = statsFor({ works: [], awards: [], path: null });
    turnedIn.forEach((w, i) => {
      const works = turnedIn.slice(0, i + 1);
      const onRoad = works.some((x) => /^[pasm]\d/.test(x.lesson_id));
      const now = statsFor({ works, awards: [], path: onRoad ? s.path : null });
      for (const id of now.badges.filter((b) => !before.badges.includes(b))) add(w.submitted_at, 2, badgeById(id).icon, `earned ${badgeById(id).name}`);
      if (now.rankIndex > before.rankIndex) add(w.submitted_at, 3, '⬆️', `reached ${now.rank.name} rank`);
      before = now;
    });
    for (const a of s.awards || []) {
      if (a.created_at && isBonus(a)) add(a.created_at, 3, '✨', a.note === 'Helped a classmate' ? 'helped a classmate' : `earned ${bonusOf(a)} bonus XP`);
      else if (a.created_at) add(a.created_at, 3, badgeById(a.badge_id)?.icon || '🏅', `earned ${badgeById(a.badge_id)?.name || 'a badge'}`);
    }
  }
  return events.sort((a, b) => b.time - a.time || b.priority - a.priority);
}

/**
 * What a student should be told about their teacher's feedback.
 *   returned: lessons the teacher sent back, which are still waiting to be fixed.
 *   fresh:    graded lessons whose feedback this browser has not shown yet (`seen` maps a work's id
 *             to the `graded_at` it last showed). With no record at all, nothing counts as new, so a
 *             first visit doesn't announce a year of old feedback.
 */
export function noticesFrom(works, seen) {
  const list = Array.isArray(works) ? works : [];
  const returned = list.filter((w) => w.status === 'returned');
  const known = seen && typeof seen === 'object' ? seen : null;
  const fresh = known ? list.filter((w) => w.status !== 'returned' && w.grade && w.grade.graded_at && known[w.id] !== w.grade.graded_at) : [];
  const stamp = {};
  for (const w of list) if (w.grade && w.grade.graded_at) stamp[w.id] = w.grade.graded_at;
  return { returned, fresh, stamp };
}
