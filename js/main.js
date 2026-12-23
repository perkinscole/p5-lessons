// App shell and router.
import { rubricScored } from './views/rubric.js';
import { viewDiagnostic, viewGrowth } from './views/diagnostic.js';
import { getLesson } from './curriculum/engine.js';
import { h, clear, attempt, toast, loading, modal, HIKER_KEY } from './ui.js';
import { createLocalStore } from './data/local.js';
import { createAppsScriptStore } from './data/appsscript.js';
import { avatarURL, defaultAvatar, hikerFrames } from './game/avatar.js';
import { statsFor, noticesFrom } from './game/rules.js';
import { xpPurse, setPurse, chime } from './celebrate.js';
import { viewLogin, viewNoAccess } from './views/auth.js';
import { viewHome, viewChooseRoad, viewCharacter, SessionEnded } from './views/student.js';
import { viewMap } from './views/map.js';
import { viewLesson } from './views/lesson.js';
import { viewSprites } from './views/sprites.js';
import { viewSounds } from './views/sounds.js';
import { viewArcade } from './views/arcade.js';
import { viewAllFeedback } from './views/feedback.js';
import { viewTeacherHome, viewClass, viewReview, viewCurriculum } from './views/teacher.js';
import { viewStandards } from './views/standards.js';
import { viewMaterials } from './views/materials.js';
import { viewProject } from './views/project.js';
import { viewQuest } from './views/quest.js';
import { viewHopper } from './views/hopper.js';
import { viewCheats } from './views/cheats.js';
import { viewCards } from './views/cards.js';
import { viewTeams } from './views/crew.js';
import { applySettings, openSettings, takeTeacherDisplay } from './settings.js';
import { initLanguage } from './translate.js';
import { lessonForStop } from './curriculum/classroom.js';
import { PATH_IDS } from './curriculum/graph.js';
import { openBugReport, noteError } from './views/bugs.js';

// On Apps Script the page has google.script. Anywhere else it runs as a browser-only demo.
// The Apps Script build sets DEMO to false (tools/build-gas.mjs), which lets it leave the demo
// store out of the packed app altogether. Run straight from the files, DEMO does not exist.
// With no demo to fall back on, the packed app says why it cannot start anywhere but Apps Script.
if (typeof DEMO !== 'undefined' && !DEMO && !window.google?.script) throw new Error('This copy of Pixel Trail only runs on Google Apps Script, and google.script is missing from this page.');
const store = (typeof DEMO === 'undefined' || DEMO) && !window.google?.script ? createLocalStore() : createAppsScriptStore();

export const app = { store, session: null, cleanup: null };
export const go = (hash) => { location.hash = hash; };

const STUDENT_ROUTES = [
  [/^\/$/, viewHome], [/^\/road$/, viewChooseRoad], [/^\/map$/, viewMap], [/^\/character$/, viewCharacter], [/^\/standards$/, viewStandards],
  [/^\/lesson\/(\w+)$/, viewLesson], [/^\/sprites$/, viewSprites], [/^\/sounds$/, viewSounds], [/^\/arcade$/, viewArcade], [/^\/quest$/, viewQuest], [/^\/hopper$/, viewHopper], [/^\/cheats$/, viewCheats], [/^\/cards$/, viewCards], [/^\/teams$/, viewTeams],
];
const TEACHER_ROUTES = [
  [/^\/project\/([\w-]+)$/, viewProject],
  [/^\/$/, viewTeacherHome], [/^\/feedback$/, viewAllFeedback], [/^\/growth$/, viewGrowth], [/^\/class\/([\w-]+)(?:\/(\w+))?$/, viewClass], [/^\/review\/([\w-]+)$/, viewReview],
  [/^\/curriculum$/, viewCurriculum], [/^\/materials\/(\w+)(?:\/(\w+))?(?:\/(\w+))?$/, viewMaterials], [/^\/standards$/, viewStandards], [/^\/lesson\/(\w+)(?:\/(\w+))?$/, viewLesson], [/^\/sprites$/, viewSprites], [/^\/sounds$/, viewSounds],
  [/^\/arcade\/([\w-]+)$/, viewArcade], [/^\/map\/([\w-]+)$/, viewMap],
];

