// Pixel Trail server. Runs as the teacher who deployed it and stores everything in a Google Sheet.
//
// Security model: students never touch the Sheet. Every request goes through api(), which works out
// who is asking from their Google sign-in (never from anything the browser sends) and only runs
// what that role is allowed to do. Functions ending in _ can't be called from the browser.

const CELL_CHUNK = 45000; // A Sheets cell holds at most 50,000 characters.
const WORK_CELLS = 12;
const SPRITE_CELLS = 7;
const MAX_WORK_CHARS = CELL_CHUNK * WORK_CELLS;
const MAX_SPRITE_CHARS = CELL_CHUNK * SPRITE_CELLS;

const chunkCols_ = (n) => Array.from({ length: n }, (_, i) => `data${i + 1}`);
// Fields added after classes started using the app go at the end of the row, after the code
// columns, so rows already in a teacher's Sheet keep their columns. metaWorks_ reads them too.
// rev: which version of the lesson this work was started in. Blank is the first one.
const WORK_TAIL = ['step_at', 'quiz_first', 'claimed', 'rev'];
const WORK_META = ['id', 'student_id', 'lesson_id', 'status', 'stretch_done', 'reflection', 'checks_passed', 'checks_total', 'quiz_right', 'quiz_total', 'auto_ok', 'shared', 'submitted_at', 'updated_at'];
const SONG_COLS = ['id', 'class_id', 'student_id', 'teacher_email', 'author_name', 'name', 'data', 'published', 'created_at'];
const SPRITE_META = ['id', 'class_id', 'student_id', 'teacher_email', 'author_name', 'name', 'frames', 'w', 'h', 'published', 'created_at'];

const SCHEMA = {
  Teachers: ['email', 'display_name', 'created_at'],
  // music_open: the teacher lets students use the Music Maker. Blank means closed.
  // world_mode: Trail Quest is '' (closed), 'earned' (minutes from lessons), or 'free' (open to all).
  // diag: which growth quiz students owe at sign-in. Blank is the pre quiz, 'post' the post quiz, 'off' neither.
  // It is last, where older rows have nothing.
  Classes: ['id', 'teacher_email', 'name', 'created_at', 'music_open', 'world_mode', 'world_mins', 'diag', 'teams'],
  // The growth quiz: one row each time a student hands it in. answers is { q1: 2, q2: -1, ... }, where
  // -1 is "I don't know yet". Nothing here is a grade, and it is never read for points or badges.
  Diagnostics: ['student_id', 'class_id', 'kind', 'answers', 'at'],
  // What a student thought of a lesson. The teacher sees these added up, without names.
  Ratings: ['student_id', 'class_id', 'lesson_id', 'stars', 'confusing', 'step', 'comment', 'updated_at', 'hardest', 'better'],
  // A student marking one step or check question as confusing, and each time they asked for help.
  Flags: ['student_id', 'class_id', 'lesson_id', 'target', 'reason', 'note', 'at'],
  // Open "I'm stuck" requests: at most one per student, cleared when the teacher has helped.
  // helper_id is the class wizard who said they are coming, if any. It is last, where older rows have nothing.
  // rev is the version of the lesson they are in, since `step` means a different step in another version.
  Help: ['student_id', 'class_id', 'lesson_id', 'step', 'note', 'at', 'helper_id', 'rev'],
  // One row per student who has played Trail Quest. Coins come from play, never from grades.
  World: ['student_id', 'class_id', 'seconds_used', 'best_coins', 'total_coins', 'runs', 'started_ms', 'run_allowed', 'run_free', 'updated_at',
    // A student's best run, replayed for classmates as a ghost: the world it was in, and the path walked.
    'ghost_seed', 'ghost',
    // The deepest dungeon floor they have reached.
    'best_floor',
    // Peak Hopper, the platformer: the highest level reached and the best score. Last, where older rows have nothing.
    'hop_level', 'hop_score'],
  // extras is what the teacher set for this one student: display settings to hand them, and whether they
  // are a class wizard. It is last, where older rows have nothing.
  Students: ['id', 'class_id', 'email', 'display_name', 'avatar', 'path', 'game_name', 'created_at', 'google_id', 'extras'],
  Works: [...WORK_META, ...chunkCols_(WORK_CELLS), ...WORK_TAIL],
  Grades: ['work_id', 'scores', 'total', 'max_total', 'feedback', 'graded_at'],
  Awards: ['id', 'student_id', 'badge_id', 'note', 'created_at'],
  Sprites: [...SPRITE_META, ...chunkCols_(SPRITE_CELLS)],
  Songs: SONG_COLS,
  // holders: who is editing each file ({ file: { id, until } }). driver_id and driver_until are from
  // when a group had one keyboard; they stay so existing rows keep their columns.
  Teams: ['id', 'class_id', 'lesson_id', 'members', 'driver_id', 'driver_until', 'blame', 'started', 'doc_at', 'created_at', 'holders', 'made_by'],
  Contributions: ['team_id', 'lesson_id', 'student_id', 'saves', 'added', 'removed', 'last_at', 'note'],
  // lesson_id holds a lesson number like L6. Roads share numbers, so one assignment covers every road.
  GradeSync: ['class_id', 'lesson_id', 'coursework_id', 'link', 'due', 'pushed_at', 'sent', 'title', 'points', 'returned', 'due_app'],
  // One row for each student's like of a classmate's Arcade game: stars is 5 for a like, 0 once taken back.
  ArcadeVotes: ['student_id', 'work_id', 'stars', 'at'],
  // One row each time a student is emailed about work past its due date, so nobody is mailed twice a day.
  Reminders: ['student_id', 'class_id', 'at', 'lessons'],
  Crews: ['student_id', 'class_id', 'lesson_id', 'crew_id', 'at', 'ask_from', 'ask_lesson', 'ask_at', 'name', 'banner', 'share', 'lessons'],
  Daily: ['class_id', 'plan', 'updated_at'],
  Links: ['class_id', 'course_id', 'course_name', 'synced_at'],
  Pace: ['class_id', 'term_start', 'term_end', 'updated_at'],
  // Sentences already translated, kept for everyone. key is a fingerprint of the language and the English.
  Translations: ['key', 'lang', 'text'],
  // Problems people reported. who is a student id or a teacher's email; details is what the page noticed.
  Bugs: ['id', 'at', 'role', 'who', 'name', 'class_id', 'page', 'note', 'details', 'status'],
};
const NUMBERS = new Set(['rev', 'best_floor', 'hop_level', 'hop_score', 'stars', 'step', 'ghost_seed', 'world_mins', 'seconds_used', 'best_coins', 'total_coins', 'runs', 'started_ms', 'run_allowed', 'step_at', 'stretch_done', 'checks_passed', 'checks_total', 'quiz_right', 'quiz_total', 'total', 'max_total', 'frames', 'w', 'h', 'driver_until', 'saves', 'added', 'removed']);
const BOOLEANS = new Set(['run_free', 'auto_ok', 'shared', 'published', 'started', 'music_open']);
const OBJECTS = new Set(['claimed', 'answers', 'extras', 'details', 'quiz_first', 'confusing', 'holders', 'avatar', 'scores', 'plan', 'members', 'blame', 'sent', 'returned']);
const PATHS = ['platformer', 'adventure', 'arcade', 'mind'];
const ML5_PARTS = 2; // Set by the build: how many ML5_n files it made.

// Web page ----------------------------------------------------------------------------------------

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Pixel Trail')
    // The tab icon: Google's mountain emoji, from the same servers as the app's fonts.
    .setFaviconUrl('https://fonts.gstatic.com/s/e/notoemoji/latest/26f0_fe0f/512.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Hands the browser one piece of the ml5 library, to be stitched back together there. */
function libraryPart_(me, i) {
  const n = Number(i);
  if (!Number.isInteger(n) || n < 0 || n >= ML5_PARTS) return '';
  // Each piece is stored inside a text/plain script tag, which Apps Script needs. Send just the text.
  // A piece that was never pasted reads as nothing, so the browser can say which files are wrong
  // instead of failing with a server error.
  let html = '';
  // What Apps Script said goes back too, so the screen can tell a missing file from one it could not read.
  try { html = HtmlService.createHtmlOutputFromFile(`ML5_${n}`).getContent(); } catch (e) { return `ERR:${text_(e && e.message, 160)}`; }
  return html.replace(/^\s*<script[^>]*>/, '').replace(/<\/script>\s*$/, '');
}

function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

// The only door in --------------------------------------------------------------------------------

function api(method, argsJson) {
  try {
    // Find the data before anything takes the save lock, so "busy" stops here and changes nothing.
    db_();
    const me = whoAmI_();
    const routes = me.role === 'teacher' ? TEACHER_ROUTES : me.role === 'student' ? STUDENT_ROUTES : {};
    if (method === 'batch') return reply_(runBatch_(me, routes, JSON.parse(argsJson || '[]')[0]));
    return reply_(route_(me, routes, method, JSON.parse(argsJson || '[]')));
  } catch (e) {
    console.error(`${method}: ${e && e.stack}`);
    return JSON.stringify({ ok: false, error: String((e && e.message) || e) });
  }
}

function route_(me, routes, method, args) {
  if (method === 'session') return { ...sessionFor_(me), build: latestBuild_(me, args && args[0]), url: appUrl_() };
  if (!Object.prototype.hasOwnProperty.call(routes, method)) throw new Error('You do not have access to that.');
  if (!Array.isArray(args)) throw new Error('Bad request.');
  try {
    return routes[method](me, ...args);
  } finally {
    // The class board is shared from the cache for a few seconds. These changes make it out of date.
    if (me.role === 'teacher' && !TEACHER_READS.has(method)) boardEpoch_(true);
    else if (me.role === 'student' && BOARD_WRITES.has(method)) boardDirty_(me.student.class_id);
  }
}

const day_ = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : '');
function termsAll_() {
  try { const v = JSON.parse(PropertiesService.getScriptProperties().getProperty('TERMS') || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; }
}
const termOf_ = (me) => termsAll_()[me.email] || { from: '', to: '', missing: '50', set: false };
const TEACHER_READS = new Set(['getTerm', 'overdueList', 'placeholderList', 'classLinks', 'classDue', 'listClasses', 'getClass', 'listStudents', 'classBoard', 'classWork', 'waitingWork', 'diagnosticResults', 'getWorkFull', 'getClassPlan', 'classroomWork',
  'classAlerts', 'alertSummary', 'getPace', 'getDigest', 'arcade', 'arcadeAll', 'arcadeGame', 'listSprites', 'listSongs', 'listTeams', 'gradeSyncStatus', 'lessonRatings',
  'helpRequests', 'markHelped', 'listGoogleCourses', 'dataInfo', 'libraryPart', 'translate', 'reportBug', 'bugReports', 'closeBug', 'previewStart', 'asStudent']);
const BOARD_WRITES = new Set(['unsubmitWork', 'shareCrew', 'answerCrew', 'leaveCrew', 'nameCrew', 'updateProfile', 'submitWork', 'setShared', 'saveSprite', 'deleteSprite', 'rateLesson']);

/** Several calls in one trip, since each trip costs about a second. Each still goes through route_. */
function runBatch_(me, routes, calls) {
  if (!Array.isArray(calls) || calls.length > 12) throw new Error('Too many requests at once.');
  return calls.map((c) => {
    const method = Array.isArray(c) ? String(c[0]) : '';
    try {
      if (method === 'batch') throw new Error('You do not have access to that.');
      const data = route_(me, routes, method, c[1]);
      return { ok: true, data: data === undefined ? null : data };
    } catch (e) {
      console.error(`${method}: ${e && e.stack}`);
      return { ok: false, error: String((e && e.message) || e) };
    }
  });
}

const reply_ = (data) => JSON.stringify({ ok: true, data: data === undefined ? null : data });

function whoAmI_() {
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) return { role: null, email: '' };
  // Who someone is hardly ever changes, and looking it up costs three trips to the Sheet on every
  // request from every student. So it is remembered for a few minutes, and forgotten the moment
  // that person's row is written or anyone is removed (whoForget_, whoEpoch_).
  const known = whoCached_(email);
  if (known) return known;
  const owner = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  let teacher = rows_('Teachers').find((t) => t.email === email);
  if (!teacher && email === owner) {
    teacher = { email, display_name: email.split('@')[0], created_at: now_() };
    withLock_(() => { if (!rows_('Teachers').some((t) => t.email === email)) insert_('Teachers', teacher); });
  }
  if (teacher) return whoRemember_(email, { role: 'teacher', email, teacher });
  const at = findRows_('Students', 'email', email)[0];
  if (at) return whoRemember_(email, { role: 'student', email, student: readRow_('Students', at) });
  // Someone not on a roster is never remembered, so being added works at once.
  return { role: null, email };
}

const WHO_SECONDS = 120;
const whoKey_ = (email) => `who:${sheetId_}:${email}`;
/** Changes whenever a student or teacher row is removed, which moves the rows below it. */
function whoEpoch_(bump) {
  try {
    const cache = CacheService.getScriptCache();
    if (bump) cache.put('who_epoch', uuid_(), 21600);
    return cache.get('who_epoch') || '0';
  } catch (_) {
    return null;
  }
}
function whoCached_(email) {
  try {
    const key = whoKey_(email);
    const got = CacheService.getScriptCache().getAll(['who_epoch', key]);
    if (!got[key]) return null;
    const hit = JSON.parse(got[key]);
    return hit.epoch === (got.who_epoch || '0') && hit.me && hit.me.email === email ? hit.me : null;
  } catch (_) {
    return null;
  }
}
function whoRemember_(email, me) {
  try {
    const epoch = whoEpoch_(false);
    if (epoch !== null) CacheService.getScriptCache().put(whoKey_(email), JSON.stringify({ epoch, me }), WHO_SECONDS);
  } catch (_) { /* The cache is only a shortcut. */ }
  return me;
}
function whoForget_(email) {
  try { CacheService.getScriptCache().remove(whoKey_(String(email || '').trim().toLowerCase())); } catch (_) { /* Then it lapses by itself. */ }
}
/** Called by every write to a tab. People and groups are remembered in the cache, so their tabs clear it. */
function wrote_(name, row, removed) {
  if (name === 'Students' || name === 'Teachers') {
    if (removed || !row || !row.email) whoEpoch_(true);
    else whoForget_(row.email);
  }
  if (name === 'GradeSync') { try { CacheService.getScriptCache().remove(`links:${sheetId_}`); } catch (_) { /* It lapses. */ } }
  if (name === 'GradeSync') { try { CacheService.getScriptCache().remove(`due:${sheetId_}`); } catch (_) { /* It lapses in a few minutes. */ } }
  if (name === 'Teams') { try { CacheService.getScriptCache().remove(`teams_none:${sheetId_}`); } catch (_) { /* It lapses by itself. */ } }
}

// Tabs stay open for days, so a student can be running an old copy of the app long after a new one
// is installed. Each copy carries the time it was built and sends it when it asks who is signed in.
// The newest number a TEACHER's copy has sent is kept in the script's properties (a student could
// send any number, and a made-up one would have every tab asking to reload for ever), and every
// answer carries it, so an older tab knows to reload. Opening the app as the teacher after
// installing a build is what tells everyone else. It is read from the cache, so it costs no more
// than one property read every five minutes.
function latestBuild_(me, mine) {
  const n = Math.floor(Number(mine)) || 0;
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get('app_build');
    let latest = hit ? Number(hit) || 0 : Number(PropertiesService.getScriptProperties().getProperty('APP_BUILD')) || 0;
    const fresh = me.role === 'teacher' && n > latest && n < Date.now() + 86400000;
    if (fresh) { PropertiesService.getScriptProperties().setProperty('APP_BUILD', String(n)); latest = n; }
    if (fresh || !hit) cache.put('app_build', String(latest), 300);
    return latest;
  } catch (_) {
    return 0;
  }
}
const appUrl_ = () => { try { return String(ScriptApp.getService().getUrl() || ''); } catch (_) { return ''; } };

// `revs` tells the app this server keeps the version of a lesson with the work (WORK_TAIL). App.html
// can be newer than this file if only one of them was pasted, and then it must not start new versions.
function sessionFor_(me) {
  if (me.role === 'teacher') {
    const owner = me.email === ownerEmail_();
    if (owner) maybeBackup_();
    return { role: 'teacher', teacher: { id: me.email, display_name: me.teacher.display_name, owner }, revs: true };
  }
  if (me.role === 'student') {
    const cls = rows_('Classes').find((c) => c.id === me.student.class_id);
    return { role: 'student', student: publicStudent_(me.student), class: cls, diag: diagDue_(me.student, cls), revs: true };
  }
  return { role: null, email: me.email };
}

// The growth quiz -----------------------------------------------------------------------------------
// A short quiz before the unit and again after it, for the teacher's student learning goal. The
// questions and their answers live in the browser's code (js/curriculum/diagnostic.js); the server
// only keeps what each student chose, so the report is worked out on the teacher's screen.

const diagKey_ = (studentId) => `diag:${sheetId_}:${studentId}`;
/** Which of the two quizzes a student has handed in, as 'pre', 'post', 'pre,post' or ''. */
function diagDone_(studentId) {
  let cache = null;
  try { cache = CacheService.getScriptCache(); const got = cache.get(diagKey_(studentId)); if (got !== null && got !== undefined) return got === '-' ? '' : got; } catch (_) { cache = null; }
  // One student's rows only, found by Sheets' own search.
  const kinds = [...new Set(findRows_('Diagnostics', 'student_id', studentId).map((n) => readRow_('Diagnostics', n).kind))].filter((k) => k === 'pre' || k === 'post').sort().join(',');
  try { if (cache) cache.put(diagKey_(studentId), kinds || '-', 21600); } catch (_) { /* Then it is looked up again next time. */ }
  return kinds;
}
/** The quiz a student must take before anything else: 'pre', 'post' or ''. */
function diagDue_(student, cls) {
  // The pretend student of a teacher's Student view is never asked.
  if (!cls || String(cls.teacher_email || '').indexOf('preview:') === 0) return '';
  const mode = cls.diag || '';
  if (mode === 'off') return '';
  const done = diagDone_(student.id).split(',');
  if (mode === 'post') return done.includes('post') ? '' : 'post';
  return done.includes('pre') ? '' : 'pre';
}
function cleanDiag_(answers) {
  const out = {};
  for (const key of Object.keys(answers && typeof answers === 'object' ? answers : {}).slice(0, 60)) {
    const v = Number(answers[key]);
    if (/^q\d{1,2}$/.test(key) && Number.isInteger(v) && v >= -1 && v <= 5) out[key] = v;
  }
  return out;
}
function submitDiagnostic_(me, kind, answers) {
  if (kind !== 'pre' && kind !== 'post') throw new Error('Unknown quiz.');
  const clean = cleanDiag_(answers);
  return withLock_(() => {
    const mine = findRows_('Diagnostics', 'student_id', me.student.id).map((n) => readRow_('Diagnostics', n));
    // Handed in once. A second press, or a second tab, changes nothing.
    if (!mine.some((r) => r.kind === kind)) insert_('Diagnostics', { student_id: me.student.id, class_id: me.student.class_id, kind, answers: clean, at: now_() });
    try { CacheService.getScriptCache().remove(diagKey_(me.student.id)); } catch (_) { /* It lapses by itself. */ }
    const pre = mine.find((r) => r.kind === 'pre');
    // After the post quiz the student sees their own two scores side by side.
    return { saved: true, pre: kind === 'post' && pre ? pre.answers : null };
  });
}
/** Every class this teacher owns, or one of them: who is in it and what each student chose. */
function diagnosticResults_(me, classId) {
  const classes = classId ? [ownedClass_(me, classId)] : rows_('Classes').filter((c) => c.teacher_email === me.email);
  const ids = new Set(classes.map((c) => c.id));
  const students = rows_('Students').filter((s) => ids.has(s.class_id));
  const mine = new Set(students.map((s) => s.id));
  return {
    classes: classes.map((c) => ({ id: c.id, name: c.name, diag: c.diag || '' })),
    students: students.map((s) => ({ id: s.id, class_id: s.class_id, display_name: s.display_name })),
    rows: rows_('Diagnostics').filter((r) => mine.has(r.student_id)).map((r) => ({ student_id: r.student_id, kind: r.kind, answers: r.answers, at: r.at })),
  };
}
function setDiagnostic_(me, classId, mode) {
  return withLock_(() => {
    const cls = ownedClass_(me, classId);
    const diag = mode === 'post' || mode === 'off' ? mode : '';
    update_('Classes', { ...cls, diag });
    return { diag };
  });
}

// Storage -----------------------------------------------------------------------------------------

let spreadsheet_ = null;
// The id of the Sheet in use, so nothing remembered about one Sheet is ever used with another.
let sheetId_ = '';
const tabs_ = {};

const BUSY_ = 'BUSY: Pixel Trail is very busy right now. Your work is safe. Trying again...';

/**
 * The Sheet that holds everything. Its id is remembered the first time, and after that the app only
 * ever opens that one. Failing to open it means "busy, try again". It never means "make a new one":
 * a new, empty Sheet would make every class look like it had vanished.
 */
function db_() {
  if (spreadsheet_) return spreadsheet_;
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('DATA_SHEET_ID');
  if (id) {
    spreadsheet_ = openSheet_(id);
    sheetId_ = id;
    return spreadsheet_;
  }
  // No id has ever been saved: this is the very first run. The lock stops two first visitors each making one.
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (_) { throw new Error(BUSY_); }
  try {
    id = props.getProperty('DATA_SHEET_ID');
    if (id) {
      spreadsheet_ = openSheet_(id);
      sheetId_ = id;
      return spreadsheet_;
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('Pixel Trail Data');
    rememberSheet_(ss.getId());
    sheetId_ = ss.getId();
    spreadsheet_ = ss;
    return ss;
  } finally {
    lock.releaseLock();
  }
}

/** Open a Sheet by id, trying a few times. Google's services fail for a moment now and then. */
function openSheet_(id) {
  for (let i = 0; i < 4; i++) {
    try {
      const ss = SpreadsheetApp.openById(id);
      if (ss) return ss;
    } catch (e) {
      console.warn(`OPEN_RETRY ${i + 1}: ${e && e.message}`);
    }
    Utilities.sleep(300 * (i + 1));
  }
  throw new Error(BUSY_);
}

/** Point the app at a Sheet, and keep a list of every Sheet it has ever used so none can be lost. */
function rememberSheet_(id) {
  const props = PropertiesService.getScriptProperties();
  const history = parseList_(props.getProperty('DATA_SHEET_HISTORY'));
  history.push({ id, at: now_() });
  props.setProperty('DATA_SHEET_HISTORY', JSON.stringify(history.slice(-20)));
  props.setProperty('DATA_SHEET_ID', id);
}

/** Lists kept in script properties are notes about the data, never the data, so a bad one reads as empty. */
function parseList_(text) {
  try {
    const v = JSON.parse(text || '[]');
    return Array.isArray(v) ? v : [];
  } catch (_) {
    return [];
  }
}

function sheet_(name) {
  const ss = db_();
  // Asked for many times in one request; the answer can't change within it.
  if (tabs_[name] && tabs_.of === ss) return tabs_[name];
  if (tabs_.of !== ss) { Object.keys(tabs_).forEach((k) => delete tabs_[k]); tabs_.of = ss; }
  const made = sheetNow_(ss, name);
  tabs_[name] = made;
  return made;
}
function sheetNow_(ss, name) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    const cols = SCHEMA[name];
    widen_(sh, cols.length);
    // Plain text format stops Sheets from turning student text into dates or formulas.
    sh.getRange(1, 1, 1000, cols.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    sh.setFrozenRows(1);
  } else if (SCHEMA[name].length > 26) roomFor_(sh, name);
  return sh;
}

/** A new tab has 26 columns. Works needs more, so make sure the last ones are there to write to. */
function widen_(sh, n) {
  const have = sh.getMaxColumns();
  if (have < n) sh.insertColumnsAfter(have, n - have);
}
/**
 * A tab made before a column was added to its schema gets the room and the heading, once. It is
 * noted in a script property for this Sheet and this many columns, so every later request costs
 * one property read. Columns are only ever added at the end, and nothing already there is touched.
 */
function roomFor_(sh, name) {
  const cols = SCHEMA[name];
  const props = PropertiesService.getScriptProperties();
  const note = `${sheetId_}:${cols.length}`;
  if (props.getProperty(`COLS_${name}`) === note) return;
  widen_(sh, cols.length);
  const top = sh.getRange(1, 1, 1, cols.length);
  const now = top.getValues()[0];
  if (now[0] === cols[0]) top.setValues([cols.map((c, i) => (now[i] === '' ? c : now[i]))]);
  props.setProperty(`COLS_${name}`, note);
}

