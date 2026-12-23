// What goes into each Google Classroom assignment: which lessons it covers, and the description
// students and families read there. No screen code here, so tests can check every assignment.
//
// The description says where the stop is on the trail, what the lesson is, how to do it, and which
// Massachusetts standards it addresses. Standard text is copied exactly as the state wrote it.
import { getLesson } from './engine.js';
import { PATHS, PATH_IDS, STAGES } from './graph.js';
import { alignmentFor, standardByCode } from './alignment.js';

/** Classroom accepts far more, but a description this long is already more than anyone reads. */
export const DESCRIPTION_MAX = 8000;

// What an assignment is worth unless the teacher changes it. A lesson's rubric is three rows of 4,
// so 12 sends the rubric score as it is. A project (a shared lesson with a rubric of its own, where
// students make something that is theirs: their hero, their finished game) counts for more.
export const LESSON_POINTS = 12;
export const PROJECT_POINTS = 25;
export const isProject = (ids) => ids.length === 1 && !!getLesson(ids[0]).rubric;
export const pointsFor = (ids) => (isProject(ids) ? PROJECT_POINTS : LESSON_POINTS);
/** A rubric total as points, the way the server scales it when grades are sent. */
export const asPoints = (total, max, points) => Math.round((total / (max || 1)) * points * 10) / 10;

// The label each stop is known by in Google Classroom, in stop order. Due dates, sent grades and links
// (?stop=L7) are all kept under it, so it stays with its lesson for good. It was the lesson's number
// until Forest Maker (L9) moved to fourth: numbering again would have given its assignment to another
// lesson. When stops move, reorder this list with them; a new stop takes the next unused number.
const STOP_KEYS = [1, 2, 3, 9, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15].map((k) => `L${k}`);
const stopKey = (n) => STOP_KEYS[n - 1] || `L${n}`;

/** Lesson numbers, as in the gradebook. `key` is the stop's label above and never changes; `n` is its place today. Roads share numbers, so a road number lists each road's lesson. */
export function lessonSlots() {
  const slots = [];
  let n = 0;
  for (const st of STAGES) {
    const shared = st.kind === 'shared';
    const count = shared ? st.lessons.length : st.branches[PATH_IDS[0]].length;
    for (let i = 0; i < count; i++) {
      n++;
      const ids = shared ? [st.lessons[i]] : PATH_IDS.map((p) => st.branches[p][i]);
      const slot = {
        key: stopKey(n), n, ids, beyond: !!st.beyond, stage: st.name, theme: st.theme || '', project: isProject(ids), points: pointsFor(ids),
        title: shared ? getLesson(ids[0]).title : `${st.name} ${i + 1}`,
        detail: shared ? '' : [...new Set(ids.map((id) => getLesson(id).title))].join(' · '),
      };
      slots.push(slot);
    }
  }
  const core = slots.filter((s) => !s.beyond).length;
  for (const slot of slots) slot.description = assignmentDescription(slot, core);
  return slots;
}

/**
 * One assignment for a whole fork. The teacher asked for this so a student is graded for finishing
 * their fork, whichever road they chose: the lesson grades of that fork on one road, added up, once
 * the teacher has graded them all. Its key is F1 or F2, `sets` is each road's lessons, and `ids` is all of them. These
 * are kept apart from lessonSlots(), whose numbers the gradebook, focus mode and old links use.
 */
export function forkSlots() {
  const lessons = lessonSlots.all;
  const out = [];
  let f = 0;
  for (const st of STAGES) {
    if (st.kind === 'shared' || st.beyond) continue;
    f++;
    const sets = PATH_IDS.map((p) => [...st.branches[p]]);
    const ids = sets.flat();
    const inside = lessons.filter((x) => x.ids.some((id) => ids.includes(id)));
    const slot = {
      key: `F${f}`, n: inside[0].n, last: inside[inside.length - 1].n, ids, sets, fork: true, beyond: false, stage: st.name, theme: st.theme || '',
      project: false, points: inside.reduce((a, x) => a + x.points, 0), title: st.name, lessons: inside.map((x) => x.key),
      detail: `Lessons ${inside[0].n} ${inside.length === 2 ? 'and' : 'to'} ${inside[inside.length - 1].n} on any road. One grade: the ${sets[0].length === 2 ? 'two' : sets[0].length} lesson grades added up, once all are graded.`,
    };
    slot.description = forkDescription(slot, lessons.filter((x) => !x.beyond).length);
    out.push(slot);
  }
  return out;
}
Object.defineProperty(forkSlots, 'all', { get() { if (!forkSlots.made) forkSlots.made = forkSlots(); return forkSlots.made; } });
/** Every assignment there can be: each lesson, then each fork. A lesson's own slot is always found first. */
export const allSlots = () => [...lessonSlots.all, ...forkSlots.all];
/** What the server needs to know about a slot. */
export const wireSlot = ({ key, ids, sets }) => (sets ? { key, ids, sets } : { key, ids });
/** Has this work finished the slot? A lesson: any of its lessons. A fork: every lesson of one road. */
export const slotDone = (slot, has) => (slot.sets ? slot.sets.some((set) => set.every(has)) : slot.ids.some(has));

