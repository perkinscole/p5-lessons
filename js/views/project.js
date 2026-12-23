// The class display: what a teacher projects during student-led work time.
// Everything here is safe to show the room: no scores, feedback, or emails.
import { h, clear, modal, toast, attempt } from '../ui.js';
import { app, go } from '../main.js';
import { readButton } from '../settings.js';
import { getLesson, allLessons, workKey } from '../curriculum/engine.js';
import { PATHS, STAGES, stageOf, isSideTrail, sequence } from '../curriculum/graph.js';
import { alignmentFor, coverage, standardByCode } from '../curriculum/alignment.js';
import { bigQuestionFor } from '../curriculum/big.js';
import { recentAchievements } from '../game/rules.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { planRace, paintRace, placeTags } from '../game/raceworld.js';
import { standingOn } from './map.js';
import { lessonSlots, allSlots } from '../curriculum/classroom.js';
import { helpCard } from './feedback.js';
import { chime } from '../celebrate.js';
import { classDue, dueInfo, pastDue, slotLabel } from '../curriculum/due.js';
import { crewColors, crewOn, gatherCrews, bannerOf, rankTeams } from '../game/crew.js';
import { bannerEl, teamBoard } from './crew.js';

// Students with an open "I'm stuck" request, so their character can wave on the display.
let needsHelp = new Set();

const todayKey = () => new Date().toLocaleDateString('en-CA');
const shortCode = (code) => code.replace('6-8.', '');
const emptyPlan = () => ({ day: todayKey(), question: '', focus: '', standards: [], timer_end: '', lesson: '', lessons: [] });
/** A saved plan only counts on the day it was made. */
const currentPlan = (saved) => (saved && saved.day === todayKey() ? { ...emptyPlan(), ...saved } : emptyPlan());

/** Lessons students are on right now, most common first. */
export function lessonsInUse(board) {
  const counts = new Map();
  for (const s of board) {
    const id = standingOn(s);
    if (!isSideTrail(id)) counts.set(id, (counts.get(id) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n }));
}

/** The big question of the lesson most of the class is on: what today is really about. */
function suggestedQuestion(lessons) {
  for (const { id } of lessons) if (bigQuestionFor(id)) return { q: bigQuestionFor(id), id };
  return null;
}

function autoStandards(lessons) {
  const codes = [];
  for (const { id } of lessons) {
    const a = alignmentFor(id);
    for (const c of [...a.anchor, ...a.support]) if (!codes.includes(c)) codes.push(c);
    if (codes.length >= 3) break;
  }
  return codes.slice(0, 3);
}

// One column per stage of the trail. Beyond the Summit is grouped into one.
const COLUMNS = [
  ...STAGES.filter((st) => !st.beyond).map((st) => ({ key: st.id, name: st.mapName || st.name })),
  { key: 'beyond', name: 'Beyond' },
];
const columnOf = (id) => {
  const st = stageOf(id);
  return st.beyond ? 'beyond' : st.id;
};

// What the race is showing right now: its stops, and who stands at each. Kept so the world can be
// laid out again whenever the panel changes size, without asking the server.
let race = null;
// Where each student was standing the last time the race was drawn, so a student who has moved on
// can be shown walking there.
let spots = new Map();
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Lay the race out for the panel as it is now: plan the little world, paint the land, and put each
 * character, name and sign where the plan says. With `walk`, a student who has moved to another
 * stop since last time walks there from where they stood.
 */