/** Text starting with these could run as a formula if a teacher ever re-pastes the Sheet. */
const encText_ = (s) => (/^[=+\-@'~]/.test(s) ? `~${s}` : s);
const decText_ = (s) => (s.charAt(0) === '~' ? s.slice(1) : s);

function encode_(field, value) {
  if (value === null || value === undefined) return '';
  if (OBJECTS.has(field)) return encText_(JSON.stringify(value));
  return encText_(String(value));
}

// Sheets turns text such as 2026-12-15 into a date of its own wherever a cell is not formatted as
// plain text (a column added later, or a Sheet that was copied or restored by hand). Read back, that
// is a Date and not the text that was saved, and a due date then looked like no date at all: the
// teacher's due dates saved and were gone on the next load. So a date cell is turned back into text.
const isDate_ = (cell) => Object.prototype.toString.call(cell) === '[object Date]' && !isNaN(cell.getTime());
function dateText_(cell) {
  let zone = '';
  try { zone = db_().getSpreadsheetTimeZone(); } catch (_) { /* The script's own is used. */ }
  const at = (pattern) => Utilities.formatDate(cell, zone || Session.getScriptTimeZone(), pattern);
  // A day with no time was a plain date such as a due date; anything else was a moment.
  return at('HH:mm:ss') === '00:00:00' ? at('yyyy-MM-dd') : cell.toISOString();
}

function decode_(field, cell) {
  const s = decText_(isDate_(cell) ? dateText_(cell) : String(cell));
  if (BOOLEANS.has(field)) return s === 'true';
  if (NUMBERS.has(field)) return s === '' ? 0 : Number(s);
  if (OBJECTS.has(field)) return s === '' ? null : JSON.parse(s);
  if (s === '' && (field === 'path' || field === 'game_name' || field === 'submitted_at')) return null;
  return s;
}

/** Read a table. Pass `cols` to read just the first few columns and skip heavy stored code. */
function rows_(name, cols) {
  const sh = sheet_(name);
  const fields = (cols || SCHEMA[name]);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, fields.length).getValues().map((vals, i) => {
    const o = { _row: i + 2 };
    fields.forEach((f, c) => { o[f] = f.startsWith('data') ? String(vals[c]) : decode_(f, vals[c]); });
    return o;
  });
}

const toCells_ = (name, obj) => SCHEMA[name].map((f) => (f.startsWith('data') && obj[f] !== undefined ? obj[f] : encode_(f, obj[f])));
const insert_ = (name, obj) => { sheet_(name).appendRow(toCells_(name, obj)); wrote_(name, obj, false); };

function update_(name, row) {
  const cols = SCHEMA[name];
  const sh = sheet_(name);
  const range = sh.getRange(row._row, 1, 1, cols.length);
  // This tab holds due dates as text, and only the teacher writes it, so the row is made plain text
  // first: Sheets then keeps 2026-12-15 as written. It costs one call, so it is not done for every tab.
  if (name === 'GradeSync') range.setNumberFormat('@');
  range.setValues([toCells_(name, row)]);
  wrote_(name, row, false);
}

function readRow_(name, rowNumber) {
  const fields = SCHEMA[name];
  const vals = sheet_(name).getRange(rowNumber, 1, 1, fields.length).getValues()[0];
  const o = { _row: rowNumber };
  fields.forEach((f, c) => { o[f] = f.startsWith('data') ? String(vals[c]) : decode_(f, vals[c]); });
  return o;
}

/** Row numbers where a column holds exactly this value, found by Sheets without reading the tab. */
function findRows_(name, field, value) {
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, SCHEMA[name].indexOf(field) + 1, last - 1, 1).createTextFinder(encode_(field, value))
    .matchEntireCell(true).matchCase(true).findAll().map((cell) => cell.getRow());
}

/** One student's lessons: which rows they are in, with each lesson and status. Reads only that stretch of two columns. */
function myWorkList_(studentId) {
  const found = findRows_('Works', 'student_id', studentId).sort((a, b) => a - b);
  if (!found.length) return [];
  const first = found[0];
  const vals = sheet_('Works').getRange(first, 3, found[found.length - 1] - first + 1, 2).getValues();
  return found.map((r) => ({ _row: r, lesson_id: decode_('lesson_id', vals[r - first][0]), status: decode_('status', vals[r - first][1]) }));
}
/**
 * One student's saved lesson, whole, or null when they haven't started it.
 *
 * Finding the row is the slow part of a save, and a save holds the lock everyone shares. So the row
 * number is remembered, and checked every time: the row is read (which a save needs anyway) and only
 * trusted if it really is this student's lesson. A wrong or missing memory just means a search.
 */
function myWorkRow_(studentId, lessonId) {
  const key = `wr:${sheetId_}:${studentId}:${lessonId}`;
  let cache = null;
  try { cache = CacheService.getScriptCache(); } catch (_) { cache = null; }
  try {
    const at = cache ? Number(cache.get(key)) : 0;
    if (at >= 2 && at <= sheet_('Works').getLastRow()) {
      const row = readRow_('Works', at);
      if (row.student_id === studentId && row.lesson_id === lessonId) return row;
    }
  } catch (_) { /* Search for it instead. */ }
  const hit = myWorkList_(studentId).find((w) => w.lesson_id === lessonId);
  if (!hit) return null;
  try { if (cache) cache.put(key, String(hit._row), 21600); } catch (_) { /* Only a shortcut. */ }
  return readRow_('Works', hit._row);
}

/** Delete bottom-up so earlier row numbers stay valid. */
function deleteRows_(name, predicate, cols) {
  const sh = sheet_(name);
  const doomed = rows_(name, cols || SCHEMA[name].slice(0, 3)).filter(predicate).map((r) => r._row).sort((a, b) => b - a);
  doomed.forEach((r) => sh.deleteRow(r));
  if (doomed.length) wrote_(name, null, true);
}

/** Split long text across cells, and join it back. Each piece is marked so it can't act as a formula. */
function packChunks_(target, text, count) {
  for (let i = 0; i < count; i++) {
    const part = text.slice(i * CELL_CHUNK, (i + 1) * CELL_CHUNK);
    target[`data${i + 1}`] = part ? `~${part}` : '';
  }
}
function unpackChunks_(row, count) {
  let out = '';
  for (let i = 0; i < count; i++) out += decText_(row[`data${i + 1}`] || '');
  return out;
}

function withLock_(fn, waitMs) {
  const lock = LockService.getScriptLock();
  const asked = Date.now();
  try {
    lock.waitLock(waitMs || 20000);
  } catch (_) {
    console.warn(`LOCK_TIMEOUT: waited ${(waitMs || 20000) / 1000} s for a turn to save`);
    throw new Error(BUSY_);
  }
  // Shows in Apps Script's Executions log, so a pilot can see saves queuing up before they fail.
  const waited = Date.now() - asked;
  if (waited > 3000) console.warn(`LOCK_SLOW: waited ${waited} ms for a turn to save`);
  try {
    const result = fn();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

const now_ = () => new Date().toISOString();
const uuid_ = () => Utilities.getUuid();
const text_ = (v, max) => String(v === null || v === undefined ? '' : v).slice(0, max);

// Shared rules ------------------------------------------------------------------------------------

/** What other people and the browser may see about a student. */
function publicStudent_(s) {
  return { id: s.id, class_id: s.class_id, display_name: s.display_name, username: s.email, avatar: s.avatar, path: s.path, game_name: s.game_name, extras: extrasOf_(s) };
}

// ---- What a teacher sets for one student: display settings, bonus XP, and the wizard role ----

const DISPLAY_CHOICES_ = {
  lang: ['en', 'pt-BR'], font: ['atkinson', 'lexend', 'system', 'rounded'], theme: ['auto', 'light', 'dark', 'contrast'],
  textSize: [100, 115, 130, 150], spacing: ['normal', 'wide'], codeSize: [14, 17, 20, 24], readRate: [0.75, 1, 1.25],
  plainHeadings: [true, false], autoRead: [true, false], tiles: [true, false],
};
/** Only settings the Display panel offers, with values it offers. Anything else is dropped. */
function cleanDisplay_(d) {
  const out = {};
  if (!d || typeof d !== 'object') return out;
  Object.keys(DISPLAY_CHOICES_).forEach((k) => { if (DISPLAY_CHOICES_[k].indexOf(d[k]) >= 0) out[k] = d[k]; });
  return out;
}
/** A student's extras as stored, tidied: { display, display_at, wizard, support }. */
function extrasOf_(s) {
  const e = s && s.extras && typeof s.extras === 'object' ? s.extras : {};
  // support is the teacher's switch for simplified lessons. Only the teacher and the student's own
  // page ever receive it: the class board never carries it, so classmates cannot tell.
  return { display: cleanDisplay_(e.display), display_at: Number(e.display_at) || 0, wizard: !!e.wizard, support: !!e.support };
}

function setStudentExtras_(me, studentId, patch) {
  studentOfTeacher_(me, studentId);
  return withLock_(() => {
    // Read again inside the lock: the student may have saved their character a moment ago.
    const row = rows_('Students').find((x) => x.id === String(studentId));
    if (!row) throw new Error('That student was not found.');
    const next = extrasOf_(row);
    if (patch && patch.display !== undefined) { next.display = cleanDisplay_(patch.display); next.display_at = Date.now(); }
    if (patch && patch.wizard !== undefined) next.wizard = !!patch.wizard;
    if (patch && patch.support !== undefined) next.support = !!patch.support;
    update_('Students', { ...row, extras: next });
    return next;
  });
}

// Bonus XP is an Awards row whose badge is "xp:<amount>". It is given by the teacher or earned by a
// wizard for helping, never worked out from a grade.
const XP_GIFTS_ = [5, 10, 25, 50];
const HELPER_XP_ = 15;
const HELPER_NOTE_ = 'Helped a classmate';
const HELPER_DAILY_ = 5;
function giveXP_(me, studentId, amount, note) {
  studentOfTeacher_(me, studentId);
  const n = Math.round(Number(amount));
  if (XP_GIFTS_.indexOf(n) < 0) throw new Error('Choose 5, 10, 25 or 50 XP.');
  withLock_(() => insert_('Awards', { id: uuid_(), student_id: String(studentId), badge_id: `xp:${n}`, note: text_(note, 140), created_at: now_() }));
  return true;
}

/** A wizard who came to help gets a little XP when the request closes, a few times a day at most. Call inside the lock. */
function creditHelper_(help) {
  const helper = help && help.helper_id;
  if (!helper || helper === help.student_id) return;
  const today = now_().slice(0, 10);
  const mine = findRows_('Awards', 'student_id', helper).map((r) => readRow_('Awards', r));
  if (mine.filter((a) => a.note === HELPER_NOTE_ && String(a.created_at).slice(0, 10) === today).length >= HELPER_DAILY_) return;
  insert_('Awards', { id: uuid_(), student_id: helper, badge_id: `xp:${HELPER_XP_}`, note: HELPER_NOTE_, created_at: now_() });
  // The class board is kept for a while; this is worth showing at once.
  boardDirty_(help.class_id);
}

/** For a class wizard: classmates with an open request, so they can go and help. No notes, no emails. */
function helpBoard_(me) {
  if (!extrasOf_(me.student).wizard) return [];
  const names = new Map(rows_('Students').filter((x) => x.class_id === me.student.class_id).map((x) => [x.id, x.display_name]));
  return rows_('Help').filter((h) => h.class_id === me.student.class_id && helpOpen_(h) && h.student_id !== me.student.id && names.has(h.student_id))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((h) => ({ student_id: h.student_id, display_name: names.get(h.student_id), lesson_id: h.lesson_id, rev: h.rev, step: h.step, mine: h.helper_id === me.student.id, taken: !!h.helper_id && h.helper_id !== me.student.id }));
}

function offerHelp_(me, studentId) {
  if (!extrasOf_(me.student).wizard) throw new Error('Only a class wizard can do that.');
  return withLock_(() => {
    const row = rows_('Help').find((h) => h.student_id === String(studentId) && h.class_id === me.student.class_id && helpOpen_(h));
    if (!row || row.student_id === me.student.id) throw new Error('That request is closed.');
    if (!row.helper_id) update_('Help', { ...row, helper_id: me.student.id });
    return true;
  });
}

function ownedClass_(me, classId) {
  const c = rows_('Classes').find((x) => x.id === classId);
  if (!c || c.teacher_email !== me.email) throw new Error('That is not your class.');
  return c;
}

function studentOfTeacher_(me, studentId) {
  const s = rows_('Students').find((x) => x.id === studentId);
  if (!s) throw new Error('That student was not found.');
  ownedClass_(me, s.class_id);
  return s;
}

/** A teacher may view classes they own. A student may view only their own class. */
function canViewClass_(me, classId) {
  if (me.role === 'teacher') ownedClass_(me, classId);
  else if (!me.student || me.student.class_id !== classId) throw new Error('That is not your class.');
}

const stripWorkMeta_ = ({ _row, ...w }) => w;
function metaWorks_() {
  const rows = rows_('Works', WORK_META);
  if (!rows.length) return rows;
  const col = SCHEMA.Works.length - WORK_TAIL.length + 1;
  const tail = sheet_('Works').getRange(2, col, rows.length, WORK_TAIL.length).getValues();
  rows.forEach((r, i) => WORK_TAIL.forEach((f, c) => { r[f] = decode_(f, tail[i][c]); }));
  return rows;
}

/**
 * A student's lessons. With `withCode` (a list of lesson ids), only those come with their code and
 * files; the rest are the details alone (`full: false`), read together in a couple of trips. Home
 * and the map never need the code, and reading every lesson's code one row at a time was the
 * slowest part of opening them. Without a list, every lesson comes whole, as it always did.
 */
function myWorks_(me, withCode) {
  const list = myWorkList_(me.student.id);
  const grades = rows_('Grades');
  const graded = (w) => ({ ...w, grade: gradeFor_(w.id, grades) });
  if (!Array.isArray(withCode)) return list.map((w) => fullWork_(w)).map(graded);
  const want = new Set(withCode.map(String));
  const light = new Map(metaRows_(list.filter((w) => !want.has(w.lesson_id)).map((w) => w._row)).map((r) => [r._row, r]));
  return list.map((w) => {
    if (want.has(w.lesson_id)) return fullWork_(w);
    const r = light.get(w._row);
    // Rows are found and read a moment apart. If one changed hands in between, read it properly.
    if (!r || r.student_id !== me.student.id || r.lesson_id !== w.lesson_id) return fullWork_(w);
    const { _row, ...rest } = r;
    return { ...rest, full: false };
  }).map(graded);
}

/** The details of these Works rows, without their code. Rows near each other are read together. */
function metaRows_(rowNumbers) {
  const sorted = [...rowNumbers].sort((a, b) => a - b);
  const sh = sheet_('Works');
  const tailAt = SCHEMA.Works.length - WORK_TAIL.length + 1;
  const out = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] - sorted[j] <= 150) j++;
    const first = sorted[i];
    const count = sorted[j] - first + 1;
    const meta = sh.getRange(first, 1, count, WORK_META.length).getValues();
    const tail = sh.getRange(first, tailAt, count, WORK_TAIL.length).getValues();
    for (let k = i; k <= j; k++) {
      const at = sorted[k] - first;
      const o = { _row: sorted[k] };
      WORK_META.forEach((f, c) => { o[f] = decode_(f, meta[at][c]); });
      WORK_TAIL.forEach((f, c) => { o[f] = decode_(f, tail[at][c]); });
      out.push(o);
    }
    i = j + 1;
  }
  return out;
}

function fullWork_(row) {
  const full = readRow_('Works', row._row);
  const doc = JSON.parse(unpackChunks_(full, WORK_CELLS) || '{"code":"","assets":{},"files":{}}');
  const out = {};
  [...WORK_META, ...WORK_TAIL].forEach((f) => { out[f] = full[f]; });
  return { ...out, code: doc.code, assets: doc.assets, files: doc.files || {} };
}

const gradeFor_ = (workId, grades) => {
  const g = grades.find((x) => x.work_id === workId);
  if (!g) return null;
  const { _row, ...rest } = g;
  return rest;
};

// A whole class opens its board at the same moment, so it is built once and shared for a few seconds.
const BOARD_SECONDS = 20;
function boardEpoch_(bump) {
  try {
    const cache = CacheService.getScriptCache();
    if (bump) cache.put('board_epoch', uuid_(), 21600);
    return cache.get('board_epoch') || '0';
  } catch (_) {
    return null;
  }
}
function boardDirty_(classId) {
  try { CacheService.getScriptCache().remove(`board:${classId}`); } catch (_) { /* The cache is only a shortcut. */ }
}
function classBoard_(me, classId) {
  canViewClass_(me, classId);
  const epoch = boardEpoch_(false);
  try {
    const hit = epoch !== null && CacheService.getScriptCache().get(`board:${classId}`);
    if (hit && hit.startsWith(`${epoch}|`)) return JSON.parse(hit.slice(epoch.length + 1));
  } catch (_) { /* Build it fresh. */ }
  const board = buildBoard_(classId);
  try {
    const text = `${epoch}|${JSON.stringify(board)}`;
    if (epoch !== null && text.length < 90000) CacheService.getScriptCache().put(`board:${classId}`, text, BOARD_SECONDS);
  } catch (_) { /* Too big or the cache is down: everyone just gets a fresh one. */ }
  return board;
}
function buildBoard_(classId) {
  const students = rows_('Students').filter((s) => s.class_id === classId).sort((a, b) => a.display_name.localeCompare(b.display_name));
  const works = metaWorks_();
  const awards = rows_('Awards');
  const sprites = rows_('Sprites', SPRITE_META);
  const ratings = rows_('Ratings', ['student_id']);
  // The newest row for each student is the one that counts (see the note on crews).
  const crews = new Map();
  rows_('Crews').filter((c) => c.class_id === classId).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach((c) => { if (c.crew_id) crews.set(c.student_id, { id: c.crew_id, lesson_id: c.lesson_id, name: c.name || '', banner: c.banner || '', lessons: crewLessons_(c) }); else crews.delete(c.student_id); });
  // Progress only: never code, grades, feedback, reflections, or emails.
  return students.map((s) => ({
    id: s.id, display_name: s.display_name, avatar: s.avatar, path: s.path, game_name: s.game_name, wizard: extrasOf_(s).wizard, crew: crews.get(s.id) || null,
    works: works.filter((w) => w.student_id === s.id).map((w) => ({ lesson_id: w.lesson_id, rev: w.rev, status: w.status, step_at: w.step_at, checks_passed: w.checks_passed, stretch_done: w.stretch_done, auto_ok: w.auto_ok, shared: w.shared, submitted_at: w.submitted_at })),
    awards: awards.filter((a) => a.student_id === s.id).map((a) => ({ badge_id: a.badge_id, note: a.note, created_at: a.created_at })),
    sprites_shared: sprites.filter((sp) => sp.student_id === s.id && sp.published).length,
    // How many lessons they rated (not what they said): rating earns a little XP.
    rated: ratings.filter((r) => r.student_id === s.id).length,
  }));
}

// Due dates for every class, by lesson number, as the teacher set them on the Assignments screen.
// Students ask for this on every page, so the small GradeSync tab is read once and shared for a few
// minutes; any write to GradeSync forgets it (wrote_). Only dates: never who has handed in what.
function classDue_(me, classId) {
  canViewClass_(me, classId);
  let all = null;
  const key = `due:${sheetId_}`;
  try { const hit = CacheService.getScriptCache().get(key); if (hit) all = JSON.parse(hit); } catch (_) { /* Read it fresh. */ }
  if (!all) {
    all = {};
    rows_('GradeSync').forEach((g) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(g.due || ''))) return;
      (all[g.class_id] = all[g.class_id] || {})[g.lesson_id] = String(g.due);
    });
    try { const text = JSON.stringify(all); if (text.length < 90000) CacheService.getScriptCache().put(key, text, 300); } catch (_) { /* Only a shortcut. */ }
  }
  return all[classId] || {};
}

// Teams students pick for themselves. The teacher asked that students could choose a partner or a
// small group at the start of a lesson: everyone still works on their own computer and hands in
// their own work, and the class display stands a team together under its banner. A student has one
// row: the team they are in now and the lesson it is for (a blank crew_id means none), an
// invitation waiting for their answer (ask_from), and the team's name and banner, kept the same on
// every member's row. Nothing here is graded or earns anything. A student action reads only the
// rows it needs (findRows_), never the tab, and what a student's page asks every half minute
// (myCrew_) is remembered in the cache until one of these routes changes it.
//
// None of the students' team routes takes the app's save lock. They first did, and each invitation
// or yes held it for a dozen Sheet calls; with a whole class answering the offer at the start of a
// lesson, saves waited their turn and gave up ("busy") and pages stopped loading in time. A team
// is not worth a save, so these work without the lock and with few calls: a student's own row is
// found once a request and remembered (crewMemo_). Two requests at the very same moment can leave
// a student two rows; the newest is the one that counts (crewRow_, and the board), so it mends
// itself at the next change.
const CREW_MAX_ = 3;
const CREW_ASK_MS_ = 15 * 60000;
const crewKey_ = (id) => `crew:${sheetId_}:${id}`;
const crewForget_ = (ids) => { try { CacheService.getScriptCache().removeAll(ids.map(crewKey_)); } catch (_) { /* It lapses in a few minutes. */ } };
const crewRows_ = (field, value) => findRows_('Crews', field, value).map((r) => readRow_('Crews', r));
// One student's row, found at most once in a request. The newest if there are ever two.
let crewMemo_ = {};
const crewStart_ = () => { crewMemo_ = {}; };
function crewRow_(studentId) {
  if (!(studentId in crewMemo_)) {
    const rows = crewRows_('student_id', studentId).sort((a, b) => String(a.at).localeCompare(String(b.at)));
    crewMemo_[studentId] = rows.length ? rows[rows.length - 1] : null;
  }
  return crewMemo_[studentId];
}
// A team's rows, one for each student in it.
function crewTeam_(crewId) {
  const by = {};
  crewRows_('crew_id', crewId).sort((a, b) => String(a.at).localeCompare(String(b.at))).forEach((r) => { by[r.student_id] = r; });
  return Object.keys(by).map((k) => by[k]);
}
const crewBlank_ = (student) => ({ student_id: student.id, class_id: student.class_id, lesson_id: '', crew_id: '', at: now_(), ask_from: '', ask_lesson: '', ask_at: '', name: '', banner: '', share: '', lessons: '' });
/** Write one student's row, making it if they have none. */
function crewSave_(student, patch) {
  const had = crewRow_(student.id);
  if (had) {
    const next = { ...had, class_id: student.class_id, ...patch };
    update_('Crews', next);
    crewMemo_[student.id] = next;
  } else {
    insert_('Crews', { ...crewBlank_(student), ...patch });
    // Its row number is not known, so it is found again if this request needs it.
    delete crewMemo_[student.id];
  }
  crewForget_([student.id]);
}
function setCrew_(student, lessonId, crewId, name, banner) {
  crewSave_(student, { lesson_id: lessonId, crew_id: crewId, at: now_(), name: name || '', banner: banner || '', lessons: lessonId });
}
// A team carries on from lesson to lesson. Each member's row keeps the lessons they have been on the
// team for (`lessons`, the last column), and team XP counts all of them, so points are not lost when a
// lesson is finished. A row from before this has only `lesson_id`.
const crewLessons_ = (row) => {
  const list = String((row && row.lessons) || '').split(',').filter((x) => /^[a-z]\d{1,2}$/.test(x));
  if (row && row.lesson_id && list.indexOf(row.lesson_id) < 0) list.push(row.lesson_id);
  return list;
};
/** A student on a team opened another lesson: their team comes with them. Only their own row changes. */
function keepCrew_(me, lessonId) {
  const lesson = String(lessonId);
  if (!/^[a-z]\d{1,2}$/.test(lesson)) throw new Error('Unknown lesson.');
  crewStart_();
  const mine = crewRow_(me.student.id);
  if (!mine || !mine.crew_id) return { kept: false };
  if (mine.lesson_id === lesson) return { kept: true };
  const list = crewLessons_(mine).filter((x) => x !== lesson).concat(lesson).slice(-40);
  crewSave_(me.student, { lesson_id: lesson, lessons: list.join(',') });
  boardDirty_(me.student.class_id);
  return { kept: true };
}
/** Leave a team. A team of one is no team, so the last partner is let go too. */
function leaveCrewRow_(student) {
  const mine = crewRow_(student.id);
  if (!mine || !mine.crew_id) return;
  const left = { ...mine, crew_id: '', name: '', banner: '', share: '', lessons: '' };
  update_('Crews', left);
  crewMemo_[student.id] = left;
  const rest = crewTeam_(mine.crew_id).filter((r) => r.student_id !== student.id);
  // Whoever stays has no open offer to share a project: the team it was made to is not the same.
  rest.forEach((r) => {
    if (rest.length !== 1 && !r.share) return;
    const next = rest.length === 1 ? { ...r, crew_id: '', name: '', banner: '', share: '' } : { ...r, share: '' };
    update_('Crews', next);
    crewMemo_[r.student_id] = next;
  });
  crewForget_([student.id, ...rest.map((r) => r.student_id)]);
  unshare_(student.id, mine.lesson_id);
}
// One shared project, made by the students themselves. The teacher asked that a team on an open
// project could choose to build one game together, as a group the teacher sets up does. It is the
// same thing underneath (a Teams row, so files, keyboards and credit all work as they do there),
// marked made_by 'students' so leaving the team can take a student back out. Everyone on the team
// has to agree, because a member's own work on that lesson is replaced by the shared game.
const SHARE_LESSONS_ = ['c6'];
// Only a project can be shared, so no other lesson costs a look at the groups.
const sharedTeam_ = (studentId, lessonId) => { if (SHARE_LESSONS_.indexOf(lessonId) < 0) return null; const t = teamOf_(studentId, lessonId); return t && t.made_by === 'students' ? t : null; };
/** Take one student out of a shared project the students made. Two are needed, so a pair ends. */
function unshare_(studentId, lessonId) {
  const team = lessonId ? sharedTeam_(studentId, lessonId) : null;
  if (!team) return;
  const members = team.members.filter((m) => m !== studentId);
  if (members.length < 2) dropTeam_(team);
  else update_('Teams', { ...team, members, holders: Object.fromEntries(Object.entries(team.holders || {}).filter(([, hold]) => hold.id !== studentId)) });
}
/**
 * Offer to build one game together, starting from `leadId`'s game; say yes by sending the same
 * lead; send '' to say no or take the offer back. When every member has said yes it is made.
 */
