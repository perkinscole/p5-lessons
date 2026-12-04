// The unit's diagnostic: one short quiz taken before the unit and again after it, so growth can be
// measured for a student learning goal. No screen code here, so the tests can check it.
//
// The same sixteen questions are used both times, two for each of eight Massachusetts standards,
// so a change in the score is a change in the student and not in the quiz. A student never sees
// which answers were right. "I don't know yet" is always offered (stored as -1), so a student who
// has not met an idea does not have to guess, and a first score is not flattered by lucky guesses.
//
// Scores here are for the teacher's report only. They are never points, ranks, badges or grades.
import { standardByCode } from './alignment.js';

const Q = (id, standard, concept, q, options, answer, code) => ({ id, standard, concept, q, options, answer, code: code || '' });

export const QUESTIONS = [
  // Trace programs step by step to predict their behavior.
  Q('q1', '6-8.CT.d.5', 'Tracing code', 'After this runs, what is `x`?', ['2', '5', '7'], 2, 'let x = 5;\nx = x + 2;'),
  Q('q2', '6-8.CT.d.5', 'Tracing code', 'What is `score` at the end?', ['10', '30', '3'], 1, 'let score = 0;\nfor (let i = 0; i < 3; i = i + 1) {\n  score = score + 10;\n}'),
  // Use logical reasoning to predict outputs given varying inputs.
  Q('q3', '6-8.CT.b.2', 'Predicting results', '`age` is 13. What is `ticket` after this runs?', ['"child"', '"adult"', 'Nothing'], 1, 'if (age >= 13) {\n  ticket = "adult";\n} else {\n  ticket = "child";\n}'),
  Q('q4', '6-8.CT.b.2', 'Predicting results', 'What does `double(10)` give back?', ['20', '12', '102'], 0, 'function double(n) {\n  return n * 2;\n}'),
  // Design solutions that use repetition and conditionals.
  Q('q5', '6-8.CT.b.1', 'Loops and decisions', 'A game must draw 50 stars. What is the best tool?', ['Fifty separate lines of code', 'An `if` statement', 'A loop that repeats 50 times'], 2),
  Q('q6', '6-8.CT.b.1', 'Loops and decisions', 'A door should open only when the player has the key. What does the code need?', ['A conditional (an `if`)', 'A loop', 'A new color'], 0),
  // Recognize that boundaries need to be taken into account.
  Q('q7', '6-8.CT.b.5', 'Edges and limits', 'What is `names[3]`?', ['"Cy"', 'Nothing. The list ends at position 2', '"Ana"'], 1, 'let names = ["Ana", "Ben", "Cy"];'),
  Q('q8', '6-8.CT.b.5', 'Edges and limits', 'A ball should bounce off the right edge of a canvas 400 wide. Which check finds that edge?', ['if (x > 400)', 'if (x < 0)', 'if (x === 200)'], 0),
  // Define a simple function that can be reused.
  Q('q9', '6-8.CT.a.2', 'Functions', 'You need the same tree in ten places. What is the best plan?', ['Copy the tree code ten times', 'Write one `drawTree(x)` function and call it ten times', 'Draw one very big tree'], 1),
  Q('q10', '6-8.CT.a.2', 'Functions', 'What is the `x` in `drawTree(x)`?', ['A blank that each call fills in', 'The name of the function', 'A color'], 0, 'function drawTree(x) {\n  rect(x, 200, 20, 60);\n}'),
  // Describe how data is abstracted by listing attributes.
  Q('q11', '6-8.CT.a.1', 'Describing things as data', 'A game stores an enemy like this. What are `x`, `y` and `speed`?', ['Attributes that describe one enemy', 'Three different enemies', 'Names of functions'], 0, 'let enemy = { x: 50, y: 80, speed: 2 };'),
  Q('q12', '6-8.CT.a.1', 'Describing things as data', 'Which is the best way to keep three high scores?', ['Three variables named a, b and c', 'One long word', 'One list: `[90, 75, 60]`'], 2),
  // Implement solutions using a programming language.
  Q('q13', '6-8.CT.d.4', 'Writing code', 'What does this line do?', ['Makes a variable named `lives` that holds 3', 'Draws three shapes', 'Repeats something three times'], 0, 'let lives = 3;'),
  Q('q14', '6-8.CT.d.4', 'Writing code', 'Which line makes `playerX` grow by 5 every frame?', ['playerX = 5;', 'playerX = playerX + 5;', 'let playerX = 5;'], 1),
  // Use an iterative approach in development and debugging.
  Q('q15', '6-8.CT.d.6', 'Finding and fixing bugs', 'This will not run. What is wrong?', ['A `)` is missing', 'The numbers are too big', '`draw` is spelled wrong'], 0, 'function draw() {\n  background(0);\n  ellipse(200, 200, 50, 50;\n}'),
  Q('q16', '6-8.CT.d.6', 'Finding and fixing bugs', 'Your game has a bug. What is the best first step?', ['Delete everything and start again', 'Add ten new features', 'Change one thing, run it, and see what happens'], 2),
];

