// Lessons that were rewritten during the term: students keep the version they started, everyone gets
// the functions lesson next without losing anything, and Classroom assignments stay with their lesson.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sequence, currentLesson, needsPathChoice, coreSequence, previousGameLesson, PATH_IDS } from '../js/curriculum/graph.js';
import { allLessons, baseId, buildSolution, buildThrough, checkSummary, earlierLessons, getLesson, inFunction, lessonKey, placedView, revOf, stepPasses, workKey } from '../js/curriculum/engine.js';
import { checksFor } from '../js/curriculum/checks.js';
import { todayFor } from '../js/curriculum/today.js';
import { lessonSlots, forkSlots, lessonForStop } from '../js/curriculum/classroom.js';
import { effortOf } from '../js/curriculum/effort.js';
import { mergeFeedback, quizRows, troubleSteps, buildReport, stalledList } from '../js/curriculum/report.js';
import { readDraft, keepDraft, restoreDraft } from '../js/draft.js';
import { createServer } from './fake-gas.mjs';

// Classroom ---------------------------------------------------------------------------------------

test('each Classroom label stays with its lesson, wherever the lesson is on the trail', () => {
  const at = (key) => lessonSlots().find((s) => s.key === key).ids;
  // As they were when classes made their assignments. Never change these.
  const were = [['L1', 't1'], ['L2', 't3'], ['L3', 't4'], ['L4', 't5'], ['L5', 't6'], ['L6', 'p1'], ['L7', 'p2'], ['L8', 'p3'], ['L9', 'c1'], ['L10', 'c2'], ['L11', 'p4'], ['L12', 'p5'], ['L13', 'c4'], ['L14', 'c5'], ['L15', 'c6']];
  for (const [key, id] of were) assert.ok(at(key).includes(id), `${key} is still ${id}`);
  const keys = lessonSlots().map((s) => s.key);
  assert.equal(new Set(keys).size, keys.length, 'no two stops share a label');
  assert.deepEqual(lessonSlots().map((s) => s.n), keys.map((_, i) => i + 1), 'numbers on screen run in order');
  assert.equal(lessonForStop('L9', 'arcade'), 'c1');
  assert.equal(lessonForStop('L4', 'arcade'), 't5');
  assert.deepEqual(forkSlots().map((f) => f.lessons), [['L6', 'L7', 'L8'], ['L11', 'L12']]);
});

// Everyone gets the functions lesson -----------------------------------------------------------------

test('wherever a student is, Forest Maker comes next and nothing they finished is lost', () => {
  const before = (path) => ['t1', 't3', 't4', 't5', 't6', ...(path ? [`${path}1`, `${path}2`, `${path}3`] : [])];
  // After Puppet Master, everyone does it next, whichever later lessons they have finished.
  for (const n of [3, 4, 5]) {
    const done = new Set(before('').slice(0, n));
    assert.equal(currentLesson(null, done), 'c1');
    assert.equal(needsPathChoice(done, null), false, 'the road is chosen after it, not before');
  }
  for (const [path, letter] of [['platformer', 'p'], ['adventure', 'a'], ['arcade', 's'], ['mind', 'm']]) {
    for (const n of [5, 6, 7, 8]) assert.equal(currentLesson(path, new Set(before(letter).slice(0, n))), 'c1', `${path} after ${n}`);
    // Afterwards they go straight back to where they were.
    assert.equal(currentLesson(path, new Set([...before(letter).slice(0, 6), 'c1'])), `${letter}2`);
    // Someone who had already done it at the First Crossing carries on.
    assert.equal(currentLesson(path, new Set([...before(letter), 'c1'])), 'c2');
    assert.equal(coreSequence(path).length, 15);
  }
  // Not reached yet: they meet it in its place.
  assert.equal(currentLesson(null, new Set(['t1', 't3'])), 't4');
  assert.equal(needsPathChoice(new Set([...before(''), 'c1']), null), true);
  assert.equal(needsPathChoice(new Set([...before(''), 'c1']), 'mind'), false);
});

// Versions ----------------------------------------------------------------------------------------