function shareCrew_(me, leadId) {
  const lead = String(leadId || '');
  crewStart_();
  // This one keeps the save lock, since it can make a group that several students then save into.
  // It is pressed a few times in a whole unit, on one lesson.
  return withLock_(() => {
    const mine = crewRow_(me.student.id);
    if (!mine || !mine.crew_id) throw new Error('You are not on a team.');
    if (SHARE_LESSONS_.indexOf(mine.lesson_id) < 0) throw new Error('Only a project can be shared.');
    const rows = crewTeam_(mine.crew_id);
    const ids = rows.map((r) => r.student_id);
    crewForget_(ids);
    if (!lead) { rows.forEach((r) => { if (r.share) update_('Crews', { ...r, share: '' }); }); return { shared: false }; }
    crewOpen_(me);
    if (ids.indexOf(lead) < 0) throw new Error('Pick someone on your team.');
    if (ids.some((id) => teamOf_(id, mine.lesson_id))) throw new Error('Someone on your team is already in a group for this lesson.');
    const works = metaWorks_().filter((w) => w.lesson_id === mine.lesson_id && ids.indexOf(w.student_id) >= 0 && (w.status === 'submitted' || w.status === 'approved'));
    if (works.length) throw new Error('Someone on your team has already handed this in.');
    const agreed = rows.filter((r) => r.student_id === me.student.id || r.share === lead);
    if (agreed.length < rows.length) {
      rows.forEach((r) => { const next = r.student_id === me.student.id || r.share === lead ? lead : ''; if (r.share !== next) update_('Crews', { ...r, share: next }); });
      return { shared: false, waiting: rows.length - agreed.length };
    }
    rows.forEach((r) => { if (r.share) update_('Crews', { ...r, share: '' }); });
    insert_('Teams', { id: uuid_(), class_id: me.student.class_id, lesson_id: mine.lesson_id, members: [lead, ...ids.filter((id) => id !== lead)], driver_id: '', driver_until: 0, blame: {}, started: false, doc_at: '', created_at: now_(), made_by: 'students' });
    return { shared: true };
  });
}
const classmate_ = (me, id) => {
  const found = findRows_('Students', 'id', String(id));
  const mate = found.length ? readRow_('Students', found[0]) : null;
  if (!mate || mate.class_id !== me.student.class_id || mate.id === me.student.id) throw new Error('That student is not in your class.');
  return mate;
};
const crewOpen_ = (me) => {
  const cls = rows_('Classes').find((c) => c.id === me.student.class_id);
  if (cls && cls.teams === 'off') throw new Error('Your teacher has turned teams off for now.');
};
const askLive_ = (row) => !!(row && row.ask_from && Date.now() - new Date(row.ask_at).getTime() < CREW_ASK_MS_);
/** Put two students on one team for a lesson: the one who asked keeps their team if they have one. */
function teamUp_(asker, joiner, lesson) {
  const on = (r) => (r && r.crew_id && r.lesson_id === lesson ? r : null);
  const theirs = on(crewRow_(asker.id));
  const mine = on(crewRow_(joiner.id));
  if (theirs && mine && theirs.crew_id === mine.crew_id) return;
  if ((theirs && sharedTeam_(asker.id, lesson)) || (mine && sharedTeam_(joiner.id, lesson))) throw new Error('That team is building one game together, so it cannot take anyone new.');
  const full = (id) => crewTeam_(id).length >= CREW_MAX_;
  if (theirs) {
    if (full(theirs.crew_id)) throw new Error('That team is full. A team is 2 or 3 people.');
    leaveCrewRow_(joiner);
    setCrew_(joiner, lesson, theirs.crew_id, theirs.name, theirs.banner);
  } else if (mine) {
    if (full(mine.crew_id)) throw new Error('Your team is full. A team is 2 or 3 people.');
    leaveCrewRow_(asker);
    setCrew_(asker, lesson, mine.crew_id, mine.name, mine.banner);
  } else {
    const id = uuid_();
    leaveCrewRow_(asker);
    leaveCrewRow_(joiner);
    setCrew_(asker, lesson, id);
    setCrew_(joiner, lesson, id);
  }
}
/** Ask a classmate to team up. They are on the team only once they say yes. */
function askCrew_(me, lessonId, mateId) {
  const lesson = String(lessonId);
  if (!/^[a-z]\d{1,2}$/.test(lesson)) throw new Error('Unknown lesson.');
  crewOpen_(me);
  crewStart_();
  return (() => {
    const mate = classmate_(me, mateId);
    const mine = crewRow_(me.student.id);
    // They had already asked me: asking back is a yes.
    if (askLive_(mine) && mine.ask_from === mate.id && mine.ask_lesson === lesson) {
      teamUp_(mate, me.student, lesson);
      crewSave_(me.student, { ask_from: '', ask_lesson: '', ask_at: '' });
      boardDirty_(me.student.class_id);
      return { joined: true };
    }
    const theirs = crewRow_(mate.id);
    if (theirs && theirs.crew_id && theirs.lesson_id === lesson && mine && mine.crew_id === theirs.crew_id) return { joined: true };
    if (askLive_(theirs) && theirs.ask_from !== me.student.id) throw new Error(`${mate.display_name} has another invitation to answer first.`);
    crewSave_(mate, { ask_from: me.student.id, ask_lesson: lesson, ask_at: now_() });
    crewForget_([me.student.id]);
    return { asked: true };
  })();
}
function answerCrew_(me, yes) {
  crewStart_();
  return (() => {
    const mine = crewRow_(me.student.id);
    if (!mine || !mine.ask_from) return { joined: false };
    const live = askLive_(mine);
    const from = mine.ask_from;
    const lesson = mine.ask_lesson;
    crewSave_(me.student, { ask_from: '', ask_lesson: '', ask_at: '' });
    crewForget_([from]);
    if (!yes || !live) return { joined: false };
    teamUp_(classmate_(me, from), me.student, lesson);
    return { joined: true };
  })();
}
function leaveCrew_(me) {
  crewStart_();
  leaveCrewRow_(me.student);
  return true;
}
// A team's name is shown to the class, so it is short, plain letters and numbers, and the teacher
// can clear it. The banner is three small numbers (colour, pattern, emblem) after a letter, so a cell never reads as a date.
const crewName_ = (name) => String(name == null ? '' : name).replace(/[^\p{L}\p{N} '!&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);
const crewBanner_ = (b) => (/^b\d-\d-\d{1,2}$/.test(String(b || '')) ? String(b) : '');
function nameCrew_(me, name, banner) {
  crewStart_();
  const mine = crewRow_(me.student.id);
  if (!mine || !mine.crew_id) throw new Error('You are not on a team.');
  const next = { name: crewName_(name), banner: crewBanner_(banner) };
  const rows = crewTeam_(mine.crew_id);
  rows.forEach((r) => update_('Crews', { ...r, ...next }));
  crewForget_(rows.map((r) => r.student_id));
  return next;
}
/** What a student's page asks while a lesson is open: their team, and any invitation either way. */
function myCrew_(me) {
  const key = crewKey_(me.student.id);
  try { const hit = CacheService.getScriptCache().get(key); if (hit) return JSON.parse(hit); } catch (_) { /* Read it. */ }
  crewStart_();
  const mine = crewRow_(me.student.id);
  const nameOf = (id) => { const f = findRows_('Students', 'id', id); return f.length ? readRow_('Students', f[0]).display_name : ''; };
  const out = { crew_id: (mine && mine.crew_id) || '', lesson_id: (mine && mine.crew_id && mine.lesson_id) || '', ask: null, asked: [] };
  if (askLive_(mine)) out.ask = { from: mine.ask_from, name: nameOf(mine.ask_from), lesson_id: mine.ask_lesson };
  out.asked = crewRows_('ask_from', me.student.id).filter(askLive_).map((r) => r.student_id);
  // An offer to build one game together: whose game it starts from and who has said yes.
  out.share = null;
  out.shared = false;
  if (out.crew_id && SHARE_LESSONS_.indexOf(out.lesson_id) >= 0) {
    out.shared = !!sharedTeam_(me.student.id, out.lesson_id);
    const rows = out.shared ? [] : crewTeam_(out.crew_id);
    const offer = rows.find((r) => r.share);
    if (offer) out.share = { lead: offer.share, agreed: rows.filter((r) => r.share === offer.share).map((r) => r.student_id) };
  }
  // An open invitation lapses by the clock, so the answer is kept only briefly while one is open.
  try { CacheService.getScriptCache().put(key, JSON.stringify(out), out.ask || out.asked.length || out.share ? 60 : 600); } catch (_) { /* Only a shortcut. */ }
  return out;
}
/** The teacher's controls: break a team up, take one student out, or clear a name. */
function crewAdmin_(me, classId, act) {
  ownedClass_(me, classId);
  const a = act || {};
  crewStart_();
  return (() => {
    const rows = rows_('Crews').filter((r) => r.class_id === classId && r.crew_id);
    const forget = (list) => { list.forEach((r) => { update_('Crews', { ...r, crew_id: '', name: '', banner: '', share: '', lessons: '' }); unshare_(r.student_id, r.lesson_id); }); crewForget_(list.map((r) => r.student_id)); };
    if (a.action === 'break') forget(rows.filter((r) => r.crew_id === String(a.crew_id)));
    else if (a.action === 'remove') {
      const one = rows.find((r) => r.student_id === String(a.student_id));
      if (one) { const rest = rows.filter((r) => r.crew_id === one.crew_id && r !== one); forget(rest.length === 1 ? [one, ...rest] : [one]); }
    } else if (a.action === 'rename') {
      const team = rows.filter((r) => r.crew_id === String(a.crew_id));
      team.forEach((r) => update_('Crews', { ...r, name: crewName_(a.name) }));
      crewForget_(team.map((r) => r.student_id));
    } else if (a.action === 'all') forget(rows);
    else throw new Error('Unknown action.');
    return true;
  })();
}

function arcade_(me, classId) {
  canViewClass_(me, classId);
  const students = new Map(rows_('Students').filter((s) => s.class_id === classId).map((s) => [s.id, s]));
  return metaWorks_().filter((w) => w.shared && students.has(w.student_id)).map((w) => {
    const full = fullWork_(w);
    const s = students.get(w.student_id);
    return { id: w.id, student_id: w.student_id, lesson_id: w.lesson_id, code: full.code, assets: full.assets, files: full.files, updated_at: w.updated_at, student: { display_name: s.display_name, avatar: s.avatar, game_name: s.game_name, path: s.path } };
  });
}

// The Arcade across every class of one teacher. The teacher asked for a global Arcade, grouped by
// class, with likes and a champion. The list carries no code: a game's code is fetched when it is
// played (arcadeGame_), so opening the Arcade stays a few reads however many games are shared.
// Likes come only from classmates, never from grades, and nobody can see who gave which.
function arcadeScope_(me) {
  const classes = rows_('Classes');
  const owner = me.role === 'teacher' ? me.email : ((classes.find((c) => c.id === me.student.class_id) || {}).teacher_email || '');
  const mine = classes.filter((c) => owner && c.teacher_email === owner);
  const ids = new Set(mine.map((c) => c.id));
  return { classes: mine, students: new Map(rows_('Students').filter((s) => ids.has(s.class_id)).map((s) => [s.id, s])) };
}
// A like is an ArcadeVotes row whose stars is 5; taking it back sets it to 0. Likes replaced star
// ratings, which the teacher worried could hurt: a like can only ever add.
const ARCADE_MIN_LIKES_ = 3;
/** The most-liked game overall and in each class. A tie goes to the game shared first. */
function arcadeChamps_(games) {
  const rated = games.filter((g) => g.likes >= ARCADE_MIN_LIKES_)
    .sort((x, y) => y.likes - x.likes || String(x.updated_at).localeCompare(String(y.updated_at)) || String(x.id).localeCompare(String(y.id)));
  const classes = {};
  rated.forEach((g) => { if (!classes[g.class_id]) classes[g.class_id] = g.id; });
  return { all: rated.length ? rated[0].id : '', classes };
}
/**
 * A champion keeps the badge for good, even after another game passes theirs. The Awards tab is
 * only read when the set of champions has changed since last time (a note in the cache says who
 * they were), so opening the Arcade normally writes nothing and reads nothing extra.
 */
function awardChamps_(owner, games, champs) {
  if (!owner || owner.indexOf('preview:') === 0) return;
  const by = new Map(games.map((g) => [g.id, g]));
  const want = [];
  if (champs.all) want.push({ g: by.get(champs.all), badge: 'arcade-champ', note: 'Made the most-liked game in the Arcade' });
  Object.keys(champs.classes).forEach((c) => want.push({ g: by.get(champs.classes[c]), badge: 'class-champ', note: 'Made the most-liked game in their class' }));
  const sig = want.map((w) => `${w.badge}:${w.g.student_id}`).sort().join('|');
  const key = `champs:${sheetId_}:${owner}`;
  let cache = null;
  try { cache = CacheService.getScriptCache(); if (cache.get(key) === sig) return; } catch (_) { /* Without the cache it just checks every time. */ }
  if (want.length) {
    withLock_(() => {
      const have = new Set(rows_('Awards').map((a) => `${a.badge_id}:${a.student_id}`));
      want.forEach((w) => {
        if (have.has(`${w.badge}:${w.g.student_id}`)) return;
        have.add(`${w.badge}:${w.g.student_id}`);
        insert_('Awards', { id: uuid_(), student_id: w.g.student_id, badge_id: w.badge, note: w.note, created_at: now_() });
        boardDirty_(w.g.class_id);
      });
    });
  }
  try { if (cache) cache.put(key, sig, 21600); } catch (_) { /* It will be checked again next time. */ }
}
function arcadeAll_(me) {
  const { classes, students } = arcadeScope_(me);
  const votes = rows_('ArcadeVotes').filter((v) => Number(v.stars) >= 5);
  const tally = new Map();
  votes.forEach((v) => tally.set(v.work_id, (tally.get(v.work_id) || 0) + 1));
  const myId = me.role === 'student' ? me.student.id : '';
  const mine = new Set(votes.filter((v) => v.student_id === myId).map((v) => v.work_id));
  const games = metaWorks_().filter((w) => w.shared && students.has(w.student_id)).map((w) => {
    const s = students.get(w.student_id);
    return { id: w.id, class_id: s.class_id, student_id: w.student_id, lesson_id: w.lesson_id, updated_at: w.updated_at, likes: tally.get(w.id) || 0, liked: mine.has(w.id), mine: w.student_id === myId,
      student: { display_name: s.display_name, avatar: s.avatar, game_name: s.game_name, path: s.path } };
  });
  const champs = arcadeChamps_(games);
  awardChamps_(classes.length ? classes[0].teacher_email : '', games, champs);
  return { my_class: me.role === 'student' ? me.student.class_id : '', classes: classes.map((c) => ({ id: c.id, name: c.name })), games, champion: champs.all, class_champions: champs.classes, min_likes: ARCADE_MIN_LIKES_ };
}
/** One shared game from the same teacher's classes, as a work row. Throws for anything else. */
function arcadeWork_(me, workId) {
  const found = findRows_('Works', 'id', String(workId));
  const row = found.length ? readRow_('Works', found[0]) : null;
  if (!row || !row.shared || !arcadeScope_(me).students.has(row.student_id)) throw new Error('That game is not in the Arcade.');
  return row;
}
function arcadeGame_(me, workId) {
  const full = fullWork_(arcadeWork_(me, workId));
  return { id: full.id, code: full.code, assets: full.assets, files: full.files };
}
function likeGame_(me, workId, on) {
  const work = arcadeWork_(me, workId);
  if (work.student_id === me.student.id) throw new Error('You cannot like your own game.');
  const stars = on ? 5 : 0;
  return withLock_(() => {
    const mine = findRows_('ArcadeVotes', 'student_id', me.student.id).map((r) => readRow_('ArcadeVotes', r)).find((v) => v.work_id === work.id);
    if (mine) update_('ArcadeVotes', { ...mine, stars, at: now_() });
    else if (on) insert_('ArcadeVotes', { student_id: me.student.id, work_id: work.id, stars, at: now_() });
    return { liked: !!on };
  });
}

function spriteOut_(row) {
  const full = readRow_('Sprites', row._row);
  const out = {};
  SPRITE_META.forEach((f) => { out[f] = full[f]; });
  return { ...out, data_url: unpackChunks_(full, SPRITE_CELLS) };
}

function listSprites_(me, classId) {
  canViewClass_(me, classId);
  return rows_('Sprites', SPRITE_META).filter((s) => s.class_id === classId && s.published).map(spriteOut_);
}

function mySprites_(me) {
  const mine = (s) => (me.role === 'student' ? s.student_id === me.student.id : s.teacher_email === me.email);
  return rows_('Sprites', SPRITE_META).filter(mine).map(spriteOut_);
}

function saveSprite_(me, s) {
  const dataUrl = String(s.data_url || '');
  if (!/^data:image\/(png|gif);base64,/.test(dataUrl)) throw new Error('That is not an image.');
  if (dataUrl.length > MAX_SPRITE_CHARS) throw new Error('That sprite is too big to save.');
  const name = text_(s.name, 40);
  if (!name) throw new Error('Give your sprite a name.');
  return withLock_(() => {
    let classId;
    if (me.role === 'student') classId = me.student.class_id;
    else if (s.class_id) { ownedClass_(me, s.class_id); classId = s.class_id; } else classId = '';
    const row = {
      class_id: classId, name,
      student_id: me.role === 'student' ? me.student.id : '',
      teacher_email: me.role === 'teacher' ? me.email : '',
      author_name: me.role === 'student' ? me.student.display_name : me.teacher.display_name,
      frames: Number(s.frames) || 1, w: Number(s.w) || 16, h: Number(s.h) || 16,
      published: !!s.published,
    };
    packChunks_(row, dataUrl, SPRITE_CELLS);
    const existing = s.id && rows_('Sprites', SPRITE_META).find((x) => x.id === s.id);
    if (existing) {
      const owns = me.role === 'student' ? existing.student_id === me.student.id : existing.teacher_email === me.email;
      if (!owns) throw new Error('That is not your sprite.');
      update_('Sprites', { ...row, id: existing.id, created_at: existing.created_at, _row: existing._row });
      return { id: existing.id, created_at: existing.created_at, ...spriteFields_(row), data_url: dataUrl };
    }
    const id = uuid_();
    const created = now_();
    insert_('Sprites', { ...row, id, created_at: created });
    return { id, created_at: created, ...spriteFields_(row), data_url: dataUrl };
  });
}

const spriteFields_ = (r) => { const o = {}; SPRITE_META.forEach((f) => { if (r[f] !== undefined) o[f] = r[f]; }); return o; };

// A shared song can become code in a classmate's project, so only real note names are stored.
function songData_(raw) {
  const text = String(raw || '');
  if (text.length > 3000) throw new Error('That song is too long to save.');
  let song;
  try { song = JSON.parse(text); } catch (e) { throw new Error('That is not a song.'); }
  if (!song || typeof song !== 'object') throw new Error('That is not a song.');
  const track = (t) => {
    const parts = String(t || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length > 64 || !parts.every((p) => /^(\.|[A-Ga-g][#b]?-?\d|[ksh])$/.test(p))) throw new Error('That is not a song.');
    return parts.join(' ');
  };
  return JSON.stringify({
    tempo: Math.min(240, Math.max(40, Math.round(Number(song.tempo)) || 120)),
    scale: /^\w{1,12}$/.test(String(song.scale)) ? song.scale : 'bright',
    lead: track(song.lead), bass: track(song.bass), drums: track(song.drums),
  });
}

function listSongs_(me, classId) {
  canViewClass_(me, classId);
  return rows_('Songs').filter((s) => s.class_id === classId && s.published);
}

function mySongs_(me) {
  const mine = (s) => (me.role === 'student' ? s.student_id === me.student.id : s.teacher_email === me.email);
  return rows_('Songs').filter(mine);
}

// Lesson ratings -------------------------------------------------------------------------------------
// After submitting, a student can rate a lesson and say what was confusing. It never touches grades
// or XP. The teacher gets totals for a class, never who said what.
const CONFUSING_ = ['instructions', 'where', 'code', 'errors', 'questions', 'nothing'];

function rateLesson_(me, lessonId, rating) {
  const lesson = String(lessonId);
  if (!/^[a-z]\d{1,2}$/.test(lesson)) throw new Error('Unknown lesson.');
  const r = rating || {};
  const stars = Math.round(Number(r.stars));
  if (!(stars >= 1 && stars <= 5)) throw new Error('Pick 1 to 5 stars.');
  const picked = Array.isArray(r.confusing) ? CONFUSING_.filter((k) => r.confusing.includes(k)) : [];
  const step = Math.round(Number(r.step));
  const row = {
    student_id: me.student.id, class_id: me.student.class_id, lesson_id: lesson, stars,
    confusing: picked.includes('nothing') ? ['nothing'] : picked,
    step: step >= 0 && step <= 40 && !picked.includes('nothing') ? step : -1,
    comment: text_(r.comment, 200), updated_at: now_(), hardest: text_(r.hardest, 200), better: text_(r.better, 200),
  };
  withLock_(() => {
    if (!myWorkList_(me.student.id).some((w) => w.lesson_id === lesson)) throw new Error('Start the lesson before you rate it.');
    const old = rows_('Ratings').find((x) => x.student_id === me.student.id && x.lesson_id === lesson);
    if (old) update_('Ratings', { ...row, _row: old._row });
    else insert_('Ratings', row);
  });
  return true;
}

const FLAG_REASONS_ = ['unclear', 'broken', 'hard', 'easy', 'other'];
const HELP_TTL_MS = 3600000;
const flagTarget_ = (t) => (/^(step|quiz):\d{1,2}$/.test(String(t)) ? String(t) : null);

/** Mark one step or check question as confusing, with a reason. An empty reason takes the mark back. */
function flagStep_(me, lessonId, target, reason, note) {
  const lesson = String(lessonId);
  const where = flagTarget_(target);
  if (!/^[a-z]\d{1,2}$/.test(lesson) || !where) throw new Error('Unknown lesson or step.');
  if (reason && !FLAG_REASONS_.includes(reason)) throw new Error('Pick one of the reasons.');
  withLock_(() => {
    const mine = (f) => f.student_id === me.student.id && f.lesson_id === lesson && f.target === where && f.reason !== 'help';
    const old = rows_('Flags').find(mine);
    if (!reason) { if (old) deleteRows_('Flags', mine, SCHEMA.Flags); return; }
    const row = { student_id: me.student.id, class_id: me.student.class_id, lesson_id: lesson, target: where, reason, note: text_(note, 200), at: now_() };
    if (old) update_('Flags', { ...row, _row: old._row });
    else insert_('Flags', row);
  });
  return true;
}

const myFlags_ = (me, lessonId) => rows_('Flags').filter((f) => f.student_id === me.student.id && f.lesson_id === String(lessonId) && f.reason !== 'help')
  .map((f) => ({ target: f.target, reason: f.reason }));

// "I'm stuck" ---------------------------------------------------------------------------------------
const helpOpen_ = (h) => Date.now() - new Date(h.at).getTime() < HELP_TTL_MS;

/** A lesson version from the browser: 1 unless it is a sensible number. Kept for good once work has one. */
const rev_ = (v) => { const n = Math.round(Number(v)); return n >= 1 && n <= 99 ? n : 1; };

function askHelp_(me, lessonId, step, note, rev) {
  const lesson = String(lessonId);
  if (!/^[a-z]\d{1,2}$/.test(lesson)) throw new Error('Unknown lesson.');
  const n = Math.max(0, Math.min(40, Math.round(Number(step)) || 0));
  withLock_(() => {
    const row = { student_id: me.student.id, class_id: me.student.class_id, lesson_id: lesson, step: n, note: text_(note, 140), at: now_(), helper_id: '', rev: rev_(rev) };
    const old = rows_('Help').find((h) => h.student_id === me.student.id);
    if (old) update_('Help', { ...row, _row: old._row });
    else insert_('Help', row);
    // Counted for the feedback report: which steps students needed help with.
    if (!old || !helpOpen_(old) || old.lesson_id !== lesson || old.step !== n) {
      insert_('Flags', { student_id: me.student.id, class_id: me.student.class_id, lesson_id: lesson, target: `step:${n}`, reason: 'help', note: '', at: now_() });
    }
  });
  return true;
}

function cancelHelp_(me) {
  withLock_(() => {
    // "I figured it out" with a wizard on the way counts as helped.
    rows_('Help').filter((h) => h.student_id === me.student.id && helpOpen_(h)).forEach(creditHelper_);
    deleteRows_('Help', (h) => h.student_id === me.student.id, SCHEMA.Help);
  });
  return true;
}

function myHelp_(me) {
  const row = rows_('Help').find((h) => h.student_id === me.student.id && helpOpen_(h));
  if (!row) return { open: false, helper: '' };
  const helper = row.helper_id ? rows_('Students').find((x) => x.id === row.helper_id) : null;
  return { open: true, helper: helper ? helper.display_name : '' };
}

function helpRequests_(me, classId) {
  ownedClass_(me, classId);
  const students = new Map(rows_('Students').filter((x) => x.class_id === classId).map((x) => [x.id, x]));
  return rows_('Help').filter((h) => h.class_id === classId && helpOpen_(h) && students.has(h.student_id))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((h) => ({ student_id: h.student_id, display_name: students.get(h.student_id).display_name, avatar: students.get(h.student_id).avatar, lesson_id: h.lesson_id, rev: h.rev, step: h.step, note: h.note, at: h.at }));
}

function markHelped_(me, classId, studentId) {
  ownedClass_(me, classId);
  withLock_(() => {
    rows_('Help').filter((h) => h.class_id === classId && h.student_id === String(studentId) && helpOpen_(h)).forEach(creditHelper_);
    deleteRows_('Help', (h) => h.class_id === classId && h.student_id === String(studentId), SCHEMA.Help);
  });
  return true;
}

/** Everything a class said about each lesson, added up. No names, ids, or emails leave here. */
function lessonRatings_(me, classId) {
  ownedClass_(me, classId);
  const ids = new Set(rows_('Students').filter((x) => x.class_id === classId).map((x) => x.id));
  const byLesson = new Map();
  // Steps and questions are counted by position, which means something else in another version of the
  // lesson. A student has one version of a lesson, so what they said goes with the one they were in.
  const works = metaWorks_().filter((w) => ids.has(w.student_id));
  const revs = new Map(works.map((w) => [`${w.student_id}|${w.lesson_id}`, rev_(w.rev)]));
  const of = (lessonId, studentId) => {
    const rev = revs.get(`${studentId}|${lessonId}`) || 1;
    const key = `${lessonId}@${rev}`;
    if (!byLesson.has(key)) {
      byLesson.set(key, { lesson_id: lessonId, rev, started: 0, finished: 0, count: 0, total: 0, stars: [0, 0, 0, 0, 0], confusing: {}, steps: {},
        comments: [], hardest: [], better: [], flags: {}, help: {}, quiz: {} });
    }
    return byLesson.get(key);
  };
  works.forEach((w) => {
    const t = of(w.lesson_id, w.student_id);
    t.started++;
    if (w.status !== 'in_progress') t.finished++;
    Object.keys(w.quiz_first || {}).forEach((q) => {
      if (!/^\d{1,2}$/.test(q)) return;
      const tally = t.quiz[q] || { tries: 0, missed: 0 };
      tally.tries++;
      if (!w.quiz_first[q]) tally.missed++;
      t.quiz[q] = tally;
    });
  });
  rows_('Ratings').filter((r) => r.class_id === classId).forEach((r) => {
    const t = of(r.lesson_id, r.student_id);
    t.count++;
    t.total += r.stars;
    t.stars[r.stars - 1]++;
    (r.confusing || []).forEach((k) => { t.confusing[k] = (t.confusing[k] || 0) + 1; });
    if (r.step >= 0) t.steps[r.step] = (t.steps[r.step] || 0) + 1;
    if (r.comment) t.comments.push(r.comment);
    if (r.hardest) t.hardest.push(r.hardest);
    if (r.better) t.better.push(r.better);
  });
  rows_('Flags').filter((f) => f.class_id === classId).forEach((f) => {
    const t = of(f.lesson_id, f.student_id);
    if (f.reason === 'help') { const n = f.target.split(':')[1]; t.help[n] = (t.help[n] || 0) + 1; return; }
    const tally = t.flags[f.target] || { count: 0, reasons: {}, notes: [] };
    tally.count++;
    tally.reasons[f.reason] = (tally.reasons[f.reason] || 0) + 1;
    if (f.note) tally.notes.push(f.note);
    t.flags[f.target] = tally;
  });
  return [...byLesson.values()].map(({ total, ...t }) => ({ ...t, average: t.count ? Math.round((total / t.count) * 10) / 10 : 0 }));
}

// Trail Quest ---------------------------------------------------------------------------------------
// A small adventure game students play as their character. The game itself runs in the browser.
// The server only keeps time and coins: minutes are earned by submitting lessons, a run is stamped
// when it starts, and what the browser reports is held to what that run could really have been.
const WORLD_RUN_MAX = 300;
const WORLD_COIN_MAX = 6000;
const WORLD_CHEST = 10000;
// Everything about a run except the ghost's path, which is long and only needed for a race.
const WORLD_META = ['student_id', 'class_id', 'seconds_used', 'best_coins', 'total_coins', 'runs', 'started_ms', 'run_allowed', 'run_free', 'updated_at', 'ghost_seed'];
// A path is the letter p, then 4 characters per half second: never something a Sheet reads as a number.
const WORLD_PATH = /^p([0-9a-z]{4}){1,600}$/;
const worldMode_ = (cls) => (cls && (cls.world_mode === 'earned' || cls.world_mode === 'free') ? cls.world_mode : '');
const worldMins_ = (cls) => Math.max(1, Math.min(15, Number(cls && cls.world_mins) || 5));

/** Everyone's Trail Quest rows without their recorded paths, plus the deepest floor from the end of the row. */
function worldMeta_() {
  const rows = rows_('World', WORLD_META);
  if (!rows.length) return rows;
  const deep = sheet_('World').getRange(2, SCHEMA.World.indexOf('best_floor') + 1, rows.length, 1).getValues();
  const hop = sheet_('World').getRange(2, SCHEMA.World.indexOf('hop_level') + 1, rows.length, 2).getValues();
  rows.forEach((r, i) => { r.best_floor = decode_('best_floor', deep[i][0]); r.hop_level = Number(decode_('hop_level', hop[i][0])) || 0; r.hop_score = Number(decode_('hop_score', hop[i][1])) || 0; });
  return rows;
}

function worldEarned_(student, cls) {
  const done = myWorkList_(student.id).filter((w) => w.status !== 'in_progress').length;
  return done * worldMins_(cls) * 60;
}

/** Seconds a run that was started but never reported should cost: no more than it was allowed. */
function worldPending_(row) {
  if (!row || !row.started_ms || row.run_free) return 0;
  return Math.max(0, Math.min(Math.round((Date.now() - row.started_ms) / 1000), row.run_allowed));
}

function worldState_(me) {
  const student = me.student;
  const cls = rows_('Classes').find((c) => c.id === student.class_id);
  const mode = worldMode_(cls);
  const all = worldMeta_().filter((r) => r.class_id === student.class_id);
  const mine = all.find((r) => r.student_id === student.id);
  const names = new Map(rows_('Students').filter((x) => x.class_id === student.class_id).map((x) => [x.id, x]));
  const total = all.reduce((a, r) => a + r.total_coins, 0);
  return {
    mode, mins: worldMins_(cls), run_max: WORLD_RUN_MAX,
    seconds_left: mode === 'earned' ? Math.max(0, worldEarned_(student, cls) - (mine ? mine.seconds_used : 0) - worldPending_(mine)) : 0,
    best: mine ? mine.best_coins : 0, total: mine ? mine.total_coins : 0, runs: mine ? mine.runs : 0, floor: mine ? mine.best_floor || 0 : 0,
    // Classmates see names, characters, and coins from play. Nothing here comes from grades.
    board: all.filter((r) => r.runs > 0 && names.has(r.student_id)).sort((a, b) => b.best_coins - a.best_coins).slice(0, 8)
      .map((r) => ({ id: r.student_id, display_name: names.get(r.student_id).display_name, avatar: names.get(r.student_id).avatar, best: r.best_coins, floor: r.best_floor || 0, seed: r.ghost_seed || 0 })),
    chest: { level: Math.floor(total / WORLD_CHEST) + 1, have: total % WORLD_CHEST, goal: WORLD_CHEST },
    // Peak Hopper shares the play time. Its own best level and score, and the class's best.
    hop: { level: mine ? mine.hop_level || 0 : 0, score: mine ? mine.hop_score || 0 : 0 },
    hop_board: all.filter((r) => r.hop_score > 0 && names.has(r.student_id)).sort((a, b) => b.hop_score - a.hop_score).slice(0, 8)
      .map((r) => ({ id: r.student_id, display_name: names.get(r.student_id).display_name, avatar: names.get(r.student_id).avatar, level: r.hop_level, score: r.hop_score })),
  };
}

/** Start a run. Returns how long it may last. */
function worldEnter_(me) {
  return withLock_(() => {
    const student = me.student;
    const cls = rows_('Classes').find((c) => c.id === student.class_id);
    const mode = worldMode_(cls);
    if (!mode) throw new Error('The games are closed right now.');
    const row = rows_('World').find((r) => r.student_id === student.id);
    const base = row || { student_id: student.id, class_id: student.class_id, seconds_used: 0, best_coins: 0, total_coins: 0, runs: 0 };
    const used = base.seconds_used + worldPending_(row);
    let allowed = WORLD_RUN_MAX;
    if (mode === 'earned') {
      const left = worldEarned_(student, cls) - used;
      if (left < 5) throw new Error('Finish a lesson to earn more play time.');
      allowed = Math.min(left, WORLD_RUN_MAX);
    }
    const next = { ...base, class_id: student.class_id, seconds_used: used, started_ms: Date.now(), run_allowed: allowed, run_free: mode === 'free', updated_at: now_() };
    if (row) update_('World', next);
    else insert_('World', next);
    return { run_seconds: allowed };
  });
}

/** Finish a run: bank its coins and charge its time. */
function worldRun_(me, result) {
  withLock_(() => {
    const row = rows_('World').find((r) => r.student_id === me.student.id);
    if (!row || !row.started_ms) throw new Error('That run already ended.');
    const elapsed = (Date.now() - row.started_ms) / 1000;
    const seconds = Math.max(0, Math.min(Math.round(Number(result && result.seconds) || 0), row.run_allowed, Math.ceil(elapsed) + 5));
    // Peak Hopper charges the same play time, and keeps only its own best level and score, held to
    // what the run's time allowed. Trail Quest's coins, rooms and ghost are left alone.
    if (result && result.game === 'hop') {
      const level = Math.max(1, Math.min(Math.round(Number(result.level) || 1), 1 + Math.floor(seconds / 3), 99));
      const score = Math.max(0, Math.min(Math.round(Number(result.score) || 0), 100 + seconds * 60, 99999));
      update_('World', { ...row, seconds_used: row.seconds_used + (row.run_free ? 0 : seconds), hop_level: Math.max(Number(row.hop_level) || 0, level), hop_score: Math.max(Number(row.hop_score) || 0, score),
        started_ms: 0, run_allowed: 0, run_free: false, updated_at: now_() });
      return;
    }
    // Deeper floors pay more, but nobody gets down a floor in under a few seconds.
    const coins = Math.max(0, Math.min(Math.round(Number(result && result.coins) || 0), WORLD_COIN_MAX, 40 + seconds * 20));
    const floor = Math.max(1, Math.min(Math.round(Number(result && result.floor) || 1), 1 + Math.floor(seconds / 4), 99));
    const next = {
      ...row, seconds_used: row.seconds_used + (row.run_free ? 0 : seconds), best_coins: Math.max(row.best_coins, coins), total_coins: row.total_coins + coins,
      best_floor: Math.max(row.best_floor || 0, floor), runs: row.runs + 1, started_ms: 0, run_allowed: 0, run_free: false, updated_at: now_(),
    };
    // A new best run becomes this student's ghost. A path that isn't in the right form is left out.
    const seed = Math.round(Number(result && result.seed));
    const path = String((result && result.path) || '');
    if ((coins >= row.best_coins || !row.ghost) && seed >= 1 && seed <= 999999999 && WORLD_PATH.test(path)) { next.ghost_seed = seed; next.ghost = path; }
    update_('World', next);
  });
  return worldState_(me);
}

/** Classmates' best runs in one world, to race against. Paths are only letters and digits. */
function worldGhosts_(me, seed) {
  const wanted = Math.round(Number(seed));
  const names = new Map(rows_('Students').filter((x) => x.class_id === me.student.class_id).map((x) => [x.id, x]));
  return rows_('World').filter((r) => r.class_id === me.student.class_id && r.ghost_seed === wanted && WORLD_PATH.test(r.ghost) && names.has(r.student_id))
    .sort((a, b) => b.best_coins - a.best_coins).slice(0, 5)
    .map((r) => ({ id: r.student_id, display_name: names.get(r.student_id).display_name, avatar: names.get(r.student_id).avatar, best: r.best_coins, path: r.ghost }));
}

function musicOpen_(classId) {
  const cls = rows_('Classes').find((c) => c.id === classId);
  return !!(cls && cls.music_open);
}

function saveSong_(me, s) {
  const data = songData_(s.data);
  const name = text_(s.name, 40);
  if (!name) throw new Error('Give your song a name.');
  return withLock_(() => {
    let classId;
    if (me.role === 'student' && !musicOpen_(me.student.class_id)) throw new Error('Your teacher has closed the Music Maker for now.');
    if (me.role === 'student') classId = me.student.class_id;
    else if (s.class_id) { ownedClass_(me, s.class_id); classId = s.class_id; } else classId = '';
    const row = {
      class_id: classId, name, data,
      student_id: me.role === 'student' ? me.student.id : '',
      teacher_email: me.role === 'teacher' ? me.email : '',
      author_name: me.role === 'student' ? me.student.display_name : me.teacher.display_name,
      published: !!s.published,
    };
    const existing = s.id && rows_('Songs').find((x) => x.id === s.id);
    if (existing) {
      const owns = me.role === 'student' ? existing.student_id === me.student.id : existing.teacher_email === me.email;
      if (!owns) throw new Error('That is not your song.');
      const saved = { ...row, id: existing.id, created_at: existing.created_at };
      update_('Songs', { ...saved, _row: existing._row });
      return saved;
    }
    const saved = { ...row, id: uuid_(), created_at: now_() };
    insert_('Songs', saved);
    return saved;
  });
}

function deleteSong_(me, id) {
  withLock_(() => {
    const song = rows_('Songs').find((x) => x.id === id);
    if (!song) return;
    let allowed = me.role === 'student' ? song.student_id === me.student.id : song.teacher_email === me.email;
    if (!allowed && me.role === 'teacher' && song.class_id) {
      const c = rows_('Classes').find((x) => x.id === song.class_id);
      allowed = !!c && c.teacher_email === me.email;
    }
    if (!allowed) throw new Error('That is not your song.');
    sheet_('Songs').deleteRow(song._row);
  });
}

function deleteSprite_(me, id) {
  withLock_(() => {
    const sp = rows_('Sprites', SPRITE_META).find((x) => x.id === id);
    if (!sp) return;
    let allowed = me.role === 'student' ? sp.student_id === me.student.id : sp.teacher_email === me.email;
    if (!allowed && me.role === 'teacher' && sp.class_id) {
      const c = rows_('Classes').find((x) => x.id === sp.class_id);
      allowed = !!c && c.teacher_email === me.email;
    }
    if (!allowed) throw new Error('That is not your sprite.');
    sheet_('Sprites').deleteRow(sp._row);
  });
}

// Teacher actions ---------------------------------------------------------------------------------

/** Accepts: "Ari M, ari@school.org", "Ari M <ari@school.org>", or just "ari@school.org". */
function parseRosterLine_(line) {
  const m = line.match(/[^\s,<>;]+@[^\s,<>;]+\.[^\s,<>;]+/);
  if (!m) throw new Error(`No email found in: "${line}". Use one per line, like: Ari M, ari@school.org`);
  const email = m[0].toLowerCase();
  const name = line.replace(m[0], '').replace(/[<>,;\t]/g, ' ').trim().replace(/\s+/g, ' ');
  return { email, display_name: text_(name || email.split('@')[0], 60) };
}

// Google Classroom ---------------------------------------------------------------------------------
// The app runs under the deploying teacher's account, so these calls can see that teacher's courses.
// Other teachers on this deployment must never reach them, so every route here checks ownerOnly_.

const ownerEmail_ = () => String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();

function ownerOnly_(me) {
  if (me.email !== ownerEmail_()) throw new Error('Only the teacher who set up this app can use Google Classroom here.');
}

function allPages_(fetchPage, key) {
  let items = [];
  let token;
  do {
    const page = fetchPage(token);
    items = items.concat(page[key] || []);
    token = page.nextPageToken;
  } while (token);
  return items;
}

const pageOpts_ = (token, extra) => ({ pageSize: 100, ...(extra || {}), ...(token ? { pageToken: token } : {}) });
const myCourses_ = () => allPages_((t) => Classroom.Courses.list(pageOpts_(t, { teacherId: 'me', courseStates: ['ACTIVE'] })), 'courses');
const courseRoster_ = (id) => allPages_((t) => Classroom.Courses.Students.list(id, pageOpts_(t)), 'students');

/** Classmates see this name, so keep only a last initial. */
function shortName_(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return text_(parts[0] || 'Student', 60);
  return text_(`${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}`, 60);
}

const linkFor_ = (classId) => rows_('Links').find((l) => l.class_id === classId);

/**
 * Move a student to another of the teacher's classes, inside the lock. Their work, grades, badges
 * and quiz answers are kept by student id, so they follow. Things kept by class as well (Trail
 * Quest, their sprites and songs) are moved too, or deleting the old class would take them.
 */
function moveStudent_(student, toClassId, googleId) {
  const from = student.class_id;
  update_('Students', { ...student, class_id: toClassId, google_id: googleId || student.google_id });
  ['World', 'Sprites', 'Songs'].forEach((name) => {
    const col = SCHEMA[name].indexOf('class_id') + 1;
    findRows_(name, 'student_id', student.id).forEach((r) => sheet_(name).getRange(r, col, 1, 1).setValues([[encode_('class_id', toClassId)]]));
  });
  // A team is classmates, so it does not follow a student to another class.
  crewStart_();
  leaveCrewRow_(student);
  boardDirty_(from);
  boardDirty_(toClassId);
}

/**
 * Bring one course's roster in, adding only what's new. Never removes anyone. `moves` is the
 * emails of students who have left their old course in Classroom, so may change class here.
 */
function applyRoster_(me, course, roster, moves) {
  return withLock_(() => {
    let link = rows_('Links').find((l) => l.course_id === course.id);
    let classId;
    if (link) {
      classId = link.class_id;
      ownedClass_(me, classId);
    } else {
      classId = uuid_();
      insert_('Classes', { id: classId, teacher_email: me.email, name: text_(course.name, 80), created_at: now_() });
      insert_('Links', { class_id: classId, course_id: course.id, course_name: text_(course.name, 120), synced_at: now_() });
    }
    const students = rows_('Students');
    const teachers = new Set(rows_('Teachers').map((t) => t.email));
    const seenIds = new Set();
    const result = { name: course.name, class_id: classId, added: 0, matched: 0, moved: [], skipped: [], gone: 0 };
    const classes = rows_('Classes');
    for (const entry of roster) {
      const googleId = String(entry.userId);
      const fullName = entry.profile && entry.profile.name && entry.profile.name.fullName;
      const email = String((entry.profile && entry.profile.emailAddress) || '').trim().toLowerCase();
      seenIds.add(googleId);
      if (!email) { result.skipped.push(`${shortName_(fullName)}: Classroom did not share an email`); continue; }
      if (teachers.has(email)) { result.skipped.push(`${shortName_(fullName)}: is a teacher here`); continue; }
      const existing = students.find((s) => s.email === email);
      if (existing && existing.class_id !== classId) {
        const old = classes.find((c) => c.id === existing.class_id);
        if (moves && moves.has(email) && old && old.teacher_email === me.email) {
          moveStudent_(existing, classId, googleId);
          existing.class_id = classId;
          result.moved.push(`${existing.display_name}, from ${old.name}`);
        } else result.skipped.push(`${existing.display_name}: already in ${old && old.teacher_email === me.email ? old.name : 'another class here'}`);
        continue;
      }
      if (existing) {
        if (existing.google_id !== googleId) update_('Students', { ...existing, google_id: googleId });
        result.matched++;
      } else {
        insert_('Students', { id: uuid_(), class_id: classId, email, display_name: shortName_(fullName), avatar: null, path: null, game_name: null, created_at: now_(), google_id: googleId });
        result.added++;
      }
    }
    const gone = rows_('Students').filter((s) => s.class_id === classId && s.google_id && !seenIds.has(s.google_id) && !(moves && moves.has(s.email)));
    result.gone = gone.length;
    result.gone_names = gone.map((s) => s.display_name);
    const current = rows_('Links').find((l) => l.class_id === classId);
    update_('Links', { ...current, synced_at: now_() });
    return result;
  });
}

/**
 * Bring the rosters of classes already imported up to date with Google Classroom: new students
 * are added, nobody is removed. One class, or every linked class the teacher owns. A class whose
 * course cannot be read is reported and the rest still sync. The Classroom call is made before
 * the lock is taken (applyRoster_ takes it), since nothing slow may run inside it.
 */
function syncRosters_(me, classId) {
  ownerOnly_(me);
  const mine = rows_('Classes').filter((c) => c.teacher_email === me.email && (!classId || c.id === classId));
  if (classId && !mine.length) throw new Error('That is not your class.');
  const links = rows_('Links');
  // Each course is read once, before any lock is taken. A course that cannot be read is null.
  const rosters = new Map();
  const rosterOf = (courseId) => {
    if (!rosters.has(courseId)) { try { rosters.set(courseId, courseRoster_(courseId)); } catch (e) { console.error(`roster ${courseId}: ${e && e.stack}`); rosters.set(courseId, null); } }
    return rosters.get(courseId);
  };
  const emailOf = (entry) => String((entry.profile && entry.profile.emailAddress) || '').trim().toLowerCase();
  // A student changes class here only when Classroom clearly says they left the old course: the
  // old class is one of this teacher's, was imported, and its roster was read and lacks them.
  const owned = new Set(rows_('Classes').filter((c) => c.teacher_email === me.email).map((c) => c.id));
  const students = rows_('Students');
  const moves = new Set();
  mine.forEach((c) => {
    const link = links.find((l) => l.class_id === c.id);
    const roster = link && rosterOf(link.course_id);
    (roster || []).forEach((entry) => {
      const email = emailOf(entry);
      const here = email && students.find((s) => s.email === email);
      if (!here || here.class_id === c.id || !owned.has(here.class_id)) return;
      const oldLink = links.find((l) => l.class_id === here.class_id);
      const oldRoster = oldLink && rosterOf(oldLink.course_id);
      if (oldRoster && !oldRoster.some((e) => emailOf(e) === email || String(e.userId) === String(entry.userId))) moves.add(email);
    });
  });
  return mine.map((c) => {
    const link = links.find((l) => l.class_id === c.id);
    if (!link) return { name: c.name, class_id: c.id, linked: false };
    try {
      const roster = rosterOf(link.course_id);
      if (!roster) throw new Error('Google Classroom could not be reached for this course.');
      return { ...applyRoster_(me, { id: link.course_id, name: c.name }, roster, moves), linked: true };
    } catch (e) {
      console.error(`syncRosters ${c.id}: ${e && e.stack}`);
      return { name: c.name, class_id: c.id, linked: true, error: text_(String((e && e.message) || e), 200) };
    }
  });
}

// Sending grades to Classroom. Google only lets an app grade assignments that app created, so
// Pixel Trail makes one assignment per lesson and remembers it in the GradeSync tab.
function dueParts_(date) {
  const [y, m, d] = String(date).split('-').map(Number);
  const at = new Date(y, m - 1, d, 23, 59);
  return { dueDate: { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate() }, dueTime: { hours: at.getUTCHours(), minutes: at.getUTCMinutes() } };
}

function approvedFor_(classId) {
  const students = rows_('Students').filter((s) => s.class_id === classId);
  const grades = rows_('Grades');
  return metaWorks_().filter((w) => w.status === 'approved').map((w) => {
    const student = students.find((s) => s.id === w.student_id);
    const grade = student && grades.find((g) => g.work_id === w.id);
    return grade ? { student, grade, lesson_id: w.lesson_id } : null;
  }).filter(Boolean);
}

/** Lesson numbers from the browser: [{ key: 'L6', ids: ['p1', 'a1', 's1', 'm1'] }]. */
function cleanSlots_(slots) {
  if (!Array.isArray(slots) || slots.length > 40) throw new Error('Bad request.');
  const lesson = (id) => /^[a-z]\d{1,2}$/.test(id);
  return slots.map((x) => {
    const key = String(x && x.key);
    const ids = Array.isArray(x && x.ids) ? x.ids.map(String) : [];
    // A fork (F1, F2) is one assignment for several lessons: `sets` is each road's lessons.
    if (/^F\d$/.test(key)) {
      const sets = Array.isArray(x.sets) ? x.sets.map((set) => (Array.isArray(set) ? set.map(String) : [])) : [];
      if (!sets.length || sets.length > 4 || !sets.every((set) => set.length >= 1 && set.length <= 6 && set.every(lesson))) throw new Error('Bad request.');
      return { key, ids: [].concat(...sets), sets };
    }
    if (!/^L\d{1,2}$/.test(key) || !ids.length || ids.length > 4 || !ids.every(lesson)) throw new Error('Bad request.');
    return { key, ids };
  });
}
/** Has a student finished this slot? A lesson: any of its lessons. A fork: every lesson of one road. */
const slotDone_ = (slot, has) => (slot.sets ? slot.sets.some((set) => set.every(has)) : slot.ids.some(has));
/**
 * A fork's grade is its lessons' grades added up: once the teacher has approved every lesson of the
 * fork on one road, the rubric totals of those lessons are added and scaled to the assignment's
 * points (36 points for three 12-point lessons sends exactly their sum). Nothing is sent before
 * every one is graded. The teacher asked for this so a student has one grade for the fork they
 * chose and none missing for the roads they did not take. Work on two roads takes the better road.
 */
function forkGrades_(approved, slot, points) {
  const by = new Map();
  approved.forEach((a) => {
    if (slot.ids.indexOf(a.lesson_id) < 0) return;
    if (!by.has(a.student.id)) by.set(a.student.id, { student: a.student, grades: {} });
    const had = by.get(a.student.id).grades[a.lesson_id];
    const share = a.grade.total / (a.grade.max_total || 1);
    if (!had || share > had.total / (had.max_total || 1)) by.get(a.student.id).grades[a.lesson_id] = a.grade;
  });
  const out = [];
  by.forEach(({ student, grades }) => {
    let best = null;
    slot.sets.forEach((set) => {
      if (!set.every((id) => grades[id])) return;
      const total = set.reduce((sum, id) => sum + Number(grades[id].total || 0), 0);
      const max = set.reduce((sum, id) => sum + (Number(grades[id].max_total) || 1), 0);
      const value = Math.round((total / (max || 1)) * points * 10) / 10;
      if (best === null || value > best) best = value;
    });
    if (best !== null) out.push({ student, value: best });
  });
  return out;
}
const gradesFor_ = (classId, approved, slot, points) => (slot.sets ? forkGrades_(approved, slot, points) : slotGrades_(approved, slot, points));

/** Each student's approved grade for one lesson number, scaled to the assignment's points. */
function slotGrades_(approved, slot, points) {
  const best = new Map();
  approved.filter((a) => slot.ids.includes(a.lesson_id)).forEach((a) => {
    const value = Math.round((a.grade.total / (a.grade.max_total || 1)) * points * 10) / 10;
    const prev = best.get(a.student.id);
    if (!prev || value > prev.value) best.set(a.student.id, { student: a.student, value });
  });
  return [...best.values()];
}

function gradeSyncStatus_(me, classId, slots) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) return { linked: false };
  // Dates set or changed in Classroom itself are taken in here too, so this screen, the class
  // display and students' own pages all show the date Classroom has.
  const fresh = refreshDue_(classId);
  const approved = approvedFor_(classId);
  let syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  // An assignment the teacher deleted in Classroom is forgotten here, so it can be posted again
  // with new dates. Classroom is asked outside the lock, and only a clear answer removes anything.
  // The list just read for the due dates is used, so opening a class asks Classroom once, not twice.
  const there = fresh.read ? new Set(fresh.work.map((w) => String(w.id))) : null;
  // Each assignment's grade category, as Classroom has it. Classroom lets nobody but the teacher,
  // on its own pages, choose one (the field is read-only to every app), so this can only be shown.
  const category = new Map(fresh.read ? fresh.work.map((w) => [String(w.id), (w.gradeCategory && w.gradeCategory.name) || '']) : []);
  const gone = there ? syncs.filter((g) => !there.has(String(g.coursework_id))) : goneFromClassroom_(link.course_id, syncs);
  if (gone.length) {
    const ids = gone.map((g) => g.coursework_id);
    withLock_(() => deleteRows_('GradeSync', (g) => g.class_id === classId && ids.indexOf(g.coursework_id) >= 0, SCHEMA.GradeSync));
    syncs = syncs.filter((g) => ids.indexOf(g.coursework_id) < 0);
  }
  return {
    linked: true,
    removed: gone.map((g) => g.title || g.lesson_id),
    items: cleanSlots_(slots).map((slot) => {
      const sync = syncs.find((g) => g.lesson_id === slot.key);
      const points = sync ? Number(sync.points) || 100 : 100;
      const grades = gradesFor_(classId, approved, slot, points);
      const sent = (sync && sync.sent) || {};
      return {
        key: slot.key, approved: grades.length, synced: !!sync,
        waiting: sync ? grades.filter((g) => sent[g.student.id] !== g.value).length : grades.length,
        title: sync ? sync.title : '', points: sync ? points : null, link: sync ? sync.link : '', due: sync ? sync.due : '',
        category: sync && fresh.read ? text_(category.get(String(sync.coursework_id)) || '', 80) : null,
      };
    }),
  };
}

/**
 * The assignments this app made that are no longer in the Classroom course. Drafts count as there.
 * If Classroom cannot be asked, the answer is "none": a failed request must never look like a
 * deleted assignment.
 */
function goneFromClassroom_(courseId, syncs) {
  if (!syncs.length) return [];
  try {
    const there = new Set(allPages_((t) => Classroom.Courses.CourseWork.list(courseId, pageOpts_(t, { courseWorkStates: ['PUBLISHED', 'DRAFT'] })), 'courseWork').map((w) => String(w.id)));
    return syncs.filter((g) => !there.has(String(g.coursework_id)));
  } catch (e) {
    console.warn(`COURSEWORK_LIST_FAILED: ${e && e.message}`);
    return [];
  }
}

/**
 * The course's own grade category of this name ("Classwork" unless another is given), or null.
 * Classroom's description of its API says an assignment's category is read-only to apps, so sending
 * one is an attempt and no more: the teacher's grades will not export to their SIS without a
 * category, and asked that it at least be tried on every new assignment and every old one.
 */
function gradeCategory_(courseId, name) {
  try {
    const course = Classroom.Courses.get(courseId);
    const list = (course.gradebookSettings && course.gradebookSettings.gradeCategories) || [];
    const want = String(name || 'Classwork').trim().toLowerCase();
    const hit = list.find((g) => String(g.name || '').trim().toLowerCase() === want);
    return hit ? { id: String(hit.id), name: String(hit.name) } : null;
  } catch (e) {
    console.warn(`GRADE_CATEGORY_READ_FAILED: ${e && e.message}`);
    return null;
  }
}
const inCategory_ = (work, cat) => !!(work && work.gradeCategory && cat && String(work.gradeCategory.id) === cat.id);

/** Try to put assignments already in Classroom into a grade category. Reports plainly what Classroom did. */
function setCategories_(me, classId, name) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) throw new Error('Import this course from Google Classroom first.');
  const wanted = text_(name, 60).trim() || 'Classwork';
  const cat = gradeCategory_(link.course_id, wanted);
  const out = { name: wanted, found: !!cat, set: 0, refused: 0, error: '' };
  if (!cat) return out;
  const syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  for (let i = 0; i < syncs.length; i++) {
    try {
      const got = Classroom.Courses.CourseWork.patch({ gradeCategory: { id: cat.id } }, link.course_id, syncs[i].coursework_id, { updateMask: 'gradeCategory' });
      if (inCategory_(got, cat)) out.set++; else out.refused++;
    } catch (e) {
      out.refused = syncs.length - out.set;
      out.error = text_(e && e.message, 200);
      // The same refusal would come back for every one of them, so the rest are not tried.
      break;
    }
  }
  return out;
}

/** Make named assignments in the linked Classroom course, before or after any grading. */
function createAssignments_(me, classId, items, opts) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) throw new Error('Import this course from Google Classroom first.');
  if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error('Choose up to 30 lessons.');
  const publish = !!(opts && opts.publish);
  const out = { created: 0, skipped: [], failed: [] };
  // Assignments go under one topic, named for the teacher's unit, when this script is allowed to manage topics.
  const unit = text_(opts && opts.unit, 60).replace(/[<>]/g, '').trim() || TOPIC_NAME;
  const topicId = classroomTopic_(link.course_id, unit);
  out.topic = !!topicId;
  out.unit = unit;
  out.topic_error = topicId ? '' : topicError_;
  // The grade category is asked for on every new assignment. Classroom may ignore it (see gradeCategory_),
  // so what it actually did is counted and sent back.
  const cat = gradeCategory_(link.course_id, opts && opts.category);
  out.category = { name: text_(opts && opts.category, 60).trim() || 'Classwork', found: !!cat, set: 0, ignored: 0 };
  items.forEach((it) => {
    const [slot] = cleanSlots_([it]);
    const title = text_(it.title, 150).trim();
    const points = Math.round(Number(it.points));
    const due = String(it.due || '');
    if (!title) { out.failed.push(`${slot.key}: needs a name`); return; }
    if (!(points >= 1 && points <= 1000)) { out.failed.push(`${title}: points must be 1 to 1000`); return; }
    if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) { out.failed.push(`${title}: bad due date`); return; }
    if (rows_('GradeSync').some((g) => g.class_id === classId && g.lesson_id === slot.key)) { out.skipped.push(`${title}: already in Classroom`); return; }
    try {
      const body = {
        title, description: description_(it.description), workType: 'ASSIGNMENT', state: publish ? 'PUBLISHED' : 'DRAFT', maxPoints: points,
        ...(due ? dueParts_(due) : {}),
      };
      if (topicId) body.topicId = topicId;
      // The link opens this stop for whoever clicks it: the lesson on their own road.
      const stop = stopUrl_(slot.key);
      if (stop) body.materials = [{ link: { url: stop, title: 'Open this lesson in Pixel Trail' } }];
      let created;
      if (cat) {
        // If Classroom objects to the category itself, the assignment is still made without it.
        try { created = Classroom.Courses.CourseWork.create({ ...body, gradeCategory: { id: cat.id } }, link.course_id); } catch (_) { created = null; }
      }
      if (!created) created = Classroom.Courses.CourseWork.create(body, link.course_id);
      if (cat) { if (inCategory_(created, cat)) out.category.set++; else out.category.ignored++; }
      withLock_(() => insert_('GradeSync', {
        class_id: classId, lesson_id: slot.key, coursework_id: String(created.id), link: created.alternateLink || '', due, pushed_at: '', sent: {}, title, points,
      }));
      out.created++;
    } catch (e) {
      out.failed.push(`${title}: ${text_(e && e.message, 160)}`);
    }
  });
  return out;
}

