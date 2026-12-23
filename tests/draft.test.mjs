// Unsaved work kept in the browser, so a reload cannot lose it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftKey, keepDraft, readDraft, dropDraft, restoreDraft, restoreTeamFiles } from '../js/draft.js';

// ui.js listens on the window as it loads.
globalThis.window = globalThis.window || { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
globalThis.document = globalThis.document || { addEventListener() {}, createElement: () => ({ style: {} }) };
const { debounce } = await import('../js/ui.js');

const box = (room = Infinity) => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (v.length > room) throw new Error('QuotaExceededError'); m.set(k, v); }, removeItem: (k) => m.delete(k) };
};
const T = Date.parse('2026-12-22T15:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const saved = { id: 'w', status: 'in_progress', updated_at: iso(T), code: 'old', files: {}, assets: {}, reflection: '', step_at: 3, claimed: [1], quiz_first: { 0: false } };
const typed = { code: 'new', files: {}, assets: {}, reflection: 'hi', step_at: 5, claimed: [2], quiz_first: { 0: true, 1: true } };

test('draft: what was typed since the last save comes back, and progress is only added to', () => {
  const s = box();
  const key = draftKey('ari', 't3');
  keepDraft(s, key, typed, { base: saved.updated_at, owner: 'p', at: T + 5000 });
  const w = restoreDraft(saved, readDraft(s, key));
  assert.equal(w.code, 'new');
  assert.equal(w.reflection, 'hi');
  assert.equal(w.step_at, 5);
  assert.deepEqual(w.claimed, [1, 2]);
  assert.deepEqual(w.quiz_first, { 0: false, 1: true }, 'a first try is kept once');
  assert.equal(restoreDraft({ ...saved, step_at: 9 }, readDraft(s, key)).step_at, 9);
});

test('draft: a lesson never saved at all comes back too', () => {
  const w = restoreDraft(null, { at: T, base: '', work: typed });
  assert.equal(w.code, 'new');
  assert.equal(w.status, 'in_progress');
});

test('draft: it never replaces later work, handed-in work, or the same work', () => {
  const d = { at: T, base: iso(T - 9e6), work: typed };
  assert.equal(restoreDraft({ ...saved, updated_at: iso(T + 3600000) }, d), null, 'saved later on another computer');
  assert.ok(restoreDraft({ ...saved, updated_at: iso(T + 8000) }, d), 'a slow save of older typing does not count as later');
  for (const status of ['submitted', 'approved']) assert.equal(restoreDraft({ ...saved, status }, d), null);
  assert.ok(restoreDraft({ ...saved, status: 'returned' }, d));
  assert.equal(restoreDraft({ ...saved, ...typed }, { ...d, at: T + 1 }), null);
  assert.equal(restoreDraft(saved, null), null);
});

test('draft: a full browser still keeps the code, and a page only drops its own copy', () => {
  const small = box(400);
  assert.equal(keepDraft(small, 'k', { ...typed, assets: { hero: 'x'.repeat(5000) } }), true);
  assert.equal(readDraft(small, 'k').work.code, 'new');
  assert.equal(restoreDraft({ ...saved, assets: { hero: 'pic' } }, { ...readDraft(small, 'k'), base: saved.updated_at }).assets.hero, 'pic');
  assert.equal(keepDraft(box(1), 'k', typed), false);
  const s = box();
  keepDraft(s, 'k', typed, { owner: 'tab1' });
  dropDraft(s, 'k', 'tab2');
  assert.ok(readDraft(s, 'k'));
  dropDraft(s, 'k', 'tab1');
  assert.equal(readDraft(s, 'k'), null);
  s.setItem('k', 'not json');
  assert.equal(readDraft(s, 'k'), null);
});

test('draft: in a group only the files a student still holds come back', () => {
  const doc = { code: 'group main', files: { 'a.js': 'group a', 'b.js': 'group b' }, assets: {} };
  const d = { at: T, base: '', work: { code: 'my main', files: { 'a.js': 'my a', 'b.js': 'my b' }, assets: {} } };
  const out = restoreTeamFiles(doc, { 'a.js': 'me', 'sketch.js': 'mate' }, 'me', d, T + 1000);
  assert.deepEqual([out.code, out.files], ['group main', { 'a.js': 'my a', 'b.js': 'group b' }]);
  assert.equal(restoreTeamFiles(doc, { 'a.js': 'me' }, 'me', d, T + 600000), null, 'too old');
  assert.equal(restoreTeamFiles(doc, {}, 'me', d, T), null);
});

test('saving: a student who never stops typing is still saved', async () => {
  let n = 0;
  const f = debounce(() => { n++; }, 60, 60);
  for (let i = 0; i < 12; i++) { f(); await new Promise((r) => setTimeout(r, 20)); }
  f.cancel();
  assert.ok(n >= 2, `saved ${n} times`);
});
