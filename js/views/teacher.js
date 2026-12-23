// Teacher screens: classes, roster, gradebook, reviewing work, and browsing lessons.
import { buildClassFile } from '../curriculum/classfile.js';
import { effortOf, worthALook } from '../curriculum/effort.js';
import { classLetters, CHECK_BELOW } from '../curriculum/letters.js';
import { todayISO } from '../curriculum/due.js';
import { teamsTab } from './crew.js';
import { h, clear, toast, attempt, modal, confirmBox, download, md, later, loading } from '../ui.js';
import { TEACHER_DISPLAY } from '../settings.js';
import { app, go, render } from '../main.js';
import { getLesson, rubricFor, checkSummary, workKey } from '../curriculum/engine.js';
import { pointsFor, asPoints, isProject, lessonSlots, allSlots, wireSlot } from '../curriculum/classroom.js';
import { alignmentFor, standardByCode } from '../curriculum/alignment.js';
import { PATHS, PATH_IDS, STAGES, SIDE_TRAILS, sequence, stageOf, isBeyond } from '../curriculum/graph.js';
import { createPlayer } from '../sandbox.js';
import { statsFor, TEACHER_BADGES, isDone } from '../game/rules.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { mapView, legend, leaderboard } from './map.js';
import { makeEditor } from './lesson.js';
import { openImport, openSync, assignmentsTab, keepingUpTab } from './classroom.js';
import { groupsTab, sendGradesTab, teamPanel, allGradesButton, pastDueAll, autoSendOn, categoryButton } from './groups.js';
import { feedbackTab, helpCard, stalledCard } from './feedback.js';
import { bugsCard } from './bugs.js';
import { growthTab } from './diagnostic.js';
import { badgeChip } from './student.js';

export async function viewTeacherHome() {
  const [classes, alerts, data, bugs] = await Promise.all([app.store.listClasses(), app.store.alertSummary ? app.store.alertSummary() : {},
    // Only the teacher who set the app up gets an answer here.
    app.store.dataInfo().catch(() => null), app.store.bugReports().catch(() => [])]);
  const name = h('input', { required: true, maxlength: 80, placeholder: 'Period 3: Game Design', 'aria-label': 'New class name' });
  return h('div.stack',
    h('div.row.between', h('h1', 'Your classes'), h('div.row', classes.length > 0 && h('a.btn', { href: '#/growth' }, '📊 Growth quiz'), classes.length > 0 && h('a.btn', { href: '#/feedback' }, '💬 Feedback from all classes'), app.store.hasClassroom && classes.length > 0 && h('button.btn', { onclick: () => openSync(render) }, '🔄 Sync students'), app.store.hasClassroom && h('button.btn', { onclick: () => openImport(render) }, 'Import from Google Classroom'))),
    // App.html was replaced and Code.gs was not. New work stays in the old lesson versions until it is.
    !app.session.revs && h('section.card.stack.alert', h('h2', 'Code.gs is from an older build'),
      h('p', 'The app was updated but Code.gs was not. Paste the new Code.gs into the Apps Script editor, then deploy a new version. Until then, students get the earlier versions of the rewritten lessons. No work is lost.')),
    classes.length > 0 && gradingCard(classes),
    classes.length > 0 && termCard(),
    classes.length
      ? h('div.class-grid', classes.map((c) => h('a.card.class-card', { href: `#/class/${c.id}` }, h('h2', c.name), alerts[c.id] > 0 && h('p.alert-chip', `${alerts[c.id]} need${alerts[c.id] === 1 ? 's' : ''} a check-in`), c.code && h('p', 'Class code: ', h('strong.code', c.code)))))
      : h('p.muted', 'No classes yet. Make your first one below.'),
    h('form.card.row.add-class', {
      onsubmit: async (e) => {
        e.preventDefault();
        const c = await attempt(() => app.store.createClass(name.value.trim()));
        if (c) go(`/class/${c.id}`);
      },
    }, name, h('button.btn.primary', { type: 'submit' }, 'Create class')),
    bugsCard(bugs),
    data && dataCard(data),
    h('section.card.stack',
      h('h2', 'How a class works'),
      h('ol.howto',
        app.store.usesPasscodes
          ? h('li', 'Create a class, then paste in your students\' names. Each one gets a username and passcode.')
          : h('li', 'Create a class, then paste in your students\' names and school emails.'),
        h('li', app.store.usesPasscodes ? 'Students sign in with the class code and start at Base Camp. After five lessons they choose a road.' : 'Share this page\'s link with students. Their school Google account signs them in. They start at Base Camp, and after five lessons they choose a road.'),
        h('li', 'Submitted work lands in your review queue. Run it, read the code, score the rubric, and approve it or send it back.'),
        h('li', 'Classmates see each other on the journey map, with ranks and badges. Scores and feedback stay private.'),
      ),
    ),
  );
}

/**
 * Grading for every class from the Classes page. The teacher asked to review everything waiting in
 * one run, without opening each class, and to send every class's grades to Classroom in one press.
 */
function gradingCard(classes) {
  // What is waiting comes in a trip of its own, after the page is up, and as one light list for
  // every class. Asking for each class's whole work list here made the app too slow to start.
  const head = h('h2', 'Waiting for review');
  const body = h('div.stack.tight', loading());
  const names = new Map(classes.map((c) => [c.id, c.name]));
  setTimeout(async () => {
    let list;
    try { list = await app.store.waitingWork(); } catch (e) { clear(body).append(h('p.warn', (e && e.message) || 'That could not be loaded.')); return; }
    const mine = list.filter((w) => names.has(w.class_id) && !graded.has(w.id));
    const waiting = classes.map((c) => ({ c, list: mine.filter((w) => w.class_id === c.id).sort((a, b) => String(a.submitted_at).localeCompare(String(b.submitted_at))) })).filter((x) => x.list.length);
    const total = mine.length;
    head.textContent = total ? `Waiting for review (${total})` : 'Waiting for review';
    const start = () => {
      // One queue, a class at a time, oldest first within a class.
      across = waiting.flatMap(({ c, list: ws }) => ws.map((w) => ({ id: w.id, class_id: c.id, class_name: c.name })));
      go(`/review/${across[0].id}`);
    };
    clear(body).append(total
      ? h('p', { translate: 'no' }, waiting.map((x) => `${x.c.name}: ${x.list.length}`).join(' · '))
      : h('p.muted', 'All caught up in every class.'),
    total > 0 ? h('div.row', h('button.btn.primary', { type: 'button', onclick: start }, `Review all ${total}`)) : '');
  }, 0);
  const all = app.store.hasClassroom ? allGradesButton(() => classes) : null;
  return h('section.card.stack', head, body, all && h('div.row', all.button, pastDueAll(() => classes), categoryButton(() => classes).button), all && all.out);
}