export const KINDS = ['pre', 'post'];
export const DONT_KNOW = -1;
const byId = new Map(QUESTIONS.map((q) => [q.id, q]));

/** Keep only real answers to real questions: { q1: 2, q2: -1, ... }. */
export function cleanAnswers(answers) {
  const out = {};
  for (const q of QUESTIONS) {
    const a = Number((answers || {})[q.id]);
    if (Number.isInteger(a) && a >= DONT_KNOW && a < q.options.length) out[q.id] = a;
  }
  return out;
}

/** How one set of answers did: { right, total, answered }. A question left out counts as not right. */
export function scoreOf(answers) {
  const a = cleanAnswers(answers);
  let right = 0;
  for (const q of QUESTIONS) if (a[q.id] === q.answer) right++;
  return { right, total: QUESTIONS.length, answered: Object.keys(a).length };
}

/** The order to show a question's choices in: mixed, but the same every time for one student. */
export function shuffledOptions(question, seed) {
  let s = 7;
  for (const ch of `${seed}|${question.id}`) s = (Math.imul(s, 31) + ch.charCodeAt(0)) | 0;
  const next = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((s >>> 0) % 100000) / 100000; };
  const order = question.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);

/**
 * Everything the teacher's growth page shows, from the rows the server keeps.
 *   students: [{ id, class_id, display_name }]
 *   rows:     [{ student_id, kind: 'pre' | 'post', answers, at }]
 * Growth is only ever worked out from students who took both, so a class average is not moved by
 * who happened to be absent.
 */
/** The growth goal, the same in all of the teacher's apps: 80% or more on the post quiz, or a gain of
 * 30 percentage points or more. Counted in whole questions, so 8 of 10 is exactly 80%. */
export const GOAL = { postPct: 80, gainPts: 30 };
export const goalBar = (total) => Math.ceil((total * GOAL.postPct) / 100);
export const goalGain = (total) => Math.ceil((total * GOAL.gainPts) / 100);

