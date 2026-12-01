// One question from an earlier lesson, as a warm-up. Coming back to an idea after a gap is what
// makes it stick, so the lesson right before this one is left out.
//
// The teacher saw the same warm-up come up in two lessons. So the choice is made by walking the
// student's road from the start: each lesson takes a question no earlier lesson's warm-up has
// used. Only if every question it could ask has been used does it repeat one, and then never one
// from the last few warm-ups.
import { sequence } from './graph.js';
import { checksFor } from './checks.js';

const pick = (text, size) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 100003, 7) % size;
const keyOf = (q) => `${q.q}\n${q.code}`;

export function reviewFor(lessonId, path) {
  const order = sequence(path);
  const at = order.indexOf(lessonId);
  if (at < 2) return null;
  const asked = []; // the warm-ups of the lessons before this one, oldest first
  let chosen = null;
  for (let i = 2; i <= at; i++) {
    const pool = order.slice(Math.max(0, i - 8), i - 1).flatMap((id) => checksFor(id).filter((q) => q.code));
    if (!pool.length) { chosen = null; continue; }
    const fresh = pool.filter((q) => !asked.includes(keyOf(q)));
    const recent = asked.slice(-4);
    const from = fresh.length ? fresh : pool.filter((q) => !recent.includes(keyOf(q)));
    const list = from.length ? from : pool;
    chosen = list[pick(order[i], list.length)];
    asked.push(keyOf(chosen));
  }
  return chosen ? { ...chosen, after: -1, review: true } : null;
}
