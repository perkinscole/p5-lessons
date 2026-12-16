// Due dates, as the class display and a student's pages show them. No screen code here, so the
// tests can check the sums. Dates are the ones the teacher gave each assignment on the Assignments
// screen (kept in GradeSync), keyed by lesson number ('L6'). The teacher asked to see what is due
// today and who is past due, and for students to see the same about their own work.
import { lessonSlots } from './classroom.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dayOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayISO = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

/** How far off a date is: `kind` is late, today, soon (the next 7 days) or later. */
export function dueInfo(iso, today = todayISO()) {
  if (!ISO.test(String(iso || '')) || !ISO.test(today)) return null;
  const d = dayOf(iso);
  const days = Math.round((d - dayOf(today)) / 864e5);
  const day = `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return {
    days, iso,
    kind: days < 0 ? 'late' : days === 0 ? 'today' : days <= 7 ? 'soon' : 'later',
    label: days < 0 ? `Past due · ${day}` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${day}`,
  };
}

const handedIn = (w) => !!w && (w.status === 'submitted' || w.status === 'approved');
const turnedIn = (works, slot) => (works || []).some((w) => slot.ids.includes(w.lesson_id) && handedIn(w));
/** The lesson of a slot that is on this student's road (a road slot has one lesson for each road). */
export function lessonOf(slot, path, order) {
  if (slot.ids.length === 1) return slot.ids[0];
  return slot.ids.find((id) => (order || []).includes(id)) || '';
}

const FAR = 14;
const rowsFor = (due, today) => lessonSlots.all
  .map((slot) => ({ slot, info: dueInfo((due || {})[slot.key], today) }))
  .filter((r) => r.info && r.info.days <= FAR)
  .sort((a, b) => a.info.days - b.info.days || a.slot.n - b.slot.n);

/**
 * For the class display: each dated lesson with who has not handed it in. A past date everyone has
 * met is left out. At most `most` rows: the two most recent past dates, then what comes next.
 */
export function classDue(due, board, today = todayISO(), most = 5) {
  const rows = rowsFor(due, today)
    .map((r) => ({ ...r, left: (board || []).filter((s) => !turnedIn(s.works, r.slot)) }))
    .filter((r) => r.info.days >= 0 || r.left.length > 0);
  const late = rows.filter((r) => r.info.days < 0);
  return [...late.slice(-2), ...rows.filter((r) => r.info.days >= 0)].slice(0, most);
}

/** Who has a date behind them and the work not handed in: a map of student id to the lessons. */
export function pastDue(due, board, today = todayISO()) {
  const late = lessonSlots.all.map((slot) => ({ slot, info: dueInfo((due || {})[slot.key], today) })).filter((r) => r.info && r.info.days < 0);
  const out = new Map();
  for (const s of board || []) {
    const mine = late.filter((r) => !turnedIn(s.works, r.slot)).map((r) => r.slot);
    if (mine.length) out.set(s.id, mine);
  }
  return out;
}

/** For one student: dated lessons they have not handed in, most urgent first, three at most. */
export function myDue(due, works, order, today = todayISO(), most = 3) {
  return rowsFor(due, today)
    .filter((r) => !turnedIn(works, r.slot))
    .map((r) => ({ ...r, lesson: lessonOf(r.slot, '', order) }))
    .slice(0, most);
}

/** The date of one lesson for a student, or null when it has none or is handed in. */
export function dueFor(due, lessonId, works, today = todayISO()) {
  const slot = lessonSlots.all.find((x) => x.ids.includes(lessonId));
  if (!slot || turnedIn(works, slot)) return null;
  return dueInfo((due || {})[slot.key], today);
}