function topbar() {
  const s = app.session;
  const hash = location.hash.slice(1) || '/';
  const link = (href, label) => h('a.nav', { href: `#${href}`, 'aria-current': (href === '/' ? hash === '/' : hash.startsWith(href)) ? 'page' : null }, label);
  // A student's top bar is a few named places. Tools and Arcade open short lists, so the Music Maker
  // and the games are easy to find without a row of nine links. Inside a lesson, a tool opens over
  // the lesson (`app.lessonTools`) so the student stays where they are.
  const menu = (label, items) => {
    const list = items.filter(Boolean);
    const el = h('details.nav-menu');
    el.append(
      h('summary.nav', { 'aria-current': list.some((x) => hash.startsWith(x.href)) ? 'page' : null }, `${label} ▾`),
      h('div.nav-list', list.map((x) => h('a.nav-item', {
        href: `#${x.href}`,
        onclick: (e) => {
          el.open = false;
          const here = x.tool && app.lessonTools && app.lessonTools[x.tool];
          if (here) { e.preventDefault(); here(); }
        },
      }, x.label))));
    return el;
  };
  const links = s.role === 'student'
    ? [link('/', 'Home'), link('/map', 'Journey'),
      menu('Tools', [
        { href: '/sprites', label: '🎨 Sprites', tool: 'sprites' },
        { href: '/sounds', label: '🔊 Sounds', tool: 'sounds' },
        s.class?.music_open && { href: '/sounds', label: '🎵 Music Maker', tool: 'music' },
        { href: '/cheats', label: '📒 Cheat sheet', tool: 'cheats' },
        { href: '/cards', label: '🃏 Code cards', tool: 'cards' },
        s.class?.teams !== 'off' && { href: '/teams', label: '🏆 Team board' },
        { href: '/character', label: '🧍 My character' },
        { href: '/standards', label: '📋 Standards' },
      ]),
      menu('Arcade', [
        { href: '/arcade', label: '🕹️ The Arcade' },
        s.class?.world_mode && { href: '/quest', label: '⚔️ Trail Quest' },
        s.class?.world_mode && { href: '/hopper', label: '🏔️ Peak Hopper' },
      ])]
    : [link('/', 'Classes'), link('/curriculum', 'Lessons'), link('/standards', 'Standards'), link('/sprites', 'Sprites'), link('/sounds', 'Sounds'),
      store.setPreview && h('button.btn.small', { onclick: () => studentView(true), title: 'Use the app as a student would' }, '👀 Student view')];
  const who = s.role === 'student'
    ? [h('img.mini-av', { src: avatarURL(s.student.avatar || defaultAvatar(s.student.id), 2), alt: '' }), s.student.display_name]
    : [s.teacher.display_name];
  // Students carry their XP in the top bar. It is filled in from the class board, which pages load anyway.
  if (s.role === 'student' && s.class?.id) {
    store.classBoard(s.class.id).then((board) => {
      const row = board.find((x) => x.id === s.student.id);
      if (row && !document.querySelector('.fx-coin')) setPurse(statsFor({ ...row, path: s.student.path }).xp);
    }).catch(() => {});
  }
  return h('header.topbar',
    h('a.brand', { href: '#/', translate: 'no' }, 'Pixel Trail'),
    h('nav.navs', { 'aria-label': 'Main' }, links),
    h('div.who', s.role === 'student' && xpPurse(), h('button.btn.small', { onclick: openSettings }, 'Display'), h('button.btn.small.tb-bug', { onclick: openBugReport, title: 'Report a problem', 'aria-label': 'Report a problem' }, '🐞'), h('span.who-name', { translate: 'no' }, who), store.mode === 'local' && h('button.btn.small.tb-out', { onclick: signOut }, 'Sign out')),
  );
}