test('work opens in the version it was started in', () => {
  assert.equal(workKey({ lesson_id: 't5' }), 't5@1', 'work from before versions is the first one');
  assert.equal(workKey({ lesson_id: 't5', rev: 0 }), 't5@1');
  assert.equal(workKey({ lesson_id: 't5', rev: 1 }), 't5@1');
  assert.equal(workKey({ lesson_id: 't5', rev: 2 }), 't5');
  assert.equal(workKey({ lesson_id: 't1' }), 't1', 'a lesson with one version is just itself');
  assert.equal(workKey({ lesson_id: 't1', rev: 1 }), 't1');
  assert.equal(revOf('t5'), 2);
  assert.equal(revOf('t5@1'), 1);
  assert.equal(revOf('t1'), 1);
  for (const l of allLessons()) assert.equal(lessonKey(l.id, revOf(l.id)), l.id, `${l.id}: new work opens the version in use now`);
});

test('every earlier version is whole, and is kept off the trail', () => {
  assert.deepEqual(earlierLessons().map((l) => l.id).sort(), ['c1@1', 't5@1', 't6@1']);
  for (const l of earlierLessons()) {
    const now = getLesson(baseId(l.id));
    assert.ok(now && revOf(now.id) > revOf(l.id), `${l.id}: there is a newer version`);
    assert.ok(!allLessons().includes(l), `${l.id} is not listed as a lesson`);
    assert.ok(checksFor(l.id).length >= 2 && todayFor(l.id), `${l.id} keeps its questions and key ideas`);
    for (const s of l.steps) assert.ok(s.brief, `${l.id} / ${s.title} keeps its instruction`);
    assert.equal(l.steps.reduce((a, s) => a + s.mins, 0), l.mins);
    assert.equal(previousGameLesson(l.id, 'arcade'), null);
    assert.ok(checkSummary(l, buildSolution(l.id)).results.every(Boolean), `${l.id}: its answer key still works`);
  }
});

test('an earlier version is never edited: saved answers and places point into it', () => {
  const show = (v) => (v instanceof RegExp ? String(v) : v);
  const print = (l) => createHash('sha256').update(JSON.stringify([l.steps, l.starter, checksFor(l.id)], (k, v) => show(v))).digest('hex').slice(0, 12);
  assert.deepEqual(Object.fromEntries(earlierLessons().map((l) => [l.id, print(l)])), {
    'c1@1': 'c4d7d7ea193c', 't5@1': '0a6b7b3b6395', 't6@1': '54e47f056de3',
  });
});

test('how a piece of work is judged depends on its own version', () => {
  const old = checkSummary(getLesson('t5@1'), '').total;
  assert.notEqual(old, getLesson('t5').steps.length);
  // Every step of the old lesson done: nothing to look at, though the new lesson has more steps.
  const w = { lesson_id: 't5', status: 'submitted', reflection: 'It asks if the ball is past the wall', quiz_first: { 0: true, 1: true, 2: true } };
  assert.equal(effortOf({ ...w, checks_passed: 11 }, buildSolution('t5@1')).level, 'ok');
  assert.ok(effortOf(w, getLesson('t5@1').starter).notes.some((n) => /same as when the lesson began/.test(n)));
});

test('feedback on two versions of a lesson is never added together', () => {
  const e = (rev, step) => ({ lesson_id: 't5', rev, started: 2, finished: 1, count: 1, stars: [0, 0, 0, 1, 0], flags: { [`step:${step}`]: { count: 1, reasons: { hard: 1 }, notes: [] } }, help: {}, quiz: { 0: { tries: 2, missed: 1 } } });
  const all = mergeFeedback([[e(1, 5)], [e(1, 5), e(2, 2)]]);
  assert.deepEqual(all.map((x) => [x.rev, x.started]), [[1, 4], [2, 2]]);
  assert.equal(troubleSteps(all[0])[0].title, 'All four walls');
  assert.equal(troubleSteps(all[1])[0].title, 'Write moveBall');
  assert.equal(quizRows(all[0]).length, checksFor('t5@1').length);
  const text = buildReport(all, { className: 'x', date: 'y', students: 4 });
  assert.ok(text.includes('Bounce House (earlier version)') && text.includes('js/curriculum/earlier.js'));
  assert.equal(stalledList([{ student_id: 'a', lesson_id: 't5', rev: 2, status: 'in_progress', step_at: 1, updated_at: new Date(Date.now() - 600000).toISOString() }])[0].rev, 2);
});