function settle(root, walk) {
  const el = root.querySelector('.pj-race');
  const canvas = el && el.querySelector('canvas.pj-world');
  if (!canvas || !race) return;
  const W = Math.round(el.clientWidth);
  const H = Math.round(el.clientHeight);
  if (W < 80 || H < 80) return;
  const plan = planRace(race.groups.map((g) => g.map((s) => s.display_name)), W, H, { maxSize: window.innerHeight * 0.16, seed: race.seed });
  const theme = document.documentElement.dataset.theme;
  const night = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * ratio || canvas.height !== H * ratio) { canvas.width = W * ratio; canvas.height = H * ratio; }
  const g = canvas.getContext('2d');
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  paintRace(g, plan, { W, H, look: race.stops.map((st) => ({ hue: st.hue, kind: st.kind })), night, plain: theme === 'contrast' });

  // Signs go on the front of each terrace, as wide as the terrace is on screen.
  el.querySelectorAll('.pj-sign').forEach((sign, i) => {
    const t = plan.terraces[i];
    const mid = plan.project(t.sign.x, t.sign.y, t.sign.z);
    const wide = plan.project(t.x1, t.sign.y, t.sign.z).x - plan.project(t.x0, t.sign.y, t.sign.z).x;
    sign.style.left = `${mid.x}px`;
    sign.style.top = `${mid.y}px`;
    sign.style.setProperty('--u', `${mid.s}px`);
    sign.style.maxWidth = `${Math.max(20, wide - 4)}px`;
    // A name cut down to a letter or two says nothing, so a narrow terrace shows its number alone.
    sign.classList.toggle('tight', wide < mid.s * 2.6);
  });
  // Characters stand where the plan says, nearer ones in front of farther ones.
  const now = new Map();
  // Walks start after the name tags are placed, which has to measure everyone standing still.
  const walks = [];
  el.querySelectorAll('.pj-person[data-id]').forEach((chip) => {
    const slot = (plan.slots[Number(chip.dataset.stop)] || [])[Number(chip.dataset.place)];
    if (!slot) return;
    chip.style.left = `${slot.sx}px`;
    chip.style.top = `${slot.sy}px`;
    chip.style.setProperty('--ph', `${slot.h}px`);
    chip.style.setProperty('--wide', `${slot.wide * slot.h}px`);
    chip.style.zIndex = String(2000 - Math.round(slot.far * 40));
    const look = race.stops[Number(chip.dataset.stop)] || {};
    if (look.hue !== null && look.hue !== undefined) chip.style.setProperty('--hue', String(look.hue));
    if (look.kind) chip.dataset.kind = look.kind;
    const here = { x: slot.sx, y: slot.sy, stop: chip.dataset.stop };
    now.set(chip.dataset.id, here);
    const was = spots.get(chip.dataset.id);
    if (!walk || !was || was.stop === here.stop || still()) return;
    walks.push({ chip, dx: was.x - here.x, dy: was.y - here.y });
  });
  spots = now;
  spreadTags(el, W, H);
  walks.forEach(({ chip, dx, dy }) => {
    // A pace that makes a short hop quick and a long climb take a few seconds.
    const seconds = Math.max(1.4, Math.min(5, Math.hypot(dx, dy) / 140));
    chip.classList.add('walking');
    chip.style.transition = 'none';
    chip.style.transform = `translate(${dx}px, ${dy}px)`;
    chip.getBoundingClientRect();
    chip.style.transition = `transform ${seconds}s linear`;
    chip.style.transform = '';
    const done = () => { chip.classList.remove('walking'); chip.style.transition = ''; chip.removeEventListener('transitionend', arrived); };
    // Only the chip's own walk ending counts: other transitions inside it bubble up here too.
    const arrived = (e) => { if (e.target === chip && e.propertyName === 'transform') done(); };
    chip.addEventListener('transitionend', arrived);
    setTimeout(done, seconds * 1000 + 300);
  });
}

/**
 * Lift name tags that would cover another tag or a face, and join each moved tag to its character
 * with a thin line. Names stay on screen the whole time; they just stop hiding each other.
 */
function spreadTags(el, W, H) {
  const base = el.getBoundingClientRect();
  const chips = [...el.querySelectorAll('.pj-person[data-id]')].filter((c) => c.querySelector('span') && c.querySelector('img'));
  for (const chip of chips) { chip.querySelector('span').style.translate = ''; const lead = chip.querySelector('.pj-lead'); if (lead) lead.hidden = true; }
  const boxes = chips.map((chip) => {
    const t = chip.querySelector('span').getBoundingClientRect();
    const i = chip.querySelector('img').getBoundingClientRect();
    // The picture is the character and then room for a pet. The head is the upper middle of the character.
    const head = { x0: i.left - base.left + i.width * (4 / 24), x1: i.left - base.left + i.width * (12 / 24), y0: i.top - base.top + i.height * 0.12, y1: i.top - base.top + i.height * 0.58 };
    return { tag: { x: t.left - base.left, y: t.top - base.top, w: t.width, h: t.height }, head, chipBox: chip.getBoundingClientRect() };
  });
  // Raised-hand badges are kept clear too: a tag must not hide who is asking for help.
  const hands = [...el.querySelectorAll('.pj-person[data-id] .pj-hand')].map((b) => { const r = b.getBoundingClientRect(); return { x0: r.left - base.left, y0: r.top - base.top, x1: r.right - base.left, y1: r.bottom - base.top }; });
  const moves = placeTags(boxes.map((b) => b.tag), [...boxes.map((b) => b.head), ...hands], W, H);
  chips.forEach((chip, n) => {
    const { dx, dy } = moves[n];
    if (!dx && !dy) return;
    const { tag, head, chipBox } = boxes[n];
    chip.querySelector('span').style.translate = `${dx}px ${dy}px`;
    // A line from under the tag to the top of its own head, when it has moved far enough to need one.
    const lead = chip.querySelector('.pj-lead');
    const x1 = tag.x + dx + tag.w / 2; const y1 = tag.y + dy + tag.h;
    const x2 = (head.x0 + head.x1) / 2; const y2 = head.y0;
    const long = Math.hypot(x2 - x1, y2 - y1);
    if (!lead || long < tag.h * 0.5) return;
    lead.hidden = false;
    lead.style.left = `${x1 - (chipBox.left - base.left)}px`;
    lead.style.top = `${y1 - (chipBox.top - base.top)}px`;
    lead.style.width = `${long}px`;
    lead.style.rotate = `${Math.atan2(y2 - y1, x2 - x1)}rad`;
  });
}

