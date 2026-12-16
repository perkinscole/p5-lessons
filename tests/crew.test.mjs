import test from 'node:test';
import assert from 'node:assert/strict';
import { crewsOf, crewColors, crewChoices, gatherCrews, crewOn } from '../js/game/crew.js';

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
  assert.notEqual(crewColors(board).get('x'), crewColors(board).get('y'));
  const standing = (s) => (s.id === 'h' ? 't4' : 't3');
  assert.deepEqual(crewChoices(board, 'a', 't3', standing).map((s) => s.id), ['f', 'i'], 'not a teammate, a full team, finished work or another lesson');
  assert.equal(crewOn(S('a', 'x'), 't4'), '', 'a team is for one lesson');
});
