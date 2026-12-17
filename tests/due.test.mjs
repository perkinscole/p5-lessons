import test from 'node:test';
import assert from 'node:assert/strict';
import { pastDue, dueInfo, classDue, myDue, dueFor, todayISO } from '../js/curriculum/due.js';
import { lessonSlots } from '../js/curriculum/classroom.js';
import { sequence } from '../js/curriculum/graph.js';

const T = '2026-12-16';
test('due: a date is late, today, soon or later', () => {
  assert.equal(dueInfo('2026-12-15', T).kind, 'late');
  assert.match(dueInfo('2026-12-15', T).label, /^Past due · Tue, Dec 15$/);
  assert.equal(dueInfo(T, T).label, 'Due today');
  assert.equal(dueInfo('2026-12-17', T).label, 'Due tomorrow');
  assert.equal(dueInfo('2026-12-23', T).kind, 'soon');
  assert.equal(dueInfo('2026-12-24', T).kind, 'later');
  assert.equal(dueInfo('', T), null);
  assert.equal(dueInfo('soon', T), null);
  assert.match(todayISO(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test('due: the class list counts who has not handed in, and drops a past date everyone met', () => {
  const [a, b, c] = lessonSlots.all;
  const board = [
    { id: 's1', works: [{ lesson_id: a.ids[0], status: 'approved' }, { lesson_id: b.ids[0], status: 'submitted' }] },
    { id: 's2', works: [{ lesson_id: a.ids[0], status: 'submitted' }, { lesson_id: b.ids[0], status: 'in_progress' }] },
  ];
  const rows = classDue({ [a.key]: '2026-12-10', [b.key]: '2026-12-14', [c.key]: T, L99: T }, board, T);
  assert.deepEqual(rows.map((r) => r.slot.key), [b.key, c.key]);
  assert.deepEqual(rows[0].left.map((s) => s.id), ['s2']);
  assert.equal(rows[1].left.length, 2);
  assert.equal(classDue({ [a.key]: '2027-03-01' }, board, T).length, 0, 'far-off dates stay off the display');
  const late = pastDue({ [a.key]: '2026-12-10', [b.key]: '2026-12-14', [c.key]: T }, board, T);
  assert.deepEqual([...late.keys()], ['s2'], 'only a date already behind them counts');
  assert.deepEqual(late.get('s2').map((x) => x.key), [b.key]);
});

test('due: a student sees at most three, most urgent first, on their own road', () => {
  const slots = lessonSlots.all;
  const road = slots.find((x) => x.ids.length > 1);
  const due = { [slots[0].key]: '2026-12-18', [slots[1].key]: '2026-12-14', [slots[2].key]: T, [road.key]: '2026-12-20' };
  const order = sequence('platformer');
  const mine = myDue(due, [{ lesson_id: slots[2].ids[0], status: 'submitted' }], order, T);
  assert.deepEqual(mine.map((r) => r.slot.key), [slots[1].key, slots[0].key, road.key]);
  assert.equal(mine[0].info.kind, 'late');
  assert.ok(order.includes(mine[2].lesson), 'a road lesson is the one on the student\'s road');
  assert.equal(myDue(due, [], [], T).length, 3);
  // Work sent back is not handed in, so it still shows.
  assert.equal(dueFor(due, slots[1].ids[0], [{ lesson_id: slots[1].ids[0], status: 'returned' }], T).kind, 'late');
  assert.equal(dueFor(due, slots[2].ids[0], [{ lesson_id: slots[2].ids[0], status: 'approved' }], T), null);
});

test('a fork is one assignment: every road\'s lessons, due until the whole fork is handed in', async () => {
  const { forkSlots, lessonSlots: lessons, allSlots, slotDone, lessonForStop, wireSlot, DESCRIPTION_MAX } = await import('../js/curriculum/classroom.js');
  const { PATH_IDS } = await import('../js/curriculum/graph.js');
  const forks = forkSlots();
  assert.deepEqual(forks.map((f) => f.key), ['F1', 'F2']);
  for (const f of forks) {
    assert.equal(f.sets.length, PATH_IDS.length, 'one set of lessons for each road');
    assert.ok(f.sets.every((set) => set.length === f.sets[0].length));
    assert.deepEqual(f.ids, f.sets.flat());
    // It covers exactly the lessons that have their own numbered assignments, and is worth their total.
    const inside = lessons().filter((x) => f.lessons.includes(x.key));
    assert.deepEqual(inside.flatMap((x) => x.ids).sort(), [...f.ids].sort());
    assert.equal(f.points, inside.reduce((a, x) => a + x.points, 0));
    assert.ok(f.description.length > 200 && f.description.length <= DESCRIPTION_MAX);
    assert.deepEqual(Object.keys(wireSlot(f)).sort(), ['ids', 'key', 'sets']);
  }
  // A lesson's own slot is still the first one found for it.
  assert.equal(allSlots().find((x) => x.ids.includes('p1')).key, 'L6');
  const f1 = forks[0];
  assert.equal(slotDone(f1, (id) => ['p1', 'p2', 'a3'].includes(id)), false, 'three lessons across two roads is not a fork');
  assert.equal(slotDone(f1, (id) => ['a1', 'a2', 'a3'].includes(id)), true);
  assert.equal(lessonForStop('F1', 'arcade', new Set(['s1'])), 's2');
  // Due: still owed with two of three handed in, and the student is pointed at the one left.
  const order = sequence('platformer');
  const works = [{ lesson_id: 'p1', status: 'approved' }, { lesson_id: 'p2', status: 'submitted' }];
  const mine = myDue({ F1: '2026-12-14' }, works, order, T);
  assert.deepEqual(mine.map((r) => [r.slot.key, r.lesson]), [['F1', 'p3']]);
  assert.equal(dueFor({ F1: '2026-12-14' }, 'p3', works, T).kind, 'late', 'a lesson with no date of its own shows its fork\'s');
  assert.equal(myDue({ F1: '2026-12-14' }, [...works, { lesson_id: 'p3', status: 'submitted' }], order, T).length, 0);
  const board = [{ id: 's1', works }, { id: 's2', works: ['a1', 'a2', 'a3'].map((id) => ({ lesson_id: id, status: 'submitted' })) }];
  assert.deepEqual(classDue({ F1: '2026-12-14' }, board, T)[0].left.map((s) => s.id), ['s1']);
});
