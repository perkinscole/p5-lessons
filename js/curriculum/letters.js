// A letter grade for each student, worked out from the teacher's own rubric scores, for the whole
// unit and for one term. No screen code here, so the tests can check the sums. It is for the
// teacher's eyes only: never on the projected display, never shown to classmates, and never an
// input to points, ranks or badges.
import { lessonSlots, forkSlots, pointsFor } from './classroom.js';

// The usual scale. A school with another one changes it here.
export const SCALE = [[97, 'A+'], [93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-'], [0, 'F']];
export const letterOf = (pct) => (pct === null || pct === undefined || Number.isNaN(pct) ? '' : SCALE.find(([min]) => Math.round(pct) >= min)[1]);
/** Below this, or with this many pieces past due, a student is worth a check-in. */
export const CHECK_BELOW = 70;
export const CHECK_MISSING = 2;

/** Each core lesson number with its points and its due date (its own, or its fork's). */
export function gradedSlots(dates = {}) {
  const forks = forkSlots();
  return lessonSlots().filter((x) => !x.beyond).map((slot) => {
    const fork = forks.find((f) => slot.ids.some((id) => f.ids.includes(id)));
    return { key: slot.key, n: slot.n, title: slot.title, ids: slot.ids, points: pointsFor(slot.ids), due: dates[slot.key] || (fork && dates[fork.key]) || '' };
  });
}

/**
 * One student's grade over the given lessons.
 * `missing` says what past-due work that is not handed in counts as: a percent (50, 0) or null to leave it out.
 * `from` and `to` (yyyy-mm-dd, either may be blank) keep only lessons dated inside a term: by due date,
 * or with no due date by the day the work was handed in.
 */
export function gradeOf(works, slots, { today, missing = 50, from = '', to = '' } = {}) {
  const out = { earned: 0, possible: 0, graded: 0, waiting: 0, missing: 0, late: [] };
  const term = !!(from || to);
  const inside = (day) => !!day && (!from || day >= from) && (!to || day <= to);
  for (const slot of slots) {
    const mine = (works || []).filter((w) => slot.ids.includes(w.lesson_id));
    const approved = mine.filter((w) => w.status === 'approved' && w.grade && w.grade.max_total > 0)
      .sort((a, b) => b.grade.total / b.grade.max_total - a.grade.total / a.grade.max_total)[0];
    const handed = approved || mine.find((w) => w.status === 'submitted');
    const day = slot.due || String((handed && handed.submitted_at) || '').slice(0, 10);
    if (term && !inside(day)) continue;
    if (approved) { out.earned += (approved.grade.total / approved.grade.max_total) * slot.points; out.possible += slot.points; out.graded++; continue; }
    if (handed) { out.waiting++; continue; }
    if (!slot.due || !today || slot.due >= today) continue;
    out.missing++;
    out.late.push(slot.n);
    if (missing !== null && missing !== undefined) { out.earned += (Number(missing) / 100) * slot.points; out.possible += slot.points; }
  }
  out.pct = out.possible ? (out.earned / out.possible) * 100 : null;
  out.letter = letterOf(out.pct);
  return out;
}

/** Every student's unit and term grade, the ones to check in on first. */
export function classLetters(students, works, dates, opts = {}) {
  const slots = gradedSlots(dates);
  const by = new Map();
  for (const w of works || []) { if (!by.has(w.student_id)) by.set(w.student_id, []); by.get(w.student_id).push(w); }
  const rows = students.map((s) => {
    const mine = by.get(s.id) || [];
    const unit = gradeOf(mine, slots, { today: opts.today, missing: opts.missing });
    const term = opts.from || opts.to ? gradeOf(mine, slots, opts) : null;
    const main = term && term.pct !== null ? term : unit;
    const check = (main.pct !== null && main.pct < CHECK_BELOW) || unit.missing >= CHECK_MISSING;
    return { student: s, unit, term, check };
  });
  const rank = (r) => { const g = r.term && r.term.pct !== null ? r.term : r.unit; return g.pct === null ? 101 : g.pct; };
  return rows.sort((a, b) => Number(b.check) - Number(a.check) || rank(a) - rank(b) || a.student.display_name.localeCompare(b.student.display_name));
}