/** Teachers can step into a pretend student of their own, and back out. */
async function studentView(on) {
  store.setPreview(on);
  const s = await attempt(() => store.session());
  if (!s) { store.setPreview(false); return; }
  app.session = s;
  if (location.hash.slice(1) && location.hash.slice(1) !== '/') go('/'); else render();
}
function previewBanner() {
  return h('aside.demo-banner.preview-banner', { 'aria-label': 'Student view' },
    h('span', '👀 Student view: this is what a student sees. Nothing here reaches your classes. On Character, everything is unlocked so you can try it.'),
    h('button.btn.small', { onclick: async () => { if (await attempt(() => store.previewReset())) { await studentView(true); toast('Started over as a new student.'); } } }, 'Start over'),
    h('button.btn.small', { onclick: () => studentView(false) }, 'Back to teacher'));
}

// The signed-in student's character walks the loading screen. Its two small pictures are kept in
// this browser (never a name), so even the first screen, before any code has run, can show them.
let hikerFor = '';
function keepHiker() {
  const s = app.session;
  const av = s && s.role === 'student' && s.student ? s.student.avatar || defaultAvatar(s.student.id) : null;
  const key = av ? JSON.stringify(av) : '';
  if (key === hikerFor) return;
  hikerFor = key;
  try { if (av) localStorage.setItem(HIKER_KEY, JSON.stringify(hikerFrames(av))); else localStorage.removeItem(HIKER_KEY); } catch (_) { /* The plain hiker walks instead. */ }
}

async function signOut() {
  try { localStorage.removeItem(HIKER_KEY); } catch (_) { /* Nothing kept. */ }
  hikerFor = '';
  await attempt(() => store.signOut());
  app.session = null;
  go('/');
  render();
}

/** The stop named in the page's address (?stop=L7), or ''. Apps Script hides the address, so it has to be asked for. */
function stopFromLink() {
  return new Promise((resolve) => {
    const done = (v) => resolve(/^(L\d{1,2}|F\d)$/.test(String(v || '')) ? String(v) : '');
    try {
      const url = window.google?.script?.url;
      if (url && url.getLocation) {
        // If Google never answers, carry on to Home after a moment instead of waiting.
        const giveUp = setTimeout(() => done(''), 1500);
        url.getLocation((loc) => { clearTimeout(giveUp); done(loc && loc.parameter && loc.parameter.stop); });
        return;
      }
    } catch (_) { /* fall through to the page's own address */ }
    try { done(new URLSearchParams(location.search).get('stop')); } catch (_) { done(''); }
  });
}

// What kind of user opened the app here last, and their class. No names: only enough to ask early for the right things.
const BOOT_KEY = 'pixeltrail.boot';
function bootHint() { try { return JSON.parse(localStorage.getItem(BOOT_KEY) || 'null'); } catch (_) { return null; } }
function rememberBoot(session) {
  try {
    if (session && session.role && !session.preview) localStorage.setItem(BOOT_KEY, JSON.stringify({ role: session.role, class: session.class ? session.class.id : '' }));
    else if (!session) localStorage.removeItem(BOOT_KEY);
  } catch (_) { /* Then the first page just takes one more trip. */ }
}

// Telling a student about their teacher's feedback -------------------------------------------------
// Play pages close while a lesson is sent back. The teacher asked for this after students stayed in
// the Arcade without ever seeing that work had come back.
const PLAY = /^\/(arcade|quest|hopper)$/;
let noticeTimer = null;
const rung = new Set();
const seenKey = () => `pixeltrail.feedback.${app.session?.student?.id || ''}`;
function readSeenFeedback() { try { return JSON.parse(localStorage.getItem(seenKey()) || 'null'); } catch (_) { return null; } }
function saveSeenFeedback(stamp) { try { localStorage.setItem(seenKey(), JSON.stringify(stamp)); } catch (_) { /* Then it is announced again next visit. */ } }
const ringOnce = (key) => { if (!rung.has(key)) { rung.add(key); chime('doorbell'); } };