test('unsaved work put back after a reload keeps its version', () => {
  const box = new Map();
  const storage = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) };
  // A copy written before versions existed has none, so it opens the first version.
  keepDraft(storage, 'd', { code: 'x', step_at: 3 });
  assert.equal(workKey({ lesson_id: 't5', ...restoreDraft(null, readDraft(storage, 'd')) }), 't5@1');
  keepDraft(storage, 'd', { code: 'x', step_at: 3, rev: 2 });
  assert.equal(workKey({ lesson_id: 't5', ...restoreDraft(null, readDraft(storage, 'd')) }), 't5');
  // What the server has decides, so a copy cannot move work to another version.
  assert.equal(restoreDraft({ lesson_id: 't5', status: 'in_progress', rev: 1, code: '' }, readDraft(storage, 'd')).rev, 1);
});

test('the server keeps the version work was started in, for good', () => {
  const server = createServer({ owner: 'teacher@school.test' });
  const teacher = server.as('teacher@school.test');
  const cls = teacher('createClass', 'Period 3');
  teacher('addStudents', cls.id, ['Ari M, ari@school.test', 'Bea T, bea@school.test']);
  const ari = server.as('ari@school.test');
  const bea = server.as('bea@school.test');
  assert.equal(ari('session').revs, true);
  assert.equal(teacher('session').revs, true);
  const mine = (s, id) => s('myWorks', []).find((w) => w.lesson_id === id);

  // A tab still on the old build sends no version. That work is the first one, and stays it.
  ari('saveWork', 't5', { code: 'a', step_at: 4, quiz_first: { 0: true } });
  assert.equal(workKey(mine(ari, 't5')), 't5@1');
  ari('saveWork', 't5', { code: 'b', step_at: 5, rev: 2 });
  assert.equal(workKey(mine(ari, 't5')), 't5@1', 'a later save cannot move it');
  const sent = ari('submitWork', 't5', { code: 'b', step_at: 11, rev: 2 });
  assert.equal(workKey(sent), 't5@1');
  teacher('saveGrade', sent.id, { scores: {}, total: 5, max_total: 12, feedback: 'More', status: 'returned' });
  assert.equal(workKey(mine(ari, 't5')), 't5@1', 'work sent back opens as they left it');
  assert.equal(teacher('getWorkFull', sent.id).rev, 1);

  // A row written before the column existed reads as blank.
  const works = server.sheets.get('Works');
  const col = works.grid[0].indexOf('rev');
  assert.equal(col, works.grid[0].length - 1, 'rev is the last column, after everything already in the Sheet');
  works.grid[1][col] = '';
  assert.equal(workKey(mine(ari, 't5')), 't5@1');

  bea('saveWork', 't5', { code: 'n', step_at: 2, rev: 2 });
  bea('saveWork', 't5', { code: 'n2', step_at: 3 });
  assert.equal(workKey(mine(bea, 't5')), 't5', 'an old tab cannot move new work back');
  assert.equal(teacher('classBoard', cls.id).find((s) => s.display_name === 'Bea T').works[0].rev, 2);
  for (const bad of ['x', -1, 1e9, null, {}, [2, 3]]) { bea('saveWork', 't6', { code: '', rev: bad }); assert.ok([1].includes(mine(bea, 't6').rev)); }

  // Help and feedback say which version the step number belongs to.
  bea('askHelp', 't5', 2, 'stuck', 2);
  assert.equal(teacher('helpRequests', cls.id)[0].rev, 2);
  bea('flagStep', 't5', 'step:2', 'hard', '');
  ari('flagStep', 't5', 'step:2', 'hard', '');
  const said = teacher('lessonRatings', cls.id).filter((e) => e.lesson_id === 't5');
  assert.deepEqual(said.map((e) => [e.rev, e.flags['step:2'].count]).sort(), [[1, 1], [2, 1]]);
});