/** Where the app keeps its data, with backups and the tools to get it back. Only the owner sees it. */
function dataCard(first) {
  const body = h('div.stack');
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : (word.endsWith('s') ? 'es' : 's')}`;
  const draw = (d) => {
    const switchLink = h('input', { placeholder: 'Paste a Google Sheet link', 'aria-label': 'Link to the Sheet to use' });
    const combineLink = h('input', { placeholder: 'Paste a Google Sheet link', 'aria-label': 'Link to the Sheet to bring in' });
    clear(body).append(
      h('p', 'Everything is stored in ', h('a', { href: d.url, target: '_blank', rel: 'noopener' }, d.name), `: ${plural(d.classes, 'class')}, ${plural(d.students, 'student')}.`),
      h('div.row',
        h('button.btn.small', { onclick: async () => { const next = await attempt(() => app.store.backupNow()); if (next) { toast('Backup saved to your Google Drive.'); draw(next); } } }, 'Back up now'),
        h('span.muted', d.backups.length ? 'Backups: ' : 'A backup is made each day you open the app.'),
        d.backups.slice(0, 5).map((b) => h('a', { href: b.url, target: '_blank', rel: 'noopener' }, b.day))),
      // Say which file is the real one, and whether today's copy worked: the teacher saw copies pile
      // up in Drive, then stop, and worried a clean-up might take the original.
      d.backup_error && d.backup_error.message && h('p.warn', { translate: 'no' }, `The backup on ${d.backup_error.day} did not work: ${d.backup_error.message}`),
      h('p.small.muted', 'The Sheet named above is the one Pixel Trail uses. Do not delete or rename it. Each daily copy in your Drive is named "Pixel Trail Backup" with its date. Pixel Trail never deletes anything in your Drive, so you can delete old backups yourself whenever you like.'),
      h('details', h('summary', 'Classes or students look missing?'),
        h('div.stack',
          h('p.muted', 'Do not make them again. First check the Sheet above is the right one. If your data is in a different Sheet, use it or bring it in here.'),
          d.history.length > 1 && h('p.muted', 'Sheets this app has used: ', d.history.map((x, i) => [i ? ', ' : '', h('a', { href: `https://docs.google.com/spreadsheets/d/${x.id}/edit`, target: '_blank', rel: 'noopener' }, new Date(x.at).toLocaleDateString())])),
          h('form.row', { onsubmit: async (e) => {
            e.preventDefault();
            if (!await confirmBox('Use this Sheet instead?', 'The app will read and save there from now on. Nothing is copied or deleted.', 'Use it')) return;
            const next = await attempt(() => app.store.dataSwitch(switchLink.value));
            if (next) { toast('Now using that Sheet.'); location.reload(); }
          } }, switchLink, h('button.btn.small', { type: 'submit' }, 'Use this Sheet')),
          h('form.row', { onsubmit: async (e) => {
            e.preventDefault();
            const plan = await attempt(() => app.store.dataCombine(combineLink.value, false));
            if (!plan) return;
            const adds = `It adds ${plural(plan.classes, 'class')}, ${plural(plan.students, 'student')}, and ${plural(plan.lessons, 'lesson')}. ${plural(plan.same_students, 'student')} in both keep the best of each lesson (${plan.better_lessons} improved). Nothing is removed, and a backup is made first.`;
            if (!await confirmBox(`Bring in "${plan.name}"?`, adds, 'Bring it in')) return;
            if (await attempt(() => app.store.dataCombine(combineLink.value, true))) { toast('Combined.'); location.reload(); }
          } }, combineLink, h('button.btn.small', { type: 'submit' }, 'Bring in its data')))));
  };
  draw(first);
  return h('details.card.data-card', h('summary', h('strong', 'Your data and backups')), body);
}

function rosterTab(cls, students, board, reload) {
  // One file with the whole class in it, to keep or to bring into another copy of Pixel Trail.
  const copyStatus = h('span.muted.small', { 'aria-live': 'polite' });
  const copyCard = students.length > 0 && h('details.card.data-card', h('summary', h('strong', 'Download this class as a file')),
    h('div.stack',
      h('p', 'One file with every student, their code, answers, grades and badges. It holds real names and school emails, so keep it on your own computer.'),
      h('div.row', h('button.btn', {
        type: 'button',
        onclick: async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          try {
            const works = await app.store.classWork(cls.id);
            const full = new Map();
            // A few at a time, so the trips share a batch and the class's quota is not flooded.
            for (let k = 0; k < works.length; k += 8) {
              copyStatus.textContent = `Reading work ${Math.min(k + 8, works.length)} of ${works.length}…`;
              const part = await Promise.all(works.slice(k, k + 8).map((w) => app.store.getWorkFull(w.id)));
              part.forEach((f, n) => { if (f) full.set(works[k + n].id, f); });
            }
            download(`${cls.name}-class.json`, JSON.stringify(buildClassFile(cls, students, board, works, full)), 'application/json');
            copyStatus.textContent = 'Saved to your downloads.';
          } catch (err) {
            copyStatus.textContent = '';
            toast(err.message || 'Could not make the file.', 'error');
          }
          btn.disabled = false;
        },
      }, 'Download class file'), copyStatus)));
  const usesPasscodes = app.store.usesPasscodes;
  const names = h('textarea', { rows: 5, placeholder: usesPasscodes ? 'One name per line.\nFirst name and last initial works well:\nAri M\nBea T' : 'One student per line: name, then school email.\nAri M, ari@yourschool.org\nBea T, bea@yourschool.org', 'aria-label': usesPasscodes ? 'Student names' : 'Student names and school emails' });
  const statsById = new Map(board.map((b) => [b.id, statsFor(b)]));

  const showPasscodes = (rows) => {
    modal((close) => h('div.stack',
      h('h2', 'Save these now'),
      h('p', 'Passcodes are stored scrambled, so this is the only time you can see them. Print or copy them for your students. You can always make a new one.'),
      h('div.table-wrap', h('table.board', h('thead', h('tr', h('th', 'Name'), h('th', 'Username'), h('th', 'Passcode'))), h('tbody', rows.map((r) => h('tr', h('td', r.display_name), h('td.mono', r.username), h('td.mono', r.passcode)))))),
      h('p', 'Class code: ', h('strong.code', cls.code)),
      h('div.row.end',
        h('button.btn', { onclick: () => download(`${cls.name}-logins.csv`, `name,username,passcode,class code\n${rows.map((r) => [r.display_name, r.username, r.passcode, cls.code].map(csv).join(',')).join('\n')}`, 'text/csv') }, 'Download CSV'),
        h('button.btn', { onclick: () => printCards(cls, rows) }, 'Print login cards'),
        h('button.btn.primary', { onclick: close }, 'Done'),
      ),
    ));
  };

  return h('div.stack',
    app.store.hasClassroom && h('div.row', h('button.btn', { type: 'button', onclick: () => openSync(reload, cls) }, '🔄 Sync with Google Classroom'), h('span.muted.small', 'Adds students who joined the course, and moves in anyone who switched from another of your courses. Removes nobody.')),
    copyCard,
    h('form.card.stack', {
      onsubmit: async (e) => {
        e.preventDefault();
        const list = names.value.split('\n').map((x) => x.trim()).filter(Boolean);
        if (!list.length) return;
        const rows = await attempt(() => app.store.addStudents(cls.id, list));
        if (rows) { if (usesPasscodes) showPasscodes(rows); else toast(`Added ${rows.length} student${rows.length === 1 ? '' : 's'}.`); reload(); }
      },
    }, h('h2', 'Add students'), names, h('p.muted.small', usesPasscodes ? 'For privacy, consider first name and last initial. Classmates can see these names.' : 'For privacy, consider first name and last initial. Classmates see names, but never emails. Students sign in with their school Google account.'), h('button.btn.primary', { type: 'submit' }, 'Add students')),
    students.length === 0 ? h('p.muted', 'No students yet.') : h('div.table-wrap', h('table.board',
      h('thead', h('tr', h('th', { scope: 'col' }, 'Student'), h('th', { scope: 'col' }, usesPasscodes ? 'Username' : 'School email'), h('th', { scope: 'col' }, 'Road'), h('th', { scope: 'col' }, 'Game'), h('th.num', { scope: 'col' }, 'Lessons'), h('th', { scope: 'col' }, 'Actions'))),
      h('tbody', students.map((s) => h('tr',
        h('td.person', h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 2), alt: '' }), s.display_name),
        h('td.mono', s.username),
        h('td', h('select', {
          'aria-label': `Road for ${s.display_name}`,
          onchange: (e) => { const road = e.target.value || null; const was = s.path; const box = e.target; s.path = road; toast(`Road changed for ${s.display_name}. Their saved work stays.`); later(() => app.store.setStudentPath(s.id, road), `The road for ${s.display_name} did not save.`, () => { s.path = was; box.value = was || ''; }); },
        }, h('option', { value: '', selected: !s.path }, 'Not chosen'), PATH_IDS.map((p) => h('option', { value: p, selected: s.path === p }, PATHS[p].road)))),
        h('td', s.game_name || ''),
        h('td.num', statsById.get(s.id)?.done.size ?? 0),
        h('td.row.tight-row',
          h('button.btn.small.primary', { onclick: () => studentPanel(s, reload) }, `${s.extras && s.extras.wizard ? '🧙 ' : ''}${s.extras && s.extras.support ? '🧩 ' : ''}Set up`),
          h('button.btn.small', { onclick: () => awardDialog(s, reload) }, 'Give badge'),
          usesPasscodes && h('button.btn.small', {
            onclick: async () => {
              if (!(await confirmBox('Make a new passcode?', `${s.display_name}'s old passcode will stop working.`, 'Make new passcode'))) return;
              const pass = await attempt(() => app.store.resetPasscode(s.id));
              if (pass) showPasscodes([{ ...s, passcode: pass }]);
            },
          }, 'New passcode'),
          h('button.btn.small', {
            onclick: async () => {
              if (await confirmBox('Remove this student?', `This permanently deletes ${s.display_name}'s account, games, and grades. It cannot be undone.`, 'Delete student', true)) {
                await attempt(() => app.store.removeStudent(s.id));
                reload();
              }
            },
          }, 'Remove'),
        ),
      ))),
    )),
    h('section.stack.danger-zone',
      h('button.btn.small', {
        onclick: async () => {
          if (await confirmBox('Delete this class?', `This permanently deletes "${cls.name}" with all its students, work, and grades.`, 'Delete class', true)) {
            await attempt(() => app.store.deleteClass(cls.id));
            go('/');
          }
        },
      }, 'Delete class'),
    ),
  );
}