/**
 * Good news gets a pop-up of its own: the teacher approved a lesson or wrote something about it.
 * A bar across the page was easy to miss, and the teacher wanted praise noticed as surely as work
 * that is sent back. It opens once for each new piece of feedback, on whatever page the student is on.
 */
let praising = false;
function praise(fresh, stamp) {
  if (praising) return;
  praising = true;
  const title = (w) => (getLesson(w.lesson_id) || { title: 'a lesson' }).title;
  ringOnce(`new:${fresh.map((w) => `${w.id}:${w.grade.graded_at}`).join(',')}`);
  const approved = fresh.filter((w) => w.status === 'approved').length;
  modal((close) => h('div.stack.praise',
    h('p.eyebrow', 'From your teacher'),
    h('h2', approved === fresh.length ? (fresh.length === 1 ? `🎉 Your teacher approved ${title(fresh[0])}` : `🎉 Your teacher approved ${fresh.length} lessons`) : '💬 New feedback from your teacher'),
    fresh.slice(0, 4).map((w) => h('div.praise-item',
      fresh.length > 1 && h('strong', title(w)),
      w.grade.feedback ? h('blockquote', { translate: 'no' }, w.grade.feedback) : h('p.muted', 'No note this time.'),
      rubricScored(w.lesson_id, w.grade) || (w.grade.max_total > 0 && h('p.small.muted', { translate: 'no' }, `Score: ${w.grade.total} of ${w.grade.max_total}`)))),
    fresh.length > 4 && h('p.muted.small', `And ${fresh.length - 4} more on your Home page.`),
    h('div.row.end', h('button.btn.primary.big', { type: 'button', onclick: close }, 'Got it'))),
  { onClose: () => { praising = false; saveSeenFeedback(stamp); } });
}

/** For the lesson page, which loads the student's work itself: tell them about new praise there too. */
export function noticeWorks(works) {
  if (app.session?.role !== 'student') return;
  const seen = readSeenFeedback();
  const { fresh, stamp } = noticesFrom(works, seen);
  if (!seen) { saveSeenFeedback(stamp); return; }
  if (fresh.length) praise(fresh, stamp);
}

// Lessons sent back that this page has already put up a pop-up for.
const toldBack = new Set();

