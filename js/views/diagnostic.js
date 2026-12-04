// The growth quiz: the student's quiz at sign-in, and the teacher's growth report.
// The questions and all the sums are in js/curriculum/diagnostic.js. Nothing here is a grade, and
// none of it is ever shown on the projected class display or used for points, ranks or badges.
import { h, clear, attempt, md, toast, download, later, confirmBox, loading } from '../ui.js';
import { app } from '../main.js';
import { QUESTIONS, DONT_KNOW, cleanAnswers, scoreOf, shuffledOptions, growthReport, growthCSV, growthMarkdown } from '../curriculum/diagnostic.js';

/**
 * The quiz a student takes before anything else. One question a screen, no right or wrong shown,
 * and "I don't know yet" always on offer. Answers are kept in this browser until they are handed
 * in, so a reload does not lose them.
 */
export function viewDiagnostic(kind, onDone) {
  const sid = app.session.student.id;
  const KEY = `pixeltrail.diag.${sid}.${kind}`;
  let answers = {};
  try { answers = cleanAnswers(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { answers = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch (_) { /* Then a reload starts again. */ } };
  let at = -1;
  let sending = false;
  const box = h('section.card.stack.diag-card');
  const after = kind === 'post';

  const intro = () => h('div.stack',
    h('p.eyebrow', after ? 'After the unit' : 'Before the unit'),
    h('h1', after ? 'Quick check: what do you know now?' : 'Quick check: what do you know so far?'),
    h('ul.diag-rules',
      h('li', `${QUESTIONS.length} short questions. About 10 minutes.`),
      h('li', 'It is not graded and earns no points.'),
      h('li', 'Work alone, with no notes and no help.'),
      h('li', md('Not sure? Choose **I don\'t know yet**. That is a real answer.'))),
    h('p.muted', after ? 'You took this before the unit. Now you can see how much you have grown.' : 'You will take it again at the end, to see how much you have grown.'),
    h('button.btn.primary.big', { type: 'button', onclick: () => { at = Math.max(0, QUESTIONS.findIndex((q) => answers[q.id] === undefined)); draw(); } }, Object.keys(answers).length ? 'Keep going' : 'Start'));

  const question = (q, n) => {
    const order = shuffledOptions(q, sid);
    const choose = (i) => { answers[q.id] = i; keep(); draw(); };
    const picked = answers[q.id];
    const last = n === QUESTIONS.length - 1;
    return h('div.stack',
      h('div.diag-progress', h('span', `Question ${n + 1} of ${QUESTIONS.length}`), h('div.diag-bar', h('i', { style: `width:${Math.round(((n + 1) / QUESTIONS.length) * 100)}%` }))),
      h('h2.diag-q', md(q.q)),
      q.code && h('pre.diag-code', { translate: 'no' }, q.code),
      h('div.diag-options', { role: 'radiogroup', 'aria-label': 'Choices' },
        order.map((i) => h('button.diag-option', { type: 'button', role: 'radio', 'aria-checked': picked === i ? 'true' : 'false', onclick: () => choose(i) }, md(q.options[i]))),
        h('button.diag-option.unsure', { type: 'button', role: 'radio', 'aria-checked': picked === DONT_KNOW ? 'true' : 'false', onclick: () => choose(DONT_KNOW) }, 'I don\'t know yet')),
      h('div.row.between',
        h('button.btn', { type: 'button', onclick: () => { at--; draw(); } }, 'Back'),
        last
          ? h('button.btn.primary', { type: 'button', disabled: picked === undefined || sending, onclick: handIn }, sending ? 'Handing in…' : 'Hand it in')
          : h('button.btn.primary', { type: 'button', disabled: picked === undefined, onclick: () => { at++; draw(); } }, 'Next')));
  };

  const done = (res) => {
    const now = scoreOf(answers);
    const before = res && res.pre ? scoreOf(res.pre) : null;
    return h('div.stack',
      h('p.eyebrow', 'Handed in'),
      h('h1', 'Thank you!'),
      after && before
        ? h('p.diag-result', { translate: 'no' }, `Before the unit: ${before.right} of ${before.total}. Now: ${now.right} of ${now.total}.`)
        : null,
      h('p', after
        ? (before && now.right > before.right ? `That is ${now.right - before.right} more than before. You learned that.` : 'Thanks for doing your best.')
        : 'You will take this again at the end of the unit, to see how much you have grown.'),
      h('button.btn.primary.big', { type: 'button', onclick: onDone }, after ? 'Back to Pixel Trail' : 'Start coding'));
  };

  async function handIn() {
    if (sending) return;
    sending = true;
    draw();
    const res = await attempt(() => app.store.submitDiagnostic(kind, answers));
    sending = false;
    if (!res) { draw(); return; }
    try { localStorage.removeItem(KEY); } catch (_) { /* Nothing to tidy. */ }
    clear(box).append(done(res));
  }
  function draw() { clear(box).append(at < 0 ? intro() : question(QUESTIONS[at], at)); }
  draw();
  return h('div.diag-page', box);
}

// ---- The teacher's side ----

const show = (v, unit = '%') => (v === null || v === undefined ? '–' : `${v}${unit}`);
const signed = (v, unit = '') => (v === null || v === undefined ? '–' : `${v > 0 ? '+' : ''}${v}${unit}`);
const MODES = [['', 'Pre quiz: students take it when they sign in'], ['post', 'Post quiz: students take it when they sign in'], ['off', 'Off: nobody is asked']];

/** Which quiz a class is on, as a list the teacher changes. The screen changes at once and saves behind it. */
function modePicker(cls, changed) {
  const select = h('select', { 'aria-label': `Growth quiz for ${cls.name}` }, MODES.map(([value, label]) => h('option', { value, selected: (cls.diag || '') === value }, label)));
  select.addEventListener('change', () => {
    const was = cls.diag || '';
    cls.diag = select.value;
    if (changed) changed();
    later(() => app.store.setDiagnostic(cls.id, select.value), `The growth quiz setting for ${cls.name} did not save.`, () => { cls.diag = was; select.value = was; if (changed) changed(); });
  });
  return select;
}

const bar = (v, cls) => h('span.growth-bar', h('i', { class: cls, style: `width:${v === null ? 0 : v}%` }));

/** The report itself, from students and their rows. Used for one class and for all of them together. */
function reportView(students, rows, title, classNames) {
  const r = growthReport(students, rows);
  if (!r.counts.pre && !r.counts.post) return h('p.muted', 'Nobody has taken the quiz yet. Students are asked the next time they sign in.');
  const day = new Date().toLocaleDateString('en-CA');
  return h('div.stack',
    h('div.growth-facts',
      h('div', h('strong', `${r.counts.pre} of ${r.counts.students}`), h('span', 'took the pre quiz')),
      h('div', h('strong', `${r.counts.post} of ${r.counts.students}`), h('span', 'took the post quiz')),
      h('div', h('strong', show(r.counts.both ? r.average.prePaired : r.average.pre)), h('span', 'average before')),
      h('div', h('strong', show(r.counts.both ? r.average.postPaired : r.average.post)), h('span', 'average after')),
      r.counts.both > 0 && h('div', h('strong', `${r.met} of ${r.counts.both}`), h('span', 'met the goal')),
      r.counts.both > 0 && h('div', h('strong', `${r.improved} of ${r.counts.both}`), h('span', 'students improved'))),
    r.counts.both > 0 && h('p.muted.small', `Averages and growth count only the ${r.counts.both} student${r.counts.both === 1 ? '' : 's'} who took both, so absences do not move them. Average change: ${signed(r.average.gain)} of ${r.total} questions. The goal: ${r.goal.bar} or more of ${r.total} (80%) after, or ${r.goal.gain} or more questions (30 points) of growth.`),
    h('h3', 'By standard'),
    h('div.table-wrap', h('table.board.growth-table',
      h('thead', h('tr', h('th', 'Standard'), h('th', 'Before'), h('th', 'After'), h('th', 'Change'))),
      h('tbody', r.standards.map((s) => h('tr',
        h('th', { scope: 'row' }, h('div', h('strong', { translate: 'no' }, s.code.replace('6-8.', '')), ` ${s.concept}`), h('div.small.muted', { translate: 'no' }, s.text)),
        h('td', show(s.pre), bar(s.pre, 'pre')),
        h('td', show(s.post), bar(s.post, 'post')),
        h('td', signed(s.gain, ' pts'))))))),
    h('h3', r.hasPost ? 'Standards to teach again' : 'Where the class is starting lowest'),
    r.reteach.length
      ? h('ul.growth-list', r.reteach.map((s) => h('li', h('strong', { translate: 'no' }, s.code.replace('6-8.', '')), ` ${s.concept}: `, r.hasPost ? `${show(s.post)} after the unit, ${signed(s.gain, ' points')}.` : `${show(s.pre)} before the unit.`)))
      : h('p.muted', 'None stand out.'),
    r.hasPost && h('h3', 'Questions most students still miss'),
    r.hasPost && (r.stuck.length
      ? h('ul.growth-list', r.stuck.map((q) => h('li', h('span', md(q.q)), ` ${show(q.post)} right. `, q.mistake && h('span.muted', 'Most common other answer: ', h('span', { translate: 'no' }, `"${q.mistake.text}"`), ` (${q.mistake.n} of ${q.mistake.of}).`))))
      : h('p.muted', 'None. Every question improved and at least half the class got it right.')),
    h('details', h('summary', 'Every question'),
      h('div.table-wrap', h('table.board.growth-table',
        h('thead', h('tr', h('th', 'Question'), h('th', 'Standard'), h('th', 'Before'), h('th', 'After'))),
        h('tbody', r.questions.map((q) => h('tr', h('th', { scope: 'row' }, md(q.q), q.code && h('pre.diag-code.small', { translate: 'no' }, q.code)), h('td', { translate: 'no' }, q.standard.replace('6-8.', '')), h('td', show(q.pre)), h('td', show(q.post)))))))),
    h('details', h('summary', 'Each student'),
      h('div.table-wrap', h('table.board.growth-table',
        h('thead', h('tr', classNames && h('th', 'Class'), h('th', 'Student'), h('th', 'Before'), h('th', 'After'), h('th', 'Change'))),
        h('tbody', r.people.map((p) => h('tr', classNames && h('td', { translate: 'no' }, classNames[p.class_id] || ''), h('th', { scope: 'row', translate: 'no' }, p.name),
          h('td', p.pre ? `${p.pre.right} of ${r.total}` : '–'), h('td', p.post ? `${p.post.right} of ${r.total}` : '–'), h('td', signed(p.gain)))))))),
    h('div.row',
      h('button.btn.small', { type: 'button', onclick: () => { download(`pixel-trail-growth-${day}.md`, growthMarkdown(r, title, day), 'text/markdown'); toast('Saved the report, with student names removed.'); } }, '⬇ Report for your goal (no names)'),
      h('button.btn.small', { type: 'button', onclick: () => download(`pixel-trail-growth-scores-${day}.csv`, growthCSV(r, classNames || {}), 'text/csv') }, '⬇ Scores (spreadsheet)')),
    h('p.muted.small', `The same ${r.total} questions are used both times, two for each of ${r.standards.length} standards. These results are for you only: they are not grades and earn no points.`));
}

/** One class's part of the class page. */
export async function growthTab(cls) {
  const data = await app.store.diagnosticResults(cls.id);
  const mine = data.classes[0] || { id: cls.id, name: cls.name, diag: '' };
  return h('div.stack',
    h('section.card.stack',
      h('h2', 'Growth quiz'),
      h('p', 'A short quiz before the unit and the same one after it, to measure growth for your student learning goal.'),
      h('label.field', h('span', 'Right now'), modePicker(mine)),
      h('p.muted.small', 'A student who owes the quiz sees it before anything else when they next open Pixel Trail. Switch to the post quiz when the unit ends.')),
    h('section.card.stack', h('h2', 'Results'), reportView(data.students, data.rows, cls.name, null)),
    h('p', h('a', { href: '#/growth' }, 'Growth across all your classes →')));
}

/** Every class together: #/growth. */
export async function viewGrowth() {
  const data = await app.store.diagnosticResults();
  const names = Object.fromEntries(data.classes.map((c) => [c.id, c.name]));
  const table = h('div');
  const drawTable = () => clear(table).append(h('div.table-wrap', h('table.board.growth-table',
    h('thead', h('tr', h('th', 'Class'), h('th', 'Right now'), h('th', 'Pre taken'), h('th', 'Post taken'), h('th', 'Before'), h('th', 'After'))),
    h('tbody', data.classes.map((c) => {
      const r = growthReport(data.students.filter((s) => s.class_id === c.id), data.rows);
      return h('tr', h('th', { scope: 'row' }, h('a', { href: `#/class/${c.id}/growth`, translate: 'no' }, c.name)), h('td', modePicker(c)),
        h('td', `${r.counts.pre} of ${r.counts.students}`), h('td', `${r.counts.post} of ${r.counts.students}`), h('td', show(r.counts.both ? r.average.prePaired : r.average.pre)), h('td', show(r.counts.both ? r.average.postPaired : r.average.post)));
    })))));
  drawTable();
  const setAll = (mode, words) => h('button.btn.small', { type: 'button', onclick: async () => {
    if (!(await confirmBox(`${words} for every class?`, mode === 'post' ? 'Every student will be asked to take the post quiz the next time they open Pixel Trail.' : 'You can change it back at any time.', 'Yes'))) return;
    const holder = h('div', loading());
    clear(table).append(holder);
    for (const c of data.classes) { if ((c.diag || '') !== mode) { const ok = await attempt(() => app.store.setDiagnostic(c.id, mode)); if (ok) c.diag = mode; } }
    drawTable();
  } }, words);
  return h('div.stack',
    h('div', h('p.eyebrow', h('a', { href: '#/' }, 'Classes')), h('h1', 'Growth across your classes')),
    h('section.card.stack', h('h2', 'Which quiz each class is on'), table,
      h('div.row', setAll('post', 'Open the post quiz'), setAll('', 'Go back to the pre quiz'), setAll('off', 'Turn the quiz off'))),
    h('section.card.stack', h('h2', 'All classes together'), reportView(data.students, data.rows, `All classes (${data.classes.map((c) => c.name).join(', ')})`, names)));
}