function printCards(cls, rows) {
  const w = window.open('', '_blank', 'noopener=no');
  if (!w) { toast('Allow pop-ups to print cards.', 'error'); return; }
  const doc = w.document;
  doc.title = `${cls.name} logins`;
  const style = doc.createElement('style');
  style.textContent = 'body{font:16px system-ui;display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px}.c{border:2px dashed #666;padding:14px;break-inside:avoid}b{font-size:20px}code{font-size:17px}';
  doc.head.append(style);
  for (const r of rows) {
    const c = doc.createElement('div');
    c.className = 'c';
    const add = (label, value, tag) => {
      const p = doc.createElement('div');
      p.append(label ? `${label} ` : '');
      const v = doc.createElement(tag);
      v.textContent = value;
      p.append(v);
      c.append(p);
    };
    add('', r.display_name, 'b');
    add('Class code:', cls.code, 'code');
    add('Username:', r.username, 'code');
    add('Passcode:', r.passcode, 'code');
    doc.body.append(c);
  }
  w.print();
}

function awardDialog(student, reload) {
  modal((close) => {
    let chosen = TEACHER_BADGES[0].id;
    const list = h('div.badge-pick');
    const note = h('input', { maxlength: 140, placeholder: 'Optional note. Classmates can see this.', 'aria-label': 'Note' });
    const draw = () => clear(list).append(...TEACHER_BADGES.map((b) => h('button.badge', { 'aria-pressed': chosen === b.id ? 'true' : 'false', onclick: () => { chosen = b.id; draw(); } }, h('span.badge-icon', b.icon), h('span', b.name), h('small', b.desc))));
    draw();
    return h('div.stack', h('h2', `Give ${student.display_name} a badge`), list, note, h('div.row.end', h('button.btn', { onclick: close }, 'Cancel'), h('button.btn.primary', {
      onclick: () => { const text = note.value.trim(); toast('Badge awarded! +25 XP.'); close(); later(() => app.store.giveAward(student.id, chosen, text), `The badge for ${student.display_name} did not save.`).then(reload); },
    }, 'Give badge')));
  });
}

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;

/**
 * Handed-in work that may have been clicked through: skipped steps, questions answered like
 * guesses, an empty reflection. For the teacher only, and only ever a reason to look.
 */
function lookCard(works, nameOf) {
  const found = worthALook(works).filter((x) => nameOf.has(x.work.student_id));
  if (!found.length) return null;
  const row = ({ work, effort }) => h('li', { class: effort.level },
    h('a', { href: `#/review/${work.id}` }, h('strong', { translate: 'no' }, nameOf.get(work.student_id)), ` · ${getLesson(work.lesson_id).title}`),
    h('span.look-tag', effort.level === 'rushed' ? 'Likely clicked through' : 'Worth a look'),
    h('ul.look-notes', effort.notes.map((n) => h('li', n))));
  return h('details.card.stack.look-card', { open: found.some((x) => x.effort.level === 'rushed') },
    h('summary', h('strong', `Did they do the work? (${found.length} to check)`)),
    h('p.muted.small', 'Work that was handed in with steps skipped, questions answered like guesses, or no reflection. These are reasons to look, not proof. Only you see this.'),
    h('ul.look-list', found.slice(0, 30).map(row)),
    found.length > 30 && h('p.muted.small', `And ${found.length - 30} more.`));
}

/**
 * A letter grade for each student, for the unit and for a term the teacher dates, with the students
 * to check in on first. The teacher asked for it to see at a glance who needs a word. It is worked
 * out here from scores already on the page, is never sent anywhere, and is for the teacher only.
 */
const TERM = 'pixeltrail.term';
/**
 * The term's two dates and what past-due work counts as. One term for all of the teacher's classes,
 * kept with their account on the server (`getTerm`, `saveTerm`), so it is the same on every computer
 * and is set once: on the Classes page, or from any class's letter grades. This browser's copy shows
 * at once and is what is used if the server cannot be asked.
 */