/** Shows what is new, and sends a student out of a play page if a lesson was sent back. Returns 'left' if it did. */
function tellStudent(works, path, main) {
  const seen = readSeenFeedback();
  const { returned, fresh, stamp } = noticesFrom(works, seen);
  if (!seen) saveSeenFeedback(stamp);
  const title = (w) => (getLesson(w.lesson_id) || { title: 'a lesson' }).title;
  if (returned.length && PLAY.test(path)) {
    const w = returned[0];
    toldBack.add(`back:${w.id}:${w.grade?.graded_at || ''}`);
    ringOnce(`back:${w.id}:${w.grade?.graded_at || ''}`);
    go('/');
    modal((close) => h('div.stack.sent-back',
      h('p.eyebrow', 'From your teacher'),
      h('h2', `✋ Your teacher sent back ${title(w)}`),
      w.grade?.feedback && h('blockquote', { translate: 'no' }, w.grade.feedback),
      h('p', 'Fix it and submit it again. The Arcade and the games open again after that.'),
      h('div.row.end', h('a.btn.primary.big', { href: `#/lesson/${w.lesson_id}`, onclick: close }, 'Open the lesson'))));
    return 'left';
  }
  main.querySelectorAll('.notice').forEach((x) => x.remove());
  const bars = [];
  // A lesson page shows its own feedback, so the lesson that is open is not announced over itself.
  const open = (path.match(/^\/lesson\/(\w+)/) || [])[1];
  // The open lesson was approved, so its editor is locked, and has now been sent back: load it
  // again so it can be edited. A student reported being unable to change returned work.
  if (open && app.openLesson && app.openLesson.id === open && app.openLesson.locked && returned.some((w) => w.lesson_id === open)) {
    app.openLesson = null;
    render();
    return 'left';
  }
  const back = returned.filter((w) => w.lesson_id !== open);
  if (back.length) {
    const w = back[0];
    const key = `back:${w.id}:${w.grade?.graded_at || ''}`;
    // The teacher asked for a pop-up: a bar across the page went unread. It opens once for each
    // time a lesson is sent back; after that a bar stays as the reminder.
    if (!toldBack.has(key) && !document.querySelector('.sent-back-pop')) {
      toldBack.add(key);
      ringOnce(key);
      modal((close) => h('div.stack.sent-back.sent-back-pop',
        h('p.eyebrow', 'From your teacher'),
        h('h2', `✋ Your teacher sent back ${title(w)}`),
        w.grade?.feedback && h('blockquote', { translate: 'no' }, w.grade.feedback),
        rubricScored(w.lesson_id, w.grade),
        h('p', 'Fix it and submit it again.'),
        h('div.row.end', h('button.btn', { type: 'button', onclick: close }, 'Not now'), h('a.btn.primary.big', { href: `#/lesson/${w.lesson_id}`, onclick: close }, 'Open the lesson'))));
    }
    // Home already has a card for lessons sent back, and a lesson has no room for a bar.
    if (path !== '/' && !open) bars.push(h('div.notice.sent-back', { role: 'status' }, h('span', '✋ Your teacher sent back ', h('strong', title(w)), '. Read the feedback and fix it.'),
      h('a.btn.small.primary', { href: `#/lesson/${w.lesson_id}` }, 'Open it')));
  }
  if (fresh.length) praise(fresh, stamp);
  if (bars.length) main.prepend(...bars);
  return '';
}

let renderToken = 0;

const LAST_PAGE = 'pixeltrail.at';
/** The page this tab was last on, or null in a tab that has not shown one yet. */
function lastPage() {
  try { const at = sessionStorage.getItem(LAST_PAGE); return at === null || /^\/[\w/.:@-]*$/.test(at) ? at : null; } catch (e) { return null; }
}

export async function render() {
  keepHiker();
  const token = ++renderToken;
  if (app.cleanup) { await attempt(app.cleanup); app.cleanup = null; }
  const root = document.getElementById('app');
  const path = location.hash.slice(1) || '/';
  try { if (app.session) sessionStorage.setItem(LAST_PAGE, path); } catch (e) { /* a reload starts at Home */ }

  if (!app.session) {
    clear(root).append(store.mode === 'local' ? viewLogin() : viewNoAccess());
    return;
  }

  // A student who owes the growth quiz takes it before anything else, whatever page they asked for.
  // The teacher asked for this so that every student is measured, at the start and at the end.
  if (app.session.role === 'student' && app.session.diag && !app.session.preview) {
    clearInterval(noticeTimer);
    clear(root).append(store.mode === 'local' ? demoBanner() : '', h('main.page', viewDiagnostic(app.session.diag, () => { app.session.diag = ''; render(); })));
    return;
  }

  if (app.session.role === 'student') quizCheck();

  const routes = app.session.role === 'student' ? STUDENT_ROUTES : TEACHER_ROUTES;
  let match = null;
  let view = null;
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) { match = m; view = fn; break; }
  }
  if (!view) { go('/'); return; }

  const main = h('main.page', loading());
  // A student's page also asks whether the teacher has sent anything back. It is asked for here,
  // before the page asks for its own things, so both travel in the same trip. The lesson page is
  // left alone: it shows its own feedback.
  clearInterval(noticeTimer);
  const isStudent = app.session.role === 'student';
  const asked = isStudent && !/^\/lesson\//.test(path) ? store.myWorks([]).catch(() => null) : null;
  clear(root).append(store.mode === 'local' ? demoBanner() : '', app.session.preview ? previewBanner() : '', topbar(), main);
  try {
    const content = await view(main, ...match.slice(1));
    if (token !== renderToken) return;
    if (content) clear(main).append(content);
    if (asked) {
      const works = await asked;
      if (token !== renderToken) return;
      if (works && tellStudent(works, path, main) === 'left') return;
    }
    // Look again now and then, so work sent back reaches a student who stays on one page: once a
    // minute while playing, every two minutes anywhere else, and never while the tab is hidden.
    if (isStudent) {
      noticeTimer = setInterval(async () => {
        if (document.hidden) return;
        // Asked in the same trip: has the teacher changed this student's settings?
        const [again] = await Promise.all([store.myWorks([]).catch(() => null), refreshSession().catch(() => {})]);
        if (again && token === renderToken) tellStudent(again, path, main);
      }, PLAY.test(path) ? 60000 : 120000);
    }
  } catch (e) {
    if (e instanceof SessionEnded) {
      app.session = null;
      go('/');
      render();
      toast('Please sign in again.');
      return;
    }
    console.error(e);
    if (token === renderToken) clear(main).append(h('div.card.stack', h('h2', 'That page could not load.'), h('p', e.message), h('p', h('a', { href: '#/' }, 'Go back home'))));
  }
}

