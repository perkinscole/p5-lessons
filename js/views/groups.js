// Teacher screens for group projects, and for sending grades to Google Classroom.
import { h, clear, toast, attempt, confirmBox, later, modal, loading } from '../ui.js';
import { lessonSlots, forkSlots, allSlots, wireSlot } from '../curriculum/classroom.js';
import { app } from '../main.js';
import { allLessons, getLesson } from '../curriculum/engine.js';
import { STAGES, PATHS, PATH_IDS } from '../curriculum/graph.js';

const lessonOptions = (selected) => allLessons().map((l) => h('option', { value: l.id, selected: l.id === selected }, `${l.id}: ${l.title}`));

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Split students into groups of `size`. Leftovers join an existing group, so nobody works alone. */
function makeGroups(ids, size) {
  const list = shuffled(ids);
  const groups = [];
  while (list.length >= size) groups.push(list.splice(0, size));
  if (list.length && !groups.length) return [];
  list.forEach((id) => {
    const open = groups.find((g) => g.length < 3);
    if (open) open.push(id);
    else groups.push([groups.at(-1).pop(), id]);
  });
  return groups.filter((g) => g.length >= 2);
}

function contributionTable(team) {
  const totalLines = team.members.reduce((sum, m) => sum + m.lines, 0);
  return h('div.table-wrap', h('table.board',
    h('thead', h('tr', h('th', { scope: 'col' }, 'Student'), h('th.num', { scope: 'col' }, 'Lines in final code'), h('th.num', { scope: 'col' }, 'Added'), h('th.num', { scope: 'col' }, 'Removed'), h('th.num', { scope: 'col' }, 'Saves'), h('th', { scope: 'col' }, 'In their words'))),
    h('tbody', team.members.map((m) => h('tr',
      h('td', m.display_name),
      h('td.num', `${m.lines}${totalLines ? ` (${Math.round((m.lines / totalLines) * 100)}%)` : ''}`),
      h('td.num', m.added), h('td.num', m.removed), h('td.num', m.saves),
      h('td', m.note || h('span.muted', 'Not written yet'))))),
  ));
}

export const teamPanel = (team) => h('section.card.stack',
  h('h2', 'Group contributions'),
  contributionTable(team),
  h('p.muted.small', 'Lines show who was typing. A partner who is planning or finding bugs won\'t appear here, so read what each student wrote too.'));

export async function groupsTab(cls, students, reload) {
  const teams = await app.store.listTeams(cls.id);
  let lessonId = 'c6';
  let groups = [];
  const name = (id) => students.find((s) => s.id === id)?.display_name || '';
  const editor = h('div.stack');
  const savedFor = () => teams.filter((t) => t.lesson_id === lessonId).map((t) => t.members.map((m) => m.id));

  function drawEditor() {
    const used = new Set(groups.flat());
    const free = students.filter((s) => !used.has(s.id));
    clear(editor).append(
      groups.length ? h('div.stack.tight', groups.map((group, i) => h('div.row.group-row',
        h('strong', `Group ${i + 1}`),
        group.map((id, slot) => h('select', { 'aria-label': `Group ${i + 1}, student ${slot + 1}`, onchange: (e) => { if (e.target.value) group[slot] = e.target.value; else group.splice(slot, 1); drawEditor(); } },
          h('option', { value: '' }, 'Remove'),
          h('option', { value: id, selected: true }, name(id)),
          free.map((s) => h('option', { value: s.id }, s.display_name)))),
        group.length < 3 && free.length > 0 && h('select', { 'aria-label': `Add to group ${i + 1}`, onchange: (e) => { if (e.target.value) { group.push(e.target.value); drawEditor(); } } },
          h('option', { value: '' }, '+ Add'), free.map((s) => h('option', { value: s.id }, s.display_name))),
        h('button.btn.small', { type: 'button', onclick: () => { groups.splice(i, 1); drawEditor(); } }, 'Delete')))) : h('p.muted', 'No groups for this lesson yet.'),
      free.length > 0 && groups.length > 0 && h('p.muted.small', `Working alone: ${free.map((s) => s.display_name).join(', ')}`),
    );
  }

  const load = () => { groups = savedFor(); drawEditor(); };
  load();

  return h('div.stack',
    h('section.card.stack',
      h('h2', 'Set up groups'),
      h('div.row.mm-controls',
        h('label.field.small', h('span', 'Lesson'), h('select', { onchange: (e) => { lessonId = e.target.value; load(); } }, lessonOptions(lessonId))),
        h('button.btn', { type: 'button', onclick: () => { groups = makeGroups(students.map((s) => s.id), 2); drawEditor(); } }, 'Random pairs'),
        h('button.btn', { type: 'button', onclick: () => { groups = makeGroups(students.map((s) => s.id), 3); drawEditor(); } }, 'Random groups of 3'),
        h('button.btn', { type: 'button', onclick: () => { groups.push([]); const free = students.filter((s) => !groups.flat().includes(s.id)); if (free[0]) groups.at(-1).push(free[0].id); if (free[1]) groups.at(-1).push(free[1].id); drawEditor(); } }, 'Add a group')),
      editor,
      h('div.row.end', h('button.btn.primary', { type: 'button', onclick: async () => {
        if (groups.some((g) => g.length < 2)) { toast('Every group needs 2 or 3 students.', 'error'); return; }
        const saved = groups.map((g) => [...g]);
        toast('Groups saved.');
        later(() => app.store.saveTeams(cls.id, lessonId, saved), 'The groups did not save. Press Save groups again.');
      } }, 'Save groups')),
      h('p.muted.small', 'Group members share one project and can work at the same time, each in a different file: one person per file. Splitting the game into files, like enemies.js or levels.js, lets everyone build at once. Each student still writes their own reflection and gets their own grade.'),
    ),
    h('section.stack', h('h2', 'Who did what'),
      teams.length ? teams.map((t) => h('section.card.stack.tight',
        h('h3', `${getLesson(t.lesson_id)?.title || t.lesson_id}: ${t.members.map((m) => m.display_name).join(', ')}`),
        contributionTable(t))) : h('p.muted', 'Nothing yet.'),
      teams.length > 0 && h('p.muted.small', 'Lines show who was typing. A partner who is planning or finding bugs won\'t appear here, so read what each student wrote too.')),
  );
}

const todayText = () => new Date().toLocaleDateString('en-CA');

// Which lessons each assignment covers, and its description, live in curriculum/classroom.js.
export { lessonSlots };

/**
 * Send every class's approved grades to Classroom in one press. It is on the Classes page and on
 * each class's own Send grades card, because the teacher looked for it where grades are sent.
 * `getClasses` gives the teacher's classes, or a promise of them.
 */