function termControls(onChange) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(TERM) || '{}') || {}; } catch (_) { /* Start plain. */ }
  const from = h('input', { type: 'date', value: kept.from || '', 'aria-label': 'First day of the term' });
  const to = h('input', { type: 'date', value: kept.to || '', 'aria-label': 'Last day of the term' });
  const missing = h('select', { 'aria-label': 'What past-due work that is not handed in counts as' },
    [['50', 'half credit (50%)'], ['0', 'zero'], ['', 'nothing (leave it out)']].map(([v, t]) => h('option', { value: v, selected: String(kept.missing ?? '50') === v }, t)));
  const saved = h('span.muted.small', { 'aria-live': 'polite' });
  const now = () => ({ from: from.value, to: to.value, missing: missing.value });
  const show = (t) => { from.value = t.from || ''; to.value = t.to || ''; missing.value = String(t.missing ?? '50'); };
  const keepHere = () => { try { localStorage.setItem(TERM, JSON.stringify(now())); } catch (_) { /* This visit only. */ } };
  [from, to, missing].forEach((el) => el.addEventListener('change', () => {
    keepHere();
    if (onChange) onChange(now());
    saved.textContent = 'Saving…';
    app.store.saveTerm(now()).then(() => { saved.textContent = 'Saved for all your classes.'; }, () => { saved.textContent = 'Kept on this computer only. It did not save to the server.'; });
  }));
  const ready = app.store.getTerm().then((t) => { if (t && (t.from || t.to || t.set)) { show(t); keepHere(); } }, () => {}).then(() => now());
  const el = h('div.row', h('label.field', h('span', 'Term starts'), from), h('label.field', h('span', 'Term ends'), to), h('label.field', h('span', 'Past-due work not handed in counts as'), missing), saved);
  return { el, now, ready };
}
/** On the Classes page: set the term once for every class. */
function termCard() {
  const term = termControls();
  return h('details.card.stack', h('summary', h('strong', '📅 Term dates for all classes')),
    h('p.muted.small', 'Used for the "This term" letter grade on every class\'s Grades part. Set it once here; change it when the term changes.'),
    term.el);
}
function lettersCard(cls, students, works) {
  const body = h('div.stack.tight', loading());
  let dates = null;
  const controls = termControls(() => draw());
  const cell = (g) => (g && g.pct !== null ? [h('strong.letter', { class: g.pct < CHECK_BELOW ? 'low' : '' }, g.letter), h('span.muted.small', ` ${Math.round(g.pct)}%`)] : h('span.muted', '—'));
  const draw = () => {
    if (!dates) return;
    const set = controls.now();
    const term = !!(set.from || set.to);
    const rows = classLetters(students, works, dates, { today: todayISO(), missing: set.missing === '' ? null : Number(set.missing), from: set.from, to: set.to });
    const check = rows.filter((r) => r.check);
    clear(body).append(
      h('p', h('strong', check.length ? `${check.length} to check in on: ` : 'Nobody to check in on right now.'), check.length ? h('span', { translate: 'no' }, check.map((r) => r.student.display_name).join(', ')) : ''),
      h('div.table-wrap', h('table.letters', h('thead', h('tr', h('th', 'Student'), h('th', 'Unit'), h('th', term ? 'This term' : 'This term (set the dates)'), h('th', 'Past due'), h('th', 'Waiting for you'))),
        h('tbody', rows.map((r) => h('tr', { class: r.check ? 'checkin' : '' },
          h('th', { translate: 'no' }, r.check ? '👋 ' : '', r.student.display_name),
          h('td', cell(r.unit)), h('td', term ? cell(r.term) : h('span.muted', '—')),
          h('td', r.unit.missing ? h('span.warn', { title: `Lesson${r.unit.late.length === 1 ? '' : 's'} ${r.unit.late.join(', ')}` }, String(r.unit.missing)) : ''),
          h('td', r.unit.waiting ? String(r.unit.waiting) : '')))))));
  };
  // Due dates say what is past due and which term a lesson belongs to. Without them the grades still show.
  Promise.all([app.store.classDue(cls.id).catch(() => ({})), controls.ready]).then(([d]) => { dates = d || {}; draw(); });
  return h('details.card.stack.letters-card', { open: true },
    h('summary', h('strong', '🔤 Letter grades and who to check in on')),
    h('p.muted.small', `Only you see this. It is your rubric scores added up by each lesson's points: A+ is 97 and up, and under ${CHECK_BELOW} (below a C-) or two lessons past due puts a student on the check-in list. A lesson belongs to the term its due date is in.`),
    controls.el,
    h('p.muted.small', 'The term is the same for all your classes.'),
    body);
}

function gradebookTab(cls, students, works) {
  const SLOTS = sequence('platformer').length;
  const byKey = new Map(works.map((w) => [`${w.student_id}:${w.lesson_id}`, w]));
  const queue = works.filter((w) => w.status === 'submitted').sort((a, b) => (a.submitted_at || '').localeCompare(b.submitted_at || ''));
  const nameOf = new Map(students.map((s) => [s.id, s.display_name]));
  const cellFor = (s, i) => {
    const seq = sequence(s.path);
    const id = seq[i];
    if (!id) return h('td.cell.empty', '');
    const w = byKey.get(`${s.id}:${id}`);
    const title = getLesson(id).title;
    if (!w || w.status === 'in_progress') return h('td.cell', { title, class: w ? 'working' : 'none' }, w ? '…' : '');
    const label = w.grade ? `${w.grade.total}` : '●';
    // A corner mark on work that looks clicked through, so it stands out in the grid too.
    const effort = effortOf(w);
    const rushed = effort.level === 'rushed';
    return h('td.cell', { class: `${w.status} ${rushed ? 'rushed' : ''}`, title: `${title}: ${w.status}${rushed ? `. Worth a look: ${effort.notes.join(' ')}` : ''}` }, h('a', { href: `#/review/${w.id}`, 'aria-label': `${s.display_name}, ${title}, ${w.status}${rushed ? ', may have been clicked through' : ''}` }, label));
  };
  const exportCsv = () => {
    const header = ['Student', 'Road', 'Lessons submitted', 'Total score', 'Total possible', ...Array.from({ length: SLOTS }, (_, i) => `L${i + 1}`)];
    const rows = students.map((s) => {
      const seq = sequence(s.path);
      const mine = works.filter((w) => w.student_id === s.id);
      const graded = mine.filter((w) => w.grade);
      return [s.display_name, s.path ? PATHS[s.path].road : '', mine.filter(isDone).length,
        graded.reduce((a, w) => a + w.grade.total, 0), graded.reduce((a, w) => a + w.grade.max_total, 0),
        ...Array.from({ length: SLOTS }, (_, i) => { const w = seq[i] && byKey.get(`${s.id}:${seq[i]}`); return w?.grade ? w.grade.total : ''; })];
    });
    download(`${cls.name}-grades.csv`, [header, ...rows].map((r) => r.map(csv).join(',')).join('\n'), 'text/csv');
  };
  return h('div.stack',
    h('section.card.stack',
      h('div.row.between', h('h2', `Waiting for review (${queue.length})`), queue.length > 0 && h('a.btn.primary', { href: `#/review/${queue[0].id}` }, 'Start reviewing')),
      queue.length ? h('ul.queue', queue.slice(0, 8).map((w) => h('li', h('a', { href: `#/review/${w.id}` }, h('strong', nameOf.get(w.student_id)), ` · ${getLesson(w.lesson_id).title}`, w.auto_ok ? '' : h('span.warn', ` · ${w.checks_passed} of ${w.checks_total} checks`))))) : h('p.muted', 'All caught up.'),
    ),
    lettersCard(cls, students, works),
    lookCard(works, nameOf),
    h('div.row.between', h('h2', 'Gradebook'), h('button.btn', { onclick: exportCsv }, 'Export CSV')),
    h('div.legend',
      h('span', h('i.key.submitted'), 'Needs review'), h('span', h('i.key.approved'), 'Approved'), h('span', h('i.key.returned'), 'Sent back'), h('span', h('i.key.working'), 'In progress'),
      h('span.muted', 'Columns are lesson numbers. Roads share numbers, so a column covers the same concept for every student. Shaded columns are Beyond the Summit.'),
    ),
    h('div.table-wrap', h('table.gradebook',
      h('thead', h('tr', h('th.sticky', { scope: 'col' }, 'Student'), Array.from({ length: SLOTS }, (_, i) => h('th', { scope: 'col', title: slotLabel(i), class: isBeyond(sequence('platformer')[i]) ? 'beyond-col' : '' }, i + 1)))),
      h('tbody', students.map((s) => h('tr', h('th.sticky.person', { scope: 'row' }, h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 2), alt: '' }), s.display_name), Array.from({ length: SLOTS }, (_, i) => cellFor(s, i))))),
    )),
  );
}