function demoBanner() {
  return h('aside.demo-banner', { 'aria-label': 'Demo notice' }, 'Demo mode: data stays in this browser. See the README to put this on Apps Script for real classes.');
}

// Many students never sign in again: the tab stays open for days. So whether the growth quiz is owed
// is asked again while the app is in use, at most once every few minutes, when a student moves to
// another page or comes back to the tab. It is never asked on a timer, and a student is not
// stopped in the middle of typing: the quiz appears at their next move.
const QUIZ_CHECK_MS = 60000;
let quizCheckedAt = Date.now();
async function quizCheck() {
  const s = app.session;
  if (!s || s.role !== 'student' || s.preview || s.diag || document.hidden) return;
  if (Date.now() - quizCheckedAt < QUIZ_CHECK_MS) return;
  quizCheckedAt = Date.now();
  const fresh = await store.session().catch(() => null);
  if (!fresh || fresh.role !== 'student' || !fresh.diag || app.session !== s || s.diag) return;
  s.diag = fresh.diag;
  if (fresh.class) s.class = fresh.class;
  render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) quizCheck(); });

/** Refresh the signed-in user's cached details after a profile change. */
/** What the teacher set for this student, for telling when it changes: supported mode and their Display choices. */
const teacherSet = (s) => {
  const e = s && s.role === 'student' && !s.preview && s.student ? s.student.extras : null;
  return e ? `${e.support ? 1 : 0}|${e.display_at || 0}` : '';
};

export async function refreshSession() {
  const owed = !!(app.session && app.session.diag);
  const before = teacherSet(app.session);
  app.session = await store.session();
  // The teacher turned on supported mode, or set this student's Display, while their tab was open.
  // It used to wait for the next sign-in, and a Chromebook tab can stay open for days, so the
  // teacher saw no change. Now it is taken as soon as it is noticed, and the page is drawn again
  // (a lesson saves itself first).
  if (before && teacherSet(app.session) !== before) {
    const mine = app.session.student.extras;
    if (takeTeacherDisplay(mine.display, mine.display_at)) {
      // Save the lesson that is open before the page goes.
      if (app.cleanup) { await attempt(app.cleanup); app.cleanup = null; }
      location.reload();
      return;
    }
    render();
    return;
  }
  // Student pages call this as they load. If the answer says the growth quiz is now owed (the
  // teacher has just opened the post quiz, say), show it at once and not at the next page change.
  if (!owed && app.session && app.session.role === 'student' && app.session.diag && !app.session.preview) render();
}