/** A description for Classroom: plain text, line breaks kept, nothing that could be read as markup. */
const DESCRIPTION_MAX = 8000;
function description_(value) {
  return String(value === null || value === undefined ? '' : value).replace(/\r/g, '').replace(/[<>]/g, '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, DESCRIPTION_MAX);
}

/** The app's address with a stop on the end, or '' when the address isn't a web link. */
function stopUrl_(key) {
  const base = String(ScriptApp.getService().getUrl() || '');
  if (!/^https:\/\//.test(base)) return '';
  return `${base}${base.indexOf('?') >= 0 ? '&' : '?'}stop=${encodeURIComponent(key)}`;
}

/**
 * The id of the course's "Pixel Trail" topic, made if it isn't there. Returns '' when the script
 * hasn't been given the Classroom topics permission, or Classroom says no: a topic is a nicety, and
 * assignments must still be created without one.
 */
const TOPIC_NAME = 'Pixel Trail';
let topicError_ = '';
function classroomTopic_(courseId, name) {
  const wanted = name || TOPIC_NAME;
  topicError_ = '';
  try {
    const found = allPages_((t) => Classroom.Courses.Topics.list(courseId, pageOpts_(t)), 'topic').find((x) => x.name === wanted);
    if (found) return String(found.topicId);
    return String(Classroom.Courses.Topics.create({ name: wanted }, courseId).topicId || '');
  } catch (e) {
    // Kept so the teacher can be told why there is no unit: once they asked for units and got none, with nothing to say why.
    topicError_ = text_(e && e.message, 200) || 'Classroom said no.';
    console.warn(`TOPIC_SKIPPED: ${topicError_}`);
    return '';
  }
}

/**
 * Put fresh descriptions on assignments this app already made, for ones created before descriptions
 * said anything about the trail or the standards. Only the description changes: never the name,
 * points, due date, or anyone's grade.
 */
function updateAssignments_(me, classId, items, opts) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) throw new Error('Import this course from Google Classroom first.');
  if (!Array.isArray(items) || !items.length || items.length > 40) throw new Error('Choose up to 40 lessons.');
  const syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  const out = { updated: 0, skipped: [], failed: [], app_only: [] };
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  // With a unit name, each assignment is also filed under that topic in Classroom.
  const unit = opts && opts.unit ? text_(opts.unit, 60).replace(/[<>]/g, '').trim() : '';
  const topicId = unit ? classroomTopic_(link.course_id, unit) : '';
  if (unit) { out.unit = unit; out.topic = !!topicId; out.topic_error = topicId ? '' : topicError_; }
  items.forEach((it) => {
    const [slot] = cleanSlots_([it]);
    const sync = syncs.find((g) => g.lesson_id === slot.key);
    const text = description_(it.description);
    if (!sync) { out.skipped.push(`${slot.key}: not in Classroom yet`); return; }
    // Each assignment can also be given its own points and due date after it is made.
    const name = sync.title || slot.key;
    const body = {};
    const mask = [];
    const keep = {};
    if (text) { body.description = text; mask.push('description'); }
    if (topicId) { body.topicId = topicId; mask.push('topicId'); }
    const title = text_(it.title, 150).trim();
    if (title) { body.title = title; mask.push('title'); keep.title = title; }
    if (it.points !== undefined && it.points !== null && it.points !== '') {
      const points = Math.round(Number(it.points));
      if (!(points >= 1 && points <= 1000)) { out.failed.push(`${name}: points must be 1 to 1000`); return; }
      body.maxPoints = points; mask.push('maxPoints'); keep.points = points;
    }
    if (it.due) {
      const due = String(it.due);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) { out.failed.push(`${name}: bad due date`); return; }
      keep.due = due;
      // Classroom refuses a due date that has passed ("Due date must be in the future"), and one
      // refused field loses the whole change. So a past date is kept here only (`due_app`), where the
      // due cards, the display and the past-due tools use it, and Classroom is sent the rest.
      if (due < today) keep.due_app = '1';
      else { Object.assign(body, dueParts_(due)); mask.push('dueDate', 'dueTime'); keep.due_app = ''; }
    }
    if (!mask.length && !keep.due_app) { out.failed.push(`${name}: nothing to write`); return; }
    try {
      try {
        if (mask.length) Classroom.Courses.CourseWork.patch(body, link.course_id, sync.coursework_id, { updateMask: mask.join(',') });
      } catch (e) {
        // The same refusal for a date this side thought was still ahead: send the rest without it.
        if (!/must be in the future/i.test(String(e && e.message)) || mask.indexOf('dueDate') < 0) throw e;
        const rest = mask.filter((f) => f !== 'dueDate' && f !== 'dueTime');
        if (rest.length) Classroom.Courses.CourseWork.patch(body, link.course_id, sync.coursework_id, { updateMask: rest.join(',') });
        keep.due_app = '1';
      }
      if (keep.due_app) out.app_only.push(name);
      // Remember the new points and date, so grades are scaled to them and the list shows them.
      if (Object.keys(keep).length) withLock_(() => { const row = rows_('GradeSync').find((g) => g.class_id === classId && g.lesson_id === slot.key); if (row) update_('GradeSync', { ...row, ...keep }); });
      out.updated++;
    } catch (e) {
      out.failed.push(`${sync.title || slot.key}: ${text_(e && e.message, 160)}`);
    }
  });
  return out;
}