function slotLabel(i) {
  const id = sequence('platformer')[i];
  const st = stageOf(id);
  return `${st.name}: ${st.theme}`;
}

function journeyTab(board, cls) {
  return h('div.stack',
    h('p.row', h('a.btn', { href: `#/arcade/${cls.id}` }, 'Open the Arcade')),
    legend(),
    mapView({ board, onNode: { can: () => true, go: (id) => go(`/lesson/${id}`) } }),
    h('h2', 'Everyone on the trail'),
    leaderboard(board, null),
  );
}

/** Trail Quest: closed, earned by lessons, or open to everyone. It starts closed. */
function questButton(cls) {
  const mode = cls.world_mode || '';
  const label = mode === 'earned' ? '🎮 Games: Earned' : mode === 'free' ? '🎮 Games: Open' : '🔒 Games: Closed';
  let btn = h('button.btn', { onclick: () => modal((close) => {
    const choice = (value, title, text) => h('label.check', h('input', { type: 'radio', name: 'quest-mode', value, checked: mode === value }), h('span', h('strong', title), ` ${text}`));
    const mins = h('input', { type: 'number', min: 1, max: 15, value: cls.world_mins || 5, style: 'width:5em', 'aria-label': 'Minutes each lesson earns' });
    const form = h('form.stack', { onsubmit: async (e) => {
      e.preventDefault();
      const picked = form.querySelector('input[name="quest-mode"]:checked').value;
      // Show the change at once and save behind it: waiting for the server here felt broken.
      const before = { world_mode: cls.world_mode, world_mins: cls.world_mins };
      const swap = () => { const fresh = questButton(cls); btn.replaceWith(fresh); btn = fresh; };
      Object.assign(cls, { world_mode: picked, world_mins: Math.max(1, Math.min(15, Math.round(Number(mins.value) || 5))) });
      close();
      swap();
      toast('Games updated.');
      app.store.setWorld(cls.id, { mode: picked, mins: cls.world_mins }).catch((err) => {
        console.error(err);
        Object.assign(cls, before);
        swap();
        toast(`The games did not change: ${err.message || 'try again.'}`, 'error');
      });
    } },
    h('h2', 'Games'),
    h('p.muted.small', 'Two small games students play as their character: Trail Quest, an adventure, and Peak Hopper, a platformer. They share one allowance of play time and never use grades.'),
    choice('', 'Closed.', 'Nobody can play.'),
    choice('earned', 'Earned.', 'Each lesson a student submits earns play time.'),
    choice('free', 'Open.', 'Everyone can play, with no time used up. Good for a reward day.'),
    h('label.field.small', h('span', 'Minutes each lesson earns'), mins),
    h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Cancel'), h('button.btn.primary', { type: 'submit' }, 'Save')));
    return form;
  }) }, label);
  return btn;
}

/** Lets students use the Music Maker, or closes it. It starts closed. */
function musicToggle(cls) {
  const open = !!cls.music_open;
  const btn = h('button.btn', {
    'aria-pressed': open ? 'true' : 'false',
    title: open ? 'Students can compose music. Press to close the Music Maker.' : 'Students can\'t use the Music Maker. Press to open it.',
    onclick: () => {
      cls.music_open = !open;
      const fresh = musicToggle(cls);
      btn.replaceWith(fresh);
      toast(open ? 'Music Maker closed for this class.' : 'Music Maker open for this class.');
      app.store.setMusicOpen(cls.id, !open).catch((err) => {
        console.error(err);
        cls.music_open = open;
        fresh.replaceWith(musicToggle(cls));
        toast(`Music Maker did not change: ${err.message || 'try again.'}`, 'error');
      });
    },
  }, open ? '🎵 Music Maker: Open' : '🔒 Music Maker: Closed');
  return btn;
}

export async function viewClass(main, classId, tabParam) {
  // One page, with each part in a drop-down that opens in place. The teacher asked for this after
  // tabs: every tab was a new page, with a wait and a fresh trip to the server each time. A part is
  // built the first time it is opened and then kept, so going back to it costs nothing.
  let cls; let students; let board; let works; let alerts; let classes = [];
  const load = async () => {
    // Asked for together, so they travel to the server as one trip.
    // The list of classes rides along in the same trip, for the switcher beside the class's name.
    [cls, students, board, works, alerts, classes] = await Promise.all([app.store.getClass(classId), app.store.listStudents(classId), app.store.classBoard(classId),
      app.store.classWork(classId).then((ws) => { lists.set(classId, ws); for (const x of ws) classOf.set(x.id, classId); return ws; }),
      app.store.classAlerts ? app.store.classAlerts(classId, false) : { students: [] },
      app.store.listClasses().catch(() => [])]);
    if (!cls) throw new Error('That class was not found.');
  };
  await load();
  const waiting = () => works.filter((w) => w.status === 'submitted').length;
  const needing = () => alerts.students.filter((x) => x.level !== 'ok').length;
  const SECTIONS = [
    ['journey', () => '🗺️ Journey', () => journeyTab(board, cls)],
    ['grades', () => (waiting() ? `✅ Grades (${waiting()} to review)` : '✅ Grades'), () => gradebookTab(cls, students, works)],
    ['roster', () => `🧑‍🎓 Roster (${students.length})`, () => rosterTab(cls, students, board, refresh)],
    ['groups', () => '👥 Groups', () => groupsTab(cls, students, refresh)],
    ['teams', () => '🚩 Teams students pick', () => teamsTab(cls, board, refresh)],
    ['feedback', () => '💬 Feedback', () => feedbackTab(cls, students)],
    ['send', () => '📤 Classroom grades and assignments', () => sendGradesTab(cls, refresh)],
    ['assignments', () => '📚 Classroom work', () => assignmentsTab(cls)],
    ['keeping', () => (needing() ? `🔔 Keeping up (${needing()})` : '🔔 Keeping up'), () => keepingUpTab(cls, refresh)],
    ['growth', () => '📊 Growth quiz', () => growthTab(cls)],
  ];
  const parts = new Map();
  const build = (id) => {
    const part = parts.get(id);
    part.built = true;
    const turn = ++part.turn;
    clear(part.body).append(loading());
    // A part may leave something to tidy up when the page closes; keep ours as well.
    const mine = app.cleanup;
    return Promise.resolve().then(part.make).then((el) => {
      if (turn !== part.turn) return;
      if (app.cleanup !== mine) { const theirs = app.cleanup; app.cleanup = () => { if (theirs) theirs(); return mine ? mine() : undefined; }; }
      clear(part.body).append(el);
    }, (e) => { if (turn === part.turn) clear(part.body).append(h('p.warn', e.message || 'That could not be loaded.')); });
  };
  /** After a change: fetch the class again and redraw what is open, without leaving the page. */
  async function refresh() {
    const ok = await attempt(async () => { await load(); return true; });
    if (!ok) return;
    for (const [id, part] of parts) {
      part.label.textContent = part.name();
      if (part.el.open) build(id); else { part.built = false; clear(part.body); }
    }
    ready();
  }
  // The teacher asked for the other parts to load while the page is being looked at, so opening
  // one shows it at once. They are built one after another, each a single trip, behind whatever
  // is open. The journey map is left for when it is opened, since it measures its own space.
  let gone = false; let readying = false;
  async function ready() {
    if (readying) return;
    readying = true;
    for (const [id, part] of parts) {
      if (gone) break;
      if (part.built || id === 'journey') continue;
      await build(id);
    }
    readying = false;
  }
  // Scroll this page only. Inside Apps Script the app sits in a frame, and scrollIntoView can
  // also shift the frames around it, which hides the bottom of a long part.
  const goTo = (el, smooth) => window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 12), behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  const wanted = SECTIONS.some(([id]) => id === tabParam) ? tabParam : 'journey';
  // The part opened last, so switching class lands on the same part of the next one.
  let here = wanted;
  const sections = SECTIONS.map(([id, name, make]) => {
    const label = h('span', name());
    const body = h('div.class-section-body');
    const el = h('details.class-section', { id: `part-${id}`, open: id === wanted }, h('summary', label), body);
    parts.set(id, { el, body, label, name, make, built: false, turn: 0 });
    el.addEventListener('toggle', () => {
      if (!el.open) return;
      if (!parts.get(id).built) build(id);
      // The address follows what was opened last, so a reload or a shared link comes back here.
      here = id;
      try { history.replaceState(null, '', `#/class/${classId}/${id}`); } catch (_) { /* The page still works. */ }
    });
    return el;
  });
  // Students asking for help show here straight away, with a doorbell, whatever is open.
  const help = helpCard(classId);
  const stalled = stalledCard(classId, students, works);
  const before = app.cleanup;
  app.cleanup = () => { gone = true; help.stop(); stalled.stop(); if (before) return before(); return undefined; };
  build(wanted).then(ready);
  const jump = h('nav.class-jump', { 'aria-label': 'Parts of this page' }, SECTIONS.map(([id]) => h('button.btn.small', { type: 'button', onclick: () => {
    const part = parts.get(id);
    part.el.open = true;
    goTo(part.el, true);
  } }, parts.get(id).label.textContent.replace(/\s*\(.*\)$/, ''))));
  if (wanted !== 'journey') setTimeout(() => goTo(parts.get(wanted).el), 0);
  return h('div.stack',
    h('div.row.between', h('div', h('p.eyebrow', h('a', { href: '#/' }, 'Classes')), h('h1', cls.name),
      // Another class, without going back to the list. The teacher asked for this.
      (classes || []).length > 1 && h('label.class-switch', h('span', 'Switch class'),
        h('select', { translate: 'no', 'aria-label': 'Switch to another class', onchange: (e) => go(`/class/${e.target.value}${here === 'journey' ? '' : `/${here}`}`) },
          classes.map((c) => h('option', { value: c.id, selected: c.id === classId }, c.name))))), h('div.row', cls.code && h('p.class-code', 'Class code ', h('strong.code', cls.code)), musicToggle(cls), questButton(cls), h('a.btn.primary', { href: `#/project/${classId}` }, 'Project this class'))),
    jump,
    help.el,
    stalled.el,
    sections,
  );
}