function forkDescription(slot, coreCount) {
  const lines = [`Pixel Trail · ${slot.stage} · Lessons ${slot.n} ${slot.lessons.length === 2 ? 'and' : 'to'} ${slot.last} of ${coreCount}`];
  if (slot.theme) lines.push(`This part of the trail: ${slot.theme}.`);
  lines.push('', `The trail splits here into four roads. Do the ${slot.sets[0].length} lessons on your own road. Your grade for this assignment is your grades for those lessons added together, whichever road you chose. It is posted once all of them have been graded.`, '');
  slot.sets.forEach((set, k) => {
    const path = PATHS[PATH_IDS[k]];
    lines.push(`• ${path.road} (${path.genre}): ${set.map((id) => getLesson(id).title).join(', ')}.`);
  });
  lines.push('', ...HOW.slice(0, 3), `3. Press "Submit lesson" at the end of each lesson. Finish ${slot.sets[0].length === 2 ? 'both' : `all ${slot.sets[0].length}`}.`);
  const codes = new Map();
  slot.ids.forEach((id) => { const a = alignmentFor(id); [...a.anchor, ...a.support].forEach((code) => { const st = standardByCode(code); if (st && !codes.has(code)) codes.set(code, st.text); }); });
  if (codes.size) lines.push('', 'Massachusetts Digital Literacy and Computer Science standards (grades 6 to 8)', 'Across the four roads:', ...[...codes.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([code, text]) => `• ${code}: ${text}`));
  return lines.join('\n').slice(0, DESCRIPTION_MAX);
}

// The same list, made once, for screens that only look lessons up by number.
Object.defineProperty(lessonSlots, 'all', { get() { if (!lessonSlots.made) lessonSlots.made = lessonSlots(); return lessonSlots.made; } });

const HOW = [
  'How to do this assignment',
  '1. Open the Pixel Trail link below and sign in with your school Google account.',
  '2. Work through the steps in order and answer the check questions.',
  '3. Press "Submit lesson" at the end. Your teacher reviews and grades it in Pixel Trail.',
];

/**
 * Each standard a slot touches. `assessed` is true when any lesson here assesses it, and `roads`
 * names the roads that do. `practiced` names the roads that only practice it. At a stop with one
 * lesson both lists are empty, since there is nothing to tell apart.
 */
export function slotStandards(slot) {
  const found = new Map();
  slot.ids.forEach((id, k) => {
    const a = alignmentFor(id);
    const road = slot.ids.length > 1 ? PATHS[PATH_IDS[k]].road : '';
    for (const [list, assessed] of [[a.anchor, true], [a.support, false]]) {
      for (const code of list) {
        const standard = standardByCode(code);
        if (!standard) continue;
        if (!found.has(code)) found.set(code, { code, text: standard.text, assessed: false, roads: [], practiced: [] });
        const entry = found.get(code);
        if (assessed) entry.assessed = true;
        const into = assessed ? entry.roads : entry.practiced;
        if (road && !into.includes(road)) into.push(road);
      }
    }
  });
  // A road that assesses a standard isn't also listed as only practicing it.
  for (const entry of found.values()) entry.practiced = entry.practiced.filter((r) => !entry.roads.includes(r));
  return [...found.values()].sort((a, b) => Number(b.assessed) - Number(a.assessed) || a.code.localeCompare(b.code));
}

/** The plain text for one assignment. Classroom shows it as written, line breaks and all. */
export function assignmentDescription(slot, coreCount) {
  const lines = [];
  const where = slot.beyond ? `Lesson ${slot.n} (Beyond the Summit, optional)` : `Lesson ${slot.n} of ${coreCount}`;
  lines.push(`Pixel Trail · ${slot.stage} · ${where}`);
  if (slot.theme) lines.push(`This part of the trail: ${slot.theme}.`);
  lines.push('');

  if (slot.ids.length === 1) {
    const lesson = getLesson(slot.ids[0]);
    lines.push(lesson.title, lesson.hook, '');
    lines.push(`You will learn: ${lesson.concepts.join(', ')}.`);
    lines.push(`Time: about ${lesson.mins} minutes.`);
  } else {
    lines.push('Every road has its own lesson at this stop. Do the one on your road.', '');
    slot.ids.forEach((id, k) => {
      const lesson = getLesson(id);
      const path = PATHS[PATH_IDS[k]];
      lines.push(`• ${path.road} (${path.genre}): ${lesson.title}. ${lesson.hook} You will learn: ${lesson.concepts.join(', ')}. About ${lesson.mins} minutes.`);
    });
  }
  lines.push('', ...HOW);

  const standards = slotStandards(slot);
  if (standards.length) {
    const many = slot.ids.length > 1;
    const show = (s, roads) => `• ${s.code}${many && roads.length < slot.ids.length ? ` (${roads.join(', ')})` : ''}: ${s.text}`;
    const assessed = standards.filter((s) => s.assessed);
    // At a fork, a standard one road assesses may only be practiced on another, so it can appear in both lists.
    const practiced = standards.filter((s) => (s.assessed ? s.practiced.length > 0 : true));
    lines.push('', 'Massachusetts Digital Literacy and Computer Science standards (grades 6 to 8)');
    if (assessed.length) lines.push(many ? 'Assessed at this stop:' : 'Assessed in this lesson:', ...assessed.map((s) => show(s, s.roads)));
    if (practiced.length) lines.push(assessed.length ? 'Also practiced:' : 'Practiced in this lesson:', ...practiced.map((s) => show(s, s.practiced)));
  }
  return lines.join('\n').slice(0, DESCRIPTION_MAX);
}

/** The lesson a student should open for an assignment's link: the one on their own road. */
export function lessonForStop(key, path, done) {
  const fork = forkSlots.all.find((s) => s.key === String(key));
  if (fork) {
    // A fork's link opens the first lesson of it this student has not finished, on their own road.
    const k = PATH_IDS.indexOf(path);
    if (k < 0) return null;
    const set = fork.sets[k];
    return set.find((id) => !(done && done.has(id))) || set[set.length - 1];
  }
  const slot = lessonSlots().find((s) => s.key === String(key));
  if (!slot) return null;
  if (slot.ids.length === 1) return slot.ids[0];
  const k = PATH_IDS.indexOf(path);
  return k < 0 ? null : slot.ids[k];
}
