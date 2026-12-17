// Teams students pick for themselves (the server calls them crews). No screen code here, so the
// tests can check it. A team is two or three classmates on the same lesson, each on their own
// computer with their own work. The class display stands a team together.

import { XP } from './rules.js';

export const CREW_MAX = 3;
// A team's banner (its standard): a colour, a pattern and an emblem, kept as 'b<colour>-<pattern>-<emblem>'.
// The emblems are plain symbols, never a real team's or a character's.
export const BANNER_COLORS = ['#ff5d8f', '#33c1ff', '#ffb020', '#7bd651', '#b98cff', '#ff7a3d', '#2fd6b5', '#f5e663'];
export const BANNER_PATTERNS = ['plain', 'stripe', 'split', 'chevron'];
export const BANNER_MARKS = ['⭐', '⚡', '🔥', '🌙', '🍀', '🚀', '🐉', '👾', '🎯', '💎', '🦊', '🐙', '🌵', '🧊', '🎲', '🪐'];
const COLORS = BANNER_COLORS;
export const NAME_MAX = 18;
/** Lessons where a team may choose to build one shared project. The server keeps the same list. */
export const SHARE_LESSONS = ['c6'];

/** A team's banner as numbers. A team that has not made one gets one from its id, so it is never blank. */
export function bannerOf(crew) {
  const m = /^b(\d)-(\d)-(\d{1,2})$/.exec((crew && crew.banner) || '');
  let seed = 0;
  for (const ch of String((crew && crew.id) || '')) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const pick = (n, len, shift) => (m ? Number(n) : (seed >>> shift)) % len;
  const color = pick(m && m[1], BANNER_COLORS.length, 0);
  return { color, hex: BANNER_COLORS[color], pattern: pick(m && m[2], BANNER_PATTERNS.length, 5), mark: pick(m && m[3], BANNER_MARKS.length, 9), made: !!m };
}
export const bannerText = (b) => `b${b.color}-${b.pattern}-${b.mark}`;
/** What to call a team: its own name, or its members' names. */
export const crewName = (members) => (members[0] && members[0].crew && members[0].crew.name) || members.map((s) => String(s.display_name).split(' ')[0]).join(' + ');

/** XP one student has earned on one lesson: steps passed, handing it in and stretch goals. Never a grade. */
export function lessonXP(student, lessonId) {
  const w = (student.works || []).find((x) => x.lesson_id === lessonId);
  if (!w) return 0;
  let xp = Math.min(w.checks_passed || 0, 12) * XP.step;
  if (w.status !== 'in_progress') xp += (w.auto_ok ? XP.submit : XP.submitUnchecked) + Math.min(w.stretch_done || 0, 3) * XP.stretch;
  return xp;
}
/** The lessons a student has been on their team for. A team carries on from lesson to lesson. */
export const crewLessons = (crew) => { const list = (crew && Array.isArray(crew.lessons) ? crew.lessons : []).slice(); if (crew && crew.lesson_id && !list.includes(crew.lesson_id)) list.push(crew.lesson_id); return list; };
/**
 * Teams ranked by team XP: what its members have earned on every lesson they have been on the team
 * for, averaged, so a pair and a trio compare fairly. Finishing a lesson never takes points away. A tie keeps the order of names.
 */
export function rankTeams(board) {
  return [...crewsOf(board).entries()].map(([id, members]) => {
    const lesson_id = members[0].crew.lesson_id;
    const each = members.map((s) => crewLessons(s.crew).reduce((a, id) => a + lessonXP(s, id), 0));
    return { id, lesson_id, members, name: crewName(members), banner: bannerOf(members[0].crew), each, xp: Math.round(each.reduce((a, b) => a + b, 0) / members.length) };
  }).sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
}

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

/** Each team's colour: its banner's. */
export function crewColors(board) {
  return new Map([...crewsOf(board).entries()].map(([id, members]) => [id, COLORS[bannerOf(members[0].crew).color]]));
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