/**
 * Send every approved grade that changed since the last send, to the assignments already made, and
 * return the work so the student sees the grade. The teacher asked for the return: a grade that is
 * only set stays with the teacher in Classroom until they press Return there. `returned` (the last
 * GradeSync column) remembers the grade each student's work was returned with, so work graded
 * before this existed is returned the next time grades are sent, and nothing is returned twice.
 */
function pushGrades_(me, classId, slots) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) throw new Error('Import this course from Google Classroom first.');
  const approved = approvedFor_(classId);
  const syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  const out = { sent: 0, returned: 0, corrected: 0, checked: 0, assignments: 0, skipped: [], failed: [] };
  cleanSlots_(slots).forEach((slot) => {
    const sync = syncs.find((g) => g.lesson_id === slot.key);
    if (!sync) return;
    const points = Number(sync.points) || 100;
    const sent = {};
    const back = {};
    const before = sync.sent || {};
    const given = sync.returned || {};
    const held = [];
    // Every approved grade is checked against what Classroom really holds, not against what this
    // app remembers sending: the teacher asked that the two be kept the same, and a grade changed
    // or cleared in Classroom, or a send that half failed, would otherwise never be noticed.
    const todo = gradesFor_(classId, approved, slot, points);
    if (!todo.length) return;
    let touched = false;
    let subs;
    try {
      subs = allPages_((t) => Classroom.Courses.CourseWork.StudentSubmissions.list(link.course_id, sync.coursework_id, pageOpts_(t)), 'studentSubmissions');
    } catch (e) {
      out.failed.push(`${sync.title}: ${text_(e && e.message, 160)}`);
      return;
    }
    if (!subs.length) { out.skipped.push(`${sync.title}: no students in it yet. If it is a draft, post it in Classroom first.`); return; }
    todo.forEach(({ student, value }) => {
      if (!student.google_id) { out.skipped.push(`${student.display_name}: not imported from Classroom`); return; }
      const sub = subs.find((x) => String(x.userId) === String(student.google_id));
      if (!sub) { out.skipped.push(`${student.display_name}: not in "${sync.title}"`); return; }
      const same = (n) => typeof n === 'number' && Math.abs(n - value) < 0.005;
      const gradeOk = same(sub.assignedGrade);
      // Already there and already returned: nothing to do, and nobody is notified again.
      if (gradeOk && sub.state === 'RETURNED') {
        if (before[student.id] !== value) sent[student.id] = value;
        if (given[student.id] !== value) back[student.id] = value;
        return;
      }
      touched = true;
      if (!gradeOk) {
        try {
          Classroom.Courses.CourseWork.StudentSubmissions.patch(
            { draftGrade: value, assignedGrade: value }, link.course_id, sync.coursework_id, sub.id, { updateMask: 'draftGrade,assignedGrade' });
          sent[student.id] = value;
          out.sent++;
          // This app had sent this grade before, yet Classroom held something else.
          if (before[student.id] === value) out.corrected++;
        } catch (e) {
          out.failed.push(`${student.display_name}: ${text_(e && e.message, 160)}`);
          return;
        }
      } else if (before[student.id] !== value) sent[student.id] = value;
      // Return it, so the grade reaches the student. A return that fails leaves the grade in place
      // and is tried again at the next send.
      if (returnWork_(link.course_id, sync.coursework_id, sub, student.display_name, held, true)) { back[student.id] = value; out.returned++; }
    });
    heldNotes_(sync.title || slot.key, held).forEach((x) => out.failed.push(x));
    out.unreturned = (out.unreturned || 0) + held.length;
    if (touched) out.assignments++;
    out.checked += todo.length;
    if (!Object.keys(sent).length && !Object.keys(back).length) return;
    withLock_(() => {
      const current = rows_('GradeSync').find((g) => g.class_id === classId && g.lesson_id === slot.key);
      if (current) update_('GradeSync', { ...current, sent: { ...(current.sent || {}), ...sent }, returned: { ...(current.returned || {}), ...back }, pushed_at: now_() });
    });
  });
  return out;
}

function dueTime_(work) {
  if (!work.dueDate) return null;
  const d = work.dueDate;
  const t = work.dueTime || {};
  return Date.UTC(d.year, d.month - 1, d.day, t.hours === undefined ? 23 : t.hours, t.minutes === undefined ? 59 : t.minutes);
}

function submissionState_(sub, due, now) {
  if (sub.state === 'RETURNED' && sub.assignedGrade !== undefined) return 'graded';
  if (sub.state === 'RETURNED') return 'done';
  if (sub.state === 'TURNED_IN') return sub.late ? 'late' : 'done';
  return due !== null && due < now ? 'missing' : 'assigned';
}

function classroomWork_(me, classId) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) return { linked: false };
  const now = Date.now();
  const work = allPages_((t) => Classroom.Courses.CourseWork.list(link.course_id, pageOpts_(t, { courseWorkStates: ['PUBLISHED'] })), 'courseWork');
  const subs = allPages_((t) => Classroom.Courses.CourseWork.StudentSubmissions.list(link.course_id, '-', pageOpts_(t)), 'studentSubmissions');
  const dueById = new Map(work.map((w) => [w.id, dueTime_(w)]));
  const students = rows_('Students').filter((s) => s.class_id === classId);
  const metas = metaWorks_();
  const byGoogle = new Map();
  const out = students.map((s) => {
    const row = {
      id: s.id, display_name: s.display_name, cells: {}, missing: 0,
      core_done: metas.filter((w) => w.student_id === s.id && w.status !== 'in_progress' && isCoreLesson_(w.lesson_id)).length,
    };
    if (s.google_id) byGoogle.set(s.google_id, row);
    return row;
  });
  for (const sub of subs) {
    const row = byGoogle.get(String(sub.userId));
    if (!row || !dueById.has(sub.courseWorkId)) continue;
    const state = submissionState_(sub, dueById.get(sub.courseWorkId), now);
    row.cells[sub.courseWorkId] = { state, grade: sub.assignedGrade, link: sub.alternateLink };
    if (state === 'missing') row.missing++;
  }
  const assignments = work
    .map((w) => ({ id: w.id, title: text_(w.title, 80), link: w.alternateLink, max: w.maxPoints, due: dueById.get(w.id) }))
    .sort((a, b) => (b.due || 0) - (a.due || 0));
  return { linked: true, course_name: link.course_name, assignments, students: out };
}

function studentsWithWork_(classId, metas) {
  return rows_('Students').filter((s) => s.class_id === classId).map((s) => ({
    id: s.id, display_name: s.display_name,
    works: metas.filter((w) => w.student_id === s.id).map((w) => ({ lesson_id: w.lesson_id, status: w.status, updated_at: w.updated_at, submitted_at: w.submitted_at })),
  }));
}

const paceFor_ = (classId) => {
  const row = rows_('Pace').find((p) => p.class_id === classId);
  return row ? { term_start: row.term_start, term_end: row.term_end } : null;
};

function classAlerts_(me, classId, includeClassroom) {
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  const result = { linked: !!link, course_name: link ? link.course_name : '', synced_at: link ? link.synced_at : '', students: paceAlerts_(studentsWithWork_(classId, metaWorks_()), paceFor_(classId)) };
  if (includeClassroom && link && me.email === ownerEmail_()) {
    try {
      const work = classroomWork_(me, classId);
      const levels = { behind: 0, watch: 1, ok: 2 };
      for (const s of work.students) {
        if (!s.missing) continue;
        const a = result.students.find((x) => x.id === s.id);
        a.reasons.push(`${s.missing} missing in Classroom`);
        if (s.missing >= 3) a.level = 'behind';
        else if (a.level === 'ok') a.level = 'watch';
      }
      result.students.sort((x, y) => levels[x.level] - levels[y.level] || x.done - y.done);
    } catch (e) {
      console.error(e && e.stack);
      result.classroomError = true;
    }
  }
  return result;
}

function alertLines_(me) {
  const lines = [];
  for (const c of rows_('Classes').filter((x) => x.teacher_email === me.email)) {
    const needing = classAlerts_(me, c.id, true).students.filter((s) => s.level !== 'ok');
    if (!needing.length) continue;
    lines.push(c.name);
    needing.forEach((s) => lines.push(`  ${s.display_name}: ${s.reasons.join('; ')}`));
    lines.push('');
  }
  return lines;
}

const DIGEST_HANDLER = 'dailyProgressEmail';

// Reminders for work past its due date. The teacher asked for a way to email students who have not
// handed in an assignment by its date. Nothing is sent by itself: the teacher sees who would be
// mailed and presses Send. The mail goes from the deploying teacher's account, so it is owner-only,
// and a student gets one reminder a day at most. Due dates are the ones kept in GradeSync.
function overdueFor_(classId, slots) {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const due = rows_('GradeSync').filter((g) => g.class_id === classId && /^\d{4}-\d{2}-\d{2}$/.test(String(g.due || '')) && String(g.due) < today);
  const wanted = cleanSlots_(slots).map((slot) => ({ slot, sync: due.find((g) => g.lesson_id === slot.key) })).filter((x) => x.sync);
  const students = rows_('Students').filter((s) => s.class_id === classId);
  const ids = new Set(students.map((s) => s.id));
  const done = new Set(metaWorks_().filter((w) => ids.has(w.student_id) && (w.status === 'submitted' || w.status === 'approved')).map((w) => `${w.student_id}|${w.lesson_id}`));
  const last = new Map();
  rows_('Reminders').forEach((r) => { if (ids.has(r.student_id) && String(r.at) > (last.get(r.student_id) || '')) last.set(r.student_id, String(r.at)); });
  return students.map((s) => ({
    student: s,
    mailed_at: last.get(s.id) || '',
    lessons: wanted.filter(({ slot }) => !slotDone_(slot, (id) => done.has(`${s.id}|${id}`))).map(({ slot, sync }) => ({ key: slot.key, title: sync.title || slot.key, due: String(sync.due) })),
  })).filter((x) => x.lessons.length).sort((a, b) => a.student.display_name.localeCompare(b.student.display_name));
}
const mailedToday_ = (at) => !!at && String(at).slice(0, 10) === now_().slice(0, 10);
const mailQuota_ = () => { try { return MailApp.getRemainingDailyQuota(); } catch (_) { return -1; } };

/**
 * Bring each assignment's due date in from Google Classroom. The teacher pressed the past-due
 * tools and was told nobody was past due: the app only knew dates set on its own Assignments
 * screen, so a date set or changed in Classroom itself was never seen. Classroom's date wins, a
 * date removed there is removed here, and a failed request changes nothing. Returns what it found,
 * so an empty list can say why it is empty. Only for the owner's own screens; never inside the lock.
 */