// A newer build of the app has been installed while this tab was open. The work is saved, then the
// page is covered until it is reloaded: carrying on in an old copy is how fixes fail to arrive.
// The page sits inside Apps Script's frames, which a script may not reload by itself, so the
// student presses a link that opens the app again in the whole tab.
let updating = false;
store.onUpdate = async (s) => {
  if (updating) return;
  updating = true;
  if (app.cleanup) { await attempt(app.cleanup); app.cleanup = null; }
  const again = s.url ? h('a.btn.primary.big', { href: s.url, target: '_top' }, '🔄 Reload Pixel Trail')
    : h('button.btn.primary.big', { type: 'button', onclick: () => location.reload() }, '🔄 Reload Pixel Trail');
  document.body.append(h('div.update-wall', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Pixel Trail has an update' },
    h('div.update-card.stack',
      h('h2', '✨ Pixel Trail has an update'),
      h('p', 'Your work is saved. Reload to get the new version.'),
      again,
      h('p.muted.small', 'If the button does nothing, press the reload button in your browser.'))));
  again.focus();
};

window.addEventListener('hashchange', render);
// Remembered for a moment, so a problem report can say what the page saw go wrong.
window.addEventListener('error', (e) => noteError(`${e.message} (${String(e.filename || '').split('/').pop()}:${e.lineno || 0})`));
window.addEventListener('unhandledrejection', (e) => noteError(`Promise: ${e.reason?.message || e.reason}`));
initLanguage(store);

// While the server is busy and requests are being retried, say so quietly instead of showing an error.
let busyNote = null;
window.addEventListener('app-busy', (e) => {
  if (e.detail && !busyNote) {
    busyNote = h('div.toast.busy-note', 'Busy… saving your work. Keep going.');
    document.getElementById('toasts').append(busyNote);
  } else if (!e.detail && busyNote) {
    busyNote.remove();
    busyNote = null;
  }
});

// A menu closes when something outside it is pressed.
document.addEventListener('click', (e) => {
  document.querySelectorAll('details.nav-menu[open], details.more-menu[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; });
});

// Handle in-app links here, so they always stay inside the frame Apps Script serves the app in.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  location.hash = a.getAttribute('href');
});

applySettings();

(async function start() {
  window.__ptBooted = true; // Index.html's startup check reads these two.
  // Index.html already shows the loading screen. Ask for who is signed in, and in the same trip
  // for what Home will need, guessed from last time on this device. A wrong guess costs nothing:
  // the answers are just not used.
  const first = attempt(() => store.session());
  const hint = bootHint();
  if (hint && hint.role === 'student' && store.mode === 'appsscript' && !/^#\/lesson\//.test(location.hash)) {
    store.myWorks([]).catch(() => {});
    if (hint.class) store.classBoard(hint.class).catch(() => {});
  }
  app.session = await first || null;
  rememberBoot(app.session);
  // Display settings the teacher set for this student are taken once each time they change.
  const mine = app.session && app.session.role === 'student' && !app.session.preview ? app.session.student.extras : null;
  if (mine && takeTeacherDisplay(mine.display, mine.display_at)) { location.reload(); return; }
  // A link from a Classroom assignment opens that stop: the lesson on this student's own road.
  // A reload loses the page's address on Apps Script, and a tab opened from a Classroom link would
  // then open that assignment's lesson again, however far on the student had gone. So the last page
  // of this tab is remembered and a reload returns to it; the link is followed only the first time.
  const was = lastPage();
  if (app.session && !location.hash.slice(1) && was !== null) {
    if (was && was !== '/') location.hash = `#${was}`;
  } else if (app.session && !location.hash.slice(1)) {
    const stop = await stopFromLink();
    if (stop) {
      const student = app.session.role === 'student';
      // A whole fork's link takes a student Home, where their next lesson on their own road is waiting.
      const id = student && /^F/.test(stop) ? '' : lessonForStop(stop, student ? app.session.student.path : PATH_IDS[0]);
      if (id) location.hash = `#/lesson/${id}`;
      else if (student && /^F/.test(stop)) location.hash = '#/';
      else if (student) toast('Choose your road first, then open the assignment again.');
    }
  }
  await render();
  window.__ptStarted = true;
})();
