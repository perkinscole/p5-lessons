// A copy of a lesson's unsaved work, kept in this browser. No screen code, so tests can run it.
//
// The whole class shares one Google account's limits, so a lesson is sent to the server only every
// so often. A page that reloads in between used to lose whatever had not been sent. So each change
// is also written here at once, the copy is removed when the server has that change, and a lesson
// that opens and finds a copy carries on from it. Work is only ever read back for the same student.

const PREFIX = 'pixeltrail.draft.';
const FIELDS = ['code', 'files', 'assets', 'reflection', 'stretch_done', 'quiz_right', 'quiz_total', 'quiz_first', 'step_at', 'claimed', 'contribution', 'rev'];
// A save can take a while to be written on a busy day, so the server's time for it can be a little
// later than the copy's, though the copy holds newer typing.
const SLACK_MS = 60000;
// A group's file is held for three minutes after its last save, so an older copy may be behind the group.
const TEAM_MS = 180000;

export const draftKey = (studentId, lessonId) => `${PREFIX}${studentId}.${lessonId}`;

/** Keep a copy. If the browser has no room for the pictures, keep everything else. Returns whether it was kept. */
export function keepDraft(storage, key, work, { base = '', owner = '', at = Date.now() } = {}) {
  const draft = { at, base: base || '', owner, work };
  try { storage.setItem(key, JSON.stringify(draft)); return true; } catch (_) { /* Full, or no storage. */ }
  const { assets, ...rest } = work;
  try { storage.setItem(key, JSON.stringify({ ...draft, work: rest })); return true; } catch (_) { return false; }
}

export function readDraft(storage, key) {
  try {
    const d = JSON.parse(storage.getItem(key) || 'null');
    return d && typeof d === 'object' && d.work && typeof d.work === 'object' ? d : null;
  } catch (_) { return null; }
}

/** Remove a copy. With `owner`, only one that this page wrote: another tab's unsaved work is not ours to drop. */
export function dropDraft(storage, key, owner) {
  try {
    if (owner) { const d = readDraft(storage, key); if (d && d.owner !== owner) return; }
    storage.removeItem(key);
  } catch (_) { /* Nothing kept. */ }
}

// Objects are compared whatever order their names are in.
const same = (a, b) => {
  const flat = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x));
  return flat(a) === flat(b);
};

/**
 * The work to open: the server's copy with the unsaved changes put back, or null when there is
 * nothing to put back. `work` is what the server has, or null for a lesson not saved yet.
 */
export function restoreDraft(work, draft) {
  if (!draft) return null;
  // Work that is handed in stays as it was handed in.
  if (work && (work.status === 'submitted' || work.status === 'approved')) return null;
  if (work) {
    const saved = Date.parse(work.updated_at) || 0;
    // Saved again since, from another computer, say: the later work is the one to keep.
    if (saved !== (Date.parse(draft.base) || 0) && !(draft.at >= saved - SLACK_MS)) return null;
  }
  const d = draft.work;
  const out = { status: 'in_progress', ...(work || {}) };
  for (const f of FIELDS) if (d[f] !== undefined) out[f] = d[f];
  // Work stays with the version of the lesson it was started in, whatever a copy says.
  if (work) out.rev = work.rev;
  // Progress is only ever added to.
  out.step_at = Math.max(Number(d.step_at) || 0, Number(work && work.step_at) || 0);
  out.claimed = [...new Set([...((work && work.claimed) || []), ...(d.claimed || [])].map(Number))].sort((a, b) => a - b);
  out.quiz_first = { ...(d.quiz_first || {}), ...((work && work.quiz_first) || {}) };
  if (work && FIELDS.every((f) => out[f] === undefined || same(out[f], work[f]))) return null;
  return out;
}

/**
 * For a group project: the files this student was typing in and still has the keyboard for, as they
 * left them. The rest belongs to the group, so the server's copy of it is used.
 */
export function restoreTeamFiles(doc, holders, studentId, draft, now = Date.now()) {
  if (!doc || !draft || typeof draft.work.code !== 'string' || now - draft.at > TEAM_MS) return null;
  const mine = { ...(draft.work.files || {}), 'sketch.js': draft.work.code };
  const was = { ...(doc.files || {}), 'sketch.js': doc.code || '' };
  const back = Object.keys(mine).filter((name) => holders && holders[name] === studentId && mine[name] !== was[name]);
  if (!back.length) return null;
  const { 'sketch.js': code, ...files } = { ...was, ...Object.fromEntries(back.map((n) => [n, mine[n]])) };
  return { ...doc, code, files, assets: { ...(doc.assets || {}), ...(draft.work.assets || {}) } };
}