// Send each grade to Classroom the moment it is approved. Off unless the teacher turns it on, since
// it returns work to students without a second press. Kept in this browser.
const AUTO_SEND = 'pixeltrail.autosend';
export const autoSendOn = () => { try { return localStorage.getItem(AUTO_SEND) === 'on'; } catch (_) { return false; } };
/** What one send did, in a sentence. */
export const sendSummary = (r) => {
  const n = r.checked || 0;
  if (!n) return 'No approved grades to send yet.';
  const did = r.sent || r.returned ? `Sent ${r.sent}, returned ${r.returned || 0}.` : 'They all match already.';
  const fixed = r.corrected ? ` ${r.corrected} had been changed in Classroom and ${r.corrected === 1 ? 'was' : 'were'} put back.` : '';
  return `Checked ${n} grade${n === 1 ? '' : 's'} against Classroom. ${did}${fixed}`;
};

/**
 * How many assignments have grades ready but are not in Classroom yet. A fork counts once: if the
 * fork has its own assignment its lessons need none, and if its lessons have theirs the fork needs none.
 */
export function unmadeCount(items) {
  const by = new Map(items.map((i) => [i.key, i]));
  const made = (k) => !!(by.get(k) && by.get(k).synced);
  const inFork = new Map();
  forkSlots.all.forEach((f) => f.lessons.forEach((k) => inFork.set(k, f)));
  return items.filter((i) => {
    if (i.synced || !i.approved) return false;
    const fork = forkSlots.all.find((f) => f.key === i.key);
    if (fork) return !fork.lessons.some(made);
    const parent = inFork.get(i.key);
    return !(parent && (made(parent.key) || !parent.lessons.some(made)));
  }).length;
}

/**
 * Which assignments are in the wrong grade category in Classroom, for every class. Classroom keeps
 * the category to itself: an app can read it and cannot set it. So this lists each assignment that
 * is not in the category the teacher names, with a link that opens it in Classroom to change there.
 */