function refreshDue_(classId) {
  const link = linkFor_(classId);
  const syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  const info = { assignments: syncs.length, dated: 0, passed: 0, read: false };
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const count = (list) => { list.forEach((g) => { if (/^\d{4}-\d{2}-\d{2}$/.test(String(g.due || ''))) { info.dated++; if (String(g.due) < today) info.passed++; } }); return info; };
  if (!link || !syncs.length) return count(syncs);
  let work;
  try {
    work = allPages_((t) => Classroom.Courses.CourseWork.list(link.course_id, pageOpts_(t, { courseWorkStates: ['PUBLISHED', 'DRAFT'] })), 'courseWork');
  } catch (e) {
    console.warn(`DUE_REFRESH_FAILED: ${e && e.message}`);
    return count(syncs);
  }
  info.read = true;
  // Handed back so the caller need not ask Classroom for the same list again.
  info.work = work;
  const byId = new Map(work.map((w) => [String(w.id), w]));
  const changed = [];
  const now = syncs.map((g) => {
    const w = byId.get(String(g.coursework_id));
    if (!w) return g;
    const at = dueTime_(w);
    // Classroom's date wins when it has one. With none there, the date kept here stays: the teacher
    // once found their dates gone, and Classroom cannot hold a date that has passed. A date the
    // teacher set here because Classroom refused it (`due_app`) is left alone too.
    if (at === null || g.due_app) return g;
    const due = Utilities.formatDate(new Date(at), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    if (due === String(g.due || '')) return g;
    changed.push({ key: g.lesson_id, due });
    return { ...g, due };
  });
  if (changed.length) {
    withLock_(() => {
      const rows = rows_('GradeSync').filter((g) => g.class_id === classId);
      changed.forEach((c) => { const row = rows.find((g) => g.lesson_id === c.key); if (row) update_('GradeSync', { ...row, due: c.due }); });
    });
  }
  return count(now);
}

/** The reminder one student gets. Made in one place, so what the teacher is shown is what is sent. */
function overdueMail_(cls, x, extra, url) {
  const name = x.student.display_name;
  const many = x.lessons.length > 1;
  return {
    subject: `Pixel Trail: ${many ? `${x.lessons.length} assignments are` : 'an assignment is'} past due`,
    body: [`Hi ${name.split(' ')[0]},`, '', `You have ${many ? `${x.lessons.length} Pixel Trail assignments` : 'a Pixel Trail assignment'} past ${many ? 'their due dates' : 'its due date'}:`, '',
      ...x.lessons.map((l) => `- ${l.title} (was due ${l.due})`), '', 'Open Pixel Trail, finish the lesson and press Submit.', url, ...(extra ? ['', extra] : []), '', `Sent from ${cls.name}.`].join('\n'),
  };
}

function overdueList_(me, classId, slots) {
  ownerOnly_(me);
  const cls = ownedClass_(me, classId);
  const url = ScriptApp.getService().getUrl() || '';
  const dates = refreshDue_(classId);
  delete dates.work;
  return {
    dates,
    quota: mailQuota_(),
    students: overdueFor_(classId, slots).map((x) => ({ id: x.student.id, display_name: x.student.display_name, has_email: /@/.test(String(x.student.email || '')), mailed_today: mailedToday_(x.mailed_at), mailed_at: x.mailed_at, lessons: x.lessons,
      // The email as it will be sent (before the teacher's own note), so it can be read first.
      to: String(x.student.email || ''), ...overdueMail_(cls, x, '', url) })),
  };
}

// A placeholder grade for work that is past due and not handed in. The teacher asked for 50% to
// stand in Classroom until the work is turned in and reviewed. It only ever fills an empty grade:
// a student who has had any grade sent for that assignment is left alone, so a real grade is never
// replaced by a placeholder (a student who unsubmits approved work keeps what was sent). When the
// work is later approved, the ordinary send replaces it, because the value differs from what was
// sent. Classroom works out "Missing" by itself; an app cannot set it. Nothing here runs on a timer.
const placeholderValue_ = (points, percent) => Math.round((Number(points) || 100) * percent) / 100;
const percent_ = (p) => Math.max(0, Math.min(100, Math.round(Number(p === undefined || p === null || p === '' ? 50 : p)) || 0));
function placeholderPlan_(classId, slots, percent) {
  const syncs = rows_('GradeSync').filter((g) => g.class_id === classId);
  return overdueFor_(classId, slots).map((x) => ({
    student: x.student,
    lessons: x.lessons.map((l) => {
      const sync = syncs.find((g) => g.lesson_id === l.key);
      return { ...l, sync, value: placeholderValue_(sync.points, percent), points: Number(sync.points) || 100 };
    }).filter((l) => (l.sync.sent || {})[x.student.id] === undefined),
  })).filter((x) => x.lessons.length);
}
// Classroom sometimes refuses to return a student's work ("Precondition check failed") although the
// grade was set. The teacher got one alarming line a student, thirty at a time, with nothing to say
// why. Its description of the API does not name the cause, so the refusals are gathered into one
// calm line for each assignment that says the grade IS there and what state Classroom holds each
// student's work in, which is what will show the cause. Work already returned is not returned again.
const SUB_STATE_ = { NEW: 'never opened in Classroom', CREATED: 'not turned in', TURNED_IN: 'turned in', RETURNED: 'already returned', RECLAIMED_BY_STUDENT: 'unsubmitted by the student' };
function returnWork_(courseId, workId, sub, name, held, again) {
  if (sub.state === 'RETURNED' && !again) return true;
  try {
    Classroom.Courses.CourseWork.StudentSubmissions.return({}, courseId, workId, sub.id);
    return true;
  } catch (e) {
    held.push({ name, state: String(sub.state || ''), why: text_(e && e.message, 120) });
    return false;
  }
}
function heldNotes_(title, held) {
  if (!held.length) return [];
  const refused = held.filter((x) => /precondition/i.test(x.why));
  const notes = held.filter((x) => !/precondition/i.test(x.why)).map((x) => `${x.name}: the grade was set but the work was not returned (${x.why})`);
  if (refused.length) {
    const states = {};
    refused.forEach((x) => { const k = SUB_STATE_[x.state] || x.state || 'state unknown'; states[k] = (states[k] || 0) + 1; });
    const names = refused.slice(0, 8).map((x) => x.name).join(', ') + (refused.length > 8 ? ` and ${refused.length - 8} more` : '');
    notes.push(`${title}: the grade is in Classroom for ${refused.length === 1 ? 'this student' : `these ${refused.length} students`}, but Classroom would not return the work (${Object.keys(states).map((k) => `${states[k]} ${k}`).join(', ')}): ${names}. Nothing is lost. To return it, press Return for them in Classroom.`);
  }
  return notes;
}

function placeholderList_(me, classId, slots, percent) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  if (!linkFor_(classId)) throw new Error('Import this course from Google Classroom first.');
  const pct = percent_(percent);
  const dates = refreshDue_(classId);
  delete dates.work;
  return { dates, percent: pct, students: placeholderPlan_(classId, slots, pct).map((x) => ({ id: x.student.id, display_name: x.student.display_name, in_classroom: !!x.student.google_id, lessons: x.lessons.map((l) => ({ key: l.key, title: l.title, due: l.due, value: l.value, points: l.points })) })) };
}
function sendPlaceholders_(me, classId, slots, studentIds, opts) {
  ownerOnly_(me);
  ownedClass_(me, classId);
  const link = linkFor_(classId);
  if (!link) throw new Error('Import this course from Google Classroom first.');
  const o = opts || {};
  const pct = percent_(o.percent);
  const chosen = new Set((Array.isArray(studentIds) ? studentIds : []).map(String));
  const plan = placeholderPlan_(classId, slots, pct).filter((x) => chosen.has(x.student.id));
  const out = { sent: 0, returned: 0, skipped: [], failed: [] };
  const byKey = new Map();
  plan.forEach((x) => x.lessons.forEach((l) => { if (!byKey.has(l.key)) byKey.set(l.key, { sync: l.sync, value: l.value, who: [] }); byKey.get(l.key).who.push(x.student); }));
  byKey.forEach(({ sync, value, who }, key) => {
    let subs;
    try {
      subs = allPages_((t) => Classroom.Courses.CourseWork.StudentSubmissions.list(link.course_id, sync.coursework_id, pageOpts_(t)), 'studentSubmissions');
    } catch (e) {
      out.failed.push(`${sync.title}: ${text_(e && e.message, 160)}`);
      return;
    }
    const sent = {};
    const back = {};
    const held = [];
    who.forEach((student) => {
      if (!student.google_id) { out.skipped.push(`${student.display_name}: not imported from Classroom`); return; }
      const sub = subs.find((x) => String(x.userId) === String(student.google_id));
      if (!sub) { out.skipped.push(`${student.display_name}: not in "${sync.title}"`); return; }
      try {
        Classroom.Courses.CourseWork.StudentSubmissions.patch(
          { draftGrade: value, assignedGrade: value }, link.course_id, sync.coursework_id, sub.id, { updateMask: 'draftGrade,assignedGrade' });
        sent[student.id] = value;
        out.sent++;
      } catch (e) {
        out.failed.push(`${student.display_name}: ${text_(e && e.message, 160)}`);
        return;
      }
      if (!o.giveBack) return;
      if (returnWork_(link.course_id, sync.coursework_id, sub, student.display_name, held)) { back[student.id] = value; out.returned++; }
    });
    heldNotes_(sync.title || key, held).forEach((x) => out.failed.push(x));
    out.unreturned = (out.unreturned || 0) + held.length;
    if (!Object.keys(sent).length) return;
    withLock_(() => {
      const current = rows_('GradeSync').find((g) => g.class_id === classId && g.lesson_id === key);
      if (current) update_('GradeSync', { ...current, sent: { ...(current.sent || {}), ...sent }, returned: { ...(current.returned || {}), ...back }, pushed_at: now_() });
    });
  });
  return out;
}

// Each assignment's page in Classroom, by lesson number, for the student's "Mark as done" button.
// Only this app's own assignments, and only links that really are Classroom's.
function classLinks_(me, classId) {
  canViewClass_(me, classId);
  const key = `links:${sheetId_}`;
  let all = null;
  try { const hit = CacheService.getScriptCache().get(key); if (hit) all = JSON.parse(hit); } catch (_) { /* Read it fresh. */ }
  if (!all) {
    all = {};
    rows_('GradeSync').forEach((g) => {
      if (!/^https:\/\/classroom\.google\.com\//.test(String(g.link || ''))) return;
      (all[g.class_id] = all[g.class_id] || {})[g.lesson_id] = String(g.link);
    });
    try { const text = JSON.stringify(all); if (text.length < 90000) CacheService.getScriptCache().put(key, text, 300); } catch (_) { /* Only a shortcut. */ }
  }
  return all[classId] || {};
}

function sendOverdue_(me, classId, slots, studentIds, note) {
  ownerOnly_(me);
  const cls = ownedClass_(me, classId);
  const chosen = new Set((Array.isArray(studentIds) ? studentIds : []).map(String));
  const extra = text_(note, 300).trim();
  const url = ScriptApp.getService().getUrl() || '';
  const out = { sent: 0, skipped: [] };
  const mailed = [];
  // What each student is told is worked out here, never taken from the browser.
  for (const x of overdueFor_(classId, slots)) {
    if (!chosen.has(x.student.id)) continue;
    const name = x.student.display_name;
    if (!/@/.test(String(x.student.email || ''))) { out.skipped.push(`${name}: no email address`); continue; }
    if (mailedToday_(x.mailed_at)) { out.skipped.push(`${name}: already reminded today`); continue; }
    const quota = mailQuota_();
    if (quota === 0) { out.skipped.push(`${name}: today's email limit is used up`); continue; }
    const mail = overdueMail_(cls, x, extra, url);
    try {
      MailApp.sendEmail(x.student.email, mail.subject, mail.body);
      out.sent++;
      mailed.push({ student_id: x.student.id, class_id: classId, at: now_(), lessons: x.lessons.map((l) => l.key).join(' ') });
    } catch (e) {
      console.error(`sendOverdue ${x.student.id}: ${e && e.stack}`);
      out.skipped.push(`${name}: the email could not be sent`);
    }
  }
  if (mailed.length) withLock_(() => mailed.forEach((r) => insert_('Reminders', r)));
  return out;
}

/** Runs from a daily trigger. It's reachable from a browser, so it refuses anyone but the owner. */
function dailyProgressEmail() {
  const owner = ownerEmail_();
  const active = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (active && active !== owner) throw new Error('You do not have access to that.');
  const today = new Date();
  if (today.getDay() === 0 || today.getDay() === 6) return;
  const props = PropertiesService.getScriptProperties();
  const key = today.toISOString().slice(0, 10);
  if (props.getProperty('DIGEST_LAST') === key) return;
  props.setProperty('DIGEST_LAST', key);
  const lines = alertLines_({ role: 'teacher', email: owner });
  if (!lines.length) return;
  MailApp.sendEmail(owner, 'Pixel Trail: students who need a check-in', `${lines.join('\n')}\n${ScriptApp.getService().getUrl() || ''}`);
}

const digestOn_ = () => ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === DIGEST_HANDLER);

/** What a teacher set for today's class display. Text is limited, and standards must look like codes. */
function cleanPlan_(p) {
  const when = String(p.timer_end || '');
  return {
    day: text_(p.day, 10),
    question: text_(p.question, 200),
    focus: text_(p.focus, 300),
    standards: (Array.isArray(p.standards) ? p.standards : []).map(String).filter((c) => /^6-8\.[A-Z]+\.[a-e]\.\d$/.test(c)).slice(0, 3),
    timer_end: when && !Number.isNaN(Date.parse(when)) ? new Date(when).toISOString() : '',
    // The lesson the class display shows, when the teacher picks one. Blank means automatic.
    lesson: /^[a-z]\d{1,2}$/.test(String(p.lesson || '')) ? String(p.lesson) : '',
    // Focus mode: the lesson numbers the display shows side by side. Empty means one lesson's steps.
    lessons: [...new Set((Array.isArray(p.lessons) ? p.lessons : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60))].sort((a, b) => a - b).slice(0, 12),
  };
}

const TEACHER_ROUTES = {
  previewStart: previewStart_,
  asStudent: asStudent_,
  previewReset: previewReset_,
  translate: translate_,
  reportBug: reportBug_,
  bugReports: bugReports_,
  closeBug: closeBug_,
  dataInfo: dataInfo_,
  backupNow: backupNow_,
  dataSwitch: dataSwitch_,
  dataCombine: dataCombine_,
  listGoogleCourses: (me) => {
    ownerOnly_(me);
    const linked = new Set(rows_('Links').map((l) => l.course_id));
    return myCourses_().map((c) => ({ id: c.id, name: c.name, section: c.section || '', linked: linked.has(c.id) }));
  },
  importCourses: (me, ids) => {
    ownerOnly_(me);
    const courses = myCourses_();
    return (Array.isArray(ids) ? ids : []).map((id) => {
      const course = courses.find((c) => c.id === id);
      if (!course) throw new Error('That course was not found in your Google Classroom.');
      return applyRoster_(me, course, courseRoster_(id));
    });
  },
  syncRosters: syncRosters_,
  classroomWork: classroomWork_,
  gradeSyncStatus: gradeSyncStatus_,
  overdueList: overdueList_,
  sendOverdue: sendOverdue_,
  placeholderList: placeholderList_,
  sendPlaceholders: sendPlaceholders_,
  pushGrades: pushGrades_,
  setCategories: setCategories_,
  createAssignments: createAssignments_,
  updateAssignments: updateAssignments_,
  listTeams: listTeams_,
  saveTeams: saveTeams_,
  classAlerts: classAlerts_,
  alertSummary: (me) => Object.fromEntries(rows_('Classes').filter((c) => c.teacher_email === me.email).map((c) => {
    const list = classAlerts_(me, c.id, false).students;
    return [c.id, list.filter((s) => s.level !== 'ok').length];
  })),
  getPace: (me, classId) => { ownedClass_(me, classId); return paceFor_(classId); },
  savePace: (me, classId, pace) => withLock_(() => {
    ownedClass_(me, classId);
    const valid = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d) : '');
    const clean = { class_id: classId, term_start: valid(pace && pace.term_start), term_end: valid(pace && pace.term_end), updated_at: now_() };
    const row = rows_('Pace').find((p) => p.class_id === classId);
    if (row) update_('Pace', { ...clean, _row: row._row });
    else insert_('Pace', clean);
  }),
  getDigest: (me) => (me.email === ownerEmail_() ? { can: true, on: digestOn_() } : { can: false, on: false }),
  setDigest: (me, on) => {
    ownerOnly_(me);
    ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === DIGEST_HANDLER).forEach((t) => ScriptApp.deleteTrigger(t));
    if (on) ScriptApp.newTrigger(DIGEST_HANDLER).timeBased().everyDays(1).atHour(7).create();
  },
  getClassPlan: (me, classId) => {
    ownedClass_(me, classId);
    const row = rows_('Daily').find((d) => d.class_id === classId);
    return row ? row.plan : null;
  },
  saveClassPlan: (me, classId, plan) => withLock_(() => {
    ownedClass_(me, classId);
    const clean = cleanPlan_(plan || {});
    const row = rows_('Daily').find((d) => d.class_id === classId);
    if (row) update_('Daily', { ...row, plan: clean, updated_at: now_() });
    else insert_('Daily', { class_id: classId, plan: clean, updated_at: now_() });
    return clean;
  }),
  libraryPart: libraryPart_,
  listClasses: (me) => rows_('Classes').filter((c) => c.teacher_email === me.email),
  getClass: (me, id) => ownedClass_(me, id),
  lessonRatings: lessonRatings_,
  helpRequests: helpRequests_,
  markHelped: markHelped_,
  setStudentExtras: setStudentExtras_,
  giveXP: giveXP_,
  diagnosticResults: diagnosticResults_,
  setDiagnostic: setDiagnostic_,
  setWorld: (me, id, opts) => withLock_(() => {
    const cls = ownedClass_(me, id);
    const mode = opts && (opts.mode === 'earned' || opts.mode === 'free') ? opts.mode : '';
    const next = { ...cls, world_mode: mode, world_mins: Math.max(1, Math.min(15, Math.round(Number(opts && opts.mins) || 5))) };
    update_('Classes', next);
    return { world_mode: next.world_mode, world_mins: next.world_mins };
  }),
  crewAdmin: crewAdmin_,
  setTeamsOpen: (me, id, open) => withLock_(() => {
    const cls = ownedClass_(me, id);
    update_('Classes', { ...cls, teams: open ? '' : 'off' });
    return !!open;
  }),
  setMusicOpen: (me, id, open) => withLock_(() => {
    const cls = ownedClass_(me, id);
    update_('Classes', { ...cls, music_open: !!open });
    return !!open;
  }),
  createClass: (me, name) => withLock_(() => {
    const c = { id: uuid_(), teacher_email: me.email, name: text_(name, 80), created_at: now_() };
    if (!c.name) throw new Error('Give your class a name.');
    insert_('Classes', c);
    return c;
  }),
  deleteClass: (me, id) => withLock_(() => {
    ownedClass_(me, id);
    const ids = new Set(rows_('Students').filter((s) => s.class_id === id).map((s) => s.id));
    const workIds = new Set(metaWorks_().filter((w) => ids.has(w.student_id)).map((w) => w.id));
    deleteRows_('Grades', (g) => workIds.has(g.work_id));
    deleteRows_('Works', (w) => ids.has(w.student_id));
    deleteRows_('Awards', (a) => ids.has(a.student_id));
    deleteRows_('Sprites', (s) => s.class_id === id);
    deleteRows_('Songs', (s) => s.class_id === id);
    deleteRows_('Crews', (c) => c.class_id === id);
    rows_('Teams').filter((t) => t.class_id === id).forEach(dropTeam_);
    deleteRows_('GradeSync', (g) => g.class_id === id);
    deleteRows_('Daily', (d) => d.class_id === id);
    deleteRows_('Links', (l) => l.class_id === id);
    deleteRows_('Pace', (p) => p.class_id === id);
    deleteRows_('World', (r) => r.class_id === id);
    deleteRows_('Ratings', (r) => r.class_id === id);
    deleteRows_('Flags', (r) => r.class_id === id);
    deleteRows_('Help', (r) => r.class_id === id);
    deleteRows_('Students', (s) => s.class_id === id);
    deleteRows_('Classes', (c) => c.id === id);
  }),
  listStudents: (me, classId) => {
    ownedClass_(me, classId);
    return rows_('Students').filter((s) => s.class_id === classId).map(publicStudent_).sort((a, b) => a.display_name.localeCompare(b.display_name));
  },
  addStudents: (me, classId, lines) => withLock_(() => {
    ownedClass_(me, classId);
    const people = lines.map((l) => String(l).trim()).filter(Boolean).map(parseRosterLine_);
    const taken = new Set([...rows_('Students').map((s) => s.email), ...rows_('Teachers').map((t) => t.email)]);
    const seen = new Set();
    for (const p of people) {
      if (taken.has(p.email)) throw new Error(`${p.email} is already on a roster or is a teacher. Nothing was added.`);
      if (seen.has(p.email)) throw new Error(`${p.email} is listed twice. Nothing was added.`);
      seen.add(p.email);
    }
    return people.map((p) => {
      const s = { id: uuid_(), class_id: classId, email: p.email, display_name: p.display_name, avatar: null, path: null, game_name: null, created_at: now_() };
      insert_('Students', s);
      return { id: s.id, display_name: s.display_name, username: s.email };
    });
  }),
  removeStudent: (me, id) => withLock_(() => {
    studentOfTeacher_(me, id);
    const workIds = new Set(metaWorks_().filter((w) => w.student_id === id).map((w) => w.id));
    deleteRows_('Grades', (g) => workIds.has(g.work_id));
    deleteRows_('Works', (w) => w.student_id === id);
    deleteRows_('Awards', (a) => a.student_id === id);
    deleteRows_('Sprites', (s) => s.student_id === id, SPRITE_META);
    deleteRows_('Songs', (s) => s.student_id === id);
    deleteRows_('Contributions', (c) => c.student_id === id);
    deleteRows_('World', (r) => r.student_id === id);
    deleteRows_('Ratings', (r) => r.student_id === id);
    deleteRows_('Flags', (r) => r.student_id === id);
    deleteRows_('Help', (r) => r.student_id === id);
    deleteRows_('Crews', (r) => r.student_id === id);
    rows_('Teams').filter((t) => (t.members || []).includes(id)).forEach((t) => {
      const members = t.members.filter((m) => m !== id);
      if (members.length < 2) dropTeam_(t);
      else update_('Teams', { ...t, members, driver_id: t.driver_id === id ? '' : t.driver_id });
    });
    deleteRows_('Students', (s) => s.id === id);
  }),
  setStudentPath: (me, id, path) => withLock_(() => {
    const s = studentOfTeacher_(me, id);
    if (path && !PATHS.includes(path)) throw new Error('Unknown road.');
    update_('Students', { ...s, path: path || null });
  }),
  classBoard: classBoard_,
  classDue: classDue_,
  classLinks: classLinks_,
  // Work waiting for review in every class this teacher owns, for the Classes page. Three reads in
  // all, however many classes there are: asking classWork for each of ten classes made the page
  // wait on thirty or more reads and it stopped starting in time.
  // The teacher's term: two dates and what past-due work counts as, one for all their classes. It is
  // a small note in the script's properties, keyed by the teacher, so it is the same on any computer.
  getTerm: (me) => termOf_(me),
  saveTerm: (me, t) => {
    const all = termsAll_();
    all[me.email] = { from: day_(t && t.from), to: day_(t && t.to), missing: ['50', '0', ''].indexOf(String((t && t.missing) ?? '50')) >= 0 ? String((t && t.missing) ?? '50') : '50', set: true };
    PropertiesService.getScriptProperties().setProperty('TERMS', JSON.stringify(all));
    return all[me.email];
  },
  waitingWork: (me) => {
    const names = new Map(rows_('Classes').filter((c) => c.teacher_email === me.email).map((c) => [c.id, c.name]));
    const classOf = new Map(rows_('Students').filter((s) => names.has(s.class_id)).map((s) => [s.id, s.class_id]));
    return rows_('Works', WORK_META).filter((w) => w.status === 'submitted' && classOf.has(w.student_id))
      .map((w) => ({ id: w.id, class_id: classOf.get(w.student_id), submitted_at: w.submitted_at || w.updated_at || '' }));
  },
  classWork: (me, classId) => {
    ownedClass_(me, classId);
    const ids = new Set(rows_('Students').filter((s) => s.class_id === classId).map((s) => s.id));
    const grades = rows_('Grades');
    return metaWorks_().filter((w) => ids.has(w.student_id)).map((w) => ({ ...stripWorkMeta_(w), grade: gradeFor_(w.id, grades) }));
  },
  getWorkFull: (me, id) => {
    const w = metaWorks_().find((x) => x.id === id);
    if (!w) return null;
    const s = studentOfTeacher_(me, w.student_id);
    const team = teamOf_(w.student_id, w.lesson_id);
    return { ...fullWork_(w), grade: gradeFor_(id, rows_('Grades')), student: publicStudent_(s), team: team ? teamSummary_(team, rows_('Students'), rows_('Contributions')) : null };
  },
  saveGrade: (me, id, g) => withLock_(() => {
    const meta = metaWorks_().find((x) => x.id === id);
    if (!meta) throw new Error('That work was not found.');
    studentOfTeacher_(me, meta.student_id);
    if (!['approved', 'returned', 'submitted'].includes(g.status)) throw new Error('Unknown status.');
    const grade = { scores: g.scores || {}, total: Number(g.total) || 0, max_total: Number(g.max_total) || 0, feedback: text_(g.feedback, 4000), graded_at: now_() };
    const write = (workMeta) => {
      const row = { ...grade, work_id: workMeta.id };
      const existing = rows_('Grades').find((x) => x.work_id === workMeta.id);
      if (existing) update_('Grades', { ...row, _row: existing._row });
      else insert_('Grades', row);
      update_('Works', { ...readRow_('Works', workMeta._row), status: g.status });
    };
    write(meta);
    if (g.to_team) {
      const team = teamOf_(meta.student_id, meta.lesson_id);
      if (team) metaWorks_().filter((w) => team.members.includes(w.student_id) && w.lesson_id === meta.lesson_id && w.id !== id && w.status === 'submitted').forEach(write);
    }
  }),
  giveAward: (me, studentId, badgeId, note) => withLock_(() => {
    studentOfTeacher_(me, studentId);
    deleteRows_('Awards', (a) => a.student_id === studentId && a.badge_id === badgeId, SCHEMA.Awards);
    insert_('Awards', { id: uuid_(), student_id: studentId, badge_id: text_(badgeId, 40), note: text_(note, 140), created_at: now_() });
  }),
  arcade: arcade_,
  arcadeAll: arcadeAll_,
  arcadeGame: arcadeGame_,
  teacherUnshare: (me, id) => withLock_(() => {
    const meta = metaWorks_().find((x) => x.id === id);
    if (!meta) return;
    studentOfTeacher_(me, meta.student_id);
    update_('Works', { ...readRow_('Works', meta._row), shared: false });
  }),
  listSprites: listSprites_,
  mySprites: mySprites_,
  saveSprite: saveSprite_,
  deleteSprite: deleteSprite_,
  listSongs: listSongs_,
  mySongs: mySongs_,
  saveSong: saveSong_,
  deleteSong: deleteSong_,
};