/**
 * One student at a time: the display settings to hand them, bonus XP, and whether they are a class
 * wizard. The teacher asked for this after having it in another app. Each press saves behind the
 * panel, which stays open for the next thing.
 */
function studentPanel(student, reload) {
  const extras = { display: {}, display_at: 0, wizard: false, support: false, ...(student.extras || {}) };
  const display = { ...extras.display };
  let changed = false;
  modal((close) => {
    const body = h('div.stack.student-panel');
    const saveDisplay = () => {
      const sent = { ...display };
      changed = true;
      later(() => app.store.setStudentExtras(student.id, { display: sent }), `The display settings for ${student.display_name} did not save.`).then((next) => { if (next) student.extras = next; });
    };
    const draw = () => {
      clear(body).append(
        h('h2', { translate: 'no' }, student.display_name),
        h('section.stack.tight',
          h('h3', 'Display for this student'),
          h('p.muted.small', 'These are applied the next time they open Pixel Trail. They can still change their own Display afterwards. Leave a row alone to keep whatever they have.'),
          TEACHER_DISPLAY.map(([key, label, options]) => h('div.setting-row',
            h('span.setting-label', label),
            h('div.options', { role: 'radiogroup', 'aria-label': label }, options.map(([value, text]) => h('button.item', {
              type: 'button', role: 'radio', translate: key === 'lang' ? 'no' : null, 'aria-checked': display[key] === value ? 'true' : 'false',
              onclick: () => { if (display[key] === value) delete display[key]; else display[key] = value; saveDisplay(); draw(); },
            }, text)))))),
        h('section.stack.tight',
          h('h3', 'Give XP'),
          h('p.muted.small', 'For effort, kindness, or anything else you want to notice. It is never taken from a grade.'),
          note,
          h('div.row', [5, 10, 25, 50].map((n) => h('button.btn', { type: 'button', onclick: () => {
            const why = note.value.trim();
            note.value = '';
            changed = true;
            toast(`+${n} XP for ${student.display_name}.`);
            later(() => app.store.giveXP(student.id, n, why), `The XP for ${student.display_name} did not save.`);
          } }, `+${n} XP`)))),
        h('section.stack.tight',
          h('h3', '🧩 Supported mode'),
          h('p.muted.small', 'The same lessons, made lighter: one short instruction a step, code built by tapping tiles into order, an "Add it for me" button, code shown on steps that normally hide it, and fewer questions with two choices. Points, badges and the class display work the same, so classmates cannot tell.'),
          h('label.check', h('input', { type: 'checkbox', checked: !!extras.support, onchange: (e) => {
            const on = e.target.checked; const box = e.target;
            extras.support = on; changed = true;
            toast(on ? `Supported mode is on for ${student.display_name}.` : `Supported mode is off for ${student.display_name}.`);
            later(() => app.store.setStudentExtras(student.id, { support: on }), 'That did not save.', () => { extras.support = !on; box.checked = !on; }).then((next) => { if (next) student.extras = next; });
          } }), h('span', 'Use supported mode for this student')),
          h('p.muted.small', 'It starts within two minutes on a student who is already signed in, and at once for a lesson they open after that. Read aloud is set above, under Display. To see what the student sees, open any lesson from the Lessons page and press Supported view.')),
        h('section.stack.tight',
          h('h3', '🧙 Class wizard'),
          h('p.muted.small', 'A wizard sees which classmates asked for help and can say "I\'ll help". They earn 15 XP each time that classmate is marked as helped, up to five times a day. They see names and steps, never what a classmate wrote.'),
          h('label.check', h('input', { type: 'checkbox', checked: extras.wizard, onchange: (e) => {
            const on = e.target.checked; const box = e.target;
            extras.wizard = on; changed = true;
            toast(on ? `${student.display_name} is now a wizard.` : `${student.display_name} is no longer a wizard.`);
            later(() => app.store.setStudentExtras(student.id, { wizard: on }), 'That did not save.', () => { extras.wizard = !on; box.checked = !on; }).then((next) => { if (next) student.extras = next; });
          } }), h('span', 'Make this student a wizard'))),
        h('div.row.end', h('button.btn.primary', { type: 'button', onclick: close }, 'Done')));
    };
    const note = h('input', { maxlength: 140, placeholder: 'What for? (optional, classmates can see it)', 'aria-label': 'What the XP is for' });
    draw();
    return body;
  }, { wide: true, onClose: () => { if (changed) reload(); } });
}

