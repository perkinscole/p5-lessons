import test from 'node:test';
import assert from 'node:assert/strict';
import { letterOf, gradedSlots, gradeOf, classLetters } from '../js/curriculum/letters.js';

const work = (lesson_id, status, total, submitted_at = '2026-12-01T10:00:00Z') => ({ student_id: 's', lesson_id, status, submitted_at, grade: total === undefined ? null : { total, max_total: 12 } });

test('letters follow the usual scale', () => {
  assert.equal(letterOf(100), 'A+');
  assert.equal(letterOf(96.5), 'A+');
  assert.equal(letterOf(93), 'A');
  assert.equal(letterOf(89.4), 'B+');
  assert.equal(letterOf(70), 'C-');
  assert.equal(letterOf(59), 'F');
  assert.equal(letterOf(null), '');
});

test('a grade counts approved work, waits for work to be reviewed, and counts past-due work as the teacher chooses', () => {
  const slots = gradedSlots({ L1: '2026-12-04', L2: '2026-12-11', L3: '2026-12-18', L4: '2027-01-15' });
  const [a, b, c] = slots;
  const works = [work(a.ids[0], 'approved', 12), work(b.ids[0], 'submitted')];
  const today = '2026-12-20';
  // L1 full marks, L2 waiting, L3 past due and missing at 50%, L4 not due yet.
  const g = gradeOf(works, slots, { today, missing: 50 });
  assert.equal(g.graded, 1);
  assert.equal(g.waiting, 1);
  assert.equal(g.missing, 1);
  assert.deepEqual(g.late, [c.n]);
  assert.equal(Math.round(g.pct), 75);
  assert.equal(g.letter, 'C');
  assert.equal(gradeOf(works, slots, { today, missing: 0 }).letter, 'F');
  assert.equal(gradeOf(works, slots, { today, missing: null }).letter, 'A+');
  // Nothing graded and nothing late is no grade, not an F.
  assert.equal(gradeOf([], slots, { today: '2026-12-01' }).pct, null);
  // A term keeps only what is dated inside it.
  const term = gradeOf(works, slots, { today, missing: 50, from: '2026-12-01', to: '2026-12-10' });
  assert.equal(term.graded, 1);
  assert.equal(term.missing, 0);
  assert.equal(term.letter, 'A+');
});

test('the class list puts students to check in on first', () => {
  const dates = { L1: '2026-12-04', L2: '2026-12-11', L3: '2026-12-18' };
  const slots = gradedSlots(dates);
  const students = [{ id: 'a', display_name: 'Ava' }, { id: 'b', display_name: 'Ben' }, { id: 'c', display_name: 'Cy' }];
  const works = [
    { ...work(slots[0].ids[0], 'approved', 12), student_id: 'a' }, { ...work(slots[1].ids[0], 'approved', 11), student_id: 'a' }, { ...work(slots[2].ids[0], 'approved', 12), student_id: 'a' },
    { ...work(slots[0].ids[0], 'approved', 6), student_id: 'b' },
  ];
  const rows = classLetters(students, works, dates, { today: '2026-12-20', missing: 50 });
  assert.deepEqual(rows.map((r) => r.student.display_name), ['Ben', 'Cy', 'Ava']);
  assert.deepEqual(rows.map((r) => r.check), [true, true, false]);
  assert.equal(rows[2].unit.letter, 'A+');
  assert.equal(rows[0].term, null);
});
