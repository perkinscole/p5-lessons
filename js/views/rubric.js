// What a lesson is scored on, shown to the student: before they hand in (so the expectations are
// known) and after the teacher scores it (so "9 of 12" says where the points went). The teacher
// asked for both. It only reads the lesson's rubric and the grade the page already has.
import { h } from '../ui.js';
import { getLesson, rubricFor } from '../curriculum/engine.js';

const rowsOf = (lessonId) => { const l = getLesson(lessonId); return l ? rubricFor(l) : []; };

/** The teacher's score on each row of the rubric, with what that score means. Nothing if there are no row scores. */
export function rubricScored(lessonId, grade, compact = false) {
  const scores = (grade && grade.scores) || {};
  const rows = rowsOf(lessonId).filter((r) => scores[r.id] >= 1 && scores[r.id] <= 4);
  if (!rows.length) return null;
  return h('div.rubric-scored',
    h('p.rubric-total', { translate: 'no' }, h('strong', `Score: ${grade.total} of ${grade.max_total}`)),
    h('ul.rubric-rows', rows.map((r) => {
      const n = scores[r.id];
      return h('li', { class: `got-${n}` },
        h('span.rubric-dots', { 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= n ? 'on' : '' }))),
        h('span.rubric-what', h('span', h('strong', r.label), h('span.rubric-n', { translate: 'no' }, ` ${n} of 4`)),
          // On Home several lessons are listed, so only the scores show there.
          !compact && h('span.rubric-level', r.levels[n - 1]),
          !compact && n < 4 && h('span.rubric-next', h('b', 'For 4: '), r.levels[3])));
    })));
}

/** How the lesson will be scored, closed until asked for, with the one thing the top score needs said out loud. */
export function rubricGuide(lessonId, hasStretch) {
  const rows = rowsOf(lessonId);
  if (!rows.length) return null;
  return h('div.rubric-guide',
    h('p.rubric-top', h('strong', 'How this is scored: '), `${rows.length} things, 4 points each.`,
      hasStretch && h('span', ' For the top score, finish at least one stretch goal.')),
    h('details.hint', h('summary', 'See what earns each score'),
      h('table.rubric-table', h('thead', h('tr', h('th', ''), [1, 2, 3, 4].map((n) => h('th', String(n))))),
        h('tbody', rows.map((r) => h('tr', h('th', r.label), r.levels.map((x, i) => h('td', { class: i === 3 ? 'top' : '' }, x))))))));
}