const CATEGORY = 'pixeltrail.category';
const wantedCategory = () => { try { return localStorage.getItem(CATEGORY) || 'Classwork'; } catch (_) { return 'Classwork'; } };
export function categoryButton(getClasses) {
  const out = h('div.stack.tight');
  const check = h('button.btn', { type: 'button', onclick: async () => {
    let want = 'Classwork';
    try { want = localStorage.getItem(CATEGORY) || want; } catch (_) { /* The usual name. */ }
    const name = h('input', { type: 'text', value: want, maxlength: '60', 'aria-label': 'The grade category every assignment should be in' });
    const list = h('div.stack.tight');
    const run = async () => {
      const target = name.value.trim();
      try { localStorage.setItem(CATEGORY, target); } catch (_) { /* This visit only. */ }
      clear(list).append(loading('Asking Google Classroom…'));
      const classes = await attempt(async () => getClasses());
      clear(list);
      if (!classes) return;
      const slots = allSlots().map(wireSlot);
      let wrong = 0; let right = 0;
      for (const c of classes) {
        const head = h('p.small', { translate: 'no' }, h('strong', c.name), ': checking…');
        list.append(head);
        try {
          const st = await app.store.gradeSyncStatus(c.id, slots);
          if (!st.linked) { clear(head).append(h('strong', c.name), ': not linked to Google Classroom.'); continue; }
          const made = st.items.filter((i) => i.synced);
          if (made.some((i) => i.category === null)) { clear(head).append(h('strong', c.name), ': Classroom did not answer. Try again.'); head.className = 'small warn'; continue; }
          const off = made.filter((i) => String(i.category || '').toLowerCase() !== target.toLowerCase());
          wrong += off.length; right += made.length - off.length;
          clear(head).append(h('strong', c.name), off.length ? `: ${off.length} of ${made.length} to change` : `: all ${made.length} are in ${target} ✓`);
          if (off.length) {
            head.className = 'small warn';
            list.append(h('ul.category-list', { translate: 'no' }, off.map((i) => h('li',
              i.link ? h('a', { href: i.link, target: '_blank', rel: 'noopener noreferrer' }, `${i.title} ↗`) : i.title,
              h('span.muted.small', i.category ? ` (now: ${i.category})` : ' (no category)')))));
          }
        } catch (e) {
          clear(head).append(h('strong', c.name), `: ${(e && e.message) || 'Classroom did not answer.'}`);
          head.className = 'small warn';
        }
      }
      list.append(h('p', h('strong', wrong ? `${wrong} to change, ${right} already right.` : `Every assignment is in ${target}.`)));
      if (wrong) {
        // Classroom says apps cannot set this. It costs one request a class to find out for sure.
        const links = [...list.querySelectorAll('.category-list a')].map((a) => a.href);
        const tryIt = h('button.btn', { type: 'button', onclick: async () => {
          tryIt.disabled = true;
          const said = h('div.stack.tight');
          list.append(said);
          let set = 0;
          for (const c of classes) {
            try {
              const r = await app.store.setCategories(c.id, target);
              set += r.set || 0;
              said.append(h('p.small', { translate: 'no', class: r.set && !r.refused ? '' : 'warn' }, `${c.name}: ${!r.found ? `no category called "${target}" in this class` : r.set ? `${r.set} set` : 'Classroom refused'}${r.refused && r.found ? ` (${r.refused} not set${r.error ? `: ${r.error}` : ''})` : ''}.`));
            } catch (e) { said.append(h('p.small.warn', { translate: 'no' }, `${c.name}: ${(e && e.message) || 'Classroom did not answer.'}`)); }
          }
          tryIt.disabled = false;
          if (set) run();
        } }, 'Try to set them from here');
        const copy = h('button.btn', { type: 'button', onclick: async () => {
          try { await navigator.clipboard.writeText(links.join('\n')); toast(`Copied ${links.length} links.`); } catch (_) { toast('This browser would not copy. Select the links and copy them.', 'error'); }
        } }, `Copy the ${links.length} links`);
        list.append(h('div.row', tryIt, copy));
      }
    };
    modal((close) => h('div.stack',
      h('h2', '🏷️ Grade categories'),
      h('p.muted.small', 'Google Classroom does not let an app set an assignment\'s grade category, only read it. This finds the ones to change. Open each link, press Edit, choose the category and save.'),
      h('div.row', h('label.field.grow', h('span', 'Every assignment should be in'), name), h('button.btn.primary', { type: 'button', onclick: run }, 'Check again')),
      list,
      h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Done'))), { wide: true });
    run();
  } }, '🏷️ Check grade categories');
  return { button: check, out };
}

export function allGradesButton(getClasses) {
  const out = h('div.stack.tight');
  const send = h('button.btn', { type: 'button', onclick: async () => {
    const sure = await confirmBox('Send approved grades to Classroom for every class?', 'Only approved work is sent, to assignments that already exist in Classroom, and the work is returned so students see the grade. Classes that are not linked are skipped.', 'Send');
    if (!sure) return;
    send.disabled = true;
    clear(out);
    const slots = allSlots().map(wireSlot);
    // One class at a time: each is several calls to Classroom, and they share one account's limits.
    const classes = await attempt(async () => getClasses());
    if (!classes) { send.disabled = false; return; }
    for (const c of classes) {
      const line = h('p.small', { translate: 'no' }, `${c.name}: sending…`);
      out.append(line);
      try {
        const st = await app.store.gradeSyncStatus(c.id, slots);
        if (!st.linked) { line.textContent = `${c.name}: not linked to Google Classroom.`; continue; }
        const made = new Set(st.items.filter((i) => i.synced).map((i) => i.key));
        const unmade = unmadeCount(st.items);
        const r = made.size ? await app.store.pushGrades(c.id, slots.filter((x) => made.has(x.key))) : { sent: 0, returned: 0, checked: 0, corrected: 0, assignments: 0, skipped: [], failed: [] };
        const notes = [...r.skipped, ...r.failed];
        line.textContent = `${c.name}: ${sendSummary(r).replace(/\.$/, '')}${unmade ? `. ${unmade} lesson${unmade === 1 ? ' has' : 's have'} approved work but no assignment yet` : ''}${notes.length ? `. ${notes.slice(0, 3).join(' ')}` : ''}.`;
        if (notes.length || unmade) line.className = 'small warn';
      } catch (e) {
        line.textContent = `${c.name}: ${(e && e.message) || 'Classroom did not answer.'}`;
        line.className = 'small warn';
      }
    }
    send.disabled = false;
  } }, '📤 Send grades for all classes');
  return { button: send, out };
}

export async function sendGradesTab(cls, reload) {
  // Every lesson and both forks are asked about; which rows are shown depends on how forks are graded.
  const everySlot = [...lessonSlots(), ...forkSlots()];
  const data = await app.store.gradeSyncStatus(cls.id, everySlot.map(wireSlot));
  if (!data.linked) return h('section.card.stack', h('h2', 'Not linked to Google Classroom'), h('p', 'Import this course from your Classes page first.'));
  const status = new Map(data.items.map((i) => [i.key, i]));
  const picks = [];
  // One assignment for each fork (the teacher's choice, and how it starts), or one for each of its
  // lessons. An assignment already in Classroom is always shown, whichever way this is set.
  const FORK_KEY = `pixeltrail.forks.${cls.id}`;
  let byFork = true;
  try { byFork = localStorage.getItem(FORK_KEY) !== 'lessons'; } catch (_) { byFork = true; }
  const forks = everySlot.filter((x) => x.fork);
  const forkOf = (slot) => forks.find((f) => f.lessons.includes(slot.key));
  const slots = [];
  for (const slot of everySlot.filter((x) => !x.fork)) {
    const fork = forkOf(slot);
    if (fork && fork.lessons[0] === slot.key && (byFork || status.get(fork.key).synced)) slots.push(fork);
    if (!fork || !byFork || status.get(slot.key).synced) slots.push(slot);
  }
  const forkChoice = h('label.check', h('input', { type: 'checkbox', checked: byFork, onchange: (e) => { try { localStorage.setItem(FORK_KEY, e.target.checked ? 'forks' : 'lessons'); } catch (_) { /* Then it is chosen again next time. */ } reload(); } }),
    h('span', 'One assignment for each fork. A student gets one grade for it: their lesson grades for that fork added up, on whichever road they chose, once you have approved them all.'));
  const both = forks.filter((f) => status.get(f.key).synced && f.lessons.some((k) => status.get(k).synced));

  // Every assignment has its own points and due date. This one date fills the rows that are chosen
  // and have none yet, for a teacher who wants them all due together.
  const due = h('input', { type: 'date', min: todayText(), 'aria-label': 'Due date for every chosen assignment', onchange: () => { for (const p of picks) if (p.box.checked && (!p.due.value || !p.dueTyped)) p.due.value = due.value; drawCal(); } });
  const publish = h('input', { type: 'checkbox' });
  // The teacher's name for this unit. It leads each assignment's name and description, and is the
  // topic the assignments are filed under where Classroom topics are allowed. Kept in this browser.
  const UNIT_KEY = `pixeltrail.unit.${cls.id}`;
  let savedUnit = '';
  try { savedUnit = localStorage.getItem(UNIT_KEY) || ''; } catch (_) { savedUnit = ''; }
  const unit = h('input', { value: savedUnit || 'Pixel Trail', maxlength: 60, 'aria-label': 'Unit name', style: 'min-width:16em' });
  const unitName = () => unit.value.replace(/[<>]/g, '').trim() || 'Pixel Trail';
  // What every assignment's name starts with. It follows the unit name until the teacher types their own.
  const PREFIX_KEY = `pixeltrail.prefix.${cls.id}`;
  let savedPrefix = null;
  try { savedPrefix = localStorage.getItem(PREFIX_KEY); } catch (_) { savedPrefix = null; }
  // A unit with a number in its name numbers its lessons: "Unit 2" gives 2.1, 2.2, 2.3. The teacher
  // asked for this in place of the same words in front of every name. # stands for the lesson number.
  const usual = () => { const m = unitName().match(/\d+/); return m ? `${m[0]}.# ` : `${unitName()}: `; };
  const prefix = h('input', { value: savedPrefix === null ? usual() : savedPrefix, maxlength: 40, 'aria-label': 'What every assignment name starts with', style: 'min-width:12em' });
  let prefixTyped = savedPrefix !== null;
  const nameOf = (slot) => `${prefix.value.replace(/#/g, slot.n)}${slot.title}`.trim();
  const renameRows = () => { for (const p of picks) if (!p.typed) p.name.value = nameOf(p.slot); };
  prefix.addEventListener('input', () => {
    prefixTyped = true;
    try { localStorage.setItem(PREFIX_KEY, prefix.value); } catch (_) { /* Then it is typed again next time. */ }
    renameRows();
  });
  const describe = (slot) => (unitName() === 'Pixel Trail' ? slot.description : `Unit: ${unitName()}\n${slot.description}`);
  unit.addEventListener('input', () => {
    try { localStorage.setItem(UNIT_KEY, unit.value.trim()); } catch (_) { /* Then it is typed again next time. */ }
    // Names the teacher has not typed over follow the unit; the preview follows it too.
    if (!prefixTyped) prefix.value = usual();
    renameRows();
    for (const p of picks) p.preview.textContent = describe(p.slot);
  });
  const noUnit = (why) => `The assignments were made, but Classroom would not make the unit "${unitName()}"${why ? ` (${why})` : ''}. Paste the newest appsscript.json into Apps Script, run any function there once to approve the new permission, deploy a new version, then press "Put existing assignments in this unit".`;
  const create = h('button.btn.primary', { type: 'button' }, 'Create assignments');
  const createOut = h('div.stack.tight');
  const chosen = () => picks.filter((p) => p.box.checked);
  const drawCreate = () => {
    const n = chosen().length;
    create.disabled = n === 0;
    create.textContent = n ? `Create ${n} assignment${n === 1 ? '' : 's'}` : 'Create assignments';
  };

  // An assignment already in Classroom keeps its points and due date editable: change one and it is
  // saved to Classroom. This waits for the answer, because Classroom can refuse.
  const saveMade = async (slot, st, change, box) => {
    box.disabled = true;
    const r = await attempt(() => app.store.updateAssignments(cls.id, [{ ...wireSlot(slot), ...change }]));
    box.disabled = false;
    if (r && r.updated) {
      Object.assign(st, change);
      // Classroom does not take a due date that has passed, so that date is kept in Pixel Trail only.
      toast((r.app_only || []).length ? `Saved in Pixel Trail: ${st.title}. Google Classroom does not take a due date in the past, so it is not changed there.` : `Saved to Classroom: ${st.title}.`);
      return;
    }
    if (r) toast([...r.skipped, ...r.failed][0] || 'Classroom did not take that change.', 'error');
    if (change.points !== undefined) box.value = st.points; else if (change.title !== undefined) box.value = st.title; else box.value = st.due || '';
  };
  const madePoints = (slot, st) => h('input', { type: 'number', min: 1, max: 1000, value: st.points, 'aria-label': `Points for ${st.title}`, style: 'width:5em',
    onchange: (e) => { const points = Math.round(Number(e.target.value)); if (points >= 1 && points <= 1000 && points !== st.points) saveMade(slot, st, { points }, e.target); else e.target.value = st.points; } });
  // The name of an assignment already in Classroom can be typed over; it is saved when the box is left.
  const madeName = (slot, st) => h('input', { value: st.title, maxlength: 150, translate: 'no', 'aria-label': `Name of ${st.title} in Classroom`, style: 'width:100%',
    onchange: (e) => { const title = e.target.value.replace(/[<>]/g, '').trim(); if (title && title !== st.title) saveMade(slot, st, { title }, e.target); else e.target.value = st.title; } });
  const madeBoxes = new Map();
  const madeDue = (slot, st) => {
    const box = h('input', { type: 'date', value: st.due || '', 'aria-label': `Due date for ${st.title}`,
      onchange: (e) => { if (e.target.value && e.target.value !== st.due) saveMade(slot, st, { due: e.target.value }, e.target).then(() => drawCal()); else e.target.value = st.due || ''; } });
    madeBoxes.set(slot.key, box);
    return box;
  };
  // The calendar is drawn further down; rows call this when a date changes.
  let drawCal = () => {};

  const row = (slot) => {
    const st = status.get(slot.key);
    const lessonLine = h('div.small.muted', slot.fork ? slot.detail : `Lesson ${slot.n}${slot.detail ? `: ${slot.detail}` : ''}`);
    if (st.synced) {
      return h('tr',
        h('td', { 'aria-label': 'In Classroom' }, '✓'),
        h('th', { scope: 'row' }, madeName(slot, st), lessonLine),
        h('td.num', madePoints(slot, st)),
        h('td', madeDue(slot, st)),
        h('td.num', st.waiting ? h('strong', `${st.waiting} to send`) : st.approved ? 'All sent' : ''),
        h('td', st.link && h('a.small', { href: st.link, target: '_blank', rel: 'noopener noreferrer' }, 'Open ↗')));
    }
    const box = h('input', { type: 'checkbox', onchange: drawCreate, 'aria-label': `Choose lesson ${slot.n}` });
    const entry = { slot, box, typed: false, dueTyped: false };
    const pts = h('input', { type: 'number', min: 1, max: 1000, value: slot.points, 'aria-label': `Points for lesson ${slot.n}`, style: 'width:5em', oninput: () => { box.checked = true; drawCreate(); } });
    const dueBox = h('input', { type: 'date', min: todayText(), 'aria-label': `Due date for lesson ${slot.n}`, oninput: () => { entry.dueTyped = true; box.checked = true; drawCreate(); drawCal(); } });
    Object.assign(entry, { points: pts, due: dueBox });
    const name = h('input', { value: nameOf(slot), maxlength: 150, 'aria-label': `Assignment name for lesson ${slot.n}`, style: 'width:100%', oninput: () => { entry.typed = true; box.checked = true; drawCreate(); } });
    const preview = h('pre.assignment-text', { translate: 'no' }, describe(slot));
    Object.assign(entry, { name, preview });
    picks.push(entry);
    return h('tr',
      h('td', box),
      h('th', { scope: 'row' }, name, lessonLine,
        // Exactly what students and families will read in Classroom.
        slot.project && h('span.tag', 'Project'),
        slot.fork && h('span.tag', 'Whole fork'),
        h('details.small', h('summary', 'What the assignment will say'), preview)),
      h('td.num', pts), h('td', dueBox),
      h('td.num', st.approved ? `${st.approved} ${slot.fork ? 'fully graded' : 'approved'}` : ''),
      h('td', ''));
  };
  const table = (list) => h('div.table-wrap', h('table.board',
    h('thead', h('tr', h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, 'Assignment name'), h('th.num', { scope: 'col' }, 'Points'), h('th', { scope: 'col' }, 'Due'), h('th.num', { scope: 'col' }, 'Grades'), h('th', { scope: 'col' }, ''))),
    h('tbody', list.map(row))));
  const coreTable = table(slots.filter((x) => !x.beyond));
  const beyondTable = table(slots.filter((x) => x.beyond));
  const pick = (test) => { picks.forEach((p) => { p.box.checked = test(p.slot); }); drawCreate(); };

  // ---- Planning the dates: spread lessons over school days, or place them on a calendar ----
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayOf = (text) => { const [y, m, d] = String(text).split('-').map(Number); return y && m && d ? new Date(y, m - 1, d) : null; };
  const weekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const dueOf = (slot) => { const st = status.get(slot.key); if (st.synced) return st.due || ''; const p = picks.find((x) => x.slot === slot); return p ? p.due.value : ''; };
  const setDue = (slot, date) => {
    const st = status.get(slot.key);
    if (st.synced) {
      // Already in Classroom: the new date is saved there.
      const box = madeBoxes.get(slot.key);
      if (box && date !== st.due) { box.value = date; saveMade(slot, st, { due: date }, box).then(() => drawCal()); }
      return;
    }
    const p = picks.find((x) => x.slot === slot);
    if (!p) return;
    p.due.value = date; p.dueTyped = true; p.box.checked = true;
    drawCreate();
    drawCal();
  };
  const spreadStart = h('input', { type: 'date', min: todayText(), value: todayText(), 'aria-label': 'First due date' });
  const spreadGap = h('input', { type: 'number', min: 1, max: 10, value: 1, 'aria-label': 'School days between lessons', style: 'width:4.5em' });
  const spreadBtn = h('button.btn', { type: 'button', onclick: () => {
    const first = dayOf(spreadStart.value);
    if (!first) { toast('Choose the first due date.', 'error'); return; }
    // With nothing ticked, every core lesson not yet in Classroom is spread.
    if (!chosen().length) pick((x) => !x.beyond);
    const gap = Math.max(1, Math.min(10, Math.round(Number(spreadGap.value)) || 1));
    const d = new Date(first);
    const list = chosen().sort((a, b) => a.slot.n - b.slot.n);
    for (const p of list) {
      while (weekend(d)) d.setDate(d.getDate() + 1);
      p.due.value = iso(d); p.dueTyped = true;
      for (let k = 0; k < gap; k++) { d.setDate(d.getDate() + 1); while (weekend(d)) d.setDate(d.getDate() + 1); }
    }
    month = new Date(first.getFullYear(), first.getMonth(), 1);
    drawCreate();
    drawCal();
    toast(`${list.length} lesson${list.length === 1 ? '' : 's'} spread from ${spreadStart.value}, skipping weekends. Check the calendar, then create them.`);
  } }, 'Spread the chosen lessons');
  let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let moving = null;
  const cal = h('div.due-calendar');
  const short = (slot) => `${slot.n}. ${slot.title}`;
  const chip = (slot) => h('button.due-chip', {
    type: 'button', class: `${status.get(slot.key).synced ? 'made' : 'planned'} ${moving === slot ? 'moving' : ''}`, title: 'Press, then press a day to move it there',
    'aria-pressed': moving === slot ? 'true' : 'false', onclick: (e) => { e.stopPropagation(); moving = moving === slot ? null : slot; drawCal(); },
  }, short(slot));
  drawCal = () => {
    const year = month.getFullYear();
    const mon = month.getMonth();
    const lead = (new Date(year, mon, 1).getDay() + 6) % 7; // weeks start on Monday
    const days = new Date(year, mon + 1, 0).getDate();
    const byDay = new Map();
    for (const slot of slots) { const d = dueOf(slot); if (d) byDay.set(d, [...(byDay.get(d) || []), slot]); }
    const waiting = slots.filter((x) => !x.beyond && !dueOf(x));
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(h('div.due-day.blank'));
    for (let n = 1; n <= days; n++) {
      const date = new Date(year, mon, n);
      const key = iso(date);
      cells.push(h('div.due-day', { class: `${weekend(date) ? 'weekend' : ''} ${key === todayText() ? 'today' : ''} ${moving ? 'target' : ''}`, role: 'button', tabindex: moving ? '0' : null,
        'aria-label': `${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${moving ? `. Put ${moving.title} here.` : ''}`,
        onclick: () => { if (!moving) return; const slot = moving; moving = null; setDue(slot, key); drawCal(); },
        onkeydown: (e) => { if (moving && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click(); } } },
      h('span.due-num', n), (byDay.get(key) || []).map(chip)));
    }
    clear(cal).append(
      h('div.row.between',
        h('button.btn.small', { type: 'button', 'aria-label': 'Earlier month', onclick: () => { month = new Date(year, mon - 1, 1); drawCal(); } }, '◀'),
        h('strong', { translate: 'no' }, month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })),
        h('button.btn.small', { type: 'button', 'aria-label': 'Later month', onclick: () => { month = new Date(year, mon + 1, 1); drawCal(); } }, '▶')),
      h('p.small', { class: moving ? 'due-hint on' : 'due-hint muted' }, moving ? `Now press the day "${short(moving)}" is due.` : 'Press a lesson, then press a day. Solid ones are already in Classroom; outlined ones are planned.'),
      waiting.length > 0 ? h('div.due-waiting', h('span.small.muted', 'No date yet: '), waiting.map(chip)) : '',
      h('div.due-grid', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => h('div.due-head', d)), cells));
  };

  create.onclick = async () => {
    const list = chosen();
    if (!list.length) return;
    if (list.some((p) => !p.name.value.trim())) { toast('Every chosen assignment needs a name.', 'error'); return; }
    const sure = await confirmBox(`Create ${list.length} assignment${list.length === 1 ? '' : 's'} in Classroom?`,
      publish.checked ? 'Students will see them right away, and Classroom may notify them.' : 'They are saved as drafts. Students see nothing until you post them in Classroom.', 'Create');
    if (!sure) return;
    create.disabled = true;
    create.textContent = 'Creating...';
    const r = await attempt(() => app.store.createAssignments(cls.id, list.map((p) => ({
      ...wireSlot(p.slot), title: p.name.value.trim(), points: Number(p.points.value), due: p.due.value, description: describe(p.slot),
    })), { publish: publish.checked, unit: unitName(), category: wantedCategory() }));
    if (!r) { drawCreate(); return; }
    toast(`Created ${r.created} assignment${r.created === 1 ? '' : 's'} in Classroom${r.created && r.topic ? `, under the unit "${r.unit || unitName()}"` : ''}.`);
    const notes = [...r.skipped, ...r.failed];
    // Say plainly when the unit could not be made, and what to do about it.
    if (r.created && !r.topic) notes.unshift(noUnit(r.topic_error));
    // The grade category is asked for, and Classroom may not take it from an app. Say which happened.
    const cat = r.category;
    if (r.created && cat && !cat.found) notes.push(`This class has no grade category called "${cat.name}" in Classroom, so none was set.`);
    else if (r.created && cat && cat.ignored) notes.push(`Classroom did not take the grade category on ${cat.ignored} of them. Set it in Classroom: see Check grade categories.`);
    else if (r.created && cat && cat.set) toast(`${cat.set} put in the ${cat.name} grade category.`);
    if (notes.length) clear(createOut).append(...notes.map((x) => h('p.warn.small', x)));
    else reload();
  };
  drawCreate();
  drawCal();

  // Assignments made before descriptions covered the trail and the standards can be brought up to date.
  const made = slots.filter((x) => status.get(x.key).synced);
  const refreshOut = h('div.stack.tight');
  const refresh = made.length > 0 && h('button.btn.small', { type: 'button', onclick: async () => {
    const sure = await confirmBox(`Update the description on ${made.length} assignment${made.length === 1 ? '' : 's'}?`,
      'Each one gets the current description: where the stop is on the trail, what the lesson teaches, how to do it, and its standards. Names, points, due dates, and grades are not touched.', 'Update');
    if (!sure) return;
    refresh.disabled = true;
    const r = await attempt(() => app.store.updateAssignments(cls.id, made.map((slot) => ({ ...wireSlot(slot), description: describe(slot) }))));
    refresh.disabled = false;
    if (!r) return;
    toast(`Updated ${r.updated} description${r.updated === 1 ? '' : 's'} in Classroom.`);
    clear(refreshOut).append(...[...r.skipped, ...r.failed].map((x) => h('p.warn.small', x)));
  } }, `Update descriptions on ${made.length} existing assignment${made.length === 1 ? '' : 's'}`);

  // Assignments already in Classroom can be filed under the unit, and renamed with the prefix, afterwards.
  const rename = h('input', { type: 'checkbox' });
  const fileOut = h('div.stack.tight');
  const fileAway = made.length > 0 && h('button.btn.small', { type: 'button', onclick: async () => {
    const sure = await confirmBox(`Put ${made.length} assignment${made.length === 1 ? '' : 's'} in the unit "${unitName()}"?`,
      rename.checked ? `Each one is also renamed to start with "${prefix.value}". Points, due dates and grades are not touched.` : 'Names, points, due dates and grades are not touched.', 'Do it');
    if (!sure) return;
    fileAway.disabled = true;
    const r = await attempt(() => app.store.updateAssignments(cls.id, made.map((slot) => ({ ...wireSlot(slot), ...(rename.checked ? { title: nameOf(slot) } : {}) })), { unit: unitName() }));
    fileAway.disabled = false;
    if (!r) return;
    const notes = [...r.skipped, ...r.failed];
    if (!r.topic) notes.unshift(noUnit(r.topic_error).replace('The assignments were made, but ', '').replace(/^C/, 'C'));
    else toast(`${r.updated} assignment${r.updated === 1 ? ' is' : 's are'} now in the unit "${r.unit}".`);
    clear(fileOut).append(...notes.map((x) => h('p.warn.small', x)));
    if (!notes.length) reload();
  } }, 'Put existing assignments in this unit');

  // Rename every assignment already in Classroom to the pattern above, in one press.
  const renameOut = h('div.stack.tight');
  const renameAll = made.length > 0 && h('button.btn.small', { type: 'button', onclick: async () => {
    const todo = made.filter((slot) => status.get(slot.key).title !== nameOf(slot));
    if (!todo.length) { toast('Every assignment already has that name.'); return; }
    const sure = await confirmBox(`Rename ${todo.length} assignment${todo.length === 1 ? '' : 's'} in Classroom?`,
      `For example "${status.get(todo[0].key).title}" becomes "${nameOf(todo[0])}". Points, due dates and grades are not touched.`, 'Rename');
    if (!sure) return;
    renameAll.disabled = true;
    const r = await attempt(() => app.store.updateAssignments(cls.id, todo.map((slot) => ({ ...wireSlot(slot), title: nameOf(slot) }))));
    renameAll.disabled = false;
    if (!r) return;
    toast(`Renamed ${r.updated} assignment${r.updated === 1 ? '' : 's'} in Classroom.`);
    const notes = [...r.skipped, ...r.failed];
    clear(renameOut).append(...notes.map((x) => h('p.warn.small', x)));
    if (!notes.length) reload();
  } }, 'Rename existing assignments to match');

  const waiting = data.items.filter((i) => i.synced).reduce((a, i) => a + i.waiting, 0);
  const unmade = unmadeCount(data.items);
  const sendOut = h('div.stack.tight');
  // Never greyed out: with nothing new to send, a press still returns work that was graded before.
  const all = allGradesButton(() => app.store.listClasses());
  const send = h('button.btn.primary', { type: 'button', onclick: async () => {
    send.disabled = true;
    send.textContent = 'Sending...';
    const r = await attempt(() => app.store.pushGrades(cls.id, everySlot.filter((x) => status.get(x.key).synced).map(wireSlot)));
    send.textContent = 'Send grades';
    send.disabled = false;
    if (!r) return;
    toast(sendSummary(r));
    clear(sendOut).append(...[...r.skipped, ...r.failed].map((x) => h('p.warn.small', x)));
    if (!r.skipped.length && !r.failed.length) reload();
  } }, waiting ? `Send ${waiting} grade${waiting === 1 ? '' : 's'}` : 'Send grades');

  // Reminders for work past its due date. Nothing is sent until the teacher has seen who gets one.
  const remind = h('button.btn', { type: 'button', onclick: () => openReminders(() => [cls], everySlot) }, '📧 Email students who are past due');
  const hold = h('button.btn', { type: 'button', onclick: () => openPlaceholders(() => [cls], everySlot) }, '⏳ Give past-due work a placeholder grade');

  return h('div.stack',
    h('section.card.stack',
      h('h2', 'Past-due work'),
      h('p.muted.small', 'Finds students who have not submitted an assignment by its due date. You choose who gets an email before anything is sent.'),
      h('div.row', remind, hold),
      h('div.row', pastDueAll(() => app.store.listClasses()), categoryButton(() => app.store.listClasses()).button),
      h('p.muted.small', 'A placeholder (50% unless you change it) stands in Classroom for work not handed in by its due date, until the work is handed in and you have reviewed it.')),
    h('section.card.stack',
      h('h2', 'Send grades to Classroom'),
      h('p', waiting ? `${waiting} approved grade${waiting === 1 ? '' : 's'} not in Classroom yet.` : 'Everything approved is already in Classroom.'),
      unmade > 0 && h('p.muted.small', `${unmade} lesson${unmade === 1 ? ' has' : 's have'} approved work but no assignment yet. Create ${unmade === 1 ? 'it' : 'them'} below first.`),
      h('div.row', send, all.button), sendOut, all.out,
      h('label.check', h('input', { type: 'checkbox', checked: autoSendOn(), onchange: (e) => { try { localStorage.setItem(AUTO_SEND, e.target.checked ? 'on' : 'off'); } catch (_) { toast('This browser would not keep that choice.', 'error'); } } }),
        h('span', 'Send each grade to Classroom as soon as I approve it. The work is returned to the student straight away. Kept on this computer.')),
      h('p.muted.small', 'Send grades compares every approved grade with what Google Classroom really holds, and puts right any that differ. Pixel Trail\'s grade is the one that is kept.'),
      h('p.muted.small', 'Sending a grade also returns the work in Classroom, so the student sees it. Work graded before will be returned the next time you press Send grades.'),
      h('p.muted.small', 'Only approved work is sent. Rubric scores are scaled to each assignment\'s points: 9 of 12 sends 9 on a 12-point lesson and 18.8 on a 25-point project.')),
    h('section.card.stack',
      h('h2', 'Classroom assignments'),
      (data.removed || []).length > 0 && h('p.warn', { translate: 'no' }, `${data.removed.length === 1 ? 'This assignment was' : 'These assignments were'} deleted in Classroom, so you can post ${data.removed.length === 1 ? 'it' : 'them'} again with new dates: ${data.removed.join(', ')}.`),
      h('p.muted.small', 'Each assignment matches a lesson number in the gradebook. Road lessons share a number, so one assignment covers all four roads.'),
      h('div.row',
        h('label.field', h('span', 'Unit name'), unit),
        h('label.field', h('span', 'Every name starts with'), prefix)),
      h('p.muted.small', 'Use # for the lesson number: 2.# names them 2.1, 2.2, 2.3. Any name in the list can also be typed over.'),
      h('p.muted.small', 'The unit is the topic your assignments are filed under in Classroom. The prefix starts each assignment\'s name, such as "Unit 3: " or "PT ".'),
      h('details.due-plan', { open: true }, h('summary', h('strong', '📅 Plan the dates')),
        h('div.stack.tight',
          h('div.row',
            h('label.field.small', h('span', 'First due date'), spreadStart),
            h('label.field.small', h('span', 'School days apart'), spreadGap),
            spreadBtn),
          cal)),
      h('div.row',
        h('button.btn.small', { type: 'button', onclick: () => pick((x) => !x.beyond) }, 'Select core lessons'),
        h('button.btn.small', { type: 'button', onclick: () => pick(() => false) }, 'Clear')),
      forkChoice,
      ...both.map((f) => h('p.warn.small', `${f.title} has its own assignment and so do some of its lessons, so students are graded twice for it. Delete the ones you do not want in Google Classroom; they disappear from this list the next time it opens.`)),
      coreTable,
      h('details', h('summary', 'Beyond the Summit lessons'), beyondTable),
      h('div.row',
        h('label.field.small', h('span', 'One due date for every chosen row (optional)'), due),
        h('label.check', publish, h('span', 'Post now (otherwise saved as drafts in Classroom)'))),
      h('div.row', create), createOut,
      refresh && h('div.row', refresh), refreshOut,
      fileAway && h('div.row', fileAway, h('label.check', rename, h('span', 'Also rename them with the prefix'))), fileOut,
      renameAll && h('div.row', renameAll), renameOut,
      h('p.muted.small', 'Each assignment carries a description (the stop on the trail, what the lesson teaches, how to do it, and its Massachusetts standards) and a link that opens that lesson for each student on their own road.')),
    h('section.card.stack',
      h('h2', 'Getting grades into PowerSchool'),
      h('ol.steps',
        h('li', 'Create assignments here. Give each one its own points and due date, inside your PowerSchool grading period.'),
        h('li', 'If you saved them as drafts, post them in Classroom. Grades can only go to posted assignments.'),
        h('li', 'In Classroom, give each assignment a grade category that matches PowerSchool.'),
        h('li', 'After sending grades, select your students in Classroom and press Return. PowerSchool only takes returned grades.')),
      h('p.muted.small', 'Google doesn\'t let apps set the category or return work, so those steps stay in Classroom.')),
  );
}

