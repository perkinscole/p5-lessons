// The workspace: lesson steps on the left, code in the middle, the running game on the right.
import { h, clear, md, toast, attempt, modal, debounce, confirmBox } from '../ui.js';
import { app, go, noticeWorks, render } from '../main.js';
import { rubricScored, rubricGuide } from './rubric.js';
import { getLesson, stepPasses, checkSummary, buildSolution, buildThrough, fallbackStarter, rubricFor, applySkeleton, briefOf, filesThrough, placeFor, placedView, shownCode, applyEdit, tilesFor, mixTiles, outlineOf, lessonKey, revOf } from '../curriculum/engine.js';
import { checksFor } from '../curriculum/checks.js';
import { explainError, warnings } from '../game/debug.js';
import { ratingBox, confusingButton, helpBox } from './feedback.js';
import { openCheatSheet, lessonsSoFar } from './cheats.js';
import { openCodeCards } from './cards.js';
import { chime, sparkle, pop, countUp, markCelebrated, correct, incorrect, splash, popBadge, popRank, flyXP, gainXP } from '../celebrate.js';
import { downloadFaceTemplate } from '../game/facetemplate.js';
import { colorMixer, openColorMixer } from './colors.js';
import { PATHS, PATH_IDS, needsPathChoice, previousGameLesson, sequence, stageOf, currentLesson, isSideTrail, sideTrailOpen, isBeyond, SIDE_TRAILS, sideTrail } from '../curriculum/graph.js';
import { createPlayer } from '../sandbox.js';
import { todayFor } from '../curriculum/today.js';
import { demoFor } from '../curriculum/materials.js';
import { openBugReport } from './bugs.js';
import { loadMe, badgeChip } from './student.js';
import { statsFor, XP, isDone } from '../game/rules.js';
import { openSpritePicker } from './sprites.js';
import { openSoundPicker, openMusicMaker } from './sounds.js';
import { reviewFor } from '../curriculum/review.js';
import { onSettings, getSettings, readButton, speak, stopSpeaking } from '../settings.js';
import { alignmentFor, standardByCode } from '../curriculum/alignment.js';
import { dueFor } from '../curriculum/due.js';
import { crewControl } from './crew.js';
import { draftKey, keepDraft, readDraft, dropDraft, restoreDraft, restoreTeamFiles } from '../draft.js';
import { isProject, allSlots, slotDone } from '../curriculum/classroom.js';

/**
 * Makes what matters in an instruction stand out. A button it names looks like that button. Code is
 * a chip that never breaks across lines. A word that is one of today's key ideas is a chip too, and
 * pressing it opens that idea.
 */
const plain = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
function ideaFor(el, ideas) {
  const text = el.textContent.trim();
  if (el.tagName === 'CODE') {
    const name = text.split('(')[0].trim();
    return ideas.find((x) => x.term === text || (name.length > 1 && /\(/.test(x.term) && x.term.split('(')[0].trim() === name));
  }
  const word = plain(text);
  if (word.length < 4) return undefined;
  return ideas.find((x) => { const term = plain(x.term); return term === word || term.startsWith(word) || word.startsWith(term) || plain(x.term.split('(')[0]) === word; });
}
function pronounce(el, ideas = [], onIdea = null) {
  el.querySelectorAll('strong, code').forEach((b) => {
    const name = b.textContent.trim();
    if (b.tagName === 'STRONG' && name === 'Run') { b.classList.add('say-run'); return; }
    if (b.tagName === 'STRONG' && name === 'Grid') { b.classList.add('say-grid'); return; }
    if (b.tagName === 'CODE') b.classList.add('say-code');
    const idea = onIdea && ideaFor(b, ideas);
    if (!idea) return;
    b.classList.add('say-idea');
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.title = 'A key idea today. Press to see what it means.';
    b.addEventListener('click', () => onIdea(idea.term));
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onIdea(idea.term); } });
  });
  return el;
}

/** Code for reading, colored the way the editor colors it. */
export function snippet(text, numbered = false, rows = null) {
  const code = h('code');
  const pre = h(`pre.snippet.cm-s-default${numbered ? '.numbered' : ''}`, code);
  // Line numbers, for a question that asks about "line 3". They are not part of the code.
  // `rows` (from placedView) marks each line as the student's own, new, or replaced, with its real line number.
  const mark = { old: '', new: '+', gone: '−' };
  const number = (i) => (rows ? [h('span.snippet-n', { 'aria-hidden': 'true' }, rows[i].kind === 'old' ? String(rows[i].n) : mark[rows[i].kind])]
    : numbered ? [h('span.snippet-n', { 'aria-hidden': 'true' }, String(i + 1))] : []);
  if (rows) pre.classList.add('placed');
  const CM = window.CodeMirror;
  if (!CM || !CM.StringStream) { text.split('\n').forEach((line, i) => code.append(...(i ? ['\n'] : []), ...number(i), line)); return pre; }
  const mode = CM.getMode({ indentUnit: 2 }, 'javascript');
  const state = CM.startState(mode);
  text.split('\n').forEach((line, i) => {
    if (i && !rows) code.append('\n');
    const into = rows ? h(`span.placed-line.${rows[i].kind}`) : code;
    if (rows) code.append(into);
    into.append(...number(i));
    const stream = new CM.StringStream(line);
    while (!stream.eol()) {
      const style = mode.token(stream, state);
      const piece = stream.current();
      stream.start = stream.pos;
      into.append(style ? h('span', { class: style.split(' ').map((c) => `cm-${c}`).join(' ') }, piece) : piece);
    }
  });
  return pre;
}

export function makeEditor(parent, value, opts = {}) {
  // Tab indents, so Esc then Tab is how keyboard users leave the editor.
  let leaving = false;
  const leaveOr = (fn) => (cm) => {
    if (leaving) { leaving = false; return window.CodeMirror.Pass; }
    return fn(cm);
  };
  const cm = window.CodeMirror(parent, {
    value, mode: 'javascript', lineNumbers: true, indentUnit: 2, tabSize: 2, matchBrackets: true, autoCloseBrackets: true, lineWrapping: false,
    // A small arrow beside any line that opens a { } block folds it down to one line.
    foldGutter: !!window.CodeMirror.fold, gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
    extraKeys: {
      Tab: leaveOr((c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('  '))),
      'Shift-Tab': leaveOr((c) => c.indentSelection('subtract')),
      Esc: () => { leaving = true; },
      'Cmd-/': 'toggleComment', 'Ctrl-/': 'toggleComment',
      'Cmd-Enter': () => opts.onRun && opts.onRun(), 'Ctrl-Enter': () => opts.onRun && opts.onRun(),
      ...(opts.onFind ? { 'Cmd-F': () => opts.onFind(), 'Ctrl-F': () => opts.onFind() } : {}),
    },
    ...opts.cm,
  });
  cm.getInputField().setAttribute('aria-label', 'Code editor. Press Escape, then Tab, to leave the editor.');
  cm.getScrollerElement().setAttribute('tabindex', '0');
  const stop = onSettings((set) => { cm.setOption('lineWrapping', set.wrap); cm.refresh(); });
  cm.stopSettings = stop;
  return cm;
}

const MAX_PROJECT = 520000;
const safeName = (name) => name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d)/, '_$1') || 'file';