export function growthReport(students, rows) {
  const latest = new Map();
  for (const r of rows || []) {
    if (!KINDS.includes(r.kind)) continue;
    const key = `${r.student_id}|${r.kind}`;
    if (!latest.has(key) || String(r.at) > String(latest.get(key).at)) latest.set(key, r);
  }
  const people = (students || []).map((s) => {
    const pre = latest.get(`${s.id}|pre`);
    const post = latest.get(`${s.id}|post`);
    const a = pre ? scoreOf(pre.answers) : null;
    const b = post ? scoreOf(post.answers) : null;
    return { id: s.id, class_id: s.class_id, name: s.display_name, pre: a, post: b, gain: a && b ? b.right - a.right : null, met: a && b ? b.right >= goalBar(QUESTIONS.length) || b.right - a.right >= goalGain(QUESTIONS.length) : null, preAnswers: pre ? cleanAnswers(pre.answers) : null, postAnswers: post ? cleanAnswers(post.answers) : null };
  });
  const took = (kind) => people.filter((p) => p[kind]);
  const both = people.filter((p) => p.pre && p.post);
  const mean = (list, pick) => (list.length ? list.reduce((a, p) => a + pick(p), 0) / list.length : null);
  const total = QUESTIONS.length;
  const asPct = (v) => (v === null ? null : Math.round((v / total) * 100));

  // One question: how many got it right each time, and the wrong answer most often chosen.
  const questionRow = (q) => {
    const right = (kind) => { const list = took(kind); return { n: list.length, right: list.filter((p) => p[`${kind}Answers`][q.id] === q.answer).length }; };
    const pre = right('pre'); const post = right('post');
    const latestKind = post.n ? 'post' : 'pre';
    const picks = new Map();
    for (const p of took(latestKind)) { const a = p[`${latestKind}Answers`][q.id]; if (a !== q.answer && a !== undefined) picks.set(a, (picks.get(a) || 0) + 1); }
    const top = [...picks.entries()].sort((x, y) => y[1] - x[1])[0];
    return { id: q.id, q: q.q, code: q.code, concept: q.concept, standard: q.standard, answer: q.options[q.answer],
      pre: pct(pre.right, pre.n), post: pct(post.right, post.n), gain: pre.n && post.n ? pct(post.right, post.n) - pct(pre.right, pre.n) : null,
      mistake: top ? { text: top[0] === DONT_KNOW ? 'I don\'t know yet' : q.options[top[0]], n: top[1], of: took(latestKind).length } : null };
  };
  const questions = QUESTIONS.map(questionRow);

  const codes = [...new Set(QUESTIONS.map((q) => q.standard))];
  const standards = codes.map((code) => {
    const qs = questions.filter((q) => q.standard === code);
    const avg = (kind) => { const have = qs.filter((q) => q[kind] !== null); return have.length ? Math.round(have.reduce((a, q) => a + q[kind], 0) / have.length) : null; };
    const pre = avg('pre'); const post = avg('post');
    const std = standardByCode(code);
    return { code, text: std ? std.text : '', concept: qs[0].concept, pre, post, gain: pre !== null && post !== null ? post - pre : null, questions: qs.map((q) => q.id) };
  });

  // Where to look next. With post results: what is still weak, and what did not move. Before
  // that: where the class is starting lowest.
  const hasPost = took('post').length > 0;
  const weakest = [...standards].filter((s) => (hasPost ? s.post !== null : s.pre !== null))
    .sort((a, b) => (hasPost ? a.post - b.post : a.pre - b.pre));
  // A standard the class already had, and still has, is not one to teach again.
  const reteach = hasPost ? weakest.filter((s) => s.post < 60 || (s.gain !== null && s.gain < 10 && s.post < 85)) : weakest.slice(0, 3);
  const stuck = hasPost ? questions.filter((q) => q.post !== null && (q.post < 50 || (q.gain !== null && q.gain <= 0 && q.post < 85))).sort((a, b) => a.post - b.post) : [];

  return {
    total,
    people: people.map(({ preAnswers, postAnswers, ...p }) => p),
    counts: { students: people.length, pre: took('pre').length, post: took('post').length, both: both.length },
    average: {
      pre: asPct(mean(took('pre'), (p) => p.pre.right)), post: asPct(mean(took('post'), (p) => p.post.right)),
      // Matched pairs only.
      prePaired: asPct(mean(both, (p) => p.pre.right)), postPaired: asPct(mean(both, (p) => p.post.right)),
      gain: both.length ? Math.round(mean(both, (p) => p.gain) * 10) / 10 : null,
    },
    goal: { bar: goalBar(total), gain: goalGain(total) },
    met: both.filter((p) => p.met).length,
    improved: both.filter((p) => p.gain > 0).length,
    same: both.filter((p) => p.gain === 0).length,
    lower: both.filter((p) => p.gain < 0).length,
    questions, standards, hasPost, reteach, stuck,
  };
}

const show = (v, unit = '%') => (v === null || v === undefined ? '-' : `${v}${unit}`);
const signed = (v, unit = '') => (v === null || v === undefined ? '-' : `${v > 0 ? '+' : ''}${v}${unit}`);