/** Who is past due, with a tick for each, an optional note, and one button that sends. */
// Past-due work, for one class or for all of them. Both lists are gathered class by class (each is
// its own request, and a class that cannot be read is named and skipped), shown to the teacher with
// everyone ticked, and nothing goes out until they press the button.
async function gather(classes, ask, body) {
  const groups = [];
  const notes = [];
  for (const c of classes) {
    clear(body).append(loading(), classes.length > 1 && h('p.muted.small', { translate: 'no' }, `Checking ${c.name}…`));
    try { const data = await ask(c); groups.push({ c, data }); } catch (e) { notes.push(`${c.name}: ${(e && e.message) || 'could not be read'}`); }
  }
  clear(body);
  return { groups, notes };
}
/** Why a past-due list is empty, class by class, from what the server found about each class's due dates. */
const whyEmpty = (groups) => groups.filter((g) => g.data.dates).map(({ c, data }) => {
  const d = data.dates;
  const say = !d.assignments ? 'has no Pixel Trail assignments in Google Classroom yet, so there are no due dates to check.'
    : !d.dated ? `has ${d.assignments} assignment${d.assignments === 1 ? '' : 's'} but none has a due date. Set one in Google Classroom or on the Assignments screen.`
      : !d.passed ? `has ${d.dated} assignment${d.dated === 1 ? '' : 's'} with a due date, and none of those dates has passed yet.`
        : `has ${d.passed} assignment${d.passed === 1 ? '' : 's'} past the due date, and every student has handed ${d.passed === 1 ? 'it' : 'them'} in.`;
  return h('p.small', { translate: 'no' }, h('strong', c.name), ` ${say}`, !d.read && d.assignments > 0 && ' (Google Classroom could not be read just now, so these are the dates Pixel Trail last saved.)');
});
const byClass = (classes, picks, row) => classes.filter((c) => picks.some((p) => p.c === c)).map((c) => h('div.stack.tight',
  classes.length > 1 && h('h3', { translate: 'no' }, c.name),
  h('ul.remind-list', picks.filter((p) => p.c === c).map(row))));