// Each step has its own colour, with neighbours far apart, so it is plain from the back of the room which block someone is on.
const STEP_HUES = [205, 28, 275, 140, 340, 52, 178, 310, 95, 232];
const sameDay = (iso) => !!iso && new Date(iso).toLocaleDateString('en-CA') === todayKey();
// A student who asked for help turns red and raises a hand, with a red hand over their head. The
// teacher asked for this to be plain from across the room. What they wrote stays off the projector.
// A student with a date behind them and the work not handed in has a clock on their name tag. The
// teacher asked for it after first seeing counts only. It is quieter than the raised hand on purpose.
let lateOnes = new Map();
// The teacher can turn the clocks off, for a day when the display should not point anyone out. The
// choice is kept in this browser only; the Due dates strip and its counts stay either way.
const MARKS = 'pixeltrail.duemarks';
const marksOn = () => { try { return localStorage.getItem(MARKS) !== 'off'; } catch (_) { return true; } };
const lateTitle = (s) => `Past due: ${lateOnes.get(s.id).map((x) => slotLabel(x)).join(', ')}`;
// Teams students picked: a student in one has a dot in the team's colour on their name tag, and
// teammates stand together (gatherCrews). `crewTint` is student id to colour, set by each panel.
let crewTint = new Map();
const tintCrews = (board, lessonOf) => {
  const colors = crewColors(board);
  crewTint = new Map(board.filter((s) => s.crew && colors.has(s.crew.id) && crewOn(s, lessonOf(s))).map((s) => [s.id, colors.get(s.crew.id)]));
};
// Two more choices of the teacher's, kept in this browser like the past-due marks and off unless
// turned on: the display takes turns between the trail and the team board, and the Teams line
// under the trail lists every team in order with its team XP.
const TURNS = 'pixeltrail.teamturns';
const SCORES = 'pixeltrail.teamscores';
const kept = (key) => { try { return localStorage.getItem(key) === 'on'; } catch (_) { return false; } };
const flip = (key) => { try { localStorage.setItem(key, kept(key) ? 'off' : 'on'); } catch (_) { toast('This browser would not keep that choice.'); } };
// Seconds the trail shows, then seconds the team board shows, while taking turns.
const TURN_TRAIL = 45;
const TURN_TEAMS = 15;
/** The teams on the trail right now, each named under its banner; with scores on, every team in order with its team XP. */
const teamsStrip = (board) => {
  const all = rankTeams(board);
  if (kept(SCORES) && all.length) {
    return h('div.pj-teams.scores', h('strong', 'Team XP:'), all.map((t, i) => h('span.pj-team', { style: `--bc:${t.banner.hex}`, translate: 'no' }, h('b.pj-rank', i ? String(i + 1) : '🏆'), bannerEl(t.banner, '.tiny'), t.name, h('b.pj-xp', `${t.xp} XP`))));
  }
  const here = all.filter((t) => t.members.some((s) => crewTint.has(s.id)));
  return here.length ? h('div.pj-teams', h('strong', 'Teams:'), here.map((t) => h('span.pj-team', { style: `--bc:${t.banner.hex}`, translate: 'no' }, bannerEl(t.banner, '.tiny'), t.name))) : null;
};
const personChip = (s, stop, place) => {
  const asking = needsHelp.has(s.id);
  const late = lateOnes.has(s.id);
  return h('div.pj-person', { translate: 'no', 'data-id': s.id, 'data-stop': String(stop), 'data-place': String(place), class: `${asking ? 'needs-help' : ''} ${late ? 'past-due' : ''} ${crewTint.has(s.id) ? 'in-crew' : ''}`, title: late ? `${s.display_name}. ${lateTitle(s)}` : s.display_name, style: `${s.path ? `--road:${PATHS[s.path].color};` : ''}${crewTint.has(s.id) ? `--crew:${crewTint.get(s.id)}` : ''}` || null },
    // The size is given up front, so the layout is right before the picture has loaded.
    h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 3, { hand: asking }), width: 72, height: 48, alt: '' }),
    h('span', crewTint.has(s.id) && bannerEl(bannerOf(s.crew), '.tiny'), late ? '⏰ ' : '', s.display_name),
    h('i.pj-lead', { hidden: true, 'aria-hidden': 'true' }),
    asking && h('b.pj-hand', { 'aria-label': 'asked for help' }, '✋'));
};

/**
 * The lesson most of the class is on, as a race: each step is a stop, and each student stands at
 * the furthest step they have reached. Students who submit it today cross the finish.
 */