// Comments a teacher gives again and again, so they need not be typed each time. A press adds the
// sentence to the feedback box and a second press takes it out; the box can still be edited.
const QUICK_COMMENTS = {
  'Went well': ['Great work!', 'Your game runs with no errors.', 'I can tell you tested this carefully.', 'I like how you made it your own.', 'Your reflection shows you understand the idea.', 'You kept going when it got hard.'],
  'Try next': ['Finish the steps that are not done yet.', 'Press Run and fix the error it shows.', 'Read each instruction again before you type.', 'Write more in your reflection, in your own words.', 'Change the colors or numbers to make it yours.', 'Try one of the stretch goals.', 'Ask me for help in class.'],
};
function quickComments(box, extra) {
  const has = (text) => box.value.includes(text);
  const groups = h('div.quick-comments');
  const draw = () => {
    clear(groups).append(...Object.entries({ ...(extra.length ? { 'For this work': extra } : {}), ...QUICK_COMMENTS }).map(([label, list]) => h('div.quick-group',
      h('span.quick-label', label),
      list.map((text) => h('button.quick-chip', { type: 'button', translate: 'no', 'aria-pressed': has(text) ? 'true' : 'false', onclick: () => {
        box.value = has(text) ? box.value.replace(text, '').replace(/ {2,}/g, ' ').trim() : `${box.value.trim()} ${text}`.trim();
        draw();
      } }, text)))));
  };
  box.addEventListener('input', draw);
  draw();
  return groups;
}

// Grading is a run of the same page, so two things keep it quick. The next piece of work is
// fetched while the teacher looks at this one (`ahead`), and Approve or Send back moves on at once
// while the grade saves behind it. `graded` is what has been graded since the page was opened, so a
// piece whose save is still on its way is not offered again.
const ahead = new Map();
// Which class each piece of work belongs to, once a list has shown it, so a review page can ask for
// the next piece of work without first asking for the list again.
const classOf = new Map();
const lists = new Map();
const graded = new Set();
// The run started with **Review all** on the Classes page: every class's waiting work, in order.
let across = null;
const fullWork = (id) => {
  if (!ahead.has(id)) { const p = app.store.getWorkFull(id); p.catch(() => {}); ahead.set(id, p); }
  return ahead.get(id);
};

export async function viewReview(main, workId) {
  // The work and the class list travel together, in one trip.
  const first = fullWork(workId);
  ahead.delete(workId);
  // The class's list is already here if the gradebook or an earlier review fetched it. Using that
  // copy means the next review does not wait behind the grade that is still saving.
  const kept = classOf.has(workId) ? lists.get(classOf.get(workId)) : null;
  const w = await first;
  if (!w) throw new Error('That work was not found.');
  // The version they did, so the checks and steps shown here are the ones they had.
  const lesson = getLesson(workKey(w));
  const rubric = rubricFor(lesson);
  const scores = { ...(w.grade?.scores || {}) };
  const feedback = h('textarea', { rows: 4, value: w.grade?.feedback || '', 'aria-label': 'Feedback', placeholder: 'Name one thing that works well, and one thing to try next.' });
  const consoleBox = h('div.console');
  const player = createPlayer((ev) => {
    if (ev.type === 'error') consoleBox.append(h('div.err', ev.line ? `Line ${ev.line}: ` : '', ev.message));
    if (ev.type === 'log') consoleBox.append(h('div.log', ev.message));
  }, { askCamera: true });
  const host = h('div.editor-host.review-code');
  const live = checkSummary(lesson, w.code);

  // In a run across every class, the queue is that run's: what comes after this piece first, then
  // anything skipped earlier, so Skip never hands back the piece just skipped until the end.
  const at = across ? across.findIndex((x) => x.id === w.id) : -1;
  const all = at >= 0;
  if (!all) across = null;
  const works = all ? [] : kept || await app.store.classWork(w.student.class_id);
  if (!all) { lists.set(w.student.class_id, works); for (const x of works) classOf.set(x.id, w.student.class_id); }
  const queue = all ? [...across.slice(at + 1), ...across.slice(0, at)].filter((x) => !graded.has(x.id))
    : works.filter((x) => x.status === 'submitted' && x.id !== w.id && !graded.has(x.id));
  // Have the next one ready before it is asked for.
  if (queue[0]) fullWork(queue[0].id);
  const nextHref = queue[0] ? `#/review/${queue[0].id}` : all ? '#/' : `#/class/${w.student.class_id}/grades`;

  const total = () => rubric.reduce((a, r) => a + (scores[r.id] || 0), 0);
  const totalEl = h('strong');
  // The rubric total, and what it is worth in points: 12 for a lesson, 25 for a project, unless the
  // assignment in Classroom was given something else. Grades are scaled the same way when sent.
  const worth = pointsFor([w.lesson_id]);
  const pointsEl = h('span.muted');
  const showTotal = () => {
    totalEl.textContent = `${total()} of ${rubric.length * 4}`;
    pointsEl.textContent = ` · ${asPoints(total(), rubric.length * 4, worth)} of ${worth} points${isProject([w.lesson_id]) ? ' (project)' : ''}`;
  };
  const teammates = w.team ? w.team.members.filter((m) => m.id !== w.student_id).map((m) => m.display_name) : [];
  const shareGrade = h('input', { type: 'checkbox' });
  const rubricRows = rubric.map((r) => {
    const row = h('div.levels', { role: 'radiogroup', 'aria-label': r.label });
    const draw = () => clear(row).append(...r.levels.map((label, i) => h('button.level', {
      type: 'button', role: 'radio', 'aria-checked': scores[r.id] === i + 1 ? 'true' : 'false',
      onclick: () => { scores[r.id] = i + 1; draw(); showTotal(); },
    }, h('b', i + 1), h('span', label))));
    draw();
    return h('div.stack.tight', h('h3', r.label), row);
  });
  showTotal();

  const finish = async (status) => {
    if (status === 'approved' && rubric.some((r) => !scores[r.id])) { toast('Score each row of the rubric first.', 'error'); return; }
    const grade = { scores: { ...scores }, total: total(), max_total: rubric.length * 4, feedback: feedback.value.trim(), status, to_team: shareGrade.checked };
    const name = `${w.student.display_name}: ${lesson.title}`;
    graded.add(w.id);
    toast(status === 'approved' ? 'Approved. +50 XP for the student.' : 'Sent back with your feedback.');
    location.hash = nextHref;
    later(async () => {
      await app.store.saveGrade(w.id, grade);
      // With "send as soon as I approve" on, this lesson's grades go to Classroom now. A class that
      // is not linked, or a lesson with no assignment, just has nothing to send.
      if (status !== 'approved' || !autoSendOn() || !app.store.hasClassroom) return;
      // The lesson's own assignment, and the whole fork's if the lesson is in one.
      const mine = allSlots().filter((x) => x.ids.includes(w.lesson_id)).map(wireSlot);
      if (!mine.length) return;
      try {
        const r = await app.store.pushGrades(w.student.class_id, mine);
        const notes = [...r.skipped, ...r.failed];
        if (notes.length) toast(`${name}: saved, but not all of it reached Classroom. ${notes[0]}`, 'error');
      } catch (e) {
        if (!/Import this course/.test(String(e && e.message))) toast(`${name}: saved here, but Classroom could not be reached. Press Send grades later.`, 'error');
      }
    }, `The grade for ${name} did not save. Open it and grade it again.`, () => { graded.delete(w.id); ahead.delete(w.id); });
  };

  // Comments worked out from this piece of work: the steps its code has not passed, and a missing reflection.
  const undone = lesson.steps.map((st, i) => ({ st, i })).filter(({ st, i }) => st.check && !live.results[i]);
  const forThis = [
    ...undone.slice(0, 3).map(({ st, i }) => `Step ${i + 1}, "${st.title}", is not finished yet.`),
    ...(!String(w.reflection || '').trim() ? ['Your reflection is empty. Please write it.'] : []),
    ...(undone.length === 0 ? ['Every step is done. Nice work!'] : []),
  ];
  const quickBox = quickComments(feedback, forThis);
  const page = h('div.review',
    h('div.row.between',
      h('div', h('p.eyebrow', all ? [h('a', { href: '#/' }, 'All classes'), h('span', { translate: 'no' }, ` · ${across[at].class_name}`)] : h('a', { href: `#/class/${w.student.class_id}/grades` }, 'Gradebook')), h('h1', `${w.student.display_name}: ${lesson.title}`),
        h('p.muted', w.student.path ? `${PATHS[w.student.path].road}` : 'Base Camp', w.student.game_name ? ` · ${w.student.game_name}` : '', ` · Status: ${w.status}`)),
      h('p', h('a.btn', { href: nextHref }, queue[0] ? `Skip to next (${queue.length} left${all ? ' in all classes' : ''})` : all ? 'Back to classes' : 'Back to gradebook')),
    ),
    h('div.review-grid',
      h('section.stack', h('div.row.between', h('h2', 'Game'), h('button.btn.run', { onclick: () => { clear(consoleBox); player.run(w.code, w.assets || {}, w.files || {}); } }, '▶ Restart')), h('div.game-frame', player.el), consoleBox,
        h('div.stack.tight', h('h3', 'Automatic checks'), h('ul.checklist', lesson.steps.filter((s) => s.check).map((s) => { const ok = live.results[lesson.steps.indexOf(s)]; return h('li', { class: ok ? 'ok' : 'warn' }, `${ok ? '✓' : '✗'} ${s.title}`); }))),
        h('div.stack.tight', h('h3', `Reflection: "${lesson.reflect}"`), w.reflection ? h('blockquote', w.reflection) : h('p.muted', 'No reflection written.')),
        h('p.small', `Stretch goals claimed: ${w.stretch_done}`),
        w.quiz_total > 0 && h('p.small', `Quick checks right on the first try: ${w.quiz_right} of ${w.quiz_total}`),
        effortPanel(w),
        claimedPanel(w, lesson),
      ),
      h('section.stack', h('h2', 'Code'), host),
      w.team && teamPanel(w.team),
      h('section.card.stack.rubric', h('h2', 'Rubric'), standardsBlock(w.lesson_id), rubricRows, h('p', 'Total: ', totalEl, pointsEl), h('label.field', h('span', 'Feedback for the student (private)'), feedback),
        h('p.small.muted', 'Quick comments: press to add, press again to remove.'), quickBox,
        teammates.length > 0 && h('label.check', shareGrade, h('span', `Give the same grade to ${teammates.join(' and ')}, if they have submitted`)),
        h('div.row', h('button.btn.primary', { onclick: () => finish('approved') }, 'Approve'), h('button.btn', { onclick: () => finish('returned') }, 'Send back for changes')),
      ),
    ),
  );
  clear(main).append(page);
  const shown = [w.code, ...Object.entries(w.files || {}).map(([name, text]) => `\n// ---------- ${name} ----------\n${text}`)].join('\n');
  const cm = makeEditor(host, shown, { cm: { readOnly: true } });
  cm.refresh();
  player.run(w.code, w.assets || {}, w.files || {});
  app.cleanup = () => { cm.stopSettings(); player.destroy(); };
  return null;
}