/** Shrink an uploaded picture so a project still fits in the class Sheet. */
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => {
      if (file.type === 'image/gif') { resolve(reader.result); return; }
      const img = new Image();
      img.onerror = () => reject(new Error(`${file.name} is not a picture this browser can read.`));
      img.onload = () => {
        const scale = Math.min(1, 256 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const g = c.getContext('2d');
        // Small pixel art stays crisp. Photos get smoothed when they shrink.
        g.imageSmoothingEnabled = scale < 1;
        g.drawImage(img, 0, 0, c.width, c.height);
        const png = c.toDataURL('image/png');
        resolve(png.length < 120000 ? png : c.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/** The standards a lesson addresses, in full. Teachers also see what to look for. */
function standardsPanel(id, isTeacher) {
  const a = alignmentFor(id);
  const group = (title, codes) => codes.length > 0 && h('div',
    h('h3', title),
    h('ul.std-list', codes.map((c) => h('li', h('strong', c.replace('6-8.', '')), ' ', standardByCode(c).text))));
  return h('details.hook', { id: 'lesson-standards' },
    h('summary', 'Standards in this lesson'),
    group(isTeacher ? 'Assess here' : 'Your work shows this', a.anchor),
    group(isTeacher ? 'Practiced here' : 'You practice this', a.support),
    isTeacher && h('p.small', h('strong', 'Evidence: '), a.evidence));
}

/** Short standard codes under the lesson title. Solid codes are assessed here. */
function standardChips(id, panel) {
  const a = alignmentFor(id);
  const chip = (code, cls, kind) => h(`button.std${cls}`, {
    type: 'button',
    title: `${kind}: ${standardByCode(code).text}`,
    onclick: () => { panel.open = true; panel.scrollIntoView({ block: 'nearest' }); },
  }, code.replace('6-8.', ''));
  return h('p.std-codes', h('a.std-link', { href: '#/standards' }, 'MA DLCS'), a.anchor.map((c) => chip(c, '.anchor', 'Assessed here')), a.support.map((c) => chip(c, '', 'Practiced here')));
}

// A teacher looking at a lesson can switch on what a student in supported mode sees.
let previewSupport = false;

// The page that has each lesson open now. A page that was left keeps trying to send work that would
// not save, but not once the same lesson has been opened again: that page has the newer work.
const openPages = new Map();

// This browser's own storage, or nothing where it is refused.
const storage = (() => { try { return window.localStorage; } catch (_) { return null; } })();

export async function viewLesson(main, id, previewPath) {
  // `key` is the version of the lesson this student is in (see versions in engine.js), found once
  // their work has loaded. Everything about the lesson's content uses it; saving uses `id`.
  let key = id;
  let lesson = getLesson(id);
  if (!lesson) throw new Error('That lesson does not exist.');
  const isStudent = app.session.role === 'student';
  let me = null;
  let work = null;
  let team = null;
  let myFlags = new Map(); // steps and questions this student marked as confusing
  let helpOpen = false;
  let doneLink = ''; // this lesson's assignment page in Google Classroom
  let path = previewPath || lesson.path || 'platformer';
  let code;
  let assets = {};
  let startFiles = {};
  // A copy of what has not reached the server yet, kept in this browser (js/draft.js), so a reload
  // cannot lose it. Not for a teacher's Student view, where starting over must start clean.
  const pageId = Math.random().toString(36).slice(2);
  const draftAt = isStudent && storage && !app.session.preview ? draftKey(app.session.student.id, id) : '';
  let restored = false;

  if (isStudent) {
    let flagList;
    let helpNow;
    let links;
    // This page uses the code of this lesson and of the one it continues from, on any road.
    const needCode = [...new Set([id, ...PATH_IDS.map((p) => previousGameLesson(id, p))].filter(Boolean))];
    [me, team, flagList, helpNow, links] = await Promise.all([loadMe(needCode), app.store.teamFor(id, Object.fromEntries(PATH_IDS.map((p) => [p, previousGameLesson(id, p)])), {}),
      app.store.myFlags(id).catch(() => []), app.store.myHelp().catch(() => ({ open: false })),
      // This lesson's assignment in Google Classroom, if there is one, for the Mark as done button.
      app.session?.class?.id && !app.session.preview ? app.store.classLinks(app.session.class.id).catch(() => ({})) : {}]);
    // The lesson's own assignment, or the fork's once every lesson of the fork is handed in here.
    const handed = (lid) => lid === id || me.works.some((w) => w.lesson_id === lid && (w.status === 'submitted' || w.status === 'approved'));
    const mine = allSlots().filter((x) => x.ids.includes(id) && (links || {})[x.key] && (!x.fork || slotDone(x, handed)));
    doneLink = mine.length ? links[mine[0].key] : '';
    myFlags = new Map(flagList.map((f) => [f.target, f.reason]));
    helpOpen = !!helpNow.open;
    // Another page was opened while this one was loading. It must not take over from it.
    if (!main.isConnected) return null;
    path = me.student.path;
    const roadOrder = sequence(path);
    if (team) {
      // The teacher put this student in a group for this lesson, so it is open to them.
    } else if (isSideTrail(id)) {
      if (!sideTrailOpen(id, me.done)) { toast('This detour opens after the lesson before it.'); go('/map'); return null; }
    } else {
      if (!roadOrder.includes(id)) { go(needsPathChoice(me.done, path) ? '/road' : '/'); return null; }
      const current = currentLesson(path, me.done);
      if (!me.done.has(id) && id !== current) {
        // A lesson put into the trail behind them: take them to it, and say their work is safe.
        if (me.works.some((w) => w.lesson_id === id)) { toast(`There is a new lesson to do first: ${getLesson(current).title}. Your work in ${lesson.title} is saved.`); go(`/lesson/${current}`); return null; }
        toast('Finish the lesson before this one first.'); go('/map'); return null;
      }
    }
    work = me.works.find((w) => w.lesson_id === id) || null;
    // New praise from the teacher shows here too, since this is where students spend their time.
    noticeWorks(me.works);
    // Never open the editor on a lesson whose code did not arrive: an empty editor would be saved over real work.
    if (me.works.some((w) => needCode.includes(w.lesson_id) && w.full === false)) throw new Error('Your code did not load. Reload the page to try again.');
    const draft = draftAt ? readDraft(storage, draftAt) : null;
    if (draft && team) {
      const doc = restoreTeamFiles(team.doc, team.holders, me.student.id, draft);
      if (doc) { team = { ...team, doc }; restored = true; }
      const { code: _c, files: _f, assets: _a, ...rest } = draft.work;
      const own = restoreDraft(work && { ...work, contribution: team.my_note }, { ...draft, work: rest });
      if (own) { work = own; team = { ...team, my_note: own.contribution ?? team.my_note }; restored = true; }
    } else if (draft) {
      const back = restoreDraft(work, draft);
      if (back) { work = back; restored = true; }
    }
    if (draft && !restored) dropDraft(storage, draftAt);
    // A server older than this page would not keep the version, so new work there starts in the first one.
    key = lessonKey(id, work ? work.rev : app.session.revs ? revOf(id) : 1);
    lesson = getLesson(key);
    if (work && work.code !== undefined) {
      code = work.code;
      assets = work.assets || {};
      startFiles = work.files || {};
    } else {
      // Carry the student's own game forward from their last game lesson.
      const prevId = previousGameLesson(id, path);
      const prevWork = prevId && me.works.find((w) => w.lesson_id === prevId);
      code = prevWork ? prevWork.code : fallbackStarter(lesson, prevId, path);
      startFiles = prevWork ? prevWork.files || {} : (prevId ? filesThrough(prevId, path) : {});
      assets = prevWork ? prevWork.assets || {} : {};
    }
    if (team && team.doc) {
      code = team.doc.code;
      assets = team.doc.assets || {};
      startFiles = team.doc.files || {};
    } else if (team && !work?.code) {
      const leadPath = team.lead_path || path;
      const prevId = previousGameLesson(id, leadPath);
      code = fallbackStarter(lesson, prevId, leadPath);
      startFiles = prevId ? filesThrough(prevId, leadPath) : {};
      assets = {};
    }
  } else {
    code = fallbackStarter(lesson, previousGameLesson(id, path), path);
    const prevGame = previousGameLesson(id, path);
    if (prevGame) startFiles = filesThrough(prevGame, path);
  }

  const approved = isStudent && work?.status === 'approved';
  // main.js reads this: a lesson locked as approved is opened again if the teacher sends it back.
  // Handed-in work is read only until the student unsubmits it. The teacher asked for this so what
  // they grade is what was handed in. `locked` also turns on when the student submits on this page.
  let submitting = false; // Read only while it is being sent too: what is typed then would not be in it.
  let locked = isStudent && (work?.status === 'approved' || work?.status === 'submitted');
  app.openLesson = { id, locked };
  // Group projects: each file has its own keyboard, so group members can work at the same time in
  // different files. holders says who is editing each file right now.
  let holders = (team && team.holders) || {};
  const iHold = (name) => !!team && holders[name] === me.student.id;
  const canEdit = (name) => !locked && !submitting && (!team || iHold(name));
  let driving = !!team && Object.values(holders).includes(me.student.id);
  let readOnly = !canEdit('sketch.js');
  let applyingRemote = false;
  const preview = !isStudent;
  // The walkthrough: steps with short questions woven in, one screen at a time.
  const warmUp = reviewFor(id, path);
  const quizzes = [...(warmUp ? [warmUp] : []), ...checksFor(key)];
  // Supported mode, set by the teacher for one student: the same lesson, made lighter. Tiles (build
  // a line by tapping its pieces into order) come with it, and any student can turn them on in Display.
  const support = isStudent ? !!(app.session.student.extras && app.session.student.extras.support) : previewSupport;
  const useTiles = support || (isStudent && !!getSettings().tiles);
  // It asks fewer questions: the ones about a line a step is about to add, and the last one.
  const own = checksFor(key);
  const asked = support ? quizzes.filter((q) => q !== warmUp && (q.before || q === own[own.length - 1])) : quizzes;
  const flow = [...(warmUp && asked.includes(warmUp) ? [{ quiz: warmUp }] : []), ...lesson.steps.flatMap((step, i) => {
    const mine = asked.filter((q) => q.after === i);
    // A "read first" question sits on its step's card and must be answered before the code shows.
    const ask = mine.find((q) => q.before);
    return [{ step, n: i, ask }, ...mine.filter((q) => q !== ask).map((quiz) => ({ quiz }))];
  })];
  // A check can be wrong: finished code the check does not recognise left a step "Not done yet" with
  // no way for the student to say otherwise. So a student can mark a step done themselves. It then
  // counts as done everywhere on this page, is saved (`claimed`), and the teacher is shown which
  // steps were marked by hand when they review.
  const claimed = new Set((work && Array.isArray(work.claimed) ? work.claimed : []).map(Number));
  const passes = (s, code) => stepPasses(s, code) || claimed.has(lesson.steps.indexOf(s));
  const summary = (code) => { const results = lesson.steps.map((s) => passes(s, code)); return { results, passed: results.filter(Boolean).length, total: results.length }; };
  const answered = new Set(work && work.quiz_total === asked.length && asked.length ? quizzes : quizzes.filter((q) => !asked.includes(q)));
  let quizRight = work?.quiz_right || 0;
  let stepIndex = 0;
  // After the lesson's own steps come two more cards: the stretch goals, then the reflection and
  // Submit. The teacher asked for each to be a step of its own so neither is missed.
  const hasStretch = (lesson.stretch || []).length > 0;
  const lastCard = () => flow.length + (hasStretch ? 1 : 0);
  // Still to answer before this step's code is shown.
  const pending = (item) => !!(item && item.ask && !preview && !answered.has(item.ask));
  // The furthest step reached is saved, so the class display can show it and the lesson reopens there.
  const stepNumberAt = (i) => {
    if (i >= flow.length) return lesson.steps.length;
    for (let k = i; k >= 0; k--) if (flow[k].step) return flow[k].n;
    return 0;
  };
  let furthest = Math.min(Number(work?.step_at) || 0, lesson.steps.length);
  // Work that has been handed in was at the end, whatever number was saved: steps added to the
  // lesson since would otherwise open it part-way through.
  const handedIn = !!work && (['submitted', 'approved', 'returned'].includes(work.status) || !!work.submitted_at);
  if (handedIn) furthest = lesson.steps.length;
  if (furthest > 0) stepIndex = furthest >= lesson.steps.length ? flow.length : Math.max(0, flow.findIndex((x) => x.step && x.n === furthest));
  // Questions answered on an earlier visit stay answered, so coming back doesn't mean doing them again.
  quizzes.forEach((q, k) => {
    const own = k - (warmUp ? 1 : 0);
    if (own < 0 ? furthest > 0 : (work?.quiz_first || {})[own] !== undefined) answered.add(q);
    // A question on a step the student is already past was added to the lesson after they did it
    // (nobody gets past an unanswered question). It must not pull them back: students whose work
    // was sent back were dropped at such a question, far from where they had been.
    else if (handedIn || (typeof q.after === 'number' && q.after < furthest)) answered.add(q);
  });
  // A student can't go past a question they haven't answered. Teachers looking at a lesson can.
  const gate = () => {
    if (preview) return flow.length;
    const at = flow.findIndex((x) => (x.quiz && !answered.has(x.quiz)) || (x.ask && !answered.has(x.ask)));
    return at < 0 ? flow.length : at;
  };
  stepIndex = Math.min(stepIndex, gate());
  // What a step asks for: something to do in the code, or only something to read.
  const kindOf = (step) => (step.check || step.code !== undefined || step.edits || step.skeleton || step.provides || step.action ? 'do' : 'read');
  let stretchDone = work?.stretch_done || 0;
  let dirty = false;
  let edits = 0; // Counts changes, so a save knows whether more was typed while it was on its way.
  let closed = false;
  openPages.set(id, pageId);
  const stdPanel = standardsPanel(id, preview);
  const status = h('span.save-state', { 'aria-live': 'polite' }, preview ? 'Teacher preview: nothing is saved' : approved ? 'Approved: read only' : locked ? 'Submitted: read only' : 'All saved');

  // Run panel -----------------------------------------------------------------------------------
  const consoleBox = h('div.console', { 'aria-live': 'polite' }, h('span.muted', 'Press Run to see your code work.'));
  const logLine = (el) => { consoleBox.append(el); consoleBox.scrollTop = consoleBox.scrollHeight; };
  let errorMark = null;
  const player = createPlayer((ev) => {
    if (ev.type === 'error') {
      // Look at the student's own code for a clearer message and the line that's really wrong.
      const file = ev.file || MAIN;
      const doc = docFor(file);
      const better = explainError(ev.raw, doc.getValue(), ev.line);
      const line = (better && better.line) || ev.line;
      const where = line ? (file !== MAIN ? `${file}, line ${line}` : `Line ${line}`) : null;
      const lineText = line && line <= doc.lineCount() ? doc.getLine(line - 1).trim() : '';
      logLine(h('div.err',
        h('div', where && h('button.linejump', { onclick: () => { openFile(file); cm.setCursor(line - 1, 0); cm.focus(); } }, where), ' ', md(better ? better.message : ev.message)),
        lineText && h('pre.err-code', lineText)));
      if (line && line <= doc.lineCount()) {
        clearErrorMark();
        doc.addLineClass(line - 1, 'background', 'error-line');
        errorMark = { doc, line: line - 1 };
      }
    } else if (ev.type === 'log') logLine(h('div.log', ev.message));
    else if (ev.type === 'warn') logLine(h('div.warn', ev.message));
    else if (ev.type === 'status') logLine(h('div.muted', ev.message));
  });
  // The coordinate grid: lines and numbers over the game, so (x, y) is something students can see.
  let gridOn = false;
  const gridButton = h('button.btn.toggle', { type: 'button', 'aria-pressed': 'false', title: 'Show a grid with x and y numbers over your game',
    onclick: () => { gridOn = !gridOn; gridButton.setAttribute('aria-pressed', String(gridOn)); gridButton.classList.toggle('on', gridOn); player.setGrid(gridOn); } }, 'Grid', h('span.switch', { 'aria-hidden': 'true' }, h('i')));
  let runs = 0;
  const run = (pressed = false) => {
    clearErrorMark();
    clear(consoleBox);
    for (const w of warnings(mainCode())) logLine(h('div.warn', md(w)));
    player.run(mainCode(), assets, extraFiles());
    // Pressing Run shows that something happened: the game flashes and a line says what Run did.
    // A game that looks the same as before left students unsure the button had worked.
    if (pressed) {
      runs += 1;
      const frame = page && page.querySelector('.game-frame');
      if (frame) { frame.classList.remove('ran'); void frame.offsetWidth; frame.classList.add('ran'); }
      logLine(h('div.ran', h('b', '▶ Your code ran.'), runs <= 2 ? ' The computer read every line, top to bottom, and drew this.' : ''));
    }
    if (dirty) { saveSoon.cancel(); persist(); } // Pressing Run also saves.
  };

  // Editor --------------------------------------------------------------------------------------
  const editorHost = h('div.editor-host');
  const cm = makeEditor(editorHost, code, { onRun: () => run(true), onFind: () => openFind(), cm: { readOnly } });
  const MAIN = 'sketch.js';
  const mainDoc = cm.getDoc();
  const extraDocs = new Map(Object.entries(startFiles).map(([name, text]) => [name, window.CodeMirror.Doc(text, 'javascript')]));
  let activeFile = MAIN;
  const docFor = (name) => extraDocs.get(name) || mainDoc;
  const mainCode = () => mainDoc.getValue();
  const allCode = () => [mainCode(), ...[...extraDocs.values()].map((d) => d.getValue())].join('\n');
  const extraFiles = () => Object.fromEntries([...extraDocs.entries()].map(([name, d]) => [name, d.getValue()]));
  function clearErrorMark() {
    if (errorMark) errorMark.doc.removeLineClass(errorMark.line, 'background', 'error-line');
    errorMark = null;
  }
  const fileBar = h('div.file-bar');
  const teamBar = h('div.team-bar', { 'aria-live': 'polite' });
  const contribution = h('textarea', { rows: 2, value: team?.my_note || '', readOnly: locked, oninput: () => markDirty(), 'aria-label': 'What each person in your group did', placeholder: 'I wrote... My partner...' });
  const codePatch = (src) => (team && !driving ? {} : { code: src, assets, files: extraFiles() });
  const teamPatch = () => (team ? { contribution: contribution.value } : {});
  function openFile(name) {
    activeFile = extraDocs.has(name) ? name : MAIN;
    cm.swapDoc(docFor(activeFile));
    cm.setOption('mode', 'javascript');
    readOnly = !canEdit(activeFile);
    cm.setOption('readOnly', readOnly);
    drawFileBar();
    drawTeamBar();
    cm.refresh();
    if (!findBar.hidden) findAll();
  }
  const projectSize = () => JSON.stringify({ code: mainCode(), assets, files: extraFiles() }).length;
  function addCodeFile(rawName, text = '') {
    const base = safeName(rawName);
    let name = `${base}.js`;
    for (let n = 2; extraDocs.has(name) || name === MAIN; n++) name = `${base}${n}.js`;
    if (extraDocs.size >= 8) { toast('A project can have up to 8 extra code files.', 'error'); return; }
    extraDocs.set(name, window.CodeMirror.Doc(text, 'javascript'));
    // A new file is yours to edit. Saving right away claims it for the group.
    if (team) { holders = { ...holders, [name]: me.student.id }; driving = true; }
    openFile(name);
    markDirty();
    if (team) { saveSoon.cancel(); persist(); }
  }
  async function addUploads(list) {
    if (locked) return;
    for (const file of list) {
      if (/\.js$/i.test(file.name)) {
        if (file.size > 100000) { toast(`${file.name} is too long to add.`, 'error'); continue; }
        addCodeFile(file.name, await file.text());
      } else if (/^image\/(png|jpeg|gif|webp)$/.test(file.type)) {
        const url = await attempt(() => readImage(file));
        if (!url) continue;
        if (projectSize() + url.length > MAX_PROJECT) { toast('This project is full. Remove an image first.', 'error'); break; }
        const base = safeName(file.name);
        let name = base;
        for (let n = 2; assets[name]; n++) name = `${base}${n}`;
        assets = { ...assets, [name]: url };
        toast(`Added ${name}. Load it with SPRITES.${name}`);
        markDirty();
      } else {
        toast(`${file.name}: add pictures (PNG, JPG, GIF, WebP) or .js code files.`, 'error');
      }
    }
    drawFileBar();
    run();
  }
  function addProvided(p) {
    if (extraDocs.has(p.name)) return;
    extraDocs.set(p.name, window.CodeMirror.Doc(p.code, 'javascript'));
    drawFileBar();
    markDirty();
    drawStep();
    run();
  }

  // Getting unstuck: go back to how this lesson began, or to a known working version.
  function cleanCopy() {
    const prevId = previousGameLesson(id, path);
    const prevWork = prevId && me?.works.find((w) => w.lesson_id === prevId);
    const working = fallbackStarter(lesson, prevId, path);
    const restore = (src, close) => {
      openFile(MAIN);
      cm.setValue(src);
      if (prevId) {
        for (const [n, t] of Object.entries(filesThrough(prevId, path))) if (!extraDocs.has(n)) extraDocs.set(n, window.CodeMirror.Doc(t, 'javascript'));
        drawFileBar();
      }
      close();
      run();
      drawStep();
      toast('Restored. Changed your mind? Press Ctrl+Z in the code.');
    };
    // The code as it should be when this step begins: every earlier step done, this one still to do.
    const doneSteps = flow.slice(0, stepIndex).filter((x) => x.step).length;
    let toHere = null;
    try { toHere = doneSteps > 0 && doneSteps < lesson.steps.length ? buildThrough(key, path, doneSteps) : null; } catch (_) { toHere = null; }
    modal((close) => h('div.stack',
      h('h2', 'Reset the code'),
      h('p', 'This only replaces the code in sketch.js. Your answers, XP, images, and place in the lesson stay.'),
      toHere && h('button.btn.primary', { onclick: () => restore(toHere, close) }, 'Reset the code to this step'),
      toHere && h('p.muted.small', 'Earlier steps are done for you. You only redo this one.'),
      prevWork && h('button.btn', { onclick: () => restore(prevWork.code, close) }, 'My code from the start of this lesson'),
      h('button.btn', { class: toHere ? '' : 'primary', onclick: () => restore(working, close) }, prevWork ? 'A fresh copy that works' : 'Code from the start of this lesson'),
      prevWork && h('p.muted.small', 'A fresh copy works, but it won\'t have your own changes.'),
      h('button.btn', { onclick: close }, 'Cancel'),
    ));
  }

  const fileInput = h('input.visually-hidden', { type: 'file', multiple: true, accept: 'image/png,image/jpeg,image/gif,image/webp,.js', 'aria-label': 'Add images or code files', onchange: (e) => { addUploads([...e.target.files]); e.target.value = ''; } });
  function newFileDialog() {
    modal((close) => {
      const input = h('input', { 'aria-label': 'File name', placeholder: 'helpers', maxlength: 30 });
      return h('form.stack', { onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) { addCodeFile(input.value.trim()); close(); } } },
        h('h2', 'New code file'), input, h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Cancel'), h('button.btn.primary', { type: 'submit' }, 'Create')));
    });
  }
  // Folding. Anything that points at a line (a jump, the place marker, a search hit) opens the fold
  // it is hidden in first, so a student is never sent to a line they cannot see.
  const unfoldAt = (line) => {
    if (!cm.foldCode) return;
    cm.findMarksAt({ line, ch: 0 }).concat(cm.findMarksAt({ line, ch: (cm.getLine(line) || '').length })).forEach((m) => { if (m.__isFold) m.clear(); });
  };
  const foldAll = (shut) => {
    if (!cm.foldCode) return;
    if (!shut) { cm.getAllMarks().forEach((m) => { if (m.__isFold) m.clear(); }); return; }
    outlineOf(cm.getValue()).forEach((f) => cm.foldCode({ line: f.line - 1, ch: 0 }, null, 'fold'));
  };

  // Find in this file: every match is marked, Enter goes to the next, and the bar counts them.
  const findInput = h('input', { type: 'search', placeholder: 'Find in this file', 'aria-label': 'Find in this file', translate: 'no' });
  const findCount = h('span.find-count', { 'aria-live': 'polite', translate: 'no' });
  const findBar = h('div.find-bar', { hidden: true }, findInput, findCount,
    h('button.btn.small', { type: 'button', 'aria-label': 'Previous match', title: 'Previous (Shift+Enter)', onclick: () => findStep(-1) }, '↑'),
    h('button.btn.small', { type: 'button', 'aria-label': 'Next match', title: 'Next (Enter)', onclick: () => findStep(1) }, '↓'),
    h('button.btn.small', { type: 'button', 'aria-label': 'Close find', onclick: () => closeFind() }, '✕'));
  let findMarks = [];
  let findHits = [];
  let findAt = -1;
  const clearFind = () => { findMarks.forEach((m) => m.clear()); findMarks = []; };
  function findAll() {
    clearFind();
    findHits = [];
    const q = findInput.value;
    if (q && cm.getSearchCursor) {
      const cur = cm.getSearchCursor(q, { line: 0, ch: 0 }, { caseFold: true });
      while (cur.findNext() && findHits.length < 500) {
        findHits.push({ from: cur.from(), to: cur.to() });
        findMarks.push(cm.markText(cur.from(), cur.to(), { className: 'find-hit' }));
      }
    }
    findAt = -1;
    findCount.textContent = !q ? '' : findHits.length ? `${findHits.length} found` : 'Not found';
    findBar.classList.toggle('none', !!q && !findHits.length);
  }
  function findStep(dir) {
    if (!findHits.length) return;
    if (findAt < 0) {
      // Start from the cursor, so the first press goes to the nearest match after it.
      const c = cm.getCursor();
      const after = findHits.findIndex((x) => x.from.line > c.line || (x.from.line === c.line && x.from.ch >= c.ch));
      findAt = dir > 0 ? (after < 0 ? 0 : after) : ((after < 0 ? findHits.length : after) - 1 + findHits.length) % findHits.length;
    } else findAt = (findAt + dir + findHits.length) % findHits.length;
    const hit = findHits[findAt];
    unfoldAt(hit.from.line);
    cm.setSelection(hit.from, hit.to);
    cm.scrollIntoView({ from: hit.from, to: hit.to }, 80);
    findCount.textContent = `${findAt + 1} of ${findHits.length}`;
  }
  function openFind() {
    findBar.hidden = false;
    const picked = cm.getSelection();
    if (picked && !/\n/.test(picked)) findInput.value = picked;
    findAll();
    findInput.focus();
    findInput.select();
  }
  function closeFind() {
    findBar.hidden = true;
    clearFind();
    cm.focus();
  }
  findInput.addEventListener('input', () => { findAll(); });
  findInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); findInput.focus(); }
    if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
  });

  // Jump to a function. The teacher asked for this once games grew long: a list of the functions in
  // every file of the project, and a press takes the editor there. Made fresh each time it opens.
  const jumpList = h('div.jump-list');
  const jumpMenu = h('details.jump-menu', { ontoggle: () => { if (jumpMenu.open) drawJump(); } },
    h('summary.btn.small', { title: 'See the functions in your code and jump to one' }, 'ƒ Functions'), jumpList);
  const jumpTo = (name, line) => {
    jumpMenu.open = false;
    if (name !== activeFile) openFile(name);
    const at = line - 1;
    unfoldAt(at);
    cm.setCursor({ line: at, ch: 0 });
    // Put the function near the top of the editor, not at its very bottom edge.
    cm.scrollTo(null, Math.max(0, cm.charCoords({ line: at, ch: 0 }, 'local').top - 40));
    const doc = cm.getDoc();
    doc.addLineClass(at, 'background', 'jump-line');
    setTimeout(() => doc.removeLineClass(at, 'background', 'jump-line'), 1600);
    cm.focus();
  };
  function drawJump() {
    const names = [MAIN, ...extraDocs.keys()];
    const here = cm.getCursor().line + 1;
    const groups = names.map((name) => ({ name, fns: outlineOf(docFor(name).getValue()) }));
    const none = groups.every((g) => !g.fns.length);
    clear(jumpList).append(...[
      h('button.jump-item.jump-top', { type: 'button', onclick: () => jumpTo(activeFile, 1) }, '⤒ Top of the file'),
      !none && h('div.jump-folds',
        h('button.btn.small', { type: 'button', title: 'Shrink every function in this file to one line', onclick: () => { foldAll(true); jumpMenu.open = false; } }, '▸ Fold all'),
        h('button.btn.small', { type: 'button', title: 'Open every folded function in this file', onclick: () => { foldAll(false); jumpMenu.open = false; } }, '▾ Open all')),
      none && h('p.muted.small', 'No functions yet. A function starts with the word function.'),
      ...groups.filter((g) => g.fns.length).flatMap((g) => [
        names.length > 1 && h('p.jump-file', { translate: 'no' }, g.name),
        ...g.fns.map((f, i) => {
          const next = g.fns[i + 1];
          const inside = g.name === activeFile && here >= f.line && (!next || here < next.line);
          return h('button.jump-item', { type: 'button', class: inside ? 'on' : '', translate: 'no', title: inside ? 'Your cursor is in this function' : null, onclick: () => jumpTo(g.name, f.line) },
            h('code', `${f.name}(${f.params})`), h('span.jump-line-no', `line ${f.line}`));
        }),
      ]),
    ].filter(Boolean));
  }
  const closeJump = (e) => { if (jumpMenu.open && !jumpMenu.contains(e.target)) jumpMenu.open = false; };
  document.addEventListener('click', closeJump);

  function drawFileBar() {
    const names = [MAIN, ...extraDocs.keys()];
    clear(fileBar).append(...[
      h('div.file-tabs', { 'aria-label': 'Project files' }, names.map((name) => h('div.file-tab', { class: name === activeFile ? 'on' : '' },
        h('button', { 'aria-current': name === activeFile ? 'true' : null, onclick: () => openFile(name) }, name,
          team && holders[name] && h('span.file-holder', { class: iHold(name) ? 'mine' : '' }, iHold(name) ? ' ✏️ you' : ` 🔒 ${memberName(holders[name])}`)),
        name !== MAIN && canEdit(name) && h('button.file-x', { 'aria-label': `Remove ${name}`, onclick: async () => {
          if (!(await confirmBox(`Remove ${name}?`, 'Its code will be deleted from this project.', 'Remove', true))) return;
          extraDocs.delete(name);
          openFile(MAIN);
          markDirty();
          run();
        } }, '×')))),
      jumpMenu,
      h('button.btn.small.find-open', { type: 'button', title: 'Find a word in this file (Ctrl+F)', onclick: () => (findBar.hidden ? openFind() : closeFind()) }, '🔍 Find'),
      Object.keys(assets).length > 0 && h('div.file-assets', Object.keys(assets).map((name) => h('button.file-asset', { title: `SPRITES.${name}`, 'aria-label': `Image ${name}`, onclick: openPicker }, h('img', { src: assets[name], alt: '' }), name))),
      !locked && h('div.file-actions',
        h('button.btn.small', { onclick: newFileDialog }, '+ Code file'),
        h('button.btn.small', { onclick: () => fileInput.click() }, '+ Images or files')),
      fileInput,
    ].filter(Boolean));
  }

  // Everything about this lesson that is the student's, as it is on the page now.
  const workNow = () => ({ ...codePatch(mainCode()), ...teamPatch(), stretch_done: stretchDone, reflection: reflect.value, step_at: furthest, claimed: [...claimed], rev: revOf(key), ...quizPatch() });
  const keepNow = () => {
    keepSoon.cancel();
    if (draftAt && dirty && !locked && openPages.get(id) === pageId) keepDraft(storage, draftAt, workNow(), { base: work?.updated_at, owner: pageId });
  };
  const keepSoon = debounce(keepNow, 400, 2000);
  const persist = async () => {
    if (preview || locked || (closed && openPages.get(id) !== pageId)) return true;
    const c = summary(allCode());
    const upTo = edits;
    keepNow();
    try {
      const saved = await app.store.saveWork(id, { ...workNow(), checks_passed: c.passed, checks_total: c.total, auto_ok: c.passed === c.total });
      if (locked) return true; // Handed in meanwhile, and that answer is the newer one.
      work = saved;
      if (work.team_lost && !closed) pollTeam(); // Someone else changed the project: catch up.
      status.classList.remove('bad');
      // Typed while the save was on its way: that part still has to go.
      if (edits !== upTo) { keepNow(); saveSoon(); return true; }
      dirty = false;
      keepSoon.cancel();
      if (draftAt) dropDraft(storage, draftAt, pageId);
      status.textContent = 'All saved';
      return true;
    } catch (e) {
      // A busy server is not the student's problem: say it calmly and keep trying.
      const busy = /busy/i.test(e.message || '');
      status.textContent = busy ? 'Saving again in a moment…' : "Couldn't save. Check your connection.";
      status.classList.toggle('bad', !busy);
      console.error(e);
      saveSoon(); // Try again, so a busy moment can't lose a student's work.
      return false;
    }
  };
  // The first try on each of the lesson's own questions, for the teacher's feedback report.
  const quizFirst = { ...(work?.quiz_first || {}) };
  const ownIndex = (q) => quizzes.indexOf(q) - (warmUp ? 1 : 0);
  function quizPatch() { return { quiz_right: quizRight, quiz_total: answered.size === quizzes.length ? asked.length : 0, quiz_first: quizFirst }; }
  // Groups save more often, so partners see each other's work sooner.
  // It also saves that often while a student keeps typing, and not only once they pause.
  const saveEvery = team ? Math.min(10000, app.store.saveDelay || 1500) : (app.store.saveDelay || 1500);
  const saveSoon = debounce(persist, saveEvery, saveEvery);
  const markDirty = () => {
    if (preview || locked || applyingRemote) return;
    dirty = true;
    edits += 1;
    keepSoon();
    status.textContent = 'Not saved yet';
    saveSoon();
  };

  // Steps ---------------------------------------------------------------------------------------
  const stepBox = h('div.step-body');
  const dots = h('ol.step-dots');
  const reflect = h('textarea', { rows: 3, value: work?.reflection || '', readOnly: locked, oninput: markDirty, 'aria-label': 'Your reflection' });
  const progress = () => lesson.steps.map((s) => passes(s, allCode()));

  const drawDots = () => {
    const results = progress();
    const open = gate();
    const LOCKED = 'Answer the question first';
    clear(dots);
    flow.forEach((item, i) => {
      const on = i === stepIndex ? 'on' : '';
      const shut = i > open;
      const go = () => { stepIndex = i; drawStep(); };
      if (item.quiz) {
        dots.append(h('li', h('button', { class: `quiz ${answered.has(item.quiz) ? 'ok' : ''} ${on} ${i === open ? 'next-up' : ''}`, disabled: shut, 'aria-label': shut ? `Quick check, locked. ${LOCKED}` : 'Quick check', title: shut ? LOCKED : 'Quick check', 'aria-current': on ? 'step' : null, onclick: go }, answered.has(item.quiz) ? '✓' : '?')));
        return;
      }
      const passing = item.step.check && results[item.n];
      const kind = kindOf(item.step);
      // A step with nothing to check (one to read, or to try) fills in blue once the student has
      // moved past it. Left white, students could not tell they had finished it.
      const seen = !item.step.check && item.n < furthest;
      dots.append(h('li', h('button', { class: `${kind} ${passing ? 'ok' : ''} ${seen ? 'seen' : ''} ${on}`, disabled: shut, 'aria-label': `Step ${item.n + 1}: ${item.step.title}${passing ? ', done' : seen ? ', read' : ''}${shut ? `, locked. ${LOCKED}` : ''}`, 'aria-current': on ? 'step' : null, title: shut ? LOCKED : item.step.title, onclick: go }, passing || seen ? '✓' : item.n + 1)));
    });
    const shut = open < flow.length;
    if (hasStretch) dots.append(h('li', h('button', { class: `${stepIndex === flow.length ? 'on' : ''} stretch`, disabled: shut, 'aria-label': shut ? `Stretch goals, locked. ${LOCKED}` : 'Stretch goals', title: shut ? LOCKED : 'Stretch goals', 'aria-current': stepIndex === flow.length ? 'step' : null, onclick: () => { stepIndex = flow.length; drawStep(); } }, '＋')));
    dots.append(h('li', h('button', { class: `${stepIndex === lastCard() ? 'on' : ''} finish`, disabled: shut, 'aria-label': shut ? `Reflect and submit, locked. ${LOCKED}` : 'Reflect and submit', title: shut ? LOCKED : 'Reflect and submit', 'aria-current': stepIndex === lastCard() ? 'step' : null, onclick: () => { stepIndex = lastCard(); drawStep(); } }, '★')));
  };

  // Right answers in a row on the first try, for a little extra cheer.
  let streak = 0;
  // The answer buttons for a question, shared by a question on its own card and one on a step.
  const quizButtons = (q, onRight) => {
    let firstTry = !answered.has(q);
    const qi = ownIndex(q);
    const feedback = h('div.quiz-feedback', { 'aria-live': 'polite' });
    // Supported mode offers two choices: the answer and one other.
    const other = q.options.findIndex((_, i) => i !== q.answer);
    const shownOptions = q.options.map((text, i) => ({ text, i })).filter((o) => !support || o.i === q.answer || o.i === other);
    const buttons = h('div.quiz-options', shownOptions.map(({ text, i }) => h(`button.quiz-option.c${i % 4}`, {
      onclick: (e) => {
        if (qi >= 0 && quizFirst[qi] === undefined) { quizFirst[qi] = i === q.answer; markDirty(); }
        if (i === q.answer) {
          e.currentTarget.classList.add('right');
          streak = firstTry ? streak + 1 : 0;
          correct(e.currentTarget, streak);
          if (firstTry && !answered.has(q)) quizRight++;
          answered.add(q);
          clear(feedback).append(h('p.ok', '✓ ', md(q.why)));
          onRight();
          drawDots();
          markDirty();
        } else {
          firstTry = false;
          streak = 0;
          incorrect(e.currentTarget);
          e.currentTarget.classList.add('wrong');
          e.currentTarget.disabled = true;
          clear(feedback).append(h('p.warn', 'Not quite. Try another one.'));
        }
      },
    }, md(text))));
    return { buttons, feedback, qi };
  };
  const quizPane = (q) => {
    const nav = h('div.row.step-nav');
    const drawNav = () => clear(nav).append(...[
      stepIndex > 0 && h('button.btn', { onclick: () => { stepIndex--; drawStep(); } }, 'Back'),
      (answered.has(q) || preview) && h('button.btn.primary', { onclick: () => { stepIndex++; drawStep(); } }, 'Next'),
    ].filter(Boolean));
    drawNav();
    const { buttons, feedback, qi } = quizButtons(q, () => {
      const tag = stepBox.querySelector('.step-kind span');
      if (tag) tag.remove();
      drawNav();
    });
    return h('div.stack',
      h('p.step-kind.answer', h('b', '❓ Answer this', !answered.has(q) && !preview && h('span', ' to keep going')), h('small', 'Quick check')),
      q.review && h('p.eyebrow', 'From an earlier lesson'),
      h('div.quiz-q', h('div.read-row', pronounce(md(q.q)), readButton(() => `${q.q} ${q.options.map((o, i) => `Choice ${i + 1}: ${o}.`).join(' ')}`))),
      q.code && snippet(q.code, q.code.includes('\n')),
      buttons, feedback,
      isStudent && qi >= 0 && confusingButton(id, `quiz:${qi}`, myFlags),
      nav);
  };
  // A question about a line like the one a step is about to add. The code to type stays hidden
  // until it is answered, so the line is read before it is copied.
  const readFirst = (item) => {
    const q = item.ask;
    const { buttons, feedback } = quizButtons(q, () => setTimeout(() => { if (flow[stepIndex] === item) drawStep(); }, 900));
    return h('div.read-first',
      h('div.quiz-q', h('div.read-row', pronounce(md(q.q)), readButton(() => `${q.q} ${q.options.map((o, i) => `Choice ${i + 1}: ${o}.`).join(' ')}`))),
      q.code && snippet(q.code, q.code.includes('\n')),
      buttons, feedback,
      h('p.read-first-note', 'Answer this first. Then you get the coding step.'));
  };

  const stretchPane = () => {
    const boxes = lesson.stretch.map((g, i) => h('label.check', h('input', {
      type: 'checkbox', checked: i < stretchDone, disabled: locked,
      onchange: (e) => { stretchDone += e.target.checked ? 1 : -1; stretchDone = Math.max(0, Math.min(3, stretchDone)); markDirty(); },
    }), md(g)));
    // A hint and some code to start from, closed until asked for, so a goal is still tried first.
    const helps = lesson.stretchHelp || [];
    const goals = boxes.map((box, i) => h('div.stretch-goal', box, helps[i] && h('details.hint', h('summary', 'Hint and starter code'),
      h('div.stack.tight', helps[i].hint && md(helps[i].hint), helps[i].code && snippet(helps[i].code)))));
    return h('div.stack',
      h('p.eyebrow', 'For the top score'),
      h('h2', '＋ Stretch goals'),
      h('p', h('strong', 'Do at least one if you want the top score.'), ` Tick each one you finish for +${XP.stretch} XP. You can skip this step, but then your score stops short of full marks.`),
      h('div.stretches', goals),
      h('div.row.step-nav',
        h('button.btn', { onclick: () => { stepIndex--; drawStep(); } }, 'Back'),
        h('button.btn.primary.step-next', { onclick: () => { stepIndex++; drawStep(); } }, 'Next: reflect and submit')));
  };

  // Take handed-in work back. The teacher asked for this so a student can change their code without
  // the teacher grading it half-changed. Only while it is still waiting to be looked at.
  // Only the student's own Google account can mark an assignment done in Classroom, so the app
  // cannot do it for them. Once work is handed in here, this opens the assignment there to press
  // Mark as done, which is what stops Classroom calling it missing.
  const markDone = (big) => (isStudent && doneLink && work && (work.status === 'submitted' || work.status === 'approved')
    ? h(big ? 'div.mark-done' : 'span', big && h('p.small', 'Last thing: tell Google Classroom you are done, so it does not say Missing.'),
      h('a.btn.mark-done-btn', { href: doneLink, target: '_blank', rel: 'noopener noreferrer', title: 'Opens this assignment in Google Classroom. Press Mark as done there.' }, '✅ Mark as done in Classroom ↗'))
    : null);
  const unsubmit = async () => {
    // Approved work can be taken back too (the teacher found students could not improve it), but
    // it has to be handed in and looked at again, so ask first.
    if (work.status === 'approved' && !(await confirmBox('Unsubmit approved work?', 'Your teacher already approved this. If you unsubmit, you will need to submit it again, and your teacher will look at it again.', 'Unsubmit'))) return;
    const out = await attempt(() => app.store.unsubmitWork(id));
    if (!out) return;
    toast('Unsubmitted. Change your code, then submit again.');
    // The page was opened read only, so open it again to edit.
    app.openLesson = null;
    render();
  };
  const finishPane = () => {
    const c = summary(allCode());
    return h('div.stack',
      h('p.eyebrow', 'Last step'),
      h('h2', '★ Reflect and submit'),
      h('div.read-row', md(lesson.reflect), readButton(() => lesson.reflect)),
      reflect,
      team && h('label.field', h('span', 'What did each person in your group do?'), contribution),
      // What the teacher gave on each row once it is scored; before that, what it will be scored on.
      !preview && work && work.grade && (work.status === 'approved' || work.status === 'returned') ? rubricScored(id, work.grade) : null,
      rubricGuide(id, hasStretch),
      !preview && c.passed < c.total && h('p.warn', `${c.passed} of ${c.total} steps done.`),
      !preview && work && isDone(work) && !submitting && h('p.submitted-note', '✓ Submitted. Your teacher can see it.'),
      !preview && locked && !submitting && h('div.unsubmit',
        h('button.btn', { type: 'button', onclick: unsubmit }, '↩ Unsubmit to change my code'),
        h('span.muted.small', work.status === 'approved' ? 'Your teacher will look at it again when you submit.' : 'Your code is locked while it is handed in.')),
      !preview && submitNote && h('p.warn', { translate: 'no' }, submitNote),
      !preview && !locked && h('button.btn.primary.big', { onclick: submit, disabled: submitting }, submitting ? 'Submitting… please wait' : work && isDone(work) ? 'Submit again' : 'Submit lesson'),
    );
  };

  // Where this step's code goes, as a line number in the student's own code.
  const PLACE_TEXT = {
    after: (n) => `New line after line ${n}`,
    before: (n) => `New line before line ${n}`,
    replace: (n) => `Change line ${n}`,
    top: () => 'At the very top, line 1',
    end: (n) => `At the very bottom, after line ${n}`,
  };
  let placeMarks = [];
  const clearPlace = () => { placeMarks.forEach((m) => m()); placeMarks = []; };
  const stepAt = (s) => s.at || (s.edits && s.edits[0] && s.edits[0].at);
  const placeOf = (s) => (s && !s.reveal && stepAt(s) && !(s.check && passes(s, allCode())) ? placeFor(mainCode(), stepAt(s)) : null);
  const placeBox = h('div.step-place');
  function showPlace(place) {
    clearPlace();
    openFile(MAIN);
    const line = place.line - 1;
    unfoldAt(line);
    mainDoc.addLineClass(line, 'background', 'place-line');
    // Show what to type right where it goes, so nobody has to look back and forth to find it.
    const now = flow[stepIndex] && flow[stepIndex].step;
    const shown = now && !now.reveal && !now.skeleton && typeof now.code === 'string' ? now.code : undefined;
    const marker = h('div.place-marker', h('div', place.how === 'replace' ? '▲ change this line to:' : shown ? '▼ type this here:' : '▼ your new line goes here'),
      shown && h('pre.place-ghost', shown.replace(/^\n+/, '').replace(/\n+$/, '')));
    const above = place.how === 'before' || place.how === 'top';
    const widget = cm.addLineWidget(line, marker, { above });
    placeMarks.push(() => mainDoc.removeLineClass(line, 'background', 'place-line'), () => widget.clear());
    const ch = above ? 0 : mainDoc.getLine(line).length;
    cm.setCursor({ line, ch });
    cm.scrollIntoView({ line, ch }, 80);
    cm.focus();
  }
  function drawPlace() {
    clear(placeBox);
    const item = flow[stepIndex];
    const place = item && item.step && !pending(item) ? placeOf(item.step) : null;
    if (!place) return;
    placeBox.append(h('span.place-text', '📍 ', PLACE_TEXT[place.how](place.line)), canEdit(MAIN) && h('button.btn.small', { onclick: () => showPlace(place) }, 'Show me'));
  }

  // Type-along, for the first lessons: a new line is opened where the code goes, with the code shown
  // faintly on it. The faint part shrinks as the student types over it, and turns red on a slip.
  const TYPE_ALONG = new Set(['t1', 't2', 't3']);
  const typedSteps = new Set();
  let typing = null;
  const squash = (t) => t.replace(/\s+/g, '');
  function stopTyping() {
    if (!typing) return;
    if (typing.mark) typing.mark.clear();
    cm.setOption('autoCloseBrackets', typing.closers);
    typing = null;
  }
  function updateTyping() {
    if (!typing) return;
    if (typing.mark) { typing.mark.clear(); typing.mark = null; }
    const first = mainDoc.getLineNumber(typing.handle);
    if (first === null) { stopTyping(); return; }
    const endLine = typing.end ? mainDoc.getLineNumber(typing.end) : mainDoc.lineCount();
    const ghost = (line, text, bad) => { typing.mark = mainDoc.setBookmark({ line, ch: mainDoc.getLine(line).length }, { widget: h(`span.type-ghost${bad ? '.bad' : ''}`, text), insertLeft: false }); };
    for (let k = 0; k < typing.targets.length; k++) {
      const target = typing.targets[k];
      const line = first + k;
      // The student hasn't made this line yet: tell them to press Enter on the one before.
      if (endLine === null || line >= endLine) { ghost(line - 1, `  ⏎ Enter, then: ${target.trim()}`); return; }
      const typed = squash(mainDoc.getLine(line));
      const want = squash(target);
      if (typed === want) continue;
      // A finished line with the same command but the student's own color or numbers is right too.
      // Marking it red told students their working code was wrong.
      if (want.includes('(') && /\)\s*;?$/.test(typed) && typed.split('(')[0] === want.split('(')[0]) continue;
      if (!want.startsWith(typed)) {
        if (typing.step.check && passes(typing.step, allCode())) { stopTyping(); return; }
        ghost(line, `   ✗ should be: ${target.trim()}`, true); return;
      }
      let pos = 0;
      for (let seen = 0; pos < target.length && seen < typed.length; pos++) if (!/\s/.test(target[pos])) seen++;
      ghost(line, typed ? target.slice(pos) : target.trim());
      return;
    }
    stopTyping(); // every line matches
  }
  function startTyping(step, place) {
    openFile(MAIN);
    const targets = step.code.split('\n').filter((l) => l.trim());
    if (!targets.length) return;
    const indent = targets[0].match(/^\s*/)[0];
    const count = mainDoc.lineCount();
    let at = place.how === 'after' ? place.line : place.how === 'end' ? count : place.line - 1;
    if (at >= count) { mainDoc.replaceRange(`\n${indent}`, { line: count - 1, ch: mainDoc.getLine(count - 1).length }); at = mainDoc.lineCount() - 1; } else mainDoc.replaceRange(`${indent}\n`, { line: at, ch: 0 });
    // The editor normally adds a closing bracket for you. Here every character shown gets typed, so it is off for now.
    typing = { step, handle: mainDoc.getLineHandle(at), end: at + 1 < mainDoc.lineCount() ? mainDoc.getLineHandle(at + 1) : null, targets, closers: cm.getOption('autoCloseBrackets') };
    cm.setOption('autoCloseBrackets', false);
    cm.setCursor({ line: at, ch: mainDoc.getLine(at).length });
    cm.scrollIntoView({ line: at, ch: 0 }, 80);
    cm.focus();
    updateTyping();
  }
  /** Start type-along for this step, once, if it is the kind of step it suits. */
  function maybeTypeAlong(n, step) {
    if (!TYPE_ALONG.has(id) || !isStudent || locked || useTiles || typedSteps.has(n) || !canEdit(MAIN) || pending(flow[stepIndex])) return;
    if (typeof step.code !== 'string' || step.reveal || step.skeleton) return;
    const place = placeOf(step);
    if (!place || place.how === 'replace') return;
    typedSteps.add(n);
    startTyping(step, place);
  }

  /** Put a step's code into the main file where it belongs, and run it. */
  function addStepCode(s) {
    try {
      let src = mainCode();
      for (const e of (s.edits || [{ code: s.code, at: s.at }])) src = applyEdit(src, e.code, e.at);
      openFile(MAIN);
      cm.setValue(src);
    } catch (err) {
      toast("Couldn't find where this goes in your code. Ask for help, or use Reset code in the More menu.", 'error');
      return false;
    }
    run();
    return true;
  }
  /**
   * Build a step's line by tapping its tiles into order. A wrong tile shakes and stays; when the
   * last line is built, the code goes into the file. The real code stays on screen the whole time.
   */
  function tileBuilder(s) {
    const lines = tilesFor(s.code);
    if (!lines.length) return '';
    const box = h('div.tiles', { 'aria-label': 'Build the code from tiles' });
    let at = 0;
    let built = [];
    const draw = () => {
      clear(box);
      if (at >= lines.length) { box.append(h('p.ok', '✓ Built! It is in your code now.')); return; }
      const want = lines[at].tiles;
      const left = mixTiles(want, at + stepIndex).filter((t) => !built.includes(t.at));
      box.append(
        h('p.tiles-label', lines.length > 1 ? `Build line ${at + 1} of ${lines.length}. Tap the pieces in order.` : 'Tap the pieces in order to build the line.'),
        h('div.tiles-line', { translate: 'no' }, built.map((i) => h('span.tile.done', want[i])), h('span.tile.slot', { 'aria-hidden': 'true' }, '?')),
        h('div.tiles-tray', { translate: 'no' }, left.map((t) => h('button.tile', { type: 'button', onclick: (e) => {
          // Any tile with the right text counts, since a line can hold the same piece twice.
          if (t.text !== want[built.length]) { incorrect(e.currentTarget); return; }
          built.push(want.findIndex((x, i) => x === t.text && !built.includes(i)));
          if (built.length === want.length) { at += 1; built = []; if (at >= lines.length && !addStepCode(s)) at = 0; }
          draw();
        } }, t.text))));
    };
    draw();
    return box;
  }

  const todayIdeas = (todayFor(key) || { ideas: [] }).ideas;
  const drawStep = () => {
    clearPlace();
    stopTyping();
    if (stepNumberAt(stepIndex) > furthest) { furthest = stepNumberAt(stepIndex); markDirty(); }
    drawDots();
    clear(stepBox);
    // In the type-along lessons the code on a card is for typing: it cannot be selected and copied.
    stepBox.classList.toggle('no-copy', TYPE_ALONG.has(id) && isStudent);
    stopSpeaking();
    if (stepIndex >= flow.length) { stepBox.append(hasStretch && stepIndex === flow.length ? stretchPane() : finishPane()); return; }
    if (flow[stepIndex].quiz) { stepBox.append(quizPane(flow[stepIndex].quiz)); return; }
    const item = flow[stepIndex];
    const s = item.step;
    const wait = pending(item);
    const { brief, more } = briefOf(s);
    if (getSettings().autoRead) speak(wait ? brief.split(/\n\s*\n/).slice(0, -1).join(' ') || brief : brief);
    const passing = s.check && passes(s, allCode());
    const display = shownCode(s);
    // Where a step has one place, the card shows the new line among the student's own lines.
    const rows = !passing && !wait && canEdit(MAIN) ? placedView(mainCode(), s) : null;
    const changing = rows && rows.some((r) => r.kind === 'gone');
    const many = rows && rows.filter((r) => r.kind === 'new').length > 1;
    const codeBlock = display !== undefined && h('div.snippet-wrap',
      h('p.snippet-label', rows ? (changing ? (rows.filter((r) => r.kind === 'gone').length > 1 ? 'Put the bright line in place of the crossed-out ones' : 'Change the crossed-out line') : useTiles ? (many ? 'The bright lines go here' : 'The bright line goes here') : many ? 'Type the bright lines here' : 'Type the bright line here') : s.edits && s.edits.every((e) => e.at && e.at.replace) ? 'Change your lines to these' : s.code || s.edits ? 'Add this code' : 'Look at this'),
      rows ? snippet(rows.map((r) => r.text).join('\n'), false, rows) : snippet(display.replace(/^\n+/, '').replace(/\n+$/, '')));
    let revealArea = codeBlock;
    // Supported mode shows the code on a step that normally hides it.
    if (codeBlock && s.reveal && !support) {
      revealArea = h('div', h('button.btn', { onclick: (e) => e.target.replaceWith(codeBlock) }, 'Stuck? Show me an example'));
    }
    const lastSkeleton = s.skeleton && s.skeleton[s.skeleton.length - 1].code.trim().split('\n')[0];
    const skeletonArea = s.skeleton && h('div.stack.tight',
      snippet(s.skeleton.map((e) => e.code).join('\n\n')),
      canEdit(MAIN) && h('button.btn.primary', {
        disabled: mainCode().includes(lastSkeleton),
        onclick: (e) => {
          try {
            openFile(MAIN);
            cm.setValue(applySkeleton(mainCode(), s));
          } catch (err) {
            toast("Couldn't find where this goes in your code. Copy it in by hand.", 'error');
            return;
          }
          e.target.disabled = true;
          run();
        },
      }, 'Add the starter code'));
    const kind = kindOf(s);
    const nextLabel = () => (kind === 'read' ? 'Got it, next' : !s.check || passes(s, allCode()) ? 'Next' : 'Skip for now');
    // A read-first question gets the card to itself: the idea, then the question, and nothing about
    // what to type. The teacher found a question and a coding instruction on one card confusing.
    // The coding step (the brief's last paragraph, the place and the code) comes once it is answered.
    const idea = brief.split(/\n\s*\n/).slice(0, -1).join('\n\n') || brief;
    // Supported mode keeps to the one thing to do; the idea is still under "Why?".
    const shown = wait ? idea : support ? brief.split(/\n\s*\n/).pop() : brief;
    stepBox.append(...[
      wait ? h('p.step-kind.ask', h('b', '🔎 Question first'), h('small', `Step ${flow[stepIndex].n + 1} of ${lesson.steps.length}`))
        : h(`p.step-kind.${kind}`, h('b', kind === 'do' ? '✏️ Your turn' : '👀 Just read'), h('small', `Step ${flow[stepIndex].n + 1} of ${lesson.steps.length}`)),
      h('h2', s.title),
      h('div.step-do', { class: wait ? 'idea-only' : '' }, h('div.read-row', pronounce(md(shown), todayIdeas, openToday), readButton(() => shown))),
      // A list of color names to try, each beside the color it makes.
      s.palette && !wait && h('ul.palette', { 'aria-label': 'Color names you can use' }, s.palette.map((name) => h('li', h('i', { style: `background:${name}`, 'aria-hidden': 'true' }), h('code', `'${name}'`)))),
      // Sliders for red, green and blue, on the steps where a color first becomes three numbers.
      s.mixer && !wait && colorMixer(s.mixer, { command: s.mixerFor || 'fill' }),
      wait && readFirst(item),
      item.ask && !wait && !preview && h('p.read-first-done', '✓ ', md(item.ask.why)),
      // Tiles come before the code in place, so they are seen without scrolling.
      !wait && !passing && useTiles && canEdit(MAIN) && typeof s.code === 'string' && s.at && (!s.reveal || support) && !s.skeleton && tileBuilder(s),
      placeBox,
      !wait && (skeletonArea || ''),
      !wait && (revealArea || ''),
      !wait && !passing && support && canEdit(MAIN) && (s.code !== undefined || s.edits) && !s.skeleton && (s.at || s.edits)
        && h('button.btn.add-for-me', { type: 'button', onclick: () => addStepCode(s) }, '✨ Add it for me'),
      s.provides && !locked && h('button.btn.primary', { disabled: extraDocs.has(s.provides.name), onclick: () => addProvided(s.provides) }, extraDocs.has(s.provides.name) ? `${s.provides.name} added ✓` : 'Add the finished file'),
      s.provides && h('details.hint', h('summary', 'Peek inside'), snippet(s.provides.code)),
      s.action === 'sprites' && h('button.btn.primary', { onclick: openPicker }, 'Open Sprites'),
      s.action === 'cards' && h('button.btn.primary', { onclick: openCards }, '🃏 Open Code cards'),
      s.action === 'sounds' && h('button.btn.primary', { onclick: openSounds }, 'Open Sounds'),
      s.action === 'music' && h('button.btn.primary', { onclick: openMusic }, 'Open Music Maker'),
      s.action === 'facemap' && h('button.btn.primary', { onclick: () => { downloadFaceTemplate(); toast('Saved mask-template.png to your downloads.'); } }, '⬇ Download the mask template'),
      s.action === 'share' && h('button.btn.primary', { onclick: toggleShare }, 'Share to Arcade'),
      s.action === 'teachable' && h('a.btn.primary', { href: 'https://teachablemachine.withgoogle.com/train/image', target: '_blank', rel: 'noopener noreferrer' }, 'Open Teachable Machine ↗'),
      s.hint && !passing && !wait && h('details.hint', h('summary', 'Hint'), md(s.hint)),
      more && !wait && h('details.hint', h('summary', 'Why?'), md(more), readButton(() => more, 'Read the explanation aloud')),
      s.check && !wait && h('p.step-check', { class: passing ? 'ok' : 'wait' }, passing ? (claimed.has(flow[stepIndex].n) && !stepPasses(s, allCode()) ? '✓ Marked done by you' : '✓ Done') : 'Not done yet'),
      // For when the check is wrong: the student says so, and the teacher sees that they did.
      s.check && !wait && isStudent && !locked && h('button.btn.small.claim-step', { type: 'button', hidden: !!passing, title: 'Use this if you finished the step and it still says Not done yet. Your teacher will see that you marked it.', onclick: (e) => {
        const n = flow[stepIndex].n;
        claimed.add(n);
        cheered.add(n);
        gainXP(e.currentTarget, XP.step);
        markDirty();
        saveSoon();
        drawStep();
      } }, 'I did this step'),
      isStudent && confusingButton(id, `step:${flow[stepIndex].n}`, myFlags),
      h('div.row.step-nav',
        stepIndex > 0 && h('button.btn', { onclick: () => { stepIndex--; drawStep(); } }, 'Back'),
        !wait && h('button.btn.step-next', { class: nextLabel() === 'Skip for now' ? '' : 'primary', onclick: () => { stepIndex++; drawStep(); run(); } }, nextLabel()),
      ),
    ].filter(Boolean));
    // After the page has drawn, so the editor is on screen to take the cursor.
    const n = flow[stepIndex].n;
    setTimeout(() => { if (flow[stepIndex] && flow[stepIndex].step === s) maybeTypeAlong(n, s); }, 0);
    drawPlace();
  };

  // Actions ---------------------------------------------------------------------------------------
  const openPicker = () => openSpritePicker({
    project: assets,
    suggestedName: lesson.steps.some((s) => s.action === 'sprites') ? (lesson.spriteName || 'hero') : '',
    onChange: (next) => { assets = next; drawFileBar(); markDirty(); run(); },
  });

  const openSounds = () => openSoundPicker({
    onInsert: readOnly ? null : (line) => { cm.replaceSelection(`${line}\n`); cm.focus(); markDirty(); },
  });
  // The teacher opens and closes the Music Maker for the class. A step that teaches it always can.
  const musicAllowed = () => !isStudent || !!app.session?.class?.music_open;
  const openMusic = () => openMusicMaker({
    onAdd: locked ? null : (fileName, code, variable) => {
      if (extraDocs.has(fileName)) extraDocs.get(fileName).setValue(code);
      else extraDocs.set(fileName, window.CodeMirror.Doc(code, 'javascript'));
      drawFileBar();
      markDirty();
      run();
      toast(`Added ${fileName}. Play it with playMusic(${variable});`);
    },
  });

  // Group projects: one shared project, and one person editing each file at a time.
  function memberName(sid) { return team?.members.find((m) => m.id === sid)?.display_name || 'A teammate'; }
  function drawTeamBar() {
    if (!team) return;
    const who = holders[activeFile];
    const busy = Object.entries(holders).map(([file, sid]) => `${sid === me.student.id ? 'You' : memberName(sid)}: ${file}`);
    clear(teamBar).append(...[
      h('span', h('strong', 'Group: '), team.members.map((m) => m.display_name).join(', ')),
      h('span.team-turn', iHold(activeFile) ? `You're editing ${activeFile}.` : who ? `${memberName(who)} is editing ${activeFile}. Pick another file, or make a new one.` : `Nobody is editing ${activeFile}.`),
      !locked && iHold(activeFile) && h('button.btn.small', { type: 'button', onclick: () => passTurn(activeFile) }, `Let go of ${activeFile}`),
      !locked && !who && h('button.btn.small.primary', { type: 'button', onclick: () => takeTurn(activeFile) }, `Edit ${activeFile}`),
      busy.length > 0 && h('span.muted.small', busy.join(' · ')),
    ].filter(Boolean));
  }
  function applyRole() {
    driving = !!team && Object.values(holders).includes(me.student.id);
    readOnly = !canEdit(activeFile);
    cm.setOption('readOnly', readOnly);
    drawTeamBar();
    drawFileBar();
    drawStep();
    drawHead();
  }
  /** Bring in teammates' changes, leaving the files you are editing alone. */
  function applyRemote(doc) {
    applyingRemote = true;
    if (!iHold(MAIN) && doc.code !== mainDoc.getValue()) mainDoc.setValue(doc.code || '');
    const incoming = doc.files || {};
    for (const name of [...extraDocs.keys()]) {
      if (incoming[name] === undefined && !iHold(name)) { if (activeFile === name) openFile(MAIN); extraDocs.delete(name); }
    }
    for (const [name, text] of Object.entries(incoming)) {
      if (iHold(name)) continue;
      if (!extraDocs.has(name)) extraDocs.set(name, window.CodeMirror.Doc(text, 'javascript'));
      else if (extraDocs.get(name).getValue() !== text) extraDocs.get(name).setValue(text);
    }
    assets = { ...(doc.assets || {}), ...assets };
    drawFileBar();
    applyingRemote = false;
  }
  async function pollTeam() {
    let fresh;
    try { fresh = await app.store.teamFor(id, null, { stamp: team.doc_at, beat: driving }); } catch (_) { return; }
    if (!fresh) return;
    const { doc, same, ...view } = fresh;
    team = { ...team, ...view };
    holders = view.holders || {};
    if (doc) applyRemote(doc);
    applyRole();
  }
  async function takeTurn(file) {
    const base = team.started ? null : { code: mainCode(), assets, files: extraFiles() };
    const fresh = await attempt(() => app.store.takeKeyboard(id, base, file));
    if (!fresh) { pollTeam(); return; }
    const { doc, ...view } = fresh;
    team = { ...team, ...view };
    holders = view.holders || {};
    if (doc) applyRemote(doc);
    applyRole();
    cm.focus();
  }
  async function passTurn(file) {
    saveSoon.cancel();
    if (dirty) await persist();
    if (await attempt(async () => { await app.store.passKeyboard(id, file); return true; })) {
      const { [file]: _gone, ...rest } = holders;
      holders = rest;
      applyRole();
    }
  }

  const toggleShare = async () => {
    if (preview) { toast('Students share from here.'); return; }
    await persist();
    const next = !work?.shared;
    const ok = await attempt(async () => { await app.store.setShared(id, next); return true; });
    if (ok) {
      work = { ...work, shared: next };
      toast(next ? 'Your game is in the Arcade!' : 'Removed from the Arcade.');
      drawHead();
    }
  };

  // One submit at a time. On a busy server a submit can take a while, and a second press used to
  // send it again, which played the celebration once for every press.
  let asking = false;
  let submitNote = '';
  async function submit() {
    if (submitting || asking) return;
    const c = summary(allCode());
    if (c.passed < c.total) {
      asking = true;
      const sure = await confirmBox('Some checks are not passing', `${c.passed} of ${c.total} checks pass. Your teacher will see that. Sometimes the checker misses a different but correct way of doing things, so you can still submit if you think it works.`, 'Submit anyway');
      asking = false;
      if (!sure) return;
    }
    if (team && !contribution.value.trim()) { toast('Write what each person in your group did first.', 'error'); return; }
    if (submitting) return;
    submitting = true;
    submitNote = '';
    keepNow();
    saveSoon.cancel();
    cm.setOption('readOnly', true);
    reflect.readOnly = true;
    contribution.readOnly = true;
    if (stepIndex >= flow.length) drawStep();
    const before = statsFor({ ...me.row, path, works: me.row.works });
    let saved = null;
    // On a busy day a submit can wait its turn for a while. Say so, or a student reloads and thinks it failed.
    const slow = setTimeout(() => {
      if (!submitting) return;
      submitNote = 'Still sending. The app is busy right now. Your work is safe. Please wait, and do not reload the page.';
      if (stepIndex >= flow.length) drawStep();
    }, 8000);
    try {
      saved = await app.store.submitWork(id, { ...codePatch(mainCode()), ...teamPatch(), stretch_done: stretchDone, reflection: reflect.value, checks_passed: c.passed, checks_total: c.total, auto_ok: c.passed === c.total, step_at: lesson.steps.length, claimed: [...claimed], rev: revOf(key), ...quizPatch() });
    } catch (e) {
      console.error(e);
      submitNote = `Not submitted yet: ${e.message || 'something went wrong.'} Your code is still here. Press Submit again.`;
      toast('Not submitted yet. Press Submit again.', 'error');
    }
    clearTimeout(slow);
    submitting = false;
    if (saved) submitNote = '';
    if (!saved) {
      readOnly = !canEdit(activeFile);
      cm.setOption('readOnly', readOnly);
      reflect.readOnly = false;
      contribution.readOnly = false;
      markDirty(); // Keep saving it until they press Submit again.
      if (stepIndex >= flow.length) drawStep();
      return;
    }
    work = saved;
    dirty = false;
    keepSoon.cancel();
    if (draftAt) dropDraft(storage, draftAt);
    status.textContent = 'Submitted: read only';
    status.classList.remove('bad');
    // Lock it now: the code is read only until they unsubmit.
    locked = true;
    app.openLesson = { id, locked };
    cm.setOption('readOnly', true);
    reflect.readOnly = true;
    contribution.readOnly = true;
    drawHead();
    drawFileBar();
    // The answer already says what was saved, so nothing more is asked of the server here. At the
    // end of class everyone submits together, and three more requests each was what made it slow.
    const swap = (list) => [...(list || []).filter((w) => w.lesson_id !== id), saved];
    const row = { ...me.row, works: swap(me.row.works) };
    const works = swap(me.works);
    me = { ...me, works, row, done: new Set(works.filter(isDone).map((w) => w.lesson_id)), stats: statsFor({ ...row, path }) };
    if (stepIndex >= flow.length) drawStep();
    try { celebrate(before, me.stats); } catch (e) { console.error(e); toast('Submitted! Your teacher can see it now.'); }
  }

  function celebrate(before, after) {
    const newBadges = after.badges.filter((b) => !before.badges.includes(b));
    const rankedUp = after.rankIndex > before.rankIndex;
    const firstSubmit = after.done.size > before.done.size; // Resubmitting doesn't earn more play time.
    const nextId = currentLesson(path, me.done);
    const gain = after.xp - before.xp;
    const gained = h('h2', `+${gain} XP`);
    // A detour that this lesson opens is offered here, between lessons, as the teacher asked.
    const detour = SIDE_TRAILS.map((t) => (t.after === id && !me.done.has(t.id) ? getLesson(t.id) : null)).find(Boolean);
    markCelebrated(me.student.id, after);
    // The whole screen celebrates first: the lesson, then a new rank, then each new badge.
    // The XP flies into the purse as the first one leaves.
    let big = null;
    splash({ kind: 'lesson', icon: '🏁', eyebrow: 'Lesson complete!', title: lesson.title, detail: gain > 0 ? `+${gain} XP` : 'Submitted again', sound: 'submit', seconds: 5, onShow: (el) => { big = el.querySelector('.fx-splash-detail'); if (gain > 0) countUp(big, 0, gain, (n) => `+${n} XP`, 1100); } })
      .then(() => flyXP(document.querySelector('.celebrate h2') || document.body, after.xp));
    if (rankedUp) popRank(after.rank.name);
    newBadges.slice(0, 3).forEach((b) => popBadge(b));
    modal((close) => h('div.stack.celebrate',
      h('p.eyebrow', 'Lesson submitted'),
      gained,
      markDone(true),
      rankedUp && h('p.rankup', `You are now a ${after.rank.name}!`),
      newBadges.length > 0 && h('div.stack', h('h3', 'New badge!'), h('div.badges', newBadges.map((b) => badgeChip(b)))),
      detour && h('div.detour-offer',
        h('span.detour-icon', { 'aria-hidden': 'true' }, (sideTrail(detour.id) || {}).icon || '🧭'),
        h('p.eyebrow', '🧭 Detour unlocked'),
        h('h3', { translate: 'no' }, detour.title),
        h('p', detour.hook),
        h('p.detour-prizes', h('span', '⭐ Extra XP'), h('span', '🏅 A new badge'), h('span', `⏱ About ${detour.mins} minutes`)),
        h('a.btn.detour-go', { href: `#/lesson/${detour.id}`, onclick: close }, h('span', 'Take the detour'), h('span.detour-arrow', { 'aria-hidden': 'true' }, '➜')),
        h('p.small.muted', 'Optional. Your trail waits for you.')),
      ratingBox(id),
      app.session?.class?.world_mode === 'earned' && firstSubmit && h('p.quest-earned', `🗺️ +${app.session.class.world_mins || 5} minutes in Trail Quest`),
      h('div.row.end',
        app.session?.class?.world_mode && h('a.btn', { href: '#/quest', onclick: close }, 'Play Trail Quest'),
        h('a.btn', { href: '#/map', onclick: close }, 'See the map'),
        nextId
          ? h('a.btn.primary', { href: `#/${needsPathChoice(me.done, path) ? 'road' : `lesson/${nextId}`}`, onclick: close }, id === 'c6' ? 'Go Beyond the Summit' : 'Next lesson')
          : (!path ? h('a.btn.primary', { href: '#/road', onclick: close }, 'Choose your road') : h('a.btn.primary', { href: '#/arcade', onclick: close }, 'Open the Arcade')),
      ),
    ));
  }

  // "Today": what this lesson builds and the few ideas it turns on. Shown once when a student first
  // opens the lesson, and again whenever they press Key ideas. Kept short on purpose.
  const openToday = (focus) => {
    const today = todayFor(key);
    let demo = null;
    // Only a finished version that runs with nothing but its own code: no sprites, camera or model to load.
    const finished = demoFor(key, path);
    const showable = !!finished;
    modal((close) => {
      const frame = h('div.today-frame');
      if (showable) {
        demo = createPlayer(() => {});
        frame.append(demo.el);
        demo.run(finished.code, {}, finished.files);
      }
      return h('div.stack.today',
        h('p.eyebrow', `Today · ${lesson.mins} minutes`),
        h('h2', lesson.title),
        h('div.today-top',
          showable && h('figure.today-demo', frame, h('figcaption.muted.small', 'A finished one. Yours will look different.')),
          h('div.stack',
            h('h3', 'You will build'),
            h('p.today-build', today ? today.build : lesson.hook),
            today && h('p.muted', lesson.hook),
            h('h3', 'Key ideas'),
            today
              ? h('dl.ideas', today.ideas.map((x) => h('div', { class: x.term === focus ? 'focus' : '' }, h('dt', x.term), h('dd', x.means))))
              : h('p.concepts', lesson.concepts.map((c) => h('span.tag', c))))),
        isStudent && standardsPanel(id, false),
        h('div.row.end', h('button.btn.primary.big', { onclick: close }, 'Start')));
    }, { wide: true, onClose: () => { if (demo) demo.destroy(); } });
  };

  // Tools a student needs now and then, kept in one menu so the page is not a wall of buttons.
  // A step that needs one of them shows its own button at the moment it is needed.
  // The code met so far: this student's road up to this lesson, plus anything else they finished.
  const openCheats = () => openCheatSheet(lessonsSoFar(path, me ? me.done : new Set(), id), id);

  // Code cards add ready-made features to the student's own game. In a lesson they can go straight
  // into the main file; a teacher's preview, or work that can't be edited, can still read and copy.
  const openCards = () => openCodeCards({
    get: () => mainCode(),
    show: (text) => snippet(text),
    set: canEdit(MAIN) ? (text) => { openFile(MAIN); cm.setValue(text); run(); } : () => { throw new Error('read only'); },
  });

  const moreMenu = () => {
    const menu = h('details.more-menu');
    const item = (label, action) => h('button.btn', { type: 'button', onclick: () => { menu.open = false; action(); } }, label);
    menu.append(
      h('summary.btn', 'More ▾'),
      h('div.more-list',
        item('🃏 Code cards', openCards),
        item('🎨 Color mixer', () => openColorMixer(canEdit(MAIN) ? (text) => { openFile(MAIN); cm.replaceSelection(text); cm.focus(); } : null)),
        isStudent && canEdit(MAIN) && item('Reset code', cleanCopy),
        isStudent && !approved && item(work?.shared ? 'In the Arcade ✓' : 'Share to Arcade', toggleShare),
        item('🐞 Report a problem', openBugReport)));
    return menu;
  };

  // The lesson's due date, until it is handed in. Students asked what was due only after it was late.
  const dueNote = () => {
    const info = !preview && me && dueFor(me.due, id, [...me.works.filter((w) => w.lesson_id !== id), { lesson_id: id, status: work ? work.status : '' }]);
    return info ? h('p.lesson-due', { class: `due-${info.kind}` }, h('span.due-tag', `⏰ ${info.label}`), info.kind === 'late' && h('span.lesson-due-note', 'This is overdue. Finish it and hand it in.')) : null;
  };
  // Team up: not for a group the teacher made (they share one project already) or Student view.
  const crew = isStudent && (!team || team.made_by === 'students') && !app.session.preview && !approved && me.cls.teams !== 'off' ? crewControl(id, me, isProject([id]), team) : null;
  const head = h('header.lesson-head');
  const drawHead = () => {
    const stage = stageOf(id);
    clear(head).append(
      h('div.lesson-title',
        h('p.eyebrow', stage.name, lesson.path ? ` · ${PATHS[lesson.path].road}` : '', isBeyond(id) ? ' · Extra challenge' : '', ` · ${lesson.mins} minutes`),
        h('h1', lesson.title),
        dueNote(),
        // Standards sit behind Key ideas for students. A teacher previewing keeps them in view.
        preview && standardChips(id, stdPanel),
      ),
      h('div.row.lesson-actions',
        status,
        // Handed in and still waiting: say so here, with the way to take it back, since the last card is a long way off.
        markDone(false),
        isStudent && locked && h('button.btn.unsubmit-btn', { type: 'button', title: 'Take this lesson back so you can change your code. It leaves your teacher\'s list until you submit again.', onclick: unsubmit }, '↩ Unsubmit'),
        crew && crew.el,
        preview && h('select.path-pick', { 'aria-label': 'Road to preview', onchange: (e) => go(`/lesson/${id}/${e.target.value}`) }, Object.values(PATHS).map((p) => h('option', { value: p.id, selected: p.id === path }, p.road))),
        preview && h('button.btn', { class: previewSupport ? 'primary' : '', title: 'See this lesson as a student in supported mode does', onclick: () => { previewSupport = !previewSupport; render(); } }, previewSupport ? '🧩 Supported view: on' : '🧩 Supported view'),
        preview && h('a.btn', { href: `#/materials/${id}/${path}`, title: 'Slides, a worksheet and a checklist for this lesson' }, '🖨 Materials'),
        preview && h('button.btn', { onclick: () => { openFile(MAIN); cm.setValue(buildSolution(id, path)); for (const [n, t] of Object.entries(filesThrough(id, path))) if (!extraDocs.has(n)) extraDocs.set(n, window.CodeMirror.Doc(t, 'javascript')); drawFileBar(); run(); toast('Showing the answer key.'); } }, 'Show answer key'),
        h('button.btn.key-ideas', { onclick: () => openToday(), title: 'What this lesson builds, and its key ideas' }, '💡 Key ideas'),
        h('button.btn.cheat-open', { onclick: openCheats, title: 'Every piece of code you have met so far, and what it does' }, '📒 Cheat sheet'),
        moreMenu(),
      ),
    );
  };

  drawHead();
  // At the start of a lesson, and on a project whenever it opens, ask once who they will team up with.
  if (crew && (isProject([id]) || !work)) setTimeout(() => { if (document.body.contains(head)) crew.offer(); }, 900);
  drawStep();

  // A nudge for a student who has stopped. Nothing is sent anywhere: it only draws the eye to the
  // next thing to do, first gently, then by pointing at the exact line in the code.
  let lastActive = Date.now();
  let nudged = 0;
  const NUDGE = 'nudge';
  const calm = () => { page.querySelectorAll(`.${NUDGE}`).forEach((el) => el.classList.remove(NUDGE)); nudged = 0; };
  const active = () => { lastActive = Date.now(); if (nudged) calm(); };
  const nudgeTimer = isStudent && !approved ? setInterval(() => {
    if (document.hidden || document.querySelector('.backdrop, .fx-splash')) { lastActive = Date.now(); return; }
    const idle = (Date.now() - lastActive) / 1000;
    const item = flow[stepIndex];
    const todo = item && item.step && !pending(item) && kindOf(item.step) === 'do' && !(item.step.check && passes(item.step, allCode()));
    if (idle > 25 && nudged < 1) {
      nudged = 1;
      // What to look at depends on the step: where the code goes, an answer to pick, or the way on.
      const targets = !item ? ['.btn.primary.big', '.step-nav .btn.primary'] : item.quiz ? (answered.has(item.quiz) ? ['.step-nav .btn.primary'] : ['.step-kind', '.quiz-options']) : pending(item) ? ['.step-kind', '.quiz-options'] : todo ? ['.step-kind', '.step-place', '.snippet'] : ['.step-nav .step-next'];
      targets.forEach((sel) => { const el = stepBox.querySelector(sel); if (el) el.classList.add(NUDGE); });
    }
    if (idle > 50 && nudged < 2 && todo) {
      nudged = 2;
      const place = placeOf(item.step);
      if (place && canEdit(MAIN)) { showPlace(place); chime('step'); }
      const editor = page.querySelector('.CodeMirror');
      if (editor) editor.classList.add(NUDGE);
    }
  }, 5000) : null;
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => window.addEventListener(ev, active, true));

  // Steps that were already done when the lesson opened stay quiet. Finishing one chimes once.
  const cheered = new Set(lesson.steps.map((s, i) => (s.check && passes(s, allCode()) ? i : -1)));
  const onChange = debounce(() => {
    drawDots();
    drawPlace();
    const fresh = lesson.steps.map((s, i) => i).filter((i) => lesson.steps[i].check && !cheered.has(i) && passes(lesson.steps[i], allCode()));
    fresh.forEach((i) => cheered.add(i));
    if (fresh.length && !applyingRemote) {
      chime('step');
      // Each finished step pays a little XP straight away, so there is a reason to do the next one.
      if (isStudent && !locked) {
        gainXP(stepBox.querySelector('.step-check') || stepBox, fresh.length * XP.step);
        saveSoon();
      }
      const badge = stepBox.querySelector('.step-check');
      if (badge && flow[stepIndex] && fresh.includes(flow[stepIndex].n)) setTimeout(() => { pop(badge); sparkle(badge); }, 0);
    }
    const item = flow[stepIndex];
    const el = stepBox.querySelector('.step-check');
    if (item?.step?.check && el) {
      const ok = passes(item.step, allCode());
      el.className = `step-check ${ok ? 'ok' : 'wait'}`;
      const mark = stepBox.querySelector('.claim-step');
      if (mark) mark.hidden = !!ok;
      el.textContent = ok ? '✓ Done' : 'Not done yet';
      const next = stepBox.querySelector('.step-next');
      if (next) { next.textContent = ok ? 'Next' : 'Skip for now'; next.classList.toggle('primary', ok); }
    }
  }, 350);
  cm.on('change', () => { clearPlace(); markDirty(); onChange(); updateTyping(); });

  const stuck = isStudent && !approved ? helpBox(id, () => Math.min(stepNumberAt(stepIndex), lesson.steps.length - 1), helpOpen, revOf(key)) : null;
  const feedback = work?.grade?.feedback || (work?.status === 'returned');
  // Panels a student can resize: drag a divider, or focus it and use the arrow keys. Double-click
  // puts it back. Sizes are kept in this browser only.
  const SIZES = 'pixeltrail.panes';
  let sizes = {};
  try { sizes = JSON.parse(localStorage.getItem(SIZES) || '{}') || {}; } catch (_) { /* private mode */ }
  const keepSizes = () => { try { localStorage.setItem(SIZES, JSON.stringify(sizes)); } catch (_) { /* this visit only */ } };
  const runBar = h('div.run-bar', h('button.btn.run', { onclick: () => run(true), title: 'Cmd or Ctrl + Enter' }, '▶ Run', h('i.twinkle', { 'aria-hidden': 'true' }, '✦'), h('i.twinkle.two', { 'aria-hidden': 'true' }, '✦')), gridButton);
  const gameFrame = h('div.game-frame', player.el);
  const MIN_CONSOLE = 64;
  const fitGame = () => {
    const box = gamePane.getBoundingClientRect();
    if (!box.width) return;
    const pad = 16;
    // The game comes first: the messages give way to it unless the student has sized them, and the
    // buttons above it shrink when the panel is small.
    const consoleH = Math.max(MIN_CONSOLE, Number(sizes.console) || MIN_CONSOLE);
    const stacked = window.matchMedia('(max-width: 1050px)').matches;
    const fit = () => (stacked ? box.width - pad : Math.min(box.width - pad, box.height - pad - runBar.offsetHeight - consoleH - 30));
    runBar.classList.remove('compact');
    if (fit() < 340) runBar.classList.add('compact');
    const side = Math.max(160, Math.floor(fit()));
    gameFrame.style.width = gameFrame.style.height = `${side}px`;
    runBar.style.maxWidth = `${side}px`;
  };
  function applySizes() {
    const panes = page.querySelector('.panes');
    ['steps', 'game'].forEach((k) => (sizes[k] ? panes.style.setProperty(`--w-${k}`, `${sizes[k]}px`) : panes.style.removeProperty(`--w-${k}`)));
    consoleBox.style.setProperty('--h-console', `${Math.max(MIN_CONSOLE, Number(sizes.console) || MIN_CONSOLE)}px`);
    fitGame();
    cm.refresh();
  }
  const splitter = (key, label, across, measure) => {
    const set = (v) => { sizes[key] = Math.round(v); applySizes(); };
    const el = h(`div.split.${across ? 'across' : 'down'}`, {
      role: 'separator', tabindex: 0, 'aria-label': label, 'aria-orientation': across ? 'horizontal' : 'vertical', title: 'Drag to resize. Double-click to reset.',
      onpointerdown: (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('dragging'); },
      onpointermove: (e) => { if (el.classList.contains('dragging')) set(measure(e)); },
      onpointerup: () => { el.classList.remove('dragging'); keepSizes(); },
      onpointercancel: () => { el.classList.remove('dragging'); },
      ondblclick: () => { delete sizes[key]; applySizes(); keepSizes(); },
      onkeydown: (e) => {
        const step = { ArrowLeft: -24, ArrowUp: 24, ArrowRight: 24, ArrowDown: -24 }[e.key];
        if (!step) return;
        e.preventDefault();
        const r = el.getBoundingClientRect();
        set(measure({ clientX: r.left + r.width / 2 + (across ? 0 : step), clientY: r.top + r.height / 2 - (across ? step : 0) }));
        keepSizes();
      },
    }, h('span'));
    return el;
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const panesBox = () => page.querySelector('.panes').getBoundingClientRect();
  const splitSteps = splitter('steps', 'Resize the steps panel', false, (e) => { const b = panesBox(); return clamp(e.clientX - b.left, 260, b.width - 620); });
  const splitGame = splitter('game', 'Resize the game panel', false, (e) => { const b = panesBox(); return clamp(b.right - e.clientX, 240, b.width - 620); });
  const splitConsole = splitter('console', 'Resize the messages under the game', true, (e) => { const b = gamePane.getBoundingClientRect(); return clamp(b.bottom - e.clientY - 12, MIN_CONSOLE, b.height - 260); });
  const gamePane = h('section.game-pane', { 'aria-label': 'Your game' }, runBar, gameFrame, splitConsole, consoleBox);
  const watchSize = window.ResizeObserver ? new ResizeObserver(() => fitGame()) : null;
  if (watchSize) watchSize.observe(gamePane);

  const page = h('div.workspace',
    head,
    work?.status === 'returned' && h('div.returned', h('strong', 'Your teacher asked for changes. '), work.grade?.feedback || ''),
    work?.status === 'approved' && feedback && h('div.approved', h('strong', 'Approved! '), work.grade?.feedback || '', work.grade ? ` Score: ${work.grade.total} of ${work.grade.max_total}.` : ''),
    h('nav.step-track', { 'aria-label': 'Steps in this lesson' }, dots),
    h('div.panes',
      h('aside.steps',
        stepBox,
        stuck && stuck.el,
        stdPanel,
      ),
      h('section.code-pane', {
        'aria-label': 'Code editor',
        ondragover: (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); },
        ondrop: (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); e.stopPropagation(); addUploads([...e.dataTransfer.files]); } },
      }, teamBar, fileBar, findBar, editorHost),
      splitGame,
      gamePane,
    ),
  );
  page.querySelector('.panes').insertBefore(splitSteps, page.querySelector('.code-pane'));
  applySizes();

  clear(main).append(page);
  // The page fills what is left of the window under the top bar and any banner above it, so the
  // messages under the game are never pushed off the bottom of a short screen.
  const fitPage = () => {
    page.style.height = window.matchMedia('(min-width: 1051px)').matches ? `${Math.max(420, window.innerHeight - Math.round(page.getBoundingClientRect().top + window.scrollY))}px` : '';
    fitGame();
  };
  fitPage();
  window.addEventListener('resize', fitPage);
  document.body.classList.add('in-workspace');
  // The top bar's Tools menu opens these here, so a student stays in the lesson.
  app.lessonTools = { sprites: openPicker, sounds: openSounds, music: musicAllowed() ? openMusic : null, cheats: openCheats, cards: openCards };
  drawFileBar();
  cm.refresh();
  run();
  // Where to look first: the instruction card is outlined for a few seconds, and Run twinkles.
  stepBox.classList.add('hello');
  setTimeout(() => stepBox.classList.remove('hello'), 7000);
  // A student's first look at a lesson starts with what they are about to build and learn.
  if (isStudent && !work) openToday();

  const beforeUnload = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', beforeUnload);
  // The page may be about to go: keep a copy here at once, and send the work while there is time.
  const leaving = () => {
    if (!dirty || locked || submitting) return;
    keepNow();
    saveSoon.cancel();
    persist();
  };
  const onHide = () => { if (document.hidden) leaving(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', keepNow);
  if (restored && !locked) {
    markDirty();
    saveSoon.cancel();
    persist();
    toast('Your latest work was brought back.');
  }
  drawTeamBar();
  const teamTimer = team ? setInterval(() => { if (!document.hidden) pollTeam(); }, 15000) : null;
  app.cleanup = async () => {
    if (stuck) stuck.stop();
    document.removeEventListener('click', closeJump);
    clearInterval(teamTimer);
    clearInterval(nudgeTimer);
    ['pointerdown', 'keydown', 'wheel'].forEach((ev) => window.removeEventListener(ev, active, true));
    window.removeEventListener('beforeunload', beforeUnload);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', keepNow);
    document.body.classList.remove('in-workspace');
    if (watchSize) watchSize.disconnect();
    window.removeEventListener('resize', fitPage);
    delete app.lessonTools;
    closed = true;
    saveSoon.cancel();
    const sent = dirty ? await persist() : true;
    // Typed while that was being sent: send the rest too.
    if (dirty && sent) { saveSoon.cancel(); await persist(); }
    if (team && driving) app.store.passKeyboard(id).catch(() => {});
    cm.stopSettings();
    stopSpeaking();
    player.destroy();
  };
  return null;
}

export { rubricFor };