function raceWorld(stops, at, busiest, lessonId) {
  // The land is picked from the lesson and the day, so it stays put through a class and is a
  // different walk tomorrow.
  let seed = 7;
  for (const ch of `${lessonId}|${todayKey()}`) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) | 0;
  race = {
    seed: Math.abs(seed) % 100000 + 1,
    stops: stops.map((st) => ({ hue: typeof st.key === 'number' ? STEP_HUES[st.key % STEP_HUES.length] : null, kind: typeof st.key === 'number' ? '' : st.key })),
    groups: stops.map((st) => at.get(st.key)),
  };
  return h('div.pj-race.pj-world3d',
    h('canvas.pj-world', { 'aria-hidden': 'true' }),
    stops.map((st, i) => {
      const here = at.get(st.key);
      const busy = typeof st.key === 'number' && here.length > 0 && here.length === busiest;
      return h('div.pj-sign', { class: `${typeof st.key === 'number' ? '' : st.key} ${busy ? 'busy' : ''}`, style: race.stops[i].hue === null ? null : `--hue:${race.stops[i].hue}`, title: st.label },
        h('b.pj-stop-mark', st.mark), h('span.pj-stop-label', st.label));
    }),
    stops.map((st, i) => at.get(st.key).map((s, k) => personChip(s, i, k))));
}

/**
 * Focus mode: the trail's stretches are whole lessons the teacher chose, and each student stands on
 * the lesson they are on. The teacher asked for this for when a class has spread out over several
 * lessons and one lesson's steps no longer show most of the room. Lessons are numbered as in the
 * gradebook, so one stretch covers the same lesson on every road.
 */
// Due dates from the Assignments screen. The strip shows what is due and how many still have to hand
// it in: red is past due, orange today, blue the next week. Names open only on a press, so the
// projector shows counts and the teacher can still see who.
let dueDates = {};
const dueTag = (info) => (info && info.kind !== 'later' ? h('span.due-tag', { class: `due-${info.kind}` }, info.label) : null);
const dueOfLesson = (id) => allSlots().filter((x) => x.ids.includes(id)).map((slot) => dueInfo(dueDates[slot.key])).find(Boolean) || null;
// A card of its own on the right of the display, as in the teacher's Scratch Quest: one row for each
// dated lesson with a count. Names stay off the projector until a row is pressed.
function dueCard(board) {
  const rows = classDue(dueDates, board);
  if (!rows.length) return null;
  return h('section.pj-panel.pj-due-card', h('h2', '⏰ Due dates'), h('div.pj-due', rows.map((r) => h('button.pj-due-row', {
    class: `due-${r.info.kind}`, type: 'button', title: r.left.length ? 'See who still has to hand it in' : 'Everyone has handed it in',
    onclick: () => modal((close) => h('div.stack',
      h('h2', r.slot.fork ? r.slot.title : `Lesson ${r.slot.n}: ${r.slot.title}`),
      h('p', h('span.due-tag', { class: `due-${r.info.kind}` }, r.info.label)),
      r.left.length ? [h('p.muted', `${r.left.length} still to hand it in:`), h('ul.due-names', { translate: 'no' }, r.left.map((s) => h('li', s.display_name)))] : h('p', 'Everyone has handed it in.'),
      h('div.row.end', h('button.btn.primary', { onclick: close }, 'Done')))),
  }, h('b', r.slot.fork ? r.slot.title : `${r.slot.n} · ${r.slot.title}`), h('span.due-tag', r.info.label), h('span.pj-due-left', r.left.length ? `${r.left.length} to hand in` : '✓ all in')))));
}

function focusPanel(board, numbers, focus) {
  const slots = lessonSlots().filter((x) => numbers.includes(x.n));
  const first = slots[0].n; const last = slots[slots.length - 1].n;
  const stops = [
    { key: 'start', mark: '▶', label: 'Earlier lessons' },
    ...slots.map((x, i) => { const d = dueInfo(dueDates[x.key]); return { key: i, mark: String(x.n), label: d && d.kind !== 'later' ? `${x.title} · ${d.label}` : x.title }; }),
    { key: 'finish', mark: '🏁', label: 'Further on' },
  ];
  const at = new Map(stops.map((st) => [st.key, []]));
  const others = [];
  const numberOf = (s) => { const id = standingOn(s); const slot = lessonSlots.all.find((x) => x.ids.includes(id)); return slot ? slot.n : 0; };
  for (const s of board) {
    const n = numberOf(s);
    const i = slots.findIndex((x) => x.n === n);
    if (i >= 0) at.get(i).push(s);
    else if (n && n < first) at.get('start').push(s);
    else if (n > last) at.get('finish').push(s);
    else others.push({ s, n });
  }
  const here = slots.reduce((a, _, i) => a + at.get(i).length, 0);
  const busiest = Math.max(...slots.map((_, i) => at.get(i).length));
  // Teammates are on the same lesson already, so here they only need to stand side by side.
  tintCrews(board, standingOn);
  gatherCrews(at, (s) => (crewTint.has(s.id) ? s.crew.id : ''), ['start', 'finish']);
  const range = slots.length === 1 ? `Lesson ${first}` : slots.length === last - first + 1 ? `Lessons ${first} to ${last}` : `Lessons ${slots.map((x) => x.n).join(', ')}`;
  return h('section.pj-panel.pj-race-panel',
    h('div.pj-race-head',
      h('h2', `Today: ${range}`),
      h('span.pj-sub', `${here} on these lessons · ${at.get('start').length} earlier · ${at.get('finish').length} further on`)),
    focus.length > 0 && h('ul.pj-race-focus', focus.map((x) => h('li', x))),
    raceWorld(stops, at, busiest, `focus${numbers.join('.')}`),
    teamsStrip(board),
    others.length > 0 && h('div.pj-others', h('strong', 'On other lessons:'),
      others.map(({ s, n }) => h('span.pj-other', { class: `${needsHelp.has(s.id) ? 'needs-help' : ''} ${lateOnes.has(s.id) ? 'past-due' : ''}`, title: lateOnes.has(s.id) ? lateTitle(s) : null }, h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 2), alt: '' }), lateOnes.has(s.id) ? '⏰ ' : '', `${s.display_name} · ${n ? `Lesson ${n}` : getLesson(standingOn(s)).title}`))),
  );
}