test('a Works tab made before the version column gets room for it, and nothing in it changes', () => {
  const server = createServer({ owner: 'teacher@school.test' });
  const teacher = server.as('teacher@school.test');
  const cls = teacher('createClass', 'Period 3');
  teacher('addStudents', cls.id, ['Ari M, ari@school.test']);
  const ari = server.as('ari@school.test');
  ari('saveWork', 't5', { code: 'let ballX = 200;', step_at: 4, claimed: [3], reflection: 'mine' });
  // Put the tab back to how a class's Sheet is today: one column short, with no heading for it.
  const works = server.sheets.get('Works');
  const full = works.grid[0].length;
  works.grid = works.grid.map((r) => r.slice(0, full - 1));
  works.maxCols = full - 1;
  for (const key of [...server.props.keys()]) if (key.startsWith('COLS_')) server.props.delete(key);
  const before = JSON.stringify(works.grid);
  const w = ari('myWorks').find((x) => x.lesson_id === 't5');
  assert.deepEqual([w.code, w.step_at, w.claimed, w.reflection, workKey(w)], ['let ballX = 200;', 4, [3], 'mine', 't5@1']);
  assert.equal(works.grid[0][full - 1], 'rev');
  assert.equal(JSON.stringify(works.grid.map((r) => r.slice(0, full - 1))), before);
  ari('saveWork', 't6', { code: 'x', rev: 2 });
  assert.equal(workKey(ari('myWorks').find((x) => x.lesson_id === 't6')), 't6');
});

// Functions first ---------------------------------------------------------------------------------

/** The lines of draw(), without comments or blank lines. */
const drawLines = (src) => {
  const at = src.search(/function draw\(\) \{/);
  const body = src.slice(at, src.indexOf('\n}', at)).split('\n').slice(1);
  return body.map((l) => l.replace(/\/\/.*$/, '').trim()).filter(Boolean);
};
const CALL = /^[a-z]\w*\([^()]*\);$/i;

test('lessons built from functions keep draw() a short list of jobs', () => {
  for (const id of ['c1', 't5', 't6']) {
    const l = getLesson(id);
    assert.ok(l.steps.some((s) => /plan/i.test(s.title)), `${id} plans before it codes`);
    l.steps.forEach((s, i) => {
      const was = drawLines(buildThrough(id, null, i));
      const added = drawLines(buildThrough(id, null, i + 1)).filter((line) => !was.includes(line));
      for (const line of added) assert.ok(CALL.test(line), `${id} / ${s.title} puts more than a call in draw(): ${line}`);
    });
    assert.ok(drawLines(buildSolution(id)).length <= 10, `${id}: draw() ends as a short list`);
  }
});

test('a job counts as done when it is in a function that is called, whatever it is named', () => {
  const step = { check: inFunction(/ellipse/) };
  const draw = (inside) => `function draw() {\n  ${inside}\n}\n`;
  assert.ok(stepPasses(step, `${draw('drawTree();')}function drawTree() {\n  ellipse(1, 1, 1, 1);\n}`));
  assert.ok(stepPasses(step, `function my_tree ( ) { ellipse(1, 1, 1, 1); }\n${draw('my_tree();')}`));
  assert.ok(!stepPasses(step, `${draw('')}function drawTree() {\n  ellipse(1, 1, 1, 1);\n}`), 'never called');
  assert.ok(!stepPasses(step, `${draw('// drawTree();')}function drawTree() {\n  ellipse(1, 1, 1, 1);\n}`), 'call turned off');
  assert.ok(!stepPasses(step, draw('ellipse(1, 1, 1, 1);')), 'still in draw()');
  assert.ok(!stepPasses(step, `${draw('')}function a() {\n  ellipse(1, 1, 1, 1);\n  a();\n}`), 'only calls itself');
  assert.ok(!stepPasses(step, `${draw('drawTree();')}function drawTree() {\n  ellipse(`), 'half-typed code is not an error');
});

test('a line that takes the place of several shows every one of them crossed out', () => {
  const s = getLesson('c1').steps[3];
  const rows = placedView(buildThrough('c1', null, 3), s);
  assert.deepEqual(rows.filter((r) => r.kind === 'gone').map((r) => r.text.trim()), ['fill(110, 70, 40);', 'rect(90, 220, 20, 80);', 'fill(40, 130, 70);', 'ellipse(100, 200, 80, 90);']);
  assert.deepEqual(rows.filter((r) => r.kind === 'new').map((r) => r.text.trim()), ['drawTree();']);
});

test('each road can still follow on from the new Base Camp', () => {
  for (const path of PATH_IDS) assert.deepEqual(sequence(path).slice(0, 6), ['t1', 't3', 't4', 'c1', 't5', 't6']);
});