// Student actions: these only ever touch the student making the request ----------------------------

/** Extra code files in a project: at most 8, with safe names. */
function cleanFiles_(files) {
  const out = {};
  Object.keys(files && typeof files === 'object' ? files : {}).slice(0, 8).forEach((name) => {
    if (/^[A-Za-z_][\w-]*\.js$/.test(name) && name !== 'sketch.js') out[name] = String(files[name]);
  });
  return out;
}

// Group projects -----------------------------------------------------------------------------------
// Members share one project. Each file has its own keyboard, so group members work at the same time
// in different files, and nobody can overwrite a file someone else is editing. The server decides
// who holds each file and credits each line, so a browser can't claim someone else's work.
const TEAM_HOLD_MS = 180000;
const ROAD_OF_ = { p: 'platformer', a: 'adventure', s: 'arcade', m: 'mind' };
const EMPTY_DOC_ = '{"code":"","assets":{},"files":{}}';
/** The group a student is in for a lesson, if any. Most classes have no groups, and that is remembered so a save doesn't read the tab to find out. */
function teamOf_(studentId, lessonId) {
  const key = `teams_none:${sheetId_}`;
  try { if (CacheService.getScriptCache().get(key) === '1') return undefined; } catch (_) { /* Read the tab. */ }
  const teams = rows_('Teams');
  if (!teams.length) { try { CacheService.getScriptCache().put(key, '1', 600); } catch (_) { /* Only a shortcut. */ } }
  return teams.find((t) => t.lesson_id === lessonId && (t.members || []).includes(studentId));
}
const MAIN_FILE_ = 'sketch.js';
/** Who is editing each file right now: { 'sketch.js': studentId }. Holds lapse after TEAM_HOLD_MS. */
function holdersNow_(team) {
  const out = {};
  for (const [file, hold] of Object.entries(team.holders || {})) if (hold && Number(hold.until) > Date.now()) out[file] = hold.id;
  return out;
}
const holdsAny_ = (team, studentId) => Object.values(holdersNow_(team)).includes(studentId);
/** Renew every file this student holds. */
function renewHolds_(team, studentId) {
  const holders = {};
  const until = Date.now() + TEAM_HOLD_MS;
  for (const [file, id] of Object.entries(holdersNow_(team))) holders[file] = { id, until: id === studentId ? until : team.holders[file].until };
  return holders;
}
const readDoc_ = (meta) => JSON.parse(unpackChunks_(readRow_('Works', meta._row), WORK_CELLS) || EMPTY_DOC_);
const docFiles_ = (doc) => ({ 'sketch.js': String(doc.code || ''), ...(doc.files || {}) });
/** Line credit has to fit in one cell. A project too long for that simply stops tracking lines. */
const safeBlame_ = (blame) => (JSON.stringify(blame).length > CELL_CHUNK ? {} : blame);

function teamDoc_(team) {
  const metas = metaWorks_();
  // A project the students chose to share starts from the game they picked (the first member's),
  // not from whichever member happened to have saved this lesson first.
  const from = team.made_by === 'students' && !team.started ? team.members.slice(0, 1) : team.members;
  for (const id of from) {
    const meta = metas.find((w) => w.student_id === id && w.lesson_id === team.lesson_id);
    if (meta) {
      const doc = readDoc_(meta);
      if (doc.code) return doc;
    }
  }
  return null;
}

/** Copy the shared code to each member's own record, so grading and later lessons work as usual. */
function mirrorDoc_(team, docText, skipId, rev) {
  const metas = metaWorks_();
  team.members.filter((id) => id !== skipId).forEach((id) => {
    const meta = metas.find((w) => w.student_id === id && w.lesson_id === team.lesson_id);
    if (meta && meta.status === 'approved') return;
    const row = meta ? readRow_('Works', meta._row) : { id: uuid_(), student_id: id, lesson_id: team.lesson_id, status: 'in_progress', stretch_done: 0, reflection: '', checks_passed: 0, checks_total: 0, quiz_right: 0, quiz_total: 0, auto_ok: false, shared: false, submitted_at: null, updated_at: now_(), rev: rev_(rev) };
    packChunks_(row, docText, WORK_CELLS);
    if (meta) update_('Works', row);
    else insert_('Works', row);
  });
}

function creditMember_(team, studentId, change) {
  const row = rows_('Contributions').find((c) => c.team_id === team.id && c.student_id === studentId);
  const base = row || { team_id: team.id, lesson_id: team.lesson_id, student_id: studentId, saves: 0, added: 0, removed: 0, last_at: '', note: '' };
  const next = { ...base, ...change(base) };
  if (row) update_('Contributions', next);
  else insert_('Contributions', next);
}

function teamFor_(me, lessonId, prevByPath, opts) {
  const options = opts || {};
  const id = me.student.id;
  let team = teamOf_(id, lessonId);
  if (!team) return null;
  if (options.beat && holdsAny_(team, id)) {
    withLock_(() => {
      const fresh = teamOf_(id, lessonId);
      if (fresh && holdsAny_(fresh, id)) update_('Teams', { ...fresh, holders: renewHolds_(fresh, id) });
    });
    team = teamOf_(id, lessonId);
  }
  const students = rows_('Students');
  const lead = students.find((s) => s.id === team.members[0]);
  const mine = rows_('Contributions').find((c) => c.team_id === team.id && c.student_id === id);
  const view = {
    id: team.id, lesson_id: team.lesson_id, started: team.started, doc_at: team.doc_at, holders: holdersNow_(team), made_by: team.made_by || '',
    lead_path: lead ? lead.path : null, my_note: mine ? mine.note : '',
    members: team.members.map((m) => ({ id: m, display_name: (students.find((s) => s.id === m) || {}).display_name || '' })),
  };
  if (options.stamp && options.stamp === team.doc_at) return { ...view, same: true };
  let doc = teamDoc_(team);
  if (!doc && lead && prevByPath && prevByPath[lead.path]) {
    const prev = metaWorks_().find((w) => w.student_id === lead.id && w.lesson_id === String(prevByPath[lead.path]));
    if (prev) doc = readDoc_(prev);
  }
  return { ...view, doc };
}

/** Start editing one file of the group project. Anyone can take a file nobody else is editing. */
function takeKeyboard_(me, lessonId, base, file) {
  const id = me.student.id;
  const name = String(file || MAIN_FILE_);
  if (name !== MAIN_FILE_ && !/^[A-Za-z_][\w-]*\.js$/.test(name)) throw new Error('That is not a file in this project.');
  withLock_(() => {
    const team = teamOf_(id, lessonId);
    if (!team) throw new Error('You are not in a group for this lesson.');
    const holders = holdersNow_(team);
    const other = holders[name];
    if (other && other !== id) throw new Error('Someone else is editing that file. Pick another file, or ask them to let go.');
    const next = { ...team, holders: { ...renewHolds_(team, id), [name]: { id, until: Date.now() + TEAM_HOLD_MS } } };
    if (!team.started) {
      next.started = true;
      let doc = teamDoc_(team);
      if (!doc && base) {
        doc = { code: String(base.code || ''), assets: base.assets || {}, files: cleanFiles_(base.files) };
        const docText = JSON.stringify(doc);
        if (docText.length > MAX_WORK_CHARS) throw new Error('This project is too big to save. Try removing an image.');
        mirrorDoc_(team, docText, null);
      }
      // Whatever the group starts from counts as starter code, not as anyone's contribution.
      if (doc) { next.blame = safeBlame_(attribute_({}, {}, docFiles_(doc), 0).blame); next.doc_at = now_(); }
    }
    update_('Teams', next);
  });
  return teamFor_(me, lessonId, null, {});
}

/** Stop editing one file, or every file when none is named. */
function passKeyboard_(me, lessonId, file) {
  withLock_(() => {
    const team = teamOf_(me.student.id, lessonId);
    if (!team) return;
    const holders = {};
    for (const [name, hold] of Object.entries(team.holders || {})) {
      if (hold.id === me.student.id && (!file || name === file)) continue;
      holders[name] = hold;
    }
    update_('Teams', { ...team, holders });
  });
}

/**
 * A group member's save, merged into the shared project: files they hold take their version, a
 * file they just made becomes theirs, and every other file keeps the group's version.
 * Returns { doc, holders, rejected } where rejected says they changed a file they don't hold.
 */
function mergeTeamDoc_(team, current, incoming, studentId) {
  const holders = holdersNow_(team);
  const until = Date.now() + TEAM_HOLD_MS;
  const nextHolds = renewHolds_(team, studentId);
  const before = docFiles_(current);
  const mine = docFiles_(incoming);
  const out = {};
  let rejected = false;
  for (const name of new Set([...Object.keys(before), ...Object.keys(mine)])) {
    const held = holders[name];
    if (held === studentId) { if (mine[name] !== undefined) out[name] = mine[name]; continue; }
    if (before[name] === undefined && !held && mine[name] !== undefined) {
      out[name] = mine[name];
      nextHolds[name] = { id: studentId, until };
      continue;
    }
    if (before[name] !== undefined) out[name] = before[name];
    if (mine[name] !== before[name]) rejected = true;
  }
  const { [MAIN_FILE_]: code, ...files } = out;
  return { doc: { code: code || '', assets: { ...(current.assets || {}), ...(incoming.assets || {}) }, files: cleanFiles_(files) }, holders: nextHolds, rejected };
}

function teamSummary_(team, students, contribs) {
  const shares = lineShares_(team.blame || {});
  return {
    id: team.id, lesson_id: team.lesson_id, starter_lines: shares[0] || 0,
    members: team.members.map((id, i) => {
      const c = contribs.find((x) => x.team_id === team.id && x.student_id === id) || {};
      return { id, display_name: (students.find((s) => s.id === id) || {}).display_name || '', lines: shares[i + 1] || 0, saves: c.saves || 0, added: c.added || 0, removed: c.removed || 0, note: c.note || '' };
    }),
  };
}

function listTeams_(me, classId) {
  ownedClass_(me, classId);
  const students = rows_('Students');
  const contribs = rows_('Contributions');
  return rows_('Teams').filter((t) => t.class_id === classId).map((t) => teamSummary_(t, students, contribs));
}

function dropTeam_(team) {
  deleteRows_('Contributions', (c) => c.team_id === team.id);
  deleteRows_('Teams', (t) => t.id === team.id);
}

function saveTeams_(me, classId, lessonId, groups) {
  const lesson = String(lessonId);
  if (!/^[a-z]\d{1,2}$/.test(lesson)) throw new Error('Unknown lesson.');
  return withLock_(() => {
    ownedClass_(me, classId);
    const roster = rows_('Students').filter((s) => s.class_id === classId);
    const seen = new Set();
    const road = /^[pasm]\d/.test(lesson) ? ROAD_OF_[lesson[0]] : null;
    const clean = (Array.isArray(groups) ? groups : []).map((g) => {
      const ids = (Array.isArray(g) ? g : []).map(String);
      if (ids.length < 2 || ids.length > 3) throw new Error('Every group needs 2 or 3 students.');
      ids.forEach((id) => {
        const s = roster.find((x) => x.id === id);
        if (!s) throw new Error('That student is not in this class.');
        if (seen.has(id)) throw new Error(`${s.display_name} is in two groups.`);
        if (road && s.path !== road) throw new Error(`${s.display_name} is on a different road, so they can't join this lesson.`);
        seen.add(id);
      });
      return ids;
    });
    const key = (ids) => [...ids].sort().join(',');
    const wanted = new Set(clean.map(key));
    const current = rows_('Teams').filter((t) => t.class_id === classId && t.lesson_id === lesson);
    // A group that didn't change keeps its record of who did what.
    current.filter((t) => !wanted.has(key(t.members))).forEach(dropTeam_);
    const kept = new Set(current.map((t) => key(t.members)));
    clean.filter((ids) => !kept.has(key(ids))).forEach((members) => {
      insert_('Teams', { id: uuid_(), class_id: classId, lesson_id: lesson, members, driver_id: '', driver_until: 0, blame: {}, started: false, doc_at: '', created_at: now_() });
    });
  });
}

/** First tries on check questions are kept once: a later answer never replaces the first. */
function claims_(had, sent) {
  const all = [...(Array.isArray(had) ? had : []), ...(Array.isArray(sent) ? sent : [])].map((n) => Math.round(Number(n))).filter((n) => n >= 0 && n <= 40);
  return all.filter((n, i) => all.indexOf(n) === i).sort((a, b) => a - b).slice(0, 41);
}
function firstTries_(had, sent) {
  const out = {};
  Object.keys(sent && typeof sent === 'object' ? sent : {}).slice(0, 20).forEach((k) => { if (/^\d{1,2}$/.test(k)) out[k] = !!sent[k]; });
  return { ...out, ...(had || {}) };
}

function saveMyWork_(me, lessonId, patch, extra) {
  if (!/^[a-z]\d{1,2}$/.test(String(lessonId))) throw new Error('Unknown lesson.');
  const docText = JSON.stringify({ code: String(patch.code === undefined ? '' : patch.code), assets: patch.assets || {}, files: cleanFiles_(patch.files) });
  if (docText.length > MAX_WORK_CHARS) throw new Error('This project is too big to save. Try removing an image.');
  return withLock_(() => {
    const existing = myWorkRow_(me.student.id, lessonId);
    // A first save puts a new lesson on the class board.
    if (!existing) boardDirty_(me.student.class_id);
    if (existing && existing.status === 'approved') throw new Error('This lesson was approved. Ask your teacher to reopen it.');
    // The version it was started in stays with it, or a student's place, answers and marked steps would
    // all point at the wrong things. A page opened before versions existed sends none: the first one.
    const rev = rev_(existing ? existing.rev : patch.rev);
    let written = docText;
    let lostTurn = false;
    const team = teamOf_(me.student.id, lessonId);
    if (team) {
      const contribution = patch.contribution === undefined ? undefined : text_(patch.contribution, 2000);
      if (extra && extra.status === 'submitted' && !String(contribution || '').trim()) throw new Error('Write what each person in your group did before you submit.');
      const current = existing ? readDoc_(existing) : JSON.parse(EMPTY_DOC_);
      const currentText = JSON.stringify(current);
      if (patch.code !== undefined) {
        const merged = mergeTeamDoc_(team, current, JSON.parse(docText), me.student.id);
        const mergedText = JSON.stringify(merged.doc);
        if (mergedText.length > MAX_WORK_CHARS) throw new Error('This project is too big to save. Try removing an image.');
        const next = { ...team, holders: merged.holders };
        if (mergedText !== currentText) {
          const who = team.members.indexOf(me.student.id) + 1;
          const credit = attribute_(docFiles_(current), team.blame || {}, docFiles_(merged.doc), who);
          mirrorDoc_(team, mergedText, me.student.id, rev);
          next.blame = safeBlame_(credit.blame);
          next.doc_at = now_();
          creditMember_(team, me.student.id, (c) => ({ saves: c.saves + 1, added: c.added + credit.added, removed: c.removed + credit.removed, last_at: now_() }));
        }
        update_('Teams', next);
        written = mergedText;
        // Their browser tried to change a file someone else holds: it should catch up with the group.
        lostTurn = merged.rejected;
      } else {
        written = currentText;
      }
      if (contribution !== undefined) creditMember_(team, me.student.id, () => ({ note: contribution }));
    }
    const row = {
      ...(existing || { id: uuid_(), student_id: me.student.id, lesson_id: lessonId, status: 'in_progress', shared: false, submitted_at: null }),
      stretch_done: Math.max(0, Math.min(3, Number(patch.stretch_done) || 0)),
      reflection: text_(patch.reflection, 4000),
      checks_passed: Math.max(0, Math.min(40, Math.round(Number(patch.checks_passed) || 0))),
      checks_total: Number(patch.checks_total) || 0,
      quiz_right: Number(patch.quiz_right) || 0,
      quiz_total: Number(patch.quiz_total) || 0,
      auto_ok: !!patch.auto_ok,
      // How far through the lesson's steps the student has got, for the class display.
      quiz_first: firstTries_(existing && existing.quiz_first, patch.quiz_first),
      // Steps the student marked done themselves, because a check can be wrong. Kept once marked.
      claimed: claims_(existing && existing.claimed, patch.claimed),
      // It never goes back: a page left open in another tab must not undo progress.
      step_at: Math.max(existing ? Number(existing.step_at) || 0 : 0, Math.min(40, Math.round(Number(patch.step_at) || 0))),
      updated_at: now_(),
      rev,
      ...(extra || {}),
    };
    packChunks_(row, written, WORK_CELLS);
    if (existing) update_('Works', row);
    else insert_('Works', row);
    const out = {};
    [...WORK_META, ...WORK_TAIL].forEach((f) => { out[f] = row[f]; });
    const saved = JSON.parse(written);
    return { ...out, code: saved.code, assets: saved.assets, files: saved.files, team_lost: lostTurn };
    // A routine autosave steps aside quickly when the app is busy and tries again later, leaving the
    // lock for the things someone is waiting on, like a submit.
  }, extra ? 20000 : 6000);
}

// Backups and recovery ---------------------------------------------------------------------------
// Only the teacher who deployed the app can see where its data lives, copy it, or move it.

const BACKUP_EVERY_DAYS = 1;
const RANK_ = { in_progress: 1, submitted: 2, approved: 3 };

function dataOwner_(me) {
  if (me.role !== 'teacher' || me.email !== ownerEmail_()) throw new Error('Only the teacher who set up this app can manage its data.');
}

/** Copy the whole Sheet into the teacher's Drive. Never while holding the save lock: a copy is slow. */
function backup_(ss) {
  const props = PropertiesService.getScriptProperties();
  // The try is noted first, so a copy that fails is not tried again on every visit that day.
  props.setProperty('LAST_BACKUP', String(Date.now()));
  const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  // Every copy is named as a backup, so it is never mistaken for the Sheet the app really uses.
  // The app has no access to Drive files, so it cannot delete a backup or the original: old
  // backups stay until the teacher removes them.
  let copy;
  try {
    copy = ss.copy(`Pixel Trail Backup ${day}`);
  } catch (e) {
    props.setProperty('BACKUP_ERROR', JSON.stringify({ day, message: String(e && e.message ? e.message : e).slice(0, 300) }));
    throw e;
  }
  props.setProperty('BACKUP_ERROR', '');
  props.setProperty('BACKUP_OK', day);
  const list = parseList_(props.getProperty('BACKUPS'));
  list.push({ id: copy.getId(), url: copy.getUrl(), day });
  props.setProperty('BACKUPS', JSON.stringify(list.slice(-8)));
  return list.slice(-8);
}

/** At most one backup a day, made when the owner opens the app. A backup must never break the app. */
function maybeBackup_() {
  try {
    const last = Number(PropertiesService.getScriptProperties().getProperty('LAST_BACKUP') || 0);
    if (Date.now() - last < (BACKUP_EVERY_DAYS - 0.3) * 864e5) return;
    backup_(db_());
  } catch (e) {
    console.warn(`BACKUP_FAILED: ${e && e.message}`);
  }
}

const countRows_ = (ss, name) => { const sh = ss.getSheetByName(name); return sh ? Math.max(0, sh.getLastRow() - 1) : 0; };

function dataInfo_(me) {
  dataOwner_(me);
  const ss = db_();
  const props = PropertiesService.getScriptProperties();
  return {
    id: ss.getId(), name: ss.getName(), url: ss.getUrl(),
    classes: countRows_(ss, 'Classes'), students: countRows_(ss, 'Students'), works: countRows_(ss, 'Works'),
    backups: parseList_(props.getProperty('BACKUPS')).reverse(),
    backup_ok: props.getProperty('BACKUP_OK') || '',
    backup_error: (() => { try { return JSON.parse(props.getProperty('BACKUP_ERROR') || 'null'); } catch (_) { return null; } })(),
    history: parseList_(props.getProperty('DATA_SHEET_HISTORY')).reverse(),
  };
}

function backupNow_(me) {
  dataOwner_(me);
  backup_(db_());
  return dataInfo_(me);
}

/** Open a Sheet the teacher pasted a link to, and check it really is Pixel Trail data. */
function otherSheet_(link) {
  const text = String(link || '').trim();
  const m = text.match(/\/d\/([\w-]{20,})/) || text.match(/^([\w-]{20,})$/);
  if (!m) throw new Error('Paste the link to a Google Sheet.');
  let ss;
  try { ss = SpreadsheetApp.openById(m[1]); } catch (e) { throw new Error('That Sheet could not be opened. Check the link, and that it is in your Drive.'); }
  for (const name of ['Classes', 'Students']) {
    const sh = ss.getSheetByName(name);
    const head = sh && sh.getLastRow() >= 1 ? sh.getRange(1, 1, 1, 3).getValues()[0].map(String) : [];
    if (SCHEMA[name].slice(0, 3).some((f, i) => head[i] !== f)) throw new Error('That Sheet is not Pixel Trail data: it has no ' + name + ' tab.');
  }
  return ss;
}

/** Use a different Sheet from now on. Nothing is copied or deleted: the old one stays where it is. */
function dataSwitch_(me, link) {
  dataOwner_(me);
  const ss = otherSheet_(link);
  withLock_(() => rememberSheet_(ss.getId()));
  spreadsheet_ = ss;
  boardEpoch_(true);
  return dataInfo_(me);
}

/** A tab as plain rows of cell text, exactly as stored, read by position like everything else here. */
function rawRows_(ss, name) {
  const sh = ss.getSheetByName(name);
  const last = sh ? sh.getLastRow() : 0;
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, SCHEMA[name].length).getValues().map((r) => r.map((c) => String(c)));
}

/**
 * Work out what bringing another Sheet in would add or improve. Nothing here removes anything.
 * A student is the same person when their email matches; they keep the best of each lesson.
 */