/** On the review page: what this work shows about the effort behind it. */
/** Steps the student marked done themselves because the check said otherwise: worth a glance at those. */
function claimedPanel(w, lesson) {
  const marked = (Array.isArray(w.claimed) ? w.claimed : []).filter((n) => lesson.steps[n] && !checkSummary(lesson, w.code).results[n]);
  if (!marked.length) return null;
  return h('div.stack.tight.effort.look', h('h3', `Marked done by the student (${marked.length})`),
    h('p.small', 'The check did not pass these, and the student said they did them. Either the check is wrong or the step is not done.'),
    h('ul.look-notes', marked.map((n) => h('li', `Step ${n + 1}: ${lesson.steps[n].title}`))));
}

function effortPanel(w) {
  const effort = effortOf(w, w.code);
  return h('div.stack.tight.effort', { class: effort.level },
    h('h3', 'Did they do the work?'),
    h('p.small', effort.facts.join(' · ')),
    effort.notes.length
      ? h('ul.look-notes', effort.notes.map((n) => h('li', n)))
      : h('p.small.muted', 'Nothing here suggests it was clicked through.'));
}

const shortCode = (code) => code.replace('6-8.', '');

/** Standard codes for a lesson card. Anchor codes are solid; supporting codes are outlined. */
function standardCodes(id) {
  const a = alignmentFor(id);
  return h('p.std-codes', a.anchor.map((c) => h('span.std.anchor', { title: standardByCode(c).text }, shortCode(c))), a.support.map((c) => h('span.std', { title: standardByCode(c).text }, shortCode(c))));
}

/** What this lesson is evidence for, shown to the teacher while grading. */
export function standardsBlock(id) {
  const a = alignmentFor(id);
  const row = (c) => h('li', h('strong', shortCode(c)), ' ', standardByCode(c).text);
  return h('details.std-block', { open: a.anchor.length > 0 },
    h('summary', 'MA DLCS standards'),
    a.anchor.length > 0 && h('div', h('h3', 'Assess here'), h('ul.std-list', a.anchor.map(row))),
    a.support.length > 0 && h('div', h('h3', 'Practiced here'), h('ul.std-list', a.support.map(row))),
    a.evidence && h('p.small', h('strong', 'Evidence: '), a.evidence),
  );
}

export async function viewCurriculum() {
  return h('div.stack',
    h('div', h('h1', 'All lessons'), h('p.muted', 'Each lesson is 30 to 40 minutes. The core is 15 lessons per student, sized for a term: 10 shared and 5 on their road. Students who finish early continue Beyond the Summit. Open any lesson to try it and see its answer key. Nothing is saved. Materials under a lesson has slides to project, a worksheet, and a checklist to print.')),
    h('section.stack', h('h2', 'Detours'), h('p.muted', 'Optional and short. Each opens after a lesson on the trail, earns extra XP and a badge, and never holds anyone back.'), lessonList(SIDE_TRAILS.map((t) => t.id))),
    STAGES.map((st) => h('section.stack',
      h('h2', st.name), h('p.muted', st.beyond ? `Extra challenge: ${st.theme}` : st.theme),
      st.kind === 'shared'
        ? lessonList(st.lessons)
        : h('div.road-columns', PATH_IDS.map((p) => h('div.stack', { style: `--road:${PATHS[p].color}` }, h('h3.road-title', PATHS[p].road), lessonList(st.branches[p])))),
    )),
  );
}

function lessonList(ids) {
  return h('div.lesson-list', ids.map((id) => {
    const l = getLesson(id);
    // Two links side by side: the lesson itself, and its slides, worksheet and checklist.
    return h('div.lesson-cell',
      h('a.card.lesson-row', { href: `#/lesson/${id}` }, h('strong', l.title), h('span.muted.small', `${l.mins} min · ${l.concepts.join(', ')}`), md(l.hook), standardCodes(id)),
      h('a.lesson-mat', { href: `#/materials/${id}`, title: 'Slides, a worksheet and a checklist for this lesson' }, '🖨 Materials'));
  }));
}

export { badgeChip };