/**
 * A placeholder grade for work that is past due and not handed in. The teacher sees who would get
 * it and ticks them before anything goes to Classroom. It only ever fills an empty grade, and the
 * real grade replaces it when the work is approved and grades are sent.
 */
export function openPlaceholders(getClasses, slots) {
  const sent = slots.map(wireSlot);
  modal((close) => {
    const body = h('div.stack', loading());
    (async () => {
      const classes = await attempt(async () => getClasses());
      if (!classes) { clear(body).append(h('p', 'The list could not be loaded. Nothing was sent.')); return; }
      const { groups, notes } = await gather(classes, (c) => app.store.placeholderList(c.id, sent, 50), body);
      const picks = groups.flatMap(({ c, data }) => data.students.map((s) => ({ c, s, box: h('input', { type: 'checkbox', checked: s.in_classroom, disabled: !s.in_classroom }) })));
      const noteLines = notes.map((x) => h('p.warn.small', { translate: 'no' }, x));
      if (!picks.length) { body.append(h('p', 'Nobody needs a placeholder. Only assignments past their due date, with nothing handed in and no grade sent yet, are counted.'), ...whyEmpty(groups), ...noteLines, h('div.row.end', h('button.btn.primary', { type: 'button', onclick: close }, 'Close'))); return; }
      const percent = h('input', { type: 'number', min: '0', max: '100', step: '5', value: '50', 'aria-label': 'Percent of the points' });
      const giveBack = h('input', { type: 'checkbox', checked: true });
      const results = h('div.stack.tight');
      const pct = () => Math.max(0, Math.min(100, Math.round(Number(percent.value) || 0)));
      const worth = (l) => Math.round(l.points * pct()) / 100;
      const list = h('div.stack.tight');
      const count = () => picks.filter((p) => p.box.checked).length;
      const send = h('button.btn.primary', { type: 'button', onclick: async () => {
        if (!count()) { toast('Choose at least one student.', 'error'); return; }
        send.disabled = true;
        send.textContent = 'Sending...';
        clear(results);
        let total = 0; let back = 0;
        // One class at a time: they share one account's Classroom limits.
        for (const c of classes) {
          const ids = picks.filter((p) => p.c === c && p.box.checked).map((p) => p.s.id);
          if (!ids.length) continue;
          const out = await attempt(() => app.store.sendPlaceholders(c.id, sent, ids, { percent: pct(), giveBack: giveBack.checked }));
          if (!out) { results.append(h('p.warn.small', { translate: 'no' }, `${c.name}: not sent.`)); continue; }
          total += out.sent; back += out.returned;
          picks.forEach((p) => { if (p.c === c && p.box.checked) { p.box.checked = false; p.box.disabled = true; } });
          results.append(...[...out.skipped, ...out.failed].map((x) => h('p.warn.small', { translate: 'no' }, classes.length > 1 ? `${c.name}: ${x}` : x)));
        }
        send.textContent = 'Sent';
        results.prepend(h('p.ok-note', `${total} placeholder grade${total === 1 ? '' : 's'} set${giveBack.checked ? `, ${back} returned to students` : ''}.`));
      } });
      const label = () => { const n = count(); send.textContent = `Give ${pct()}% to ${n} student${n === 1 ? '' : 's'}`; send.disabled = !n; };
      const draw = () => {
        clear(list).append(...byClass(classes, picks, ({ s, box }) => h('li', h('label.check', box, h('span', h('strong', { translate: 'no' }, s.display_name), ' ',
          h('span.muted.small', { translate: 'no' }, s.lessons.map((l) => `${l.title}: ${worth(l)} of ${l.points}`).join(' · ')), !s.in_classroom && h('span.tag', 'Not in Classroom'))))));
        label();
      };
      picks.forEach((p) => p.box.addEventListener('change', label));
      percent.addEventListener('input', draw);
      draw();
      body.append(
        h('h2', classes.length > 1 ? 'Past-due placeholder grades, all classes' : 'Past-due placeholder grades'),
        h('p', 'These students have nothing handed in for an assignment whose due date has passed, and no grade in Classroom yet. The real grade replaces the placeholder when you approve their work and send grades.'),
        h('div.row', h('label.field.small', h('span', 'Percent of the points'), percent)),
        list, ...noteLines,
        h('label.check', giveBack, h('span', 'Return it, so students see the grade in Classroom. They are notified, and it cannot be undone from here.')),
        h('p.muted.small', 'Classroom shows work as Missing by itself once it is past due and not turned in. An app cannot set or clear that.'),
        results,
        h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Close'), send));
    })();
    return body;
  }, { wide: true });
}

/**
 * Reminder emails for work past its due date. The teacher asked to see what will be sent first, so
 * every email is listed with who it goes to, and opens to show its words exactly as the server
 * will send them. Nothing is sent until the button is pressed.
 */
export function openReminders(getClasses, slots) {
  const sent = slots.map(wireSlot);
  modal((close) => {
    const body = h('div.stack', loading());
    (async () => {
      const classes = await attempt(async () => getClasses());
      if (!classes) { clear(body).append(h('p', 'The list could not be loaded. Nothing was sent.')); return; }
      const { groups, notes } = await gather(classes, (c) => app.store.overdueList(c.id, sent), body);
      const picks = groups.flatMap(({ c, data }) => data.students.map((s) => ({ c, s, box: h('input', { type: 'checkbox', checked: s.has_email && !s.mailed_today, disabled: !s.has_email || s.mailed_today }) })));
      const noteLines = notes.map((x) => h('p.warn.small', { translate: 'no' }, x));
      if (!picks.length) { body.append(h('p', 'Nobody is past due. Only assignments with a due date that has passed are counted.'), ...whyEmpty(groups), ...noteLines, h('div.row.end', h('button.btn.primary', { type: 'button', onclick: close }, 'Close'))); return; }
      const quota = Math.min(...groups.map((g) => (g.data.quota >= 0 ? g.data.quota : Infinity)));
      const note = h('textarea', { rows: 2, maxlength: 300, placeholder: 'Add a line of your own (optional)', 'aria-label': 'A note to add to the email' });
      const results = h('div.stack.tight');
      const count = () => picks.filter((p) => p.box.checked).length;
      // The server puts the note just above the closing line, so the preview does the same.
      const withNote = (text) => { const extra = note.value.trim(); if (!extra) return text; const lines = String(text || '').split('\n'); lines.splice(Math.max(0, lines.length - 2), 0, '', extra); return lines.join('\n'); };
      const bodies = [];
      const send = h('button.btn.primary', { type: 'button', onclick: async () => {
        if (!count()) { toast('Choose at least one student.', 'error'); return; }
        send.disabled = true;
        send.textContent = 'Sending...';
        clear(results);
        let total = 0;
        for (const c of classes) {
          const ids = picks.filter((p) => p.c === c && p.box.checked).map((p) => p.s.id);
          if (!ids.length) continue;
          const out = await attempt(() => app.store.sendOverdue(c.id, sent, ids, note.value));
          if (!out) { results.append(h('p.warn.small', { translate: 'no' }, `${c.name}: not sent.`)); continue; }
          total += out.sent;
          picks.forEach((p) => { if (p.c === c && p.box.checked) { p.box.checked = false; p.box.disabled = true; } });
          results.append(...out.skipped.map((x) => h('p.warn.small', { translate: 'no' }, classes.length > 1 ? `${c.name}: ${x}` : x)));
        }
        send.textContent = 'Sent';
        results.prepend(h('p.ok-note', `${total} email${total === 1 ? '' : 's'} sent.`));
      } });
      const label = () => { const n = count(); send.textContent = `Send ${n} email${n === 1 ? '' : 's'}`; send.disabled = !n; };
      picks.forEach((p) => p.box.addEventListener('change', label));
      note.addEventListener('input', () => bodies.forEach(({ el, s }) => { el.textContent = withNote(s.body); }));
      label();
      const row = ({ s, box }) => {
        const text = h('pre.mail-body', { translate: 'no' }, withNote(s.body));
        bodies.push({ el: text, s });
        return h('li.mail-row',
          h('label.check', box, h('span', h('strong', { translate: 'no' }, s.display_name), ' ', h('span.muted.small', { translate: 'no' }, s.to || 'no email address'), ' ',
            s.mailed_today && h('span.tag', 'Reminded today'), !s.has_email && h('span.tag', 'No email'))),
          h('p.muted.small.mail-late', { translate: 'no' }, s.lessons.map((l) => `${l.title} (due ${l.due})`).join(' · ')),
          s.has_email && h('details.mail-see', h('summary', 'Read this email'), h('p.small', { translate: 'no' }, h('strong', 'To: '), s.to), h('p.small', { translate: 'no' }, h('strong', 'Subject: '), s.subject), text));
      };
      body.append(
        h('h2', classes.length > 1 ? 'Emails to students past due, all classes' : 'Emails to students past due'),
        h('p', `${count()} email${count() === 1 ? '' : 's'} ready. Each student gets one, listing only their own late assignments, sent from your school account. Untick anyone to leave them out, and open any email to read it.`),
        ...byClass(classes, picks, row), ...noteLines,
        h('label.field', h('span', 'Your note (added to every email)'), note),
        ...(quota < count() ? [h('p.warn.small', `Google lets this account send ${quota} more email${quota === 1 ? '' : 's'} today.`)] : []),
        results,
        h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Close'), send));
    })();
    return body;
  }, { wide: true });
}

/** The two past-due buttons for every class at once, for the Classes page and each class's own card. */
export function pastDueAll(getClasses) {
  const slots = allSlots();
  return [
    h('button.btn', { type: 'button', onclick: () => openReminders(getClasses, slots) }, '📧 Email everyone past due, all classes'),
    h('button.btn', { type: 'button', onclick: () => openPlaceholders(getClasses, slots) }, '⏳ Placeholder grades, all classes'),
  ];
}
