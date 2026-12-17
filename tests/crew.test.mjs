import test from 'node:test';
import assert from 'node:assert/strict';
import { crewsOf, crewColors, crewChoices, gatherCrews, crewOn, bannerOf, bannerText, rankTeams, crewName, BANNER_COLORS, BANNER_MARKS, SHARE_LESSONS } from '../js/game/crew.js';

const S = (id, crew, works = []) => ({ id, crew: crew ? { id: crew, lesson_id: 't3' } : null, works });
test('teams: a team stands together where its member furthest back is, side by side', () => {
  const [a, b, c, d, e] = [S('a', 'x'), S('b', 'x'), S('c'), S('d', 'y'), S('e', 'y')];
  const at = new Map([['start', []], [0, [c, a]], [1, [d]], [2, [b]], ['finish', [e]]]);
  const moved = gatherCrews(at, (s) => crewOn(s, 't3'), ['finish']);
  assert.deepEqual(at.get(0).map((s) => s.id), ['c', 'a', 'b']);
  assert.deepEqual(at.get(2), []);
  assert.equal(moved.get('b'), 2);
  assert.deepEqual(at.get('finish').map((s) => s.id), ['e'], 'work handed in stays at the finish');
  assert.deepEqual(at.get(1).map((s) => s.id), ['d']);
  // Nobody is lost or doubled.
  assert.equal([...at.values()].flat().length, 5);
});

test('teams: colours, and who can be picked', () => {
  const board = [S('a', 'x'), S('b', 'x'), S('c', 'y'), S('d', 'y'), S('e', 'y'), S('f'), S('g', null, [{ lesson_id: 't3', status: 'submitted' }]), S('h'), S('i', 'z')];
  assert.deepEqual([...crewsOf(board).keys()].sort(), ['x', 'y'], 'a team of one is no team');
  assert.ok(crewColors(board).get('x') && crewColors(board).get('y'));
  const standing = (s) => (s.id === 'h' ? 't4' : 't3');
  assert.deepEqual(crewChoices(board, 'a', 't3', standing).map((s) => s.id), ['f', 'i'], 'not a teammate, a full team, finished work or another lesson');
  assert.equal(crewOn(S('a', 'x'), 't4'), '', 'a team is for one lesson');
});

test('teams: a banner is always something to draw, and team XP ranks by the average on the team\'s lesson', () => {
  const made = bannerOf({ id: 'q', banner: 'b3-1-12' });
  assert.deepEqual([made.color, made.pattern, made.mark, made.made], [3, 1, 12, true]);
  assert.equal(bannerText(made), 'b3-1-12');
  for (const bad of ['', 'b9-9-99', '=1+1', null]) {
    const b = bannerOf({ id: 'some-team', banner: bad });
    assert.ok(BANNER_COLORS[b.color] && BANNER_MARKS[b.mark] && b.pattern >= 0 && b.pattern < 4, `banner for ${bad}`);
  }
  assert.deepEqual(bannerOf({ id: 'abc' }), bannerOf({ id: 'abc' }), 'the same every time');
  const W = (checks, status, extra = {}) => [{ lesson_id: 't3', status, checks_passed: checks, ...extra }, { lesson_id: 't1', status: 'approved', checks_passed: 12, auto_ok: true }];
  const T = (id, name, crew, works, team) => ({ id, display_name: name, crew: { id: crew, lesson_id: 't3', name: team || '' }, works });
  const board = [
    T('a', 'Ari M', 'x', W(4, 'in_progress')), T('b', 'Bea T', 'x', W(8, 'in_progress')),
    T('c', 'Cam R', 'y', W(10, 'submitted', { auto_ok: true, stretch_done: 1 }), 'Fire Foxes'), T('d', 'Dee L', 'y', W(2, 'in_progress'), 'Fire Foxes'), T('e', 'Eli S', 'y', [], 'Fire Foxes'),
    { id: 'f', display_name: 'Fin O', crew: null, works: W(12, 'approved') },
  ];
  const ranked = rankTeams(board);
  assert.deepEqual(ranked.map((t) => [t.name, t.xp]), [['Fire Foxes', 40], ['Ari + Bea', 30]]);
  assert.equal(crewName([board[0], board[1]]), 'Ari + Bea');
});

test('teams: a shared project is offered only on a project, and the server agrees which', async () => {
  const { readFileSync } = await import('node:fs');
  const { isProject } = await import('../js/curriculum/classroom.js');
  const server = /const SHARE_LESSONS_ = (\[[^\]]*\]);/.exec(readFileSync(new URL('../gas/Code.gs', import.meta.url), 'utf8'))[1];
  assert.deepEqual(JSON.parse(server.replace(/'/g, '"')), SHARE_LESSONS);
  for (const id of SHARE_LESSONS) assert.ok(isProject([id]), id);
});

test('a team keeps its points when it moves on to the next lesson', () => {
  const work = (lesson_id, n, status = 'in_progress') => ({ lesson_id, checks_passed: n, status, auto_ok: true, stretch_done: 0 });
  const crew = (lesson_id, lessons) => ({ id: 'k', lesson_id, lessons, name: '', banner: '' });
  const one = [
    { id: 'a', display_name: 'A', crew: crew('t5', ['t5']), works: [work('t5', 6, 'submitted')] },
    { id: 'b', display_name: 'B', crew: crew('t5', ['t5']), works: [work('t5', 6, 'submitted')] },
  ];
  const before = rankTeams(one)[0].xp;
  assert.ok(before > 0);
  // Both open the next lesson and have done nothing on it yet.
  const two = one.map((s) => ({ ...s, crew: crew('t6', ['t5', 't6']), works: [...s.works, work('t6', 0)] }));
  assert.equal(rankTeams(two)[0].xp, before);
  // A row from before lessons were kept still counts its one lesson.
  assert.equal(rankTeams(one.map((s) => ({ ...s, crew: { id: 'k', lesson_id: 't5', name: '', banner: '' } })))[0].xp, before);
});