/** A spreadsheet of every student's two scores, for the teacher's own records. */
export function growthCSV(report, classNames = {}) {
  const cell = (v) => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
  const lines = [['Class', 'Student', 'Pre score', 'Post score', 'Out of', 'Pre %', 'Post %', 'Change', 'Met the goal'].map(cell).join(',')];
  for (const p of report.people) {
    lines.push([classNames[p.class_id] || '', p.name, p.pre ? p.pre.right : '', p.post ? p.post.right : '', report.total,
      p.pre ? pct(p.pre.right, report.total) : '', p.post ? pct(p.post.right, report.total) : '', p.gain === null ? '' : p.gain, p.met === null ? '' : p.met ? 'yes' : 'no'].map(cell).join(','));
  }
  return lines.join('\n');
}

/** The report as a document the teacher can hand in or paste: no student names. */
export function growthMarkdown(report, title, day) {
  const r = report;
  const out = [`# Pixel Trail growth report`, '', `${title} · ${day} · student names removed`, ''];
  out.push('## The measure', '', `One ${r.total}-question quiz, taken before the unit and again after it. The same questions are used both times: two for each of ${r.standards.length} Massachusetts DLCS standards. "I don't know yet" is offered on every question and counts as not yet right. Scores are not grades and earn no points.`, '');
  out.push('## Who took it', '', `- Students: ${r.counts.students}`, `- Took the pre quiz: ${r.counts.pre}`, `- Took the post quiz: ${r.counts.post}`, `- Took both: ${r.counts.both}`, '');
  out.push('## Results', '');
  if (r.counts.both) {
    out.push(`- Average before: ${show(r.average.prePaired)} · after: ${show(r.average.postPaired)} (students who took both)`,
      `- Average change: ${signed(r.average.gain)} questions out of ${r.total}`,
      `- Met the goal (80% or more after, or 30 or more points of growth): ${r.met} of ${r.counts.both} (${pct(r.met, r.counts.both)}%)`,
      `- Improved: ${r.improved} of ${r.counts.both} (${pct(r.improved, r.counts.both)}%) · same: ${r.same} · lower: ${r.lower}`, '');
  } else {
    out.push(`- Average on the pre quiz: ${show(r.average.pre)}`, '- The post quiz has not been taken yet, so there is no growth to report.', '');
  }
  out.push('## By standard', '', '| Standard | What it covers | Before | After | Change |', '|---|---|---|---|---|');
  for (const s of r.standards) out.push(`| ${s.code.replace('6-8.', '')} | ${s.concept} | ${show(s.pre)} | ${show(s.post)} | ${signed(s.gain, ' pts')} |`);
  out.push('');
  for (const s of r.standards) out.push(`- **${s.code}** ${s.text}`);
  out.push('', r.hasPost ? '## Standards to teach again' : '## Where the class is starting lowest', '');
  if (r.reteach.length) for (const s of r.reteach) out.push(`- ${s.code.replace('6-8.', '')} (${s.concept}): ${r.hasPost ? `${show(s.post)} after, ${signed(s.gain, ' points')}` : `${show(s.pre)} before the unit`}`);
  else out.push('- None stand out.');
  if (r.hasPost) {
    out.push('', '## Questions most students still miss', '');
    if (r.stuck.length) for (const q of r.stuck) out.push(`- "${q.q}" (${q.concept}): ${show(q.post)} right after the unit${q.mistake ? `. Most common other answer: "${q.mistake.text}" (${q.mistake.n} of ${q.mistake.of})` : ''}`);
    else out.push('- None. Every question was answered correctly by at least half the class and improved.');
  }
  out.push('', '## Every question', '', '| Question | Standard | Before | After |', '|---|---|---|---|');
  for (const q of r.questions) out.push(`| ${q.q.replace(/\|/g, '/')} | ${q.standard.replace('6-8.', '')} | ${show(q.pre)} | ${show(q.post)} |`);
  return out.join('\n');
}