function racePanel(board, lessons, focus, picked) {
  const main = lessons[0];
  if (!main) return h('section.pj-panel.pj-race-panel', h('h2', 'Today'), h('p.pj-sub', 'Nobody has started yet. Open Home to begin.'));
  // Students may be in two versions of a lesson that was rewritten during the term. The trail shows
  // the steps of the version most of them are in; anyone in the other stands about as far along.
  // Someone who has not started yet will get the newest, which also wins a tie.
  const versions = new Map([[main.id, 0]]);
  for (const s of board) {
    const w = s.works.find((x) => x.lesson_id === main.id);
    const mine = w ? (w.status === 'in_progress' ? workKey(w) : '') : standingOn(s) === main.id ? main.id : '';
    if (mine) versions.set(mine, (versions.get(mine) || 0) + 1);
  }
  const key = [...versions].sort((a, b) => b[1] - a[1])[0][0];
  const lesson = getLesson(key);
  const last = lesson.steps.length - 1;
  const stepOf = (w) => {
    const step = Number(w.step_at) || 0;
    return Math.min(workKey(w) === key ? step : Math.round((step / getLesson(workKey(w)).steps.length) * lesson.steps.length), last);
  };
  const stops = [
    { key: 'start', mark: '▶', label: 'Not started' },
    ...lesson.steps.map((st, i) => ({ key: i, mark: String(i + 1), label: st.title })),
    { key: 'finish', mark: '🏁', label: 'Submitted' },
  ];
  const at = new Map(stops.map((st) => [st.key, []]));
  const others = [];
  for (const s of board) {
    const w = s.works.find((x) => x.lesson_id === main.id);
    const handedIn = w && (w.status === 'submitted' || w.status === 'approved');
    if (picked && w) at.get(handedIn ? 'finish' : stepOf(w)).push(s);
    else if (standingOn(s) === main.id) {
      if (!w) at.get('start').push(s);
      else if (handedIn) at.get('finish').push(s);
      else at.get(stepOf(w)).push(s);
    } else if (handedIn && sameDay(w.submitted_at)) at.get('finish').push(s);
    else others.push(s);
  }
  const working = lesson.steps.reduce((a, _, i) => a + at.get(i).length, 0);
  const notStarted = at.get('start').length;
  // Counted first, then teams gather: a team stands at the step of its member furthest back.
  tintCrews(board, () => main.id);
  gatherCrews(at, (s) => (crewTint.has(s.id) ? s.crew.id : ''), ['finish']);
  const busiest = Math.max(...lesson.steps.map((_, i) => at.get(i).length));
  const where = (s) => {
    const id = standingOn(s);
    const n = sequence(s.path).indexOf(id) + 1;
    return n ? `Lesson ${n}` : getLesson(id).title;
  };
  return h('section.pj-panel.pj-race-panel',
    h('div.pj-race-head',
      h('h2', `Today: ${lesson.title}`, ' ', dueTag(dueOfLesson(main.id))),
      h('span.pj-sub', `${working} working · ${at.get('finish').length} submitted · ${notStarted} not started`)),
    focus.length > 0 && h('ul.pj-race-focus', focus.map((x) => h('li', x))),
    // The race is a little block world seen at an angle: a staircase of terraces, one for each step,
    // with the finish at the top. The land is painted on the canvas, and the signs and characters
    // are placed over it by settle().
    raceWorld(stops, at, busiest, main.id),
    teamsStrip(board),
    others.length > 0 && h('div.pj-others', h('strong', 'On other lessons:'),
      others.map((s) => h('span.pj-other', { class: `${needsHelp.has(s.id) ? 'needs-help' : ''} ${lateOnes.has(s.id) ? 'past-due' : ''}`, title: lateOnes.has(s.id) ? lateTitle(s) : null }, h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 2), alt: '' }), lateOnes.has(s.id) ? '⏰ ' : '', `${s.display_name} · ${where(s)}`))),
  );
}

