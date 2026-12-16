// Teams students pick for themselves (the server calls them crews). No screen code here, so the
// tests can check it. A team is two or three classmates on the same lesson, each on their own
// computer with their own work. The class display stands a team together.

export const CREW_MAX = 3;
const COLORS = ['#ff5d8f', '#33c1ff', '#ffb020', '#7bd651', '#b98cff', '#ff7a3d', '#2fd6b5', '#f5e663'];

/** A student's team for this lesson, or '' when they have none or it is for another lesson. */
export const crewOn = (student, lessonId) => (student && student.crew && student.crew.lesson_id === lessonId ? student.crew.id : '');

/** Every team in a class and who is in it: Map of team id to its students. Teams of one are left out. */
export function crewsOf(board) {
  const out = new Map();
  for (const s of board || []) {
    if (!s.crew || !s.crew.id) continue;
    if (!out.has(s.crew.id)) out.set(s.crew.id, []);
    out.get(s.crew.id).push(s);
  }
  for (const [id, list] of out) if (list.length < 2) out.delete(id);
  return out;
}

/** A colour for each team, the same on every screen: teams are numbered in the order of their ids. */
export function crewColors(board) {
  const ids = [...crewsOf(board).keys()].sort();
  return new Map(ids.map((id, i) => [id, COLORS[i % COLORS.length]]));
}

/** Classmates a student could team up with on a lesson: on it now, not handed in, and not in a full team. */
export function crewChoices(board, meId, lessonId, standingOn) {
  const teams = crewsOf(board);
  const mine = crewOn((board || []).find((s) => s.id === meId), lessonId);
  return (board || []).filter((s) => {
    if (s.id === meId) return false;
    const w = (s.works || []).find((x) => x.lesson_id === lessonId);
    if (w && (w.status === 'submitted' || w.status === 'approved')) return false;
    if (!w && standingOn(s) !== lessonId) return false;
    const theirs = crewOn(s, lessonId);
    if (theirs && theirs === mine) return false;
    return !theirs || (teams.get(theirs) || []).length < CREW_MAX;
  });
}

/**
 * Stand each team together on the class display. `at` is a Map of stop to the students on it, in
 * trail order; `skip` names stops a student is never moved from or to (the finish: work handed in
 * stays handed in). A team stands where its member furthest back is, so it moves on when everyone
 * has. Teammates are put side by side. Returns a Map of student id to the stop they were really on,
 * for those who moved.
 */
export function gatherCrews(at, crewIdOf, skip = []) {
  const keys = [...at.keys()];
  const where = new Map();
  keys.forEach((k, i) => at.get(k).forEach((s) => { if (crewIdOf(s) && !skip.includes(k)) { const id = crewIdOf(s); if (!where.has(id)) where.set(id, []); where.get(id).push({ s, i }); } }));
  const moved = new Map();
  for (const members of where.values()) {
    if (members.length < 2) continue;
    const back = Math.min(...members.map((m) => m.i));
    for (const m of members) {
      if (m.i === back) continue;
      const from = at.get(keys[m.i]);
      from.splice(from.indexOf(m.s), 1);
      at.get(keys[back]).push(m.s);
      moved.set(m.s.id, keys[m.i]);
    }
  }
  // Side by side: within a stop, teammates follow the first of their team.
  for (const k of keys) {
    const list = at.get(k);
    const first = new Map();
    list.forEach((s, i) => { const id = crewIdOf(s); if (id && !first.has(id)) first.set(id, i); });
    const order = list.map((s, i) => ({ s, i, g: crewIdOf(s) ? first.get(crewIdOf(s)) : i }));
    order.sort((a, b) => a.g - b.g || a.i - b.i);
    at.set(k, order.map((o) => o.s));
  }
  return moved;
}