function combinePlan_(src, countersToo) {
  const here = db_();
  const at = (name, f) => SCHEMA[name].indexOf(f);
  const plan = { add: {}, set: [], counts: { classes: 0, students: 0, same_students: 0, lessons: 0, better_lessons: 0, other: 0 } };
  const add = (name, row, what) => { (plan.add[name] = plan.add[name] || []).push(row); plan.counts[what || 'other']++; };
  const cur = {};
  const from = {};
  Object.keys(SCHEMA).forEach((n) => { cur[n] = rawRows_(here, n); from[n] = rawRows_(src, n); });
  const withCell = (row, i, v) => { const out = row.slice(); out[i] = v; return out; };

  const teachers = new Set(cur.Teachers.map((t) => t[0]));
  from.Teachers.forEach((t) => { if (!teachers.has(t[0])) { teachers.add(t[0]); add('Teachers', t); } });

  // Classes: the same id, or else the same teacher and name (a class that was made again by hand).
  const classTo = new Map();
  const classIds = new Set(cur.Classes.map((c) => c[0]));
  from.Classes.forEach((c) => {
    const twin = cur.Classes.find((x) => x[1] === c[1] && x[2] === c[2]);
    if (classIds.has(c[0])) classTo.set(c[0], c[0]);
    else if (twin) classTo.set(c[0], twin[0]);
    else { classTo.set(c[0], c[0]); classIds.add(c[0]); add('Classes', c, 'classes'); }
  });
  const toClass = (id) => classTo.get(id) || id;

  const latest = (works, sid) => works.reduce((m, w) => (w[1] === sid && w[at('Works', 'updated_at')] > m ? w[at('Works', 'updated_at')] : m), '');
  const studentTo = new Map();
  const byEmail = new Map(cur.Students.map((x, i) => [x[2], { row: i + 2, vals: x }]));
  from.Students.forEach((st) => {
    const twin = byEmail.get(st[2]);
    if (!twin) {
      if (teachers.has(st[2])) return;
      studentTo.set(st[0], st[0]);
      add('Students', withCell(st, 1, toClass(st[1])), 'students');
      return;
    }
    studentTo.set(st[0], twin.vals[0]);
    plan.counts.same_students++;
    // They stay in the class they used most recently.
    const there = toClass(st[1]);
    if (there !== twin.vals[1] && latest(from.Works, st[0]) > latest(cur.Works, twin.vals[0])) plan.set.push({ name: 'Students', row: twin.row, vals: withCell(twin.vals, 1, there) });
  });
  const known = (id) => studentTo.has(id);
  const toStudent = (id) => studentTo.get(id);

  // Lessons: add the ones only the other Sheet has, and keep the better of the ones in both.
  const workTo = new Map();
  const works = new Map(cur.Works.map((w, i) => [`${w[1]}|${w[2]}`, { row: i + 2, vals: w }]));
  const better = (a, b) => {
    const ra = RANK_[a[3]] || 0;
    const rb = RANK_[b[3]] || 0;
    return ra !== rb ? ra > rb : a[at('Works', 'updated_at')] > b[at('Works', 'updated_at')];
  };
  from.Works.forEach((w) => {
    if (!known(w[1])) return;
    const sid = toStudent(w[1]);
    const twin = works.get(`${sid}|${w[2]}`);
    if (!twin) {
      workTo.set(w[0], w[0]);
      const row = withCell(w, 1, sid);
      works.set(`${sid}|${w[2]}`, { row: 0, vals: row });
      add('Works', row, 'lessons');
      return;
    }
    workTo.set(w[0], twin.vals[0]);
    if (twin.row && better(w, twin.vals)) {
      twin.vals = withCell(withCell(w, 0, twin.vals[0]), 1, sid);
      plan.set.push({ name: 'Works', row: twin.row, vals: twin.vals });
      plan.counts.better_lessons++;
    }
  });

  const grades = new Map(cur.Grades.map((g, i) => [g[0], { row: i + 2, vals: g }]));
  from.Grades.forEach((g) => {
    if (!workTo.has(g[0])) return;
    const row = withCell(g, 0, workTo.get(g[0]));
    const twin = grades.get(row[0]);
    if (!twin) { grades.set(row[0], { row: 0, vals: row }); add('Grades', row); }
    else if (twin.row && g[at('Grades', 'graded_at')] > twin.vals[at('Grades', 'graded_at')]) plan.set.push({ name: 'Grades', row: twin.row, vals: row });
  });

  // Everything else a student owns: add whatever isn't here yet.
  const addMissing = (name, key, fix) => {
    const have = new Set(cur[name].map(key));
    from[name].forEach((r) => {
      const row = fix(r);
      if (!row || have.has(key(row))) return;
      have.add(key(row));
      add(name, row);
    });
  };
  const owned = (name, key) => {
    const s = at(name, 'student_id');
    const c = at(name, 'class_id');
    addMissing(name, key, (r) => (known(r[s]) ? (c < 0 ? withCell(r, s, toStudent(r[s])) : withCell(withCell(r, s, toStudent(r[s])), c, toClass(r[c]))) : null));
  };
  owned('Awards', (r) => `${r[1]}|${r[2]}|${r[3]}`);
  owned('Ratings', (r) => `${r[0]}|${r[2]}`);
  owned('Flags', (r) => `${r[0]}|${r[2]}|${r[3]}|${r[4]}|${r[6]}`);
  owned('Sprites', (r) => r[0]);
  addMissing('Songs', (r) => r[0], (r) => (r[2] && !known(r[2]) ? null : withCell(withCell(r, 1, toClass(r[1])), 2, r[2] ? toStudent(r[2]) : '')));
  ['GradeSync', 'Daily', 'Links', 'Pace'].forEach((name) => addMissing(name, (r) => (name === 'GradeSync' ? `${r[0]}|${r[1]}` : r[0]), (r) => withCell(r, 0, toClass(r[0]))));

  // Trail Quest: the best run from either. Time and coins are separate histories, so they are added once only.
  const worlds = new Map(cur.World.map((w, i) => [w[0], { row: i + 2, vals: w }]));
  const n = (v) => Number(v) || 0;
  from.World.forEach((w) => {
    if (!known(w[0])) return;
    const row = withCell(withCell(w, 0, toStudent(w[0])), 1, toClass(w[1]));
    const twin = worlds.get(row[0]);
    if (!twin) { worlds.set(row[0], { row: 0, vals: row }); add('World', row); return; }
    if (!twin.row) return;
    let out = twin.vals.slice();
    const best = at('World', 'best_coins');
    if (n(w[best]) > n(out[best])) ['best_coins', 'ghost_seed', 'ghost'].forEach((f) => { out[at('World', f)] = w[at('World', f)]; });
    const deep = at('World', 'best_floor');
    if (n(w[deep]) > n(out[deep])) out[deep] = w[deep];
    ['hop_level', 'hop_score'].forEach((f) => { const k = at('World', f); if (n(w[k]) > n(out[k])) { while (out.length <= k) out.push(''); out[k] = w[k]; } });
    if (countersToo) ['seconds_used', 'total_coins', 'runs'].forEach((f) => { out[at('World', f)] = String(n(out[at('World', f)]) + n(w[at('World', f)])); });
    if (out.join('\u0001') !== twin.vals.join('\u0001')) plan.set.push({ name: 'World', row: twin.row, vals: out });
  });

  // Groups: only ones whose members aren't already in a group for that lesson here.
  const members = (t) => parseList_(decText_(t[at('Teams', 'members')]));
  const teamIds = new Set(cur.Teams.map((t) => t[0]));
  const grouped = new Set(cur.Teams.flatMap((t) => members(t).map((m) => `${t[2]}|${m}`)));
  const teamsAdded = new Set();
  from.Teams.forEach((t) => {
    const mine = members(t).filter(known).map(toStudent);
    if (!mine.length || teamIds.has(t[0]) || mine.some((m) => grouped.has(`${t[2]}|${m}`))) return;
    mine.forEach((m) => grouped.add(`${t[2]}|${m}`));
    teamsAdded.add(t[0]);
    add('Teams', withCell(withCell(withCell(t, 1, toClass(t[1])), at('Teams', 'members'), JSON.stringify(mine)), at('Teams', 'holders'), ''));
  });
  addMissing('Contributions', (r) => `${r[0]}|${r[2]}`, (r) => (teamsAdded.has(r[0]) && known(r[2]) ? withCell(r, 2, toStudent(r[2])) : null));
  return plan;
}

/**
 * Bring everything from another Sheet into this one. Without `go` it only reports what would happen.
 * It backs up first, never removes anything, and running it twice changes nothing the second time.
 */
function dataCombine_(me, link, go) {
  dataOwner_(me);
  const src = otherSheet_(link);
  const here = db_();
  if (src.getId() === here.getId()) throw new Error('That is the Sheet the app is already using.');
  const props = PropertiesService.getScriptProperties();
  const done = parseList_(props.getProperty('COMBINED'));
  const key = `${src.getId()}>${here.getId()}`;
  const first = !done.includes(key);
  if (go !== true) return { preview: true, name: src.getName(), ...combinePlan_(src, first).counts };
  backup_(here);
  const counts = withLock_(() => {
    const plan = combinePlan_(src, first);
    Object.keys(plan.add).forEach((name) => {
      const sh = sheet_(name);
      const rows = plan.add[name];
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, SCHEMA[name].length).setValues(rows);
    });
    plan.set.forEach((x) => sheet_(x.name).getRange(x.row, 1, 1, SCHEMA[x.name].length).setValues([x.vals]));
    // Rows were written without the usual helpers, so nothing remembered about people or groups is kept.
    wrote_('Students', null, true);
    wrote_('Teams', null, true);
    if (first) props.setProperty('COMBINED', JSON.stringify(done.concat(key).slice(-30)));
    return plan.counts;
  });
  boardEpoch_(true);
  return { preview: false, name: src.getName(), ...counts };
}


// Translation -------------------------------------------------------------------------------------
// The page sends sentences it has no translation for. Each is translated once and kept, first in the
// cache and for good in the Translations tab, so a class costs Google's translator almost nothing.

const LANGS_ = { 'pt-BR': 'pt' };
const TRANSLATE_SECONDS = 8;

const trKey_ = (lang, text) => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, `${lang}|${text}`, Utilities.Charset.UTF_8));

function translate_(me, lang, texts) {
  const to = LANGS_[lang];
  if (!to) throw new Error('That language is not available yet.');
  if (!Array.isArray(texts) || texts.length > 40) throw new Error('Too much to translate at once.');
  const list = texts.map((t) => String(t)).map((t) => (t.length > 1500 ? '' : t));
  const keys = list.map((t) => trKey_(lang, t));
  const out = list.map(() => null);
  let cache = null;
  try { cache = CacheService.getScriptCache(); } catch (_) { cache = null; }
  let hits = {};
  try { hits = cache ? cache.getAll(keys.map((k) => `tr:${k}`)) : {}; } catch (_) { hits = {}; }
  list.forEach((t, i) => { if (t && hits[`tr:${keys[i]}`]) out[i] = hits[`tr:${keys[i]}`]; });
  const fresh = {};
  if (list.some((t, i) => t && out[i] === null)) {
    const kept = new Map(rows_('Translations').map((r) => [r.key, r.text]));
    list.forEach((t, i) => { if (t && out[i] === null && kept.has(keys[i])) { out[i] = kept.get(keys[i]); fresh[`tr:${keys[i]}`] = out[i]; } });
  }
  // Translating is slow, so it stops after a few seconds and the page asks again for the rest.
  const started = Date.now();
  const made = [];
  for (let i = 0; i < list.length; i++) {
    if (!list[i] || out[i] !== null) continue;
    if (Date.now() - started > TRANSLATE_SECONDS * 1000) break;
    const twin = made.find((m) => m.key === keys[i]);
    if (twin) { out[i] = twin.text; continue; }
    try {
      const text = String(LanguageApp.translate(list[i], 'en', to, { contentType: 'html' }) || '');
      if (!text || text.length > 6000) continue;
      out[i] = text;
      made.push({ key: keys[i], lang, text });
      fresh[`tr:${keys[i]}`] = text;
    } catch (e) {
      console.warn(`TRANSLATE_FAILED: ${e && e.message}`);
      break;
    }
  }
  // Only the quick write happens while holding the lock, never the translating.
  if (made.length) {
    try {
      withLock_(() => {
        const sh = sheet_('Translations');
        sh.getRange(sh.getLastRow() + 1, 1, made.length, 3).setValues(made.map((m) => toCells_('Translations', m)));
      });
    } catch (_) { /* Still in the cache; it will be kept next time someone needs it. */ }
  }
  try { if (cache && Object.keys(fresh).length) cache.putAll(fresh, 21600); } catch (_) { /* The cache is only a shortcut. */ }
  return out;
}

// Problem reports ---------------------------------------------------------------------------------

const BUGS_A_DAY = 5;

function reportBug_(me, note, details) {
  const text = text_(note, 1500).trim();
  if (!text) throw new Error('Say what went wrong first.');
  const who = me.role === 'student' ? me.student.id : me.email;
  const d = details && typeof details === 'object' ? details : {};
  const clean = {};
  ['page', 'lesson', 'step', 'browser', 'screen', 'language', 'theme', 'version'].forEach((k) => { if (d[k] !== undefined) clean[k] = text_(d[k], 200); });
  clean.errors = (Array.isArray(d.errors) ? d.errors : []).slice(-5).map((e) => text_(e, 300));
  withLock_(() => {
    const day = now_().slice(0, 10);
    const mine = rows_('Bugs', ['id', 'at', 'role', 'who']).filter((b) => b.who === who && b.at.slice(0, 10) === day);
    if (mine.length >= BUGS_A_DAY) throw new Error('Thanks! You have sent a few reports today. Tell your teacher about anything else.');
    insert_('Bugs', {
      id: uuid_(), at: now_(), role: me.role, who, name: me.role === 'student' ? me.student.display_name : me.teacher.display_name,
      class_id: me.role === 'student' ? me.student.class_id : '', page: text_(d.page, 200), note: text, details: clean, status: 'open',
    });
  });
  return true;
}

/** The owner sees every report. Another teacher sees their own and their students'. */
function bugsFor_(me) {
  const all = rows_('Bugs');
  if (me.email === ownerEmail_()) return all;
  const mine = new Set(rows_('Classes').filter((c) => c.teacher_email === me.email).map((c) => c.id));
  return all.filter((b) => (b.role === 'teacher' ? b.who === me.email : mine.has(b.class_id)));
}

function bugReports_(me) {
  const classes = new Map(rows_('Classes').map((c) => [c.id, c.name]));
  return bugsFor_(me).filter((b) => b.status !== 'done').sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 100)
    .map((b) => ({ id: b.id, at: b.at, role: b.role, name: b.name, class_name: classes.get(b.class_id) || '', page: b.page, note: b.note, details: b.details || {} }));
}

function closeBug_(me, id) {
  withLock_(() => {
    const bug = bugsFor_(me).find((b) => b.id === String(id));
    if (!bug) throw new Error('That report was not found.');
    update_('Bugs', { ...bug, status: 'done' });
  });
  return bugReports_(me);
}


// Student view -------------------------------------------------------------------------------------
// A teacher can use the app as a pretend student of their own. That student lives in a class of one
// that belongs to nobody, so it never shows up on a roster, a board, a gradebook, or in an email.

const previewKey_ = (me) => `preview:${me.email}`;

function previewStudent_(me) {
  if (me.role !== 'teacher') throw new Error('You do not have access to that.');
  const key = previewKey_(me);
  const at = findRows_('Students', 'email', key)[0];
  if (at) return readRow_('Students', at);
  return withLock_(() => {
    const again = findRows_('Students', 'email', key)[0];
    if (again) return readRow_('Students', again);
    // Not owned by the teacher on purpose: teacher pages list classes by owner, so they skip this one.
    insert_('Classes', { id: key, teacher_email: key, name: 'Student view', created_at: now_(), music_open: true, world_mode: 'free', world_mins: 5 });
    const student = { id: uuid_(), class_id: key, email: key, display_name: 'You (student view)', avatar: null, path: null, game_name: null, created_at: now_(), google_id: '' };
    insert_('Students', student);
    return readRow_('Students', findRows_('Students', 'email', key)[0]);
  });
}
const previewMe_ = (me) => { const student = previewStudent_(me); return { role: 'student', email: student.email, student }; };

function previewStart_(me) {
  return { ...sessionFor_(previewMe_(me)), preview: true };
}

/** Run one student action as the teacher's pretend student. Only what a student could do. */
function asStudent_(me, method, args) {
  const name = String(method);
  if (name === 'batch' || !Object.prototype.hasOwnProperty.call(STUDENT_ROUTES, name)) throw new Error('You do not have access to that.');
  return route_(previewMe_(me), STUDENT_ROUTES, name, Array.isArray(args) ? args : []);
}

/** Wipe the pretend student's work so the teacher can start again from lesson 1. */
function previewReset_(me) {
  const student = previewStudent_(me);
  withLock_(() => {
    const workIds = new Set(rows_('Works', WORK_META).filter((w) => w.student_id === student.id).map((w) => w.id));
    deleteRows_('Grades', (g) => workIds.has(g.work_id));
    ['Works', 'Awards', 'Ratings', 'Flags', 'Help', 'World'].forEach((name) => deleteRows_(name, (r) => r.student_id === student.id, SCHEMA[name].slice(0, 4)));
    update_('Students', { ...student, path: null, game_name: null });
  });
  return previewStart_(me);
}

const STUDENT_ROUTES = {
  submitDiagnostic: submitDiagnostic_,
  translate: translate_,
  reportBug: reportBug_,
  rateLesson: rateLesson_,
  flagStep: flagStep_,
  myFlags: myFlags_,
  askHelp: askHelp_,
  cancelHelp: cancelHelp_,
  myHelp: myHelp_,
  helpBoard: helpBoard_,
  offerHelp: offerHelp_,
  likeGame: likeGame_,
  askCrew: askCrew_,
  answerCrew: answerCrew_,
  leaveCrew: leaveCrew_,
  keepCrew: keepCrew_,
  nameCrew: nameCrew_,
  shareCrew: shareCrew_,
  myCrew: myCrew_,
  worldState: worldState_,
  worldEnter: worldEnter_,
  worldRun: worldRun_,
  worldGhosts: worldGhosts_,
  libraryPart: libraryPart_,
  classBoard: classBoard_,
  classDue: classDue_,
  classLinks: classLinks_,
  arcade: arcade_,
  arcadeAll: arcadeAll_,
  arcadeGame: arcadeGame_,
  listSprites: listSprites_,
  mySprites: mySprites_,
  saveSprite: saveSprite_,
  deleteSprite: deleteSprite_,
  listSongs: listSongs_,
  mySongs: mySongs_,
  saveSong: saveSong_,
  deleteSong: deleteSong_,
  updateProfile: (me, patch) => withLock_(() => {
    // Read again inside the lock: the row must be the one in the Sheet now, not one remembered.
    const at = findRows_('Students', 'email', me.email)[0];
    if (!at) throw new Error('You are not on a class list any more. Ask your teacher.');
    const s = readRow_('Students', at);
    if (patch.avatar !== undefined) {
      if (JSON.stringify(patch.avatar).length > 2000) throw new Error('That character is too big.');
      s.avatar = patch.avatar;
    }
    if (patch.game_name !== undefined) s.game_name = patch.game_name ? text_(patch.game_name, 60) : null;
    if (patch.path !== undefined) {
      if (s.path && patch.path !== s.path) throw new Error('Only your teacher can change your road.');
      if (patch.path && !PATHS.includes(patch.path)) throw new Error('Unknown road.');
      s.path = patch.path;
    }
    update_('Students', s);
    return publicStudent_(s);
  }),
  teamFor: teamFor_,
  takeKeyboard: takeKeyboard_,
  passKeyboard: passKeyboard_,
  myWorks: myWorks_,
  saveWork: (me, lessonId, patch) => saveMyWork_(me, lessonId, patch),
  submitWork: (me, lessonId, patch) => saveMyWork_(me, lessonId, patch, { status: 'submitted', submitted_at: now_() }),
  // Take handed-in work back, so it leaves the teacher's queue while the student changes it: work
  // still waiting, or approved work the student wants to improve (its grade is kept until it is
  // looked at again). Work sent back is already theirs to change.
  unsubmitWork: (me, lessonId) => withLock_(() => {
    if (!/^[a-z]\d{1,2}$/.test(String(lessonId))) throw new Error('Unknown lesson.');
    const row = myWorkRow_(me.student.id, String(lessonId));
    if (!row || (row.status !== 'submitted' && row.status !== 'approved')) throw new Error('Only work you have handed in can be taken back.');
    update_('Works', { ...row, status: 'in_progress', submitted_at: null, updated_at: now_() });
    return { lesson_id: String(lessonId), status: 'in_progress' };
  }),
  setShared: (me, lessonId, shared) => withLock_(() => {
    const row = myWorkRow_(me.student.id, lessonId);
    if (!row) throw new Error('Save your lesson first.');
    update_('Works', { ...row, shared: !!shared });
  }),
};

// Who needs a check-in. This one file runs in the browser (demo mode) and on the server: the build
// strips "export" and adds it to Code.gs. So it can't import anything, and helper names end in _
// to keep them from being callable from the browser on Apps Script.

const DAY_MS_ = 86400000;
const CORE_LESSONS_ = 15;

/** Beyond the Summit and side trail lessons don't count toward keeping up. */
function isCoreLesson_(id) {
  return !/^([pasm][678]|[dex]\d)$/.test(id) && id !== 'c3' && id !== 't2';
}

/** School days between two dates, not counting weekends. */
function weekdaysBetween_(from, to) {
  let days = 0;
  const d = new Date(from);
  d.setHours(12, 0, 0, 0);
  const end = new Date(to);
  end.setHours(12, 0, 0, 0);
  while (d < end) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days++;
  }
  return days;
}

/** How many core lessons a student should have finished by now, or null with no term dates. */
function expectedLessons_(pace, now) {
  if (!pace || !pace.term_start || !pace.term_end) return null;
  const start = new Date(`${pace.term_start}T00:00:00`).getTime();
  const end = new Date(`${pace.term_end}T23:59:59`).getTime();
  if (!(end > start)) return null;
  const share = Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)));
  return Math.floor(CORE_LESSONS_ * share);
}

/**
 * Check each student. students: [{ id, display_name, works: [{ lesson_id, status, updated_at, submitted_at }] }].
 * Returns one entry per student, most urgent first. level is 'behind', 'watch', or 'ok'.
 */
function paceAlerts_(students, pace, now = new Date()) {
  const expected = expectedLessons_(pace, now);
  const termStarted = pace && pace.term_start && new Date(`${pace.term_start}T00:00:00`) <= now;
  const rank = { behind: 0, watch: 1, ok: 2 };
  return students.map((s) => {
    const works = s.works || [];
    const finished = works.filter((w) => w.status !== 'in_progress' && isCoreLesson_(w.lesson_id));
    const done = finished.length;
    const reasons = [];
    let level = 'ok';
    const raise = (to, text) => {
      reasons.push(text);
      if (rank[to] < rank[level]) level = to;
    };

    if (expected !== null) {
      const gap = expected - done;
      if (gap >= 3) raise('behind', `${gap} lessons behind`);
      else if (gap === 2) raise('watch', '2 lessons behind');
    }

    const times = works.map((w) => Date.parse(w.updated_at)).filter((t) => !Number.isNaN(t));
    if (times.length) {
      const idle = weekdaysBetween_(new Date(Math.max(...times)), now);
      if (idle >= 10) raise('behind', `No work in ${idle} school days`);
      else if (idle >= 5) raise('watch', `No work in ${idle} school days`);
    } else if (termStarted && weekdaysBetween_(new Date(`${pace.term_start}T00:00:00`), now) >= 3) {
      raise('behind', 'Has not started');
    }

    for (const w of works) {
      if (w.status !== 'returned' || !w.updated_at) continue;
      const waiting = weekdaysBetween_(new Date(w.updated_at), now);
      if (waiting >= 3) { raise('watch', 'Has work to fix and resubmit'); break; }
    }

    return { id: s.id, display_name: s.display_name, done, expected, level, reasons };
  }).sort((a, b) => rank[a.level] - rank[b.level] || a.done - b.done || a.display_name.localeCompare(b.display_name));
}

// Who wrote what in a group project. This one file runs in the browser (demo mode) and on the server:
// the build strips "export" and adds it to Code.gs. So it can't import anything, and names end in _.
//
// Each file keeps one author number per line: 0 is starter code, and 1, 2, 3 are group members.
// Authors are stored as runs ([author, count]), since long stretches usually share one author.

const MAX_COMPARE_ = 4000000;
const clean_ = (line) => line.trim();
const splitLines_ = (text) => (text === '' ? [] : String(text).split('\n'));

/** For each new line, the index of the old line it matches, or -1. Moving spaces doesn't count as a change. */
function matchLines_(oldLines, newLines) {
  const a = oldLines.map(clean_);
  const b = newLines.map(clean_);
  const match = new Array(b.length).fill(-1);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) { match[start] = start; start++; }
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; match[endB] = endA; }
  const n = endA - start;
  const m = endB - start;
  if (n === 0 || m === 0 || n * m > MAX_COMPARE_) return match;
  // Longest common subsequence of the part that changed.
  const table = [];
  for (let i = 0; i <= n; i++) table.push(new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] = a[start + i] === b[start + j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[start + i] === b[start + j]) { match[start + j] = start + i; i++; j++; }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return match;
}

function unpackAuthors_(runs) {
  const out = [];
  (runs || []).forEach((run) => { for (let i = 0; i < run[1]; i++) out.push(run[0]); });
  return out;
}

function packAuthors_(authors) {
  const runs = [];
  authors.forEach((who) => {
    const last = runs[runs.length - 1];
    if (last && last[0] === who) last[1]++;
    else runs.push([who, 1]);
  });
  return runs;
}

/**
 * Credit one save. prev and next map file names to text, prevBlame maps file names to runs, and `who`
 * is the author number. Blank lines count for no one. Returns { blame, added, removed }.
 */
function attribute_(prev, prevBlame, next, who) {
  const blame = {};
  let added = 0;
  let removed = 0;
  Object.keys(next).forEach((name) => {
    const oldLines = splitLines_(prev[name] === undefined ? '' : prev[name]);
    const newLines = splitLines_(next[name]);
    const oldAuthors = unpackAuthors_(prevBlame[name]);
    const match = matchLines_(oldLines, newLines);
    const kept = new Set(match.filter((m) => m !== -1));
    oldLines.forEach((line, i) => { if (!kept.has(i) && clean_(line)) removed++; });
    const authors = newLines.map((line, i) => {
      if (match[i] !== -1) return oldAuthors[match[i]] === undefined ? who : oldAuthors[match[i]];
      if (clean_(line)) added++;
      return who;
    });
    blame[name] = packAuthors_(authors);
  });
  Object.keys(prev).forEach((name) => {
    if (next[name] === undefined) splitLines_(prev[name]).forEach((line) => { if (clean_(line)) removed++; });
  });
  return { blame, added, removed };
}

/** How many lines of the finished code each author number wrote. */
function lineShares_(blame) {
  const totals = {};
  Object.keys(blame || {}).forEach((name) => {
    blame[name].forEach((run) => { totals[run[0]] = (totals[run[0]] || 0) + run[1]; });
  });
  return totals;
}