function achievements(board) {
  // At most two per student, so the feed celebrates more of the class.
  const shown = new Map();
  const items = recentAchievements(board).filter((a) => {
    shown.set(a.student_id, (shown.get(a.student_id) || 0) + 1);
    return shown.get(a.student_id) <= 2;
  }).slice(0, 6);
  if (!items.length) return h('p.pj-empty', 'New achievements show up here.');
  return h('ul.pj-feed', items.map((a) => h('li',
    h('img', { src: avatarURL(a.avatar || defaultAvatar(a.student_id), 2), alt: '' }),
    h('span.pj-icon', a.icon),
    h('span', h('strong', a.name), ` ${a.text}`))));
}

function openSetup(plan, lessons, onSave) {
  const suggested = suggestedQuestion(lessons);
  const q = h('textarea', { rows: 2, maxlength: 200, value: plan.question, placeholder: suggested ? `Blank uses: ${suggested.q}` : 'Type a question' });
  const focus = h('textarea', { rows: 3, maxlength: 300, value: plan.focus, placeholder: 'Optional. One item per line, shown above the race.' });
  const endValue = plan.timer_end ? new Date(plan.timer_end) : null;
  const pad = (n) => String(n).padStart(2, '0');
  // Which lesson the race shows. Left on automatic, it is the one most students are on.
  const inUse = new Set(lessons.map((l) => l.id));
  const lessonPick = h('select', { translate: 'no' },
    h('option', { value: '' }, 'Automatic: the lesson most students are on'),
    h('optgroup', { label: 'Students are on' }, lessons.map((l) => h('option', { value: l.id, selected: plan.lesson === l.id }, `${getLesson(l.id).title} · ${l.n}`))),
    h('optgroup', { label: 'Every lesson' }, allLessons().filter((l) => !inUse.has(l.id) && !isSideTrail(l.id)).map((l) => h('option', { value: l.id, selected: plan.lesson === l.id }, l.title))));
  // Focus mode: tick lessons and the display shows who is on each of them, in place of one lesson's steps.
  const chosen = new Set(plan.lessons || []);
  const onNow = new Set(lessons.map((l) => (lessonSlots.all.find((x) => x.ids.includes(l.id)) || {}).n).filter(Boolean));
  const boxes = lessonSlots.all.map((x) => ({ n: x.n, box: h('input', { type: 'checkbox', checked: chosen.has(x.n) }), title: x.title, on: onNow.has(x.n) }));
  const focusPick = h('details.pj-focus-pick', { open: chosen.size > 0 },
    h('summary', 'Focus mode: show several lessons'),
    h('p.muted.small', 'Tick lessons and the display shows who is on each one. Leave all blank for one lesson\'s steps.'),
    h('div.row', h('button.btn.small', { type: 'button', onclick: () => { for (const b of boxes) b.box.checked = b.on; } }, 'Lessons students are on'),
      h('button.btn.small', { type: 'button', onclick: () => { for (const b of boxes) b.box.checked = false; } }, 'Clear')),
    h('div.pj-focus-list', boxes.map((b) => h('label.check', { class: b.on ? 'on-now' : '', title: b.title }, b.box, h('span', { translate: 'no' }, `${b.n}. ${b.title}`)))));
  const end = h('input', { type: 'time', value: endValue ? `${pad(endValue.getHours())}:${pad(endValue.getMinutes())}` : '' });
  const setIn = (mins) => { const d = new Date(Date.now() + mins * 60000); end.value = `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const taught = coverage().filter((c) => c.anchor.length || c.support.length);
  const picks = [0, 1, 2].map((i) => h('select', { 'aria-label': `Standard ${i + 1}` },
    h('option', { value: '' }, i === 0 ? 'Automatic' : 'None'),
    taught.map((c) => h('option', { value: c.code, selected: plan.standards[i] === c.code }, `${shortCode(c.code)}: ${c.text.slice(0, 60)}`))));
  modal((close) => h('form.stack', {
    onsubmit: async (e) => {
      e.preventDefault();
      let timer = '';
      if (end.value) {
        const [hh, mm] = end.value.split(':').map(Number);
        const d = new Date();
        d.setHours(hh, mm, 0, 0);
        timer = d.toISOString();
      }
      const next = { day: todayKey(), question: q.value.trim(), focus: focus.value.trim(), standards: picks.map((p) => p.value).filter(Boolean), timer_end: timer, lesson: lessonPick.value, lessons: boxes.filter((b) => b.box.checked).map((b) => b.n).slice(0, 12) };
      close();
      onSave(next);
    },
  },
  h('h2', 'Set up today'),
  h('label.field', h('span', 'Class ends at'), end),
  h('div.row', [30, 45, 60].map((m) => h('button.btn.small', { type: 'button', onclick: () => setIn(m) }, `${m} min from now`))),
  h('label.field', h('span', 'Lesson to show'), lessonPick),
  focusPick,
  h('label.field', h('span', 'What to work on'), focus),
  h('label.field', h('span', 'Question of the day'), q),
  h('div.field', h('span', 'Standards for today'), picks),
  h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Cancel'), h('button.btn.primary', { type: 'submit' }, 'Save'))), { wide: false });
}

export async function viewProject(main, classId) {
  const [cls, firstBoard, savedPlan, due] = await Promise.all([app.store.getClass(classId), app.store.classBoard(classId), app.store.getClassPlan(classId), app.store.classDue(classId).catch(() => ({}))]);
  dueDates = due || {};
  if (!cls) throw new Error('That class was not found.');
  let board = firstBoard;
  let plan = currentPlan(savedPlan);

  const clock = h('div.pj-clock', { 'aria-live': 'off' });
  const panels = h('div.pj-panels');

  const savePlan = async (next) => {
    plan = next;
    draw();
    tick();
    await attempt(() => app.store.saveClassPlan(classId, next));
  };

  function tick() {
    if (!plan.timer_end) {
      clear(clock).append(h('button.pj-set', { onclick: setup }, 'Set timer'));
      clock.className = 'pj-clock';
      return;
    }
    const left = Math.round((new Date(plan.timer_end).getTime() - Date.now()) / 1000);
    const over = left <= 0;
    const m = Math.floor(Math.max(left, 0) / 60);
    const s = String(Math.max(left, 0) % 60).padStart(2, '0');
    clock.className = `pj-clock ${over ? 'over' : left <= 180 ? 'soon' : ''}`;
    clear(clock).append(
      h('div.pj-time', over ? 'Time!' : `${m}:${s}`),
      h('div.pj-time-note', over ? 'Save and submit' : left <= 180 ? 'Save your work' : 'left in class'),
      h('button.pj-plus', { onclick: () => {
        const base = Math.max(new Date(plan.timer_end).getTime(), Date.now());
        savePlan({ ...plan, timer_end: new Date(base + 300000).toISOString() });
      } }, '+5'),
    );
  }

  function setup() {
    openSetup(plan, lessonsInUse(board), savePlan);
  }

  function questionPanel(lessons) {
    const bank = plan.question ? null : suggestedQuestion(lessons);
    return h('section.pj-panel.pj-question',
      h('div.read-row', h('h2', 'Question of the day'), readButton(() => plan.question || (bank ? bank.q : ''))),
      plan.question
        ? h('p.pj-q', plan.question)
        : bank
          ? [h('p.pj-q', bank.q), h('p.pj-from', getLesson(bank.id).title)]
          : h('p.pj-empty', 'Set a question for today.'),
    );
  }

  function standardsPanel(lessons) {
    const codes = plan.standards.length ? plan.standards : autoStandards(lessons);
    return h('section.pj-panel.pj-standards',
      h('h2', 'MA DLCS standards'),
      h('ul', codes.map((c) => h('li', { translate: 'no' }, h('strong', shortCode(c)), ' ', standardByCode(c).text))),
    );
  }

  // The team board takes the trail's place: every team under its banner, ranked by team XP.
  let showTeams = false;
  let turnFor = 0;
  const teamsButton = h('button.btn.small', { hidden: true, onclick: () => { showTeams = !showTeams; turnFor = 0; draw(); } });
  const turnsButton = h('button.btn.small', { hidden: true, title: 'Show the team board for a few seconds every minute', onclick: () => { flip(TURNS); turnFor = 0; if (!kept(TURNS)) showTeams = false; draw(); } });
  const scoresButton = h('button.btn.small', { hidden: true, title: 'List every team and its team XP under the trail', onclick: () => { flip(SCORES); draw(); } });
  // Taking turns: counted by the clock's own one-second timer, and only while there is a team to show.
  const turn = () => {
    if (!kept(TURNS) || document.hidden || !rankTeams(board).length) return;
    turnFor += 1;
    if (turnFor < (showTeams ? TURN_TEAMS : TURN_TRAIL)) return;
    turnFor = 0; showTeams = !showTeams;
    if (!showTeams) spots = new Map();
    draw();
  };
  const marksButton = h('button.btn.small', { hidden: true, title: 'Show or hide the clock on the name of each student who is past due', onclick: () => {
    try { localStorage.setItem(MARKS, marksOn() ? 'off' : 'on'); } catch (_) { toast('This browser would not keep that choice.'); }
    draw();
  } });

  function draw() {
    const found = lessonsInUse(board);
    lateOnes = marksOn() ? pastDue(dueDates, board) : new Map();
    marksButton.hidden = !Object.keys(dueDates).length;
    marksButton.textContent = marksOn() ? '⏰ Past-due marks: on' : '⏰ Past-due marks: off';
    marksButton.setAttribute('aria-pressed', String(marksOn()));
    // The teacher's choice goes first, so the race, the question, and the standards all follow it.
    const picked = !!plan.lesson && !!getLesson(plan.lesson);
    const lessons = picked ? [found.find((l) => l.id === plan.lesson) || { id: plan.lesson, n: 0 }, ...found.filter((l) => l.id !== plan.lesson)] : found;
    const custom = plan.focus.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3);
    teamsButton.textContent = showTeams ? '🗺️ Back to the trail' : '🏆 Team board';
    teamsButton.hidden = !showTeams && !board.some((s) => s.crew);
    const anyTeam = rankTeams(board).length > 0;
    turnsButton.hidden = !anyTeam && !kept(TURNS);
    turnsButton.textContent = kept(TURNS) ? '🔁 Team turns: on' : '🔁 Team turns: off';
    turnsButton.setAttribute('aria-pressed', String(kept(TURNS)));
    scoresButton.hidden = !anyTeam && !kept(SCORES);
    scoresButton.textContent = kept(SCORES) ? '🏅 Team scores: on' : '🏅 Team scores: off';
    scoresButton.setAttribute('aria-pressed', String(kept(SCORES)));
    clear(panels).append(
      showTeams ? h('section.pj-panel.pj-race-panel', h('div.pj-race-head', h('h2', '🏆 Team board'), h('span.pj-sub', 'Team XP: what a team has earned together, shared between its members')), teamBoard(board))
        : (plan.lessons || []).length ? focusPanel(board, plan.lessons, custom) : racePanel(board, lessons, custom, picked),
      // The right-hand column: who needs help (only while someone does), due dates, the question, the feed.
      h('div.pj-side',
        help.el,
        dueCard(board),
        questionPanel(lessons),
        h('section.pj-panel.pj-feed-panel', h('h2', 'Recent achievements'), achievements(board))),
      standardsPanel(lessons),
    );
    setTimeout(() => settle(panels, true), 0);
  }

  // Help requests are checked every few seconds, apart from the slower refresh below. The list is a
  // card on the right with ✓ Helped on each row, so nothing has to be opened to use it. It is on the
  // projector, so it leaves out what the student wrote.
  needsHelp = new Set();
  let started = false;
  const help = helpCard(classId, { notes: false, onUpdate: (list) => {
    const next = new Set(list.map((r) => r.student_id));
    if (next.size !== needsHelp.size || [...next].some((x) => !needsHelp.has(x))) { needsHelp = next; if (started) draw(); }
  } });

  draw();
  started = true;
  tick();

  const ticker = setInterval(() => { tick(); turn(); }, 1000);
  // Light polling: one call a minute keeps the display current without using up the class's quota.
  const poller = setInterval(async () => {
    if (document.hidden) return;
    const fresh = await attempt(() => app.store.classBoard(classId));
    if (fresh) { board = fresh; draw(); }
  }, 60000);

  // The size is worked out again whenever the panel itself changes size, not only the window: the
  // header growing or the fonts arriving also move things. Positions are forgotten then, so a
  // resize is not mistaken for students walking.
  let settling = 0;
  const onResize = () => { cancelAnimationFrame(settling); settling = requestAnimationFrame(() => { spots = new Map(); settle(panels, true); }); };
  window.addEventListener('resize', onResize);
  const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
  if (watcher) watcher.observe(panels);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  spots = new Map();
  document.body.classList.add('projecting');
  app.cleanup = () => {
    help.stop();
    document.removeEventListener('click', shutOptions);
    window.removeEventListener('resize', onResize);
    if (watcher) watcher.disconnect();
    cancelAnimationFrame(settling);
    clearInterval(ticker);
    clearInterval(poller);
    document.body.classList.remove('projecting');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };

  const fullScreen = () => {
    document.documentElement.requestFullscreen?.().catch(() => toast('Press F11 for full screen.'));
    if (!document.documentElement.requestFullscreen) toast('Press F11 for full screen.');
  };

  // The display's switches live in one menu, so the top of the screen is not a row of buttons.
  const options = h('details.pj-menu',
    h('summary.btn.small', '⚙ Options'),
    h('div.pj-menu-list',
      teamsButton, turnsButton, scoresButton, marksButton,
      h('button.btn.small', { title: 'Play the help doorbell, to test the sound on this computer', onclick: () => chime('doorbell') }, '🔔 Test the help doorbell')));
  const shutOptions = (e) => { if (!options.contains(e.target)) options.open = false; };
  document.addEventListener('click', shutOptions);

  return h('div.pj',
    h('header.pj-head',
      h('div', h('h1', cls.name), h('p', new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))),
      h('div.pj-controls',
        h('button.btn.small', { onclick: setup }, 'Set up today'),
        options,
        h('button.btn.small', { onclick: fullScreen }, 'Full screen'),
        h('button.btn.small', { onclick: () => go(`/class/${classId}`) }, 'Exit')),
      clock,
    ),
    panels,
  );
}
