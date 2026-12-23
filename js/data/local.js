// Demo data store: everything lives in this browser's localStorage. It has the same
// interface as appsscript.js, so the rest of the app can't tell which one it's talking to.
// It is for trying the app. Real classes use Apps Script (see README).
import { buildSolution, getLesson, checkSummary, filesThrough, revOf } from '../curriculum/engine.js';
import { champions, MIN_LIKES } from '../game/arcade.js';
import { sequence } from '../curriculum/graph.js';
import { paceAlerts_, isCoreLesson_ } from '../game/pace.js';
import { attribute_, lineShares_ } from '../game/blame.js';

const KEY = 'pixeltrail.demo.v1';
const SESSION = 'pixeltrail.demo.session';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const now = () => new Date().toISOString();
const clone = (x) => JSON.parse(JSON.stringify(x));

const WORDS_A = ['blue', 'red', 'gold', 'green', 'pink', 'swift', 'happy', 'brave', 'quiet', 'tiny', 'giant', 'lucky'];
const WORDS_B = ['fox', 'owl', 'bear', 'frog', 'wolf', 'hawk', 'otter', 'tiger', 'panda', 'crab', 'moose', 'whale'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const makePasscode = () => `${pick(WORDS_A)}-${pick(WORDS_B)}-${10 + Math.floor(Math.random() * 90)}`;
const makeClassCode = () => Array.from({ length: 6 }, () => pick([...'ABCDEFGHJKMNPQRSTUVWXYZ23456789'])).join('');

function seed() {
  const db = { teachers: [], classes: [], students: [], works: [], grades: [], awards: [], sprites: [], songs: [] };
  const teacher = { id: 'demo-teacher', display_name: 'Demo Teacher', email: 'teacher@demo' };
  db.teachers.push(teacher);
  const cls = { id: 'demo-class', teacher_id: teacher.id, name: 'Period 3: Game Design', code: 'DEMO42', created_at: now() };
  db.classes.push(cls);
  // Fictional students spread along the trail, so the map and gradebook have something to show.
  const roster = [
    ['Ari M', 'platformer', 19, 'Canopy Climb'], ['Bea T', 'adventure', 12, 'Sunken Keep'], ['Cam R', 'arcade', 24, 'Comet Patrol'],
    ['Dee L', 'platformer', 10, 'Lava Hop'], ['Eli S', 'adventure', 27, 'The Long Maze'], ['Fin O', null, 4, null],
    ['Gia P', 'mind', 15, 'Mind Maze'], ['Hal W', 'platformer', 7, null], ['Ivy K', 'mind', 8, 'Bot Trap'], ['Jo N', null, 2, null],
    ['Kai B', 'arcade', 36, 'Nova Squad'], ['Lux D', 'platformer', 22, 'Tower of Toast'],
  ];
  const skins = [0, 3, 1, 4, 2, 0, 3, 1, 2, 4, 5, 1];
  const hats = ['cap', 'none', 'wizard', 'none', 'helmet', 'none', 'band', 'none', 'none', 'none', 'crown', 'cap'];
  const pets = ['slime', 'none', 'cat', 'none', 'cat', 'none', 'slime', 'none', 'none', 'none', 'dragon', 'slime'];
  roster.forEach(([name, path, count, game], i) => {
    const s = {
      id: `demo-s${i}`, class_id: cls.id, display_name: name, username: name.toLowerCase().replace(/[^a-z0-9]/g, ''),
      passcode: 'demo', path, game_name: game, created_at: now(),
      avatar: { skin: skins[i], hairColor: i % 5, hair: ['short', 'spiky', 'long', 'puffs'][i % 4], outfit: i % 8, hat: hats[i], held: 'none', pet: pets[i] },
    };
    db.students.push(s);
    const seq = sequence(path || 'platformer').slice(0, count);
    seq.forEach((id, n) => {
      const l = getLesson(id);
      const code = buildSolution(id, path || 'platformer');
      const c = checkSummary(l, code);
      const pending = n >= seq.length - 2;
      const w = {
        id: `demo-w${i}-${id}`, student_id: s.id, lesson_id: id, code, assets: {}, files: filesThrough(id, path || 'platformer'),
        rev: revOf(id), status: pending ? 'submitted' : 'approved', stretch_done: (i + n) % 3, reflection: pending ? 'I changed the colors and tried to make it harder. The tricky part was getting my conditions in the right order.' : '',
        checks_passed: c.passed, checks_total: c.total, auto_ok: true, shared: id === 'c6' || (id === 't6' && i % 3 === 0), submitted_at: now(), updated_at: now(),
      };
      db.works.push(w);
      if (!pending) db.grades.push({ work_id: w.id, scores: { works: 3 + ((i + n) % 2), concept: 3, own: 2 + (n % 3) }, total: 8 + ((i + n) % 2) + (n % 3), max_total: 12, feedback: 'Nice work. Keep going!', graded_at: now() });
    });
  });
  // Some demo students have gone quiet, so Keeping up has something to show.
  const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
  for (const w of db.works) if (['demo-s5', 'demo-s9'].includes(w.student_id)) w.updated_at = daysAgo(16);
  db.links = { 'demo-class': { course_id: 'demo-course', course_name: 'Period 3: Game Design', synced_at: now() } };
  db.pace = { 'demo-class': { term_start: daysAgo(50).slice(0, 10), term_end: daysAgo(-60).slice(0, 10) } };
  db.awards.push({ id: uid(), student_id: 'demo-s2', badge_id: 'helper', note: 'Helped Fin with their if statements', created_at: now() });
  db.awards.push({ id: uid(), student_id: 'demo-s4', badge_id: 'debugger', note: '', created_at: now() });
  return db;
}

export function createLocalStore() {
  let db;
  // Teams students pick (see askCrew below).
  const leaveCrew = (id) => {
    const crews = db.crews = db.crews || {};
    const c = crews[id];
    delete crews[id];
    if (c) { const rest = Object.keys(crews).filter((k) => crews[k].id === c.id); rest.forEach((k) => { delete crews[k].share; }); if (rest.length === 1) delete crews[rest[0]]; }
    // Leaving the team leaves a shared project the students made.
    if (c) db.teams = (db.teams || []).map((t) => (t.made_by === 'students' && t.lesson_id === c.lesson_id && t.members.includes(id) ? { ...t, members: t.members.filter((m) => m !== id) } : t)).filter((t) => t.members.length > 1);
  };
  const teamUp = (asker, joiner, lessonId) => {
    const crews = db.crews = db.crews || {};
    const on = (id) => (crews[id] && crews[id].lesson_id === lessonId ? crews[id] : null);
    const size = (id) => Object.values(crews).filter((c) => c.id === id).length;
    const theirs = on(asker.id); const mine = on(joiner.id);
    if (theirs && mine && theirs.id === mine.id) return;
    if (theirs) { if (size(theirs.id) >= 3) throw new Error('That team is full. A team is 2 or 3 people.'); leaveCrew(joiner.id); crews[joiner.id] = { ...theirs, lessons: [lessonId] }; }
    else if (mine) { if (size(mine.id) >= 3) throw new Error('Your team is full. A team is 2 or 3 people.'); leaveCrew(asker.id); crews[asker.id] = { ...mine, lessons: [lessonId] }; }
    else { const id = uid(); leaveCrew(asker.id); leaveCrew(joiner.id); crews[asker.id] = { id, lesson_id: lessonId, name: '', banner: '' }; crews[joiner.id] = { id, lesson_id: lessonId, name: '', banner: '' }; }
  };
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (_) { db = null; }
  if (!db) db = seed();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('Could not save demo data', e); } };
  save();
  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION)); } catch (_) { return null; } };
  const writeSession = (s) => { try { if (s) localStorage.setItem(SESSION, JSON.stringify(s)); else localStorage.removeItem(SESSION); } catch (_) { /* private mode */ } };
  /** Best approved grade per student for one lesson number, scaled to the assignment's points. */
  const demoSlotGrades = (classId, slot, points) => {
    // A fork: full points for every student who has handed in all of one road's lessons.
    // A fork: its lessons' grades added up, once every lesson of one road is approved.
    if (slot.sets) {
      const gradeOf = (st, id) => { const w = db.works.find((x) => x.student_id === st.id && x.lesson_id === id && x.status === 'approved'); return w ? db.grades.find((g) => g.work_id === w.id) : null; };
      return db.students.filter((x) => x.class_id === classId).map((st) => {
        const sums = slot.sets.map((set) => set.map((id) => gradeOf(st, id))).filter((gs) => gs.every(Boolean))
          .map((gs) => Math.round((gs.reduce((a, g) => a + g.total, 0) / (gs.reduce((a, g) => a + (g.max_total || 1), 0) || 1)) * points * 10) / 10);
        return sums.length ? { id: st.id, value: Math.max(...sums) } : null;
      }).filter(Boolean);
    }
    const best = new Map();
    for (const st of db.students.filter((x) => x.class_id === classId)) {
      for (const w of db.works.filter((x) => x.student_id === st.id && x.status === 'approved' && slot.ids.includes(x.lesson_id))) {
        const g = db.grades.find((x) => x.work_id === w.id);
        if (!g) continue;
        const value = Math.round((g.total / (g.max_total || 1)) * points * 10) / 10;
        if (!best.has(st.id) || value > best.get(st.id).value) best.set(st.id, { id: st.id, value });
      }
    }
    return [...best.values()];
  };
  const publicStudent = ({ passcode, ...s }) => clone({ ...s, extras: { display: {}, display_at: 0, wizard: false, ...(s.extras || {}) } });
  // A wizard who came to help earns a little XP when the request closes.
  const creditHelper = (help) => { if (help.helper_id && help.helper_id !== help.student_id) db.awards.push({ id: uid(), student_id: help.helper_id, badge_id: 'xp:15', note: 'Helped a classmate', created_at: now() }); };
  const me = () => {
    const s = readSession();
    if (!s) return null;
    if (s.role === 'teacher') return { role: 'teacher', teacher: clone(db.teachers.find((t) => t.id === s.id)) };
    const st = db.students.find((x) => x.id === s.id);
    if (!st) return null;
    const cls = db.classes.find((c) => c.id === st.class_id);
    // The growth quiz a student still owes, as on the server.
    const done = (db.diagnostics || []).filter((r) => r.student_id === st.id).map((r) => r.kind);
    const mode = (cls && cls.diag) || '';
    const diag = mode === 'off' ? '' : mode === 'post' ? (done.includes('post') ? '' : 'post') : (done.includes('pre') ? '' : 'pre');
    return { role: 'student', student: publicStudent(st), class: clone(cls), diag };
  };
  const mine = () => db.students.find((x) => x.id === readSession()?.id);
  const withGrade = (w) => ({ ...clone(w), grade: clone(db.grades.find((g) => g.work_id === w.id) || null) });
  const meta = ({ code, assets, ...w }) => w;
  const demoHolders = (team) => Object.fromEntries(Object.entries(team.holders || {}).filter(([, h]) => h.until > Date.now()).map(([f, h]) => [f, h.id]));
  const teamOf = (sid, lessonId) => (db.teams || []).find((t) => t.lesson_id === lessonId && t.members.includes(sid));
  const mirror = (studentId, lessonId, doc) => {
    let w = db.works.find((x) => x.student_id === studentId && x.lesson_id === lessonId);
    if (!w) { w = { id: uid(), student_id: studentId, lesson_id: lessonId, status: 'in_progress', stretch_done: 0, reflection: '', checks_passed: 0, checks_total: 0, quiz_right: 0, quiz_total: 0, auto_ok: false, shared: false, updated_at: now() }; db.works.push(w); }
    if (w.status !== 'approved') Object.assign(w, { code: doc.code, assets: doc.assets || {}, files: doc.files || {} });
  };
  const contributionOf = (team, sid, change) => {
    db.contributions = db.contributions || [];
    let c = db.contributions.find((x) => x.team_id === team.id && x.student_id === sid);
    if (!c) { c = { team_id: team.id, student_id: sid, saves: 0, added: 0, removed: 0, note: '' }; db.contributions.push(c); }
    change(c);
  };
  const teamSummary = (team) => {
    const shares = lineShares_(team.blame || {});
    return { id: team.id, lesson_id: team.lesson_id, starter_lines: shares[0] || 0, members: team.members.map((id, i) => {
      const c = (db.contributions || []).find((x) => x.team_id === team.id && x.student_id === id) || {};
      return { id, display_name: db.students.find((s) => s.id === id)?.display_name || '', lines: shares[i + 1] || 0, saves: c.saves || 0, added: c.added || 0, removed: c.removed || 0, note: c.note || '' };
    }) };
  };

  return {
    mode: 'local',
    usesPasscodes: true,
    hasClassroom: true,
    session: async () => { const s = me(); return s && { ...s, revs: true }; },
    async teacherSignUp(name, email) {
      const t = { id: uid(), display_name: name, email };
      db.teachers.push(t);
      save();
      writeSession({ role: 'teacher', id: t.id });
      return me();
    },
    async teacherSignIn(email) {
      const t = db.teachers.find((x) => x.email === email) || db.teachers[0];
      writeSession({ role: 'teacher', id: t.id });
      return me();
    },
    async studentSignIn(code, username, passcode) {
      const cls = db.classes.find((c) => c.code === code.trim().toUpperCase());
      const st = cls && db.students.find((s) => s.class_id === cls.id && s.username === username.trim().toLowerCase());
      if (!st || st.passcode !== passcode.trim().toLowerCase()) throw new Error('Check your class code, username, and passcode.');
      writeSession({ role: 'student', id: st.id });
      return me();
    },
    async signOut() { writeSession(null); },
    async demoLogin(role, id) { writeSession({ role, id }); return me(); },
    async resetDemo() { db = seed(); save(); },

    listClasses: async () => clone(db.classes.filter((c) => c.teacher_id === readSession()?.id)),
    async createClass(name) {
      const c = { id: uid(), teacher_id: readSession().id, name, code: makeClassCode(), created_at: now() };
      db.classes.push(c);
      save();
      return clone(c);
    },
    async deleteClass(id) {
      const gone = new Set(db.students.filter((s) => s.class_id === id).map((s) => s.id));
      db.classes = db.classes.filter((c) => c.id !== id);
      db.students = db.students.filter((s) => s.class_id !== id);
      db.works = db.works.filter((w) => !gone.has(w.student_id));
      db.sprites = db.sprites.filter((s) => s.class_id !== id);
      db.songs = (db.songs || []).filter((s) => s.class_id !== id);
      save();
    },
    getClass: async (id) => clone(db.classes.find((c) => c.id === id)),
    // Lesson ratings, with the same rules as the server.
    async rateLesson(lessonId, r = {}) {
      const sid = readSession().id;
      const st = db.students.find((x) => x.id === sid);
      const stars = Math.round(Number(r.stars));
      if (!(stars >= 1 && stars <= 5)) throw new Error('Pick 1 to 5 stars.');
      if (!db.works.some((w) => w.student_id === sid && w.lesson_id === lessonId)) throw new Error('Start the lesson before you rate it.');
      const picked = ['instructions', 'where', 'code', 'errors', 'questions', 'nothing'].filter((k) => (r.confusing || []).includes(k));
      const nothing = picked.includes('nothing');
      db.ratings = (db.ratings || []).filter((x) => !(x.student_id === sid && x.lesson_id === lessonId));
      db.ratings.push({ student_id: sid, class_id: st.class_id, lesson_id: lessonId, stars, confusing: nothing ? ['nothing'] : picked, step: !nothing && r.step >= 0 ? Math.round(Number(r.step)) : -1, comment: String(r.comment || '').slice(0, 200), hardest: String(r.hardest || '').slice(0, 200), better: String(r.better || '').slice(0, 200) });
      save();
      return true;
    },
    async flagStep(lessonId, target, reason, note) {
      const sid = readSession().id;
      const st = db.students.find((x) => x.id === sid);
      db.flags = (db.flags || []).filter((f) => !(f.student_id === sid && f.lesson_id === lessonId && f.target === target && f.reason !== 'help'));
      if (reason) db.flags.push({ student_id: sid, class_id: st.class_id, lesson_id: lessonId, target, reason, note: String(note || '').slice(0, 200) });
      save();
      return true;
    },
    myFlags: async (lessonId) => clone((db.flags || []).filter((f) => f.student_id === readSession().id && f.lesson_id === lessonId && f.reason !== 'help').map((f) => ({ target: f.target, reason: f.reason }))),
    async askHelp(lessonId, step, note, rev) {
      const sid = readSession().id;
      const st = db.students.find((x) => x.id === sid);
      const old = (db.help || []).find((x) => x.student_id === sid);
      db.help = [...(db.help || []).filter((x) => x.student_id !== sid), { student_id: sid, class_id: st.class_id, lesson_id: lessonId, rev: Number(rev) || 1, step: Number(step) || 0, note: String(note || '').slice(0, 140), at: now() }];
      if (!old || old.lesson_id !== lessonId || old.step !== (Number(step) || 0)) db.flags = [...(db.flags || []), { student_id: sid, class_id: st.class_id, lesson_id: lessonId, target: `step:${Number(step) || 0}`, reason: 'help', note: '' }];
      save();
      return true;
    },
    async cancelHelp() { (db.help || []).filter((x) => x.student_id === readSession().id).forEach(creditHelper); db.help = (db.help || []).filter((x) => x.student_id !== readSession().id); save(); return true; },
    async myHelp() {
      const row = (db.help || []).find((x) => x.student_id === readSession().id);
      const helper = row && row.helper_id ? db.students.find((s) => s.id === row.helper_id) : null;
      return { open: !!row, helper: helper ? helper.display_name : '' };
    },
    // Teams students pick for themselves: db.crews is { studentId: { id, lesson_id, name, banner } } and
    // db.asks is { studentId: { from, lesson_id, at } }. The same rules as the server.
    async askCrew(lessonId, mateId) {
      const me = db.students.find((s) => s.id === readSession().id);
      const mate = db.students.find((s) => s.id === mateId);
      if (!me || !mate || mate.id === me.id || mate.class_id !== me.class_id) throw new Error('That student is not in your class.');
      if ((db.classes.find((c) => c.id === me.class_id) || {}).teams === 'off') throw new Error('Your teacher has turned teams off for now.');
      const asks = db.asks = db.asks || {};
      const live = (a) => !!a && Date.now() - a.at < 15 * 60000;
      if (live(asks[me.id]) && asks[me.id].from === mate.id && asks[me.id].lesson_id === lessonId) { delete asks[me.id]; teamUp(mate, me, lessonId); save(); return { joined: true }; }
      if (live(asks[mate.id]) && asks[mate.id].from !== me.id) throw new Error(`${mate.display_name} has another invitation to answer first.`);
      asks[mate.id] = { from: me.id, lesson_id: lessonId, at: Date.now() };
      save();
      // The demo has nobody at the other computer, so a classmate says yes after a moment.
      setTimeout(() => { if (db.asks && db.asks[mate.id] && db.asks[mate.id].from === me.id) { delete db.asks[mate.id]; try { teamUp(me, mate, lessonId); } catch (_) { /* Full. */ } save(); } }, 2500);
      return { asked: true };
    },
    async keepCrew(lessonId) {
      const c = (db.crews || {})[readSession().id];
      if (!c) return { kept: false };
      c.lessons = [...new Set([...(c.lessons || [c.lesson_id]), lessonId])];
      c.lesson_id = lessonId;
      save();
      return { kept: true };
    },
    async answerCrew(yes) {
      const me = db.students.find((s) => s.id === readSession().id);
      const ask = (db.asks || {})[me.id];
      if (!ask) return { joined: false };
      delete db.asks[me.id];
      if (yes) teamUp(db.students.find((s) => s.id === ask.from), me, ask.lesson_id);
      save();
      return { joined: !!yes };
    },
    async myCrew() {
      const id = readSession().id;
      const c = (db.crews || {})[id];
      const ask = (db.asks || {})[id];
      return { share: null, shared: !!(c && (db.teams || []).some((t) => t.made_by === 'students' && t.lesson_id === c.lesson_id && t.members.includes(id))), crew_id: c ? c.id : '', lesson_id: c ? c.lesson_id : '', ask: ask ? { from: ask.from, name: (db.students.find((s) => s.id === ask.from) || {}).display_name || '', lesson_id: ask.lesson_id } : null,
        asked: Object.keys(db.asks || {}).filter((k) => db.asks[k].from === id) };
    },
    async nameCrew(name, banner) {
      const c = (db.crews || {})[readSession().id];
      if (!c) throw new Error('You are not on a team.');
      const next = { name: String(name || '').replace(/[^\p{L}\p{N} '!&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18), banner: /^b\d-\d-\d{1,2}$/.test(banner || '') ? banner : '' };
      Object.values(db.crews).filter((x) => x.id === c.id).forEach((x) => Object.assign(x, next));
      save();
      return next;
    },
    async leaveCrew() { leaveCrew(readSession().id); save(); return true; },
    async shareCrew(lead) {
      const id = readSession().id;
      const crews = db.crews = db.crews || {};
      const mine = crews[id];
      if (!mine) throw new Error('You are not on a team.');
      if (mine.lesson_id !== 'c6') throw new Error('Only a project can be shared.');
      const ids = Object.keys(crews).filter((k) => crews[k].id === mine.id);
      if (!lead) { ids.forEach((k) => { delete crews[k].share; }); save(); return { shared: false }; }
      if (!ids.includes(lead)) throw new Error('Pick someone on your team.');
      if (ids.some((k) => teamOf(k, mine.lesson_id))) throw new Error('Someone on your team is already in a group for this lesson.');
      ids.forEach((k) => { if (k === id || crews[k].share === lead) crews[k].share = lead; else delete crews[k].share; });
      // The demo has nobody at the other computers, so teammates say yes.
      ids.forEach((k) => { crews[k].share = lead; });
      ids.forEach((k) => { delete crews[k].share; });
      db.teams = [...(db.teams || []), { id: uid(), class_id: mine.class_id || (db.students.find((s) => s.id === id) || {}).class_id, lesson_id: mine.lesson_id, members: [lead, ...ids.filter((k) => k !== lead)], driver_id: '', driver_until: 0, blame: {}, started: false, doc_at: '', created_at: now(), holders: {}, made_by: 'students' }];
      save();
      return { shared: true };
    },
    async crewAdmin(classId, act) {
      const crews = db.crews = db.crews || {};
      const inClass = (k) => (db.students.find((s) => s.id === k) || {}).class_id === classId;
      if (act.action === 'remove') leaveCrew(act.student_id);
      else if (act.action === 'rename') Object.values(crews).filter((x) => x.id === act.crew_id).forEach((x) => { x.name = String(act.name || '').slice(0, 18); });
      else Object.keys(crews).filter((k) => inClass(k) && (act.action === 'all' || crews[k].id === act.crew_id)).forEach((k) => delete crews[k]);
      save();
      return true;
    },
    async setTeamsOpen(id, open) {
      const c = db.classes.find((x) => x.id === id);
      c.teams = open ? '' : 'off';
      save();
      return !!open;
    },
    async helpBoard() {
      const me = db.students.find((s) => s.id === readSession().id);
      if (!me || !(me.extras && me.extras.wizard)) return [];
      return (db.help || []).filter((x) => x.class_id === me.class_id && x.student_id !== me.id).map((x) => ({
        student_id: x.student_id, display_name: (db.students.find((s) => s.id === x.student_id) || {}).display_name || '', lesson_id: x.lesson_id, rev: x.rev, step: x.step,
        mine: x.helper_id === me.id, taken: !!x.helper_id && x.helper_id !== me.id }));
    },
    async offerHelp(studentId) {
      const row = (db.help || []).find((x) => x.student_id === studentId);
      if (!row) throw new Error('That request is closed.');
      if (!row.helper_id) row.helper_id = readSession().id;
      save();
      return true;
    },
    async setStudentExtras(studentId, patch) {
      const st = db.students.find((s) => s.id === studentId);
      const next = { display: {}, display_at: 0, wizard: false, ...(st.extras || {}) };
      if (patch.display !== undefined) { next.display = { ...patch.display }; next.display_at = Date.now(); }
      if (patch.wizard !== undefined) next.wizard = !!patch.wizard;
      if (patch.support !== undefined) next.support = !!patch.support;
      st.extras = next;
      save();
      return clone(next);
    },
    async giveXP(studentId, amount, note) {
      db.awards.push({ id: uid(), student_id: studentId, badge_id: `xp:${Number(amount)}`, note: String(note || '').slice(0, 140), created_at: now() });
      save();
      return true;
    },
    async helpRequests(classId) {
      return clone((db.help || []).filter((x) => x.class_id === classId).map((x) => {
        const st = db.students.find((s) => s.id === x.student_id) || {};
        return { ...x, display_name: st.display_name || '', avatar: st.avatar || null };
      }));
    },
    async markHelped(classId, studentId) { (db.help || []).filter((x) => x.class_id === classId && x.student_id === studentId).forEach(creditHelper); db.help = (db.help || []).filter((x) => !(x.class_id === classId && x.student_id === studentId)); save(); return true; },
    async lessonRatings(classId) {
      const ids = new Set(db.students.filter((x) => x.class_id === classId).map((x) => x.id));
      const by = new Map();
      const of = (id, sid) => { const rev = (db.works.find((w) => w.student_id === sid && w.lesson_id === id) || {}).rev || 1; const key = `${id}@${rev}`; if (!by.has(key)) by.set(key, { lesson_id: id, rev, started: 0, finished: 0, count: 0, total: 0, stars: [0, 0, 0, 0, 0], confusing: {}, steps: {}, comments: [], hardest: [], better: [], flags: {}, help: {}, quiz: {} }); return by.get(key); };
      for (const w of db.works.filter((x) => ids.has(x.student_id))) {
        const t = of(w.lesson_id, w.student_id);
        t.started++;
        if (w.status !== 'in_progress') t.finished++;
        for (const [q, right] of Object.entries(w.quiz_first || {})) { const tally = t.quiz[q] || { tries: 0, missed: 0 }; tally.tries++; if (!right) tally.missed++; t.quiz[q] = tally; }
      }
      for (const r of (db.ratings || []).filter((x) => x.class_id === classId)) {
        const t = of(r.lesson_id, r.student_id);
        t.count++; t.total += r.stars; t.stars[r.stars - 1]++;
        (r.confusing || []).forEach((k) => { t.confusing[k] = (t.confusing[k] || 0) + 1; });
        if (r.step >= 0) t.steps[r.step] = (t.steps[r.step] || 0) + 1;
        for (const k of ['comment', 'hardest', 'better']) if (r[k]) t[k === 'comment' ? 'comments' : k].push(r[k]);
      }
      for (const f of (db.flags || []).filter((x) => x.class_id === classId)) {
        const t = of(f.lesson_id, f.student_id);
        if (f.reason === 'help') { const n = f.target.split(':')[1]; t.help[n] = (t.help[n] || 0) + 1; continue; }
        const tally = t.flags[f.target] || { count: 0, reasons: {}, notes: [] };
        tally.count++; tally.reasons[f.reason] = (tally.reasons[f.reason] || 0) + 1;
        if (f.note) tally.notes.push(f.note);
        t.flags[f.target] = tally;
      }
      return clone([...by.values()].map(({ total, ...t }) => ({ ...t, average: t.count ? Math.round((total / t.count) * 10) / 10 : 0 })));
    },
    // Trail Quest, with the same rules as the server.
    async setWorld(id, opts = {}) {
      const c = db.classes.find((x) => x.id === id && x.teacher_id === readSession()?.id);
      if (!c) throw new Error('That class was not found.');
      c.world_mode = opts.mode === 'earned' || opts.mode === 'free' ? opts.mode : '';
      c.world_mins = Math.max(1, Math.min(15, Math.round(Number(opts.mins) || 5)));
      save();
      return { world_mode: c.world_mode, world_mins: c.world_mins };
    },
    async worldState() {
      const sid = readSession().id;
      const st = db.students.find((s) => s.id === sid);
      const cls = db.classes.find((c) => c.id === st.class_id);
      const mode = cls.world_mode || '';
      const mins = cls.world_mins || 5;
      const world = db.world || {};
      const mine = world[sid] || { used: 0, best: 0, total: 0, runs: 0 };
      const mates = db.students.filter((s) => s.class_id === st.class_id);
      const earned = db.works.filter((w) => w.student_id === sid && w.status !== 'in_progress').length * mins * 60;
      const total = mates.reduce((a, s) => a + (world[s.id]?.total || 0), 0);
      return clone({
        mode, mins, run_max: 300, seconds_left: mode === 'earned' ? Math.max(0, earned - mine.used) : 0, best: mine.best, total: mine.total, runs: mine.runs, floor: mine.floor || 0,
        board: mates.filter((s) => world[s.id]?.runs > 0).sort((a, b) => world[b.id].best - world[a.id].best).slice(0, 8).map((s) => ({ id: s.id, display_name: s.display_name, avatar: s.avatar, best: world[s.id].best, floor: world[s.id].floor || 0, seed: world[s.id].ghost_seed || 0 })),
        chest: { level: Math.floor(total / 10000) + 1, have: total % 10000, goal: 10000 },
        hop: { level: mine.hop_level || 0, score: mine.hop_score || 0 },
        hop_board: mates.filter((s) => world[s.id]?.hop_score > 0).sort((a, b) => world[b.id].hop_score - world[a.id].hop_score).slice(0, 8).map((s) => ({ id: s.id, display_name: s.display_name, avatar: s.avatar, level: world[s.id].hop_level, score: world[s.id].hop_score })),
      });
    },
    async worldEnter() {
      const s = await this.worldState();
      if (!s.mode) throw new Error('The games are closed right now.');
      if (s.mode === 'earned' && s.seconds_left < 5) throw new Error('Finish a lesson to earn more play time.');
      const sid = readSession().id;
      db.world = db.world || {};
      db.world[sid] = { used: 0, best: 0, total: 0, runs: 0, ...db.world[sid], allowed: s.mode === 'earned' ? Math.min(s.seconds_left, 300) : 300, free: s.mode === 'free', started: Date.now() };
      save();
      return { run_seconds: db.world[sid].allowed };
    },
    async worldRun(result = {}) {
      const row = (db.world || {})[readSession().id];
      if (!row || !row.started) throw new Error('That run already ended.');
      const seconds = Math.max(0, Math.min(Math.round(Number(result.seconds) || 0), row.allowed));
      if (result.game === 'hop') {
        const level = Math.max(1, Math.min(Math.round(Number(result.level) || 1), 1 + Math.floor(seconds / 3), 99));
        const score = Math.max(0, Math.min(Math.round(Number(result.score) || 0), 100 + seconds * 60, 99999));
        Object.assign(row, { used: row.used + (row.free ? 0 : seconds), hop_level: Math.max(row.hop_level || 0, level), hop_score: Math.max(row.hop_score || 0, score), started: 0 });
        save();
        return this.worldState();
      }
      const coins = Math.max(0, Math.min(Math.round(Number(result.coins) || 0), 6000, 40 + seconds * 20));
      const floor = Math.max(1, Math.min(Math.round(Number(result.floor) || 1), 1 + Math.floor(seconds / 4), 99));
      const seed = Math.round(Number(result.seed));
      const path = String(result.path || '');
      if ((coins >= row.best || !row.ghost) && seed >= 1 && /^p([0-9a-z]{4}){1,600}$/.test(path)) { row.ghost_seed = seed; row.ghost = path; }
      Object.assign(row, { used: row.used + (row.free ? 0 : seconds), best: Math.max(row.best, coins), floor: Math.max(row.floor || 0, floor), total: row.total + coins, runs: row.runs + 1, started: 0 });
      save();
      return this.worldState();
    },
    async worldGhosts(seed) {
      const st = db.students.find((s) => s.id === readSession().id);
      const world = db.world || {};
      return clone(db.students.filter((s) => s.class_id === st.class_id && world[s.id]?.ghost && world[s.id].ghost_seed === Number(seed))
        .sort((a, b) => world[b.id].best - world[a.id].best).slice(0, 5)
        .map((s) => ({ id: s.id, display_name: s.display_name, avatar: s.avatar, best: world[s.id].best, path: world[s.id].ghost })));
    },
    async submitDiagnostic(kind, answers) {
      const sid = readSession().id;
      const st = db.students.find((x) => x.id === sid);
      db.diagnostics = db.diagnostics || [];
      const mine = db.diagnostics.filter((r) => r.student_id === sid);
      if (!mine.some((r) => r.kind === kind)) db.diagnostics.push({ student_id: sid, class_id: st.class_id, kind, answers: clone(answers), at: now() });
      save();
      const pre = mine.find((r) => r.kind === 'pre');
      return { saved: true, pre: kind === 'post' && pre ? clone(pre.answers) : null };
    },
    async diagnosticResults(classId) {
      const classes = db.classes.filter((c) => c.teacher_id === readSession()?.id && (!classId || c.id === classId));
      const ids = new Set(classes.map((c) => c.id));
      const students = db.students.filter((s) => ids.has(s.class_id));
      const mine = new Set(students.map((s) => s.id));
      return { classes: classes.map((c) => ({ id: c.id, name: c.name, diag: c.diag || '' })), students: students.map((s) => ({ id: s.id, class_id: s.class_id, display_name: s.display_name })),
        rows: clone((db.diagnostics || []).filter((r) => mine.has(r.student_id))) };
    },
    async setDiagnostic(id, mode) {
      const c = db.classes.find((x) => x.id === id && x.teacher_id === readSession()?.id);
      if (!c) throw new Error('That class was not found.');
      c.diag = mode === 'post' || mode === 'off' ? mode : '';
      save();
      return { diag: c.diag };
    },
    async setMusicOpen(id, open) {
      const c = db.classes.find((x) => x.id === id && x.teacher_id === readSession()?.id);
      if (!c) throw new Error('That class was not found.');
      c.music_open = !!open;
      save();
      return c.music_open;
    },
    listGoogleCourses: async () => [
      { id: 'demo-course', name: 'Period 3: Game Design', section: 'Demo', linked: true },
      { id: 'demo-course-2', name: 'Period 6: Game Design', section: 'Demo', linked: !!(db.links || {})['demo-class-6'] },
    ],
    async importCourses(ids) {
      db.links = db.links || {};
      return ids.map((id) => {
        if (id === 'demo-course') return { name: 'Period 3: Game Design', class_id: 'demo-class', added: 0, matched: 12, skipped: [], gone: 0 };
        if (!db.classes.some((c) => c.id === 'demo-class-6')) {
          db.classes.push({ id: 'demo-class-6', teacher_email: readSession().id, teacher_id: readSession().id, name: 'Period 6: Game Design', code: 'DEMO66', created_at: now() });
          [['Maya R', 'mayar'], ['Noah P', 'noahp'], ['Omar S', 'omars']].forEach(([display_name, username], i) => db.students.push({ id: `demo-p6-${i}`, class_id: 'demo-class-6', display_name, username, passcode: 'demo', avatar: null, path: null, game_name: null, created_at: now() }));
          db.links['demo-class-6'] = { course_id: id, course_name: 'Period 6: Game Design', synced_at: now() };
          save();
        }
        return { name: 'Period 6: Game Design', class_id: 'demo-class-6', added: 3, matched: 0, skipped: ['Sam T: already in another class here'], gone: 0 };
      });
    },
    // The demo has no due dates in Classroom, so it shows one made-up reminder to try the screen with.
    async classDue(classId) {
      const out = {};
      Object.entries(db.gradeSync || {}).forEach(([k, g]) => { const [c, key] = k.split('/'); if (c === classId && /^\d{4}-\d{2}-\d{2}$/.test(g.due || '')) out[key] = g.due; });
      return out;
    },
    async classLinks(classId) {
      const out = {};
      Object.entries(db.gradeSync || {}).forEach(([k, g]) => { const [c, key] = k.split('/'); if (c === classId && g.link) out[key] = g.link; });
      return out;
    },
    // The demo has no real Classroom, so it shows one made-up past-due student to try the screen with.
    async placeholderList(classId, slots, percent) {
      const mates = db.students.filter((s) => s.class_id === classId).slice(0, 2);
      const done = db.placeheld || {};
      return { dates: { assignments: 1, dated: 1, passed: 1, read: true }, percent: percent === undefined ? 50 : percent, students: mates.filter((s) => !done[s.id]).map((s) => ({ id: s.id, display_name: s.display_name, in_classroom: true, lessons: [{ key: 'L1', title: 'Hello, Canvas', due: '2026-01-05', value: 6, points: 12 }] })) };
    },
    async sendPlaceholders(classId, slots, ids, opts) {
      db.placeheld = db.placeheld || {};
      ids.forEach((id) => { db.placeheld[id] = true; });
      save();
      return { sent: ids.length, returned: opts && opts.giveBack ? ids.length : 0, skipped: [], failed: [] };
    },
    async overdueList(classId) {
      const mates = db.students.filter((s) => s.class_id === classId).slice(0, 2);
      const sent = db.reminded || {};
      return { dates: { assignments: 1, dated: 1, passed: 1, read: true }, quota: 100, students: mates.map((s) => ({ id: s.id, display_name: s.display_name, has_email: true, mailed_today: !!sent[s.id], mailed_at: sent[s.id] || '', lessons: [{ key: 'L1', title: 'Hello, Canvas', due: '2026-01-05' }], to: `${s.display_name.split(' ')[0].toLowerCase()}@school.test`, subject: 'Pixel Trail: an assignment is past due', body: `Hi ${s.display_name.split(' ')[0]},\n\nYou have a Pixel Trail assignment past its due date:\n\n- Hello, Canvas (was due 2026-01-05)\n\nOpen Pixel Trail, finish the lesson and press Submit.\n\nSent from your class.` })) };
    },
    async sendOverdue(classId, slots, ids) {
      db.reminded = db.reminded || {};
      ids.forEach((id) => { db.reminded[id] = now(); });
      save();
      return { sent: ids.length, skipped: [] };
    },
    async syncRosters(classId) {
      return db.classes.filter((c) => !classId || c.id === classId).map((c) => {
        const link = (db.links || {})[c.id];
        if (!link) return { name: c.name, class_id: c.id, linked: false };
        link.synced_at = now();
        save();
        return { name: c.name, class_id: c.id, linked: true, added: 0, matched: db.students.filter((s) => s.class_id === c.id).length, moved: [], skipped: [], gone: 0, gone_names: [] };
      });
    },
    async classroomWork(classId) {
      const link = (db.links || {})[classId];
      if (!link) return { linked: false };
      const day = 86400000;
      const assignments = ['Reading reflection', 'Bug journal', 'Sprite sketch', 'Game plan'].map((title, i) => ({ id: `w${i}`, title, link: 'https://classroom.google.com', due: Date.now() + (i === 0 ? 3 : -4 * i) * day }));
      const states = ['done', 'graded', 'late', 'missing', 'done', 'done', 'missing'];
      const students = db.students.filter((s) => s.class_id === classId).sort((a, b) => a.display_name.localeCompare(b.display_name)).map((s, i) => {
        const cells = {};
        assignments.forEach((a, j) => {
          const state = j === 0 ? 'assigned' : states[(i * 3 + j) % states.length];
          cells[a.id] = { state, grade: state === 'graded' ? 8 + (i % 3) : undefined, link: 'https://classroom.google.com' };
        });
        return { id: s.id, display_name: s.display_name, cells, missing: Object.values(cells).filter((c) => c.state === 'missing').length, core_done: db.works.filter((w) => w.student_id === s.id && w.status !== 'in_progress' && isCoreLesson_(w.lesson_id)).length };
      });
      return { linked: true, course_name: link.course_name, assignments, students };
    },
    async classAlerts(classId, includeClassroom) {
      const link = (db.links || {})[classId];
      const list = db.students.filter((s) => s.class_id === classId).map((s) => ({ id: s.id, display_name: s.display_name, works: db.works.filter((w) => w.student_id === s.id) }));
      const students = paceAlerts_(list, (db.pace || {})[classId] || null);
      if (includeClassroom && link) {
        const work = await this.classroomWork(classId);
        for (const s of work.students) {
          if (!s.missing) continue;
          const a = students.find((x) => x.id === s.id);
          a.reasons.push(`${s.missing} missing in Classroom`);
          if (s.missing >= 3) a.level = 'behind';
          else if (a.level === 'ok') a.level = 'watch';
        }
        const levels = { behind: 0, watch: 1, ok: 2 };
        students.sort((x, y) => levels[x.level] - levels[y.level] || x.done - y.done);
      }
      return { linked: !!link, course_name: link?.course_name || '', synced_at: link?.synced_at || '', students };
    },
    async alertSummary() {
      const out = {};
      for (const c of db.classes.filter((x) => x.teacher_id === readSession()?.id)) out[c.id] = (await this.classAlerts(c.id, false)).students.filter((s) => s.level !== 'ok').length;
      return out;
    },
    getPace: async (id) => clone((db.pace || {})[id] || null),
    async savePace(id, pace) {
      db.pace = db.pace || {};
      db.pace[id] = clone(pace);
      save();
    },
    getDigest: async () => ({ can: true, on: !!db.digest }),
    async setDigest(on) { db.digest = !!on; save(); },
    getClassPlan: async (id) => clone((db.plans || {})[id] || null),
    async saveClassPlan(id, plan) {
      db.plans = db.plans || {};
      db.plans[id] = clone(plan);
      save();
      return clone(plan);
    },

    listStudents: async (classId) => db.students.filter((s) => s.class_id === classId).map(publicStudent).sort((a, b) => a.display_name.localeCompare(b.display_name)),
    async addStudents(classId, names) {
      const out = [];
      for (const raw of names) {
        const name = raw.trim();
        if (!name) continue;
        const base = name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'student';
        let username = base;
        for (let n = 2; db.students.some((s) => s.class_id === classId && s.username === username); n++) username = base + n;
        const passcode = makePasscode();
        const s = { id: uid(), class_id: classId, display_name: name, username, passcode, avatar: null, path: null, game_name: null, created_at: now() };
        db.students.push(s);
        out.push({ id: s.id, display_name: name, username, passcode });
      }
      save();
      return out;
    },
    async resetPasscode(id) {
      const s = db.students.find((x) => x.id === id);
      s.passcode = makePasscode();
      save();
      return s.passcode;
    },
    async removeStudent(id) {
      db.students = db.students.filter((s) => s.id !== id);
      db.works = db.works.filter((w) => w.student_id !== id);
      db.awards = db.awards.filter((a) => a.student_id !== id);
      db.sprites = db.sprites.filter((s) => s.student_id !== id);
      db.songs = (db.songs || []).filter((s) => s.student_id !== id);
      save();
    },
    async setStudentPath(id, path) {
      db.students.find((s) => s.id === id).path = path;
      save();
    },

    classBoard: async (classId) => db.students.filter((s) => s.class_id === classId).sort((a, b) => a.display_name.localeCompare(b.display_name)).map((s) => ({
      id: s.id, display_name: s.display_name, avatar: clone(s.avatar), path: s.path, game_name: s.game_name, wizard: !!(s.extras && s.extras.wizard), crew: (db.crews || {})[s.id] || null,
      works: db.works.filter((w) => w.student_id === s.id).map((w) => ({ lesson_id: w.lesson_id, rev: w.rev, status: w.status, step_at: w.step_at || 0, checks_passed: w.checks_passed || 0, stretch_done: w.stretch_done, auto_ok: w.auto_ok, shared: w.shared, submitted_at: w.submitted_at })),
      awards: db.awards.filter((a) => a.student_id === s.id).map((a) => ({ badge_id: a.badge_id, note: a.note, created_at: a.created_at })),
      sprites_shared: db.sprites.filter((sp) => sp.student_id === s.id && sp.published).length,
      rated: (db.ratings || []).filter((r) => r.student_id === s.id).length,
    })),

    async updateProfile(patch) {
      Object.assign(mine(), patch);
      save();
      return publicStudent(mine());
    },
    myWorks: async () => db.works.filter((w) => w.student_id === readSession()?.id).map(withGrade),
    async teamFor(lessonId, prevByPath, opts = {}) {
      const sid = readSession().id;
      const team = teamOf(sid, lessonId);
      if (!team) return null;
      if (opts.beat) { for (const hold of Object.values(team.holders || {})) if (hold.id === sid && hold.until > Date.now()) hold.until = Date.now() + 180000; save(); }
      const lead = db.students.find((s) => s.id === team.members[0]);
      const mine = (db.contributions || []).find((c) => c.team_id === team.id && c.student_id === sid);
      const view = { made_by: team.made_by || '', id: team.id, lesson_id: lessonId, started: team.started, doc_at: team.doc_at, holders: demoHolders(team), lead_path: lead?.path || null, my_note: mine?.note || '', members: team.members.map((id) => ({ id, display_name: db.students.find((s) => s.id === id)?.display_name || '' })) };
      if (opts.stamp && opts.stamp === team.doc_at) return { ...view, same: true };
      const byMember = (team.made_by === 'students' && !team.started ? team.members.slice(0, 1) : team.members).map((id) => db.works.find((w) => w.student_id === id && w.lesson_id === lessonId)).find((w) => w?.code);
      const prev = !byMember && lead && prevByPath?.[lead.path] && db.works.find((w) => w.student_id === lead.id && w.lesson_id === prevByPath[lead.path]);
      const source = byMember || prev;
      return { ...view, doc: source ? clone({ code: source.code, assets: source.assets || {}, files: source.files || {} }) : null };
    },
    async takeKeyboard(lessonId, base, file = 'sketch.js') {
      const sid = readSession().id;
      const team = teamOf(sid, lessonId);
      if (!team) throw new Error('You are not in a group for this lesson.');
      const other = demoHolders(team)[file];
      if (other && other !== sid) throw new Error('Someone else is editing that file. Pick another file, or ask them to let go.');
      team.holders = { ...(team.holders || {}), [file]: { id: sid, until: Date.now() + 180000 } };
      if (!team.started) {
        team.started = true;
        if (base) {
          team.members.forEach((id) => mirror(id, lessonId, base));
          team.blame = attribute_({}, {}, { 'sketch.js': base.code || '', ...(base.files || {}) }, 0).blame;
          team.doc_at = now();
        }
      }
      save();
      return this.teamFor(lessonId, null, {});
    },
    async passKeyboard(lessonId, file) {
      const team = teamOf(readSession().id, lessonId);
      if (!team) return;
      for (const [name, hold] of Object.entries(team.holders || {})) if (hold.id === readSession().id && (!file || name === file)) delete team.holders[name];
      save();
    },
    async listTeams(classId) {
      return (db.teams || []).filter((t) => t.class_id === classId).map(teamSummary);
    },
    async saveTeams(classId, lessonId, groups) {
      const key = (ids) => [...ids].sort().join(',');
      const wanted = new Set(groups.map(key));
      const current = (db.teams || []).filter((t) => t.class_id === classId && t.lesson_id === lessonId);
      const kept = new Set(current.filter((t) => wanted.has(key(t.members))).map((t) => key(t.members)));
      const dropped = new Set(current.filter((t) => !wanted.has(key(t.members))).map((t) => t.id));
      db.teams = [...(db.teams || []).filter((t) => !dropped.has(t.id)), ...groups.filter((g) => !kept.has(key(g))).map((members) => ({ id: uid(), class_id: classId, lesson_id: lessonId, members, driver_id: '', driver_until: 0, blame: {}, started: false, doc_at: '' }))];
      db.contributions = (db.contributions || []).filter((c) => !dropped.has(c.team_id));
      save();
    },
    // The demo already lets you sign in as any student from the first screen.
    async previewStart() { throw new Error('In the demo, sign out and choose a student.'); },
    async previewReset() { throw new Error('In the demo, sign out and choose a student.'); },
    // Translating needs Google's translator, which only the real app has.
    async translate(lang, texts) { return texts.map(() => null); },
    async reportBug(note, details) {
      if (!String(note || '').trim()) throw new Error('Say what went wrong first.');
      db.bugs = db.bugs || [];
      const who = me();
      db.bugs.push({ id: uid(), at: new Date().toISOString(), role: who.role, name: who.role === 'student' ? who.student.display_name : 'Teacher', class_name: '', page: details?.page || '', note: String(note).slice(0, 1500), details: details || {}, status: 'open' });
      save();
      return true;
    },
    async bugReports() { return (db.bugs || []).filter((b) => b.status !== 'done').reverse(); },
    async closeBug(id) {
      (db.bugs || []).forEach((b) => { if (b.id === id) b.status = 'done'; });
      save();
      return this.bugReports();
    },
    // The demo keeps everything in this browser, so there is no Sheet to back up or move.
    async dataInfo() { return null; },
    async backupNow() { throw new Error('Backups are only in the real app.'); },
    async dataSwitch() { throw new Error('Only in the real app.'); },
    async dataCombine() { throw new Error('Only in the real app.'); },
    // Demo stand-in for Google Classroom: assignments are remembered here and grades "sent" instantly.
    async gradeSyncStatus(classId, slots) {
      if (!(db.links || {})[classId]) return { linked: false };
      const synced = db.gradeSync || {};
      return { linked: true, items: slots.map((slot) => {
        const sync = synced[`${classId}/${slot.key}`];
        const grades = demoSlotGrades(classId, slot, sync ? sync.points : 12);
        const sent = sync?.sent || {};
        return { key: slot.key, approved: grades.length, synced: !!sync, waiting: grades.filter((g) => !sync || sent[g.id] !== g.value).length,
          title: sync?.title || '', points: sync?.points ?? null, link: sync?.link || '', due: sync?.due || '', category: sync ? (sync.category || '') : null };
      }) };
    },
    async setCategories(classId, name) { return { name: name || 'Classwork', found: true, set: 0, refused: Object.keys(db.gradeSync || {}).filter((k) => k.startsWith(`${classId}/`)).length, error: 'The demo has no Google Classroom.' }; },
    async updateAssignments(classId, items, opts) {
      const out = { updated: 0, skipped: [], failed: [], app_only: [] };
      if (opts && opts.unit) { out.unit = opts.unit; out.topic = true; out.topic_error = ''; }
      for (const it of items) {
        const sync = (db.gradeSync || {})[`${classId}/${it.key}`];
        if (!sync) { out.skipped.push(`${it.key}: not in Classroom yet`); continue; }
        if (it.description) sync.description = String(it.description);
        if (it.points) sync.points = Number(it.points);
        if (it.title) sync.title = String(it.title);
        if (it.due) sync.due = it.due;
        out.updated++;
      }
      save();
      return out;
    },
    async createAssignments(classId, items, { publish, unit } = {}) {
      const out = { created: 0, skipped: [], failed: [], topic: true, unit: unit || 'Pixel Trail', topic_error: '' };
      db.gradeSync = db.gradeSync || {};
      for (const it of items) {
        const k = `${classId}/${it.key}`;
        if (db.gradeSync[k]) { out.skipped.push(`${it.title}: already in Classroom`); continue; }
        if (!String(it.title || '').trim()) { out.failed.push(`${it.key}: needs a name`); continue; }
        db.gradeSync[k] = { title: it.title.trim(), description: String(it.description || ''), points: Number(it.points) || 12, due: it.due || '', link: 'https://classroom.google.com', state: publish ? 'PUBLISHED' : 'DRAFT', sent: {} };
        out.created++;
      }
      save();
      return out;
    },
    async pushGrades(classId, slots) {
      const out = { sent: 0, returned: 0, checked: 0, corrected: 0, assignments: 0, skipped: [], failed: [] };
      for (const slot of slots) {
        const sync = (db.gradeSync || {})[`${classId}/${slot.key}`];
        if (!sync) continue;
        out.checked += demoSlotGrades(classId, slot, sync.points).length;
        const todo = demoSlotGrades(classId, slot, sync.points).filter((g) => sync.sent[g.id] !== g.value);
        if (todo.length) out.assignments++;
        for (const g of todo) { sync.sent[g.id] = g.value; out.sent++; out.returned++; }
      }
      save();
      return out;
    },
    async saveWork(lessonId, incoming) {
      const sid = readSession().id;
      let patch = incoming;
      const team = teamOf(sid, lessonId);
      let lost = false;
      if (team) {
        const { contribution, ...rest } = incoming;
        patch = rest;
        if (incoming.status === 'submitted' && !String(contribution || '').trim()) throw new Error('Write what each person in your group did before you submit.');
        if (patch.code !== undefined) {
          // Same rules as the server: your files take your version, new files become yours, the rest stay.
          const was = db.works.find((x) => x.student_id === sid && x.lesson_id === lessonId) || {};
          const files = (d) => ({ 'sketch.js': d.code || '', ...(d.files || {}) });
          const before = files(was);
          const mine = files(patch);
          const holders = demoHolders(team);
          const out = {};
          for (const name of new Set([...Object.keys(before), ...Object.keys(mine)])) {
            if (holders[name] === sid) { if (mine[name] !== undefined) out[name] = mine[name]; continue; }
            if (before[name] === undefined && !holders[name] && mine[name] !== undefined) {
              out[name] = mine[name];
              team.holders = { ...(team.holders || {}), [name]: { id: sid, until: Date.now() + 180000 } };
              continue;
            }
            if (before[name] !== undefined) out[name] = before[name];
            if (mine[name] !== before[name]) lost = true;
          }
          const { 'sketch.js': code, ...rest2 } = out;
          patch = { ...patch, code: code || '', files: rest2, assets: { ...(was.assets || {}), ...(patch.assets || {}) } };
          const credit = attribute_(before, team.blame || {}, out, team.members.indexOf(sid) + 1);
          if (credit.added || credit.removed) {
            team.blame = credit.blame;
            team.doc_at = now();
            contributionOf(team, sid, (c) => { c.saves += 1; c.added += credit.added; c.removed += credit.removed; });
            team.members.filter((id) => id !== sid).forEach((id) => mirror(id, lessonId, patch));
          }
          for (const hold of Object.values(team.holders || {})) if (hold.id === sid) hold.until = Date.now() + 180000;
        }
        if (contribution !== undefined) contributionOf(team, sid, (c) => { c.note = contribution; });
      }
      let w = db.works.find((x) => x.student_id === sid && x.lesson_id === lessonId);
      if (!w) {
        w = { id: uid(), student_id: sid, lesson_id: lessonId, code: '', assets: {}, status: 'in_progress', stretch_done: 0, reflection: '', checks_passed: 0, checks_total: 0, quiz_right: 0, quiz_total: 0, auto_ok: false, shared: false, submitted_at: null, rev: Number(patch.rev) || 1 };
        db.works.push(w);
      }
      if (w.status === 'approved') throw new Error('This lesson was approved. Ask your teacher to reopen it.');
      const firstTries = { ...(patch.quiz_first || {}), ...(w.quiz_first || {}) }; // a first try is kept once
      Object.assign(w, patch, { rev: w.rev || 1, quiz_first: firstTries, step_at: Math.max(Number(w.step_at) || 0, Number(patch.step_at) || 0), updated_at: now() });
      save();
      return { ...clone(w), team_lost: lost };
    },
    async submitWork(lessonId, patch) {
      return this.saveWork(lessonId, { ...patch, status: 'submitted', submitted_at: now() });
    },
    async unsubmitWork(lessonId) {
      const w = db.works.find((x) => x.student_id === readSession().id && x.lesson_id === lessonId);
      if (!w || (w.status !== 'submitted' && w.status !== 'approved')) throw new Error('Only work you have handed in can be taken back.');
      w.status = 'in_progress'; w.submitted_at = null; save();
      return { lesson_id: lessonId, status: 'in_progress' };
    },
    async setShared(lessonId, shared) {
      const w = db.works.find((x) => x.student_id === readSession().id && x.lesson_id === lessonId);
      if (w) { w.shared = shared; save(); }
    },

    async getTerm() { return clone(db.term || { from: '', to: '', missing: '50', set: false }); },
    async saveTerm(t) { db.term = { from: t.from || '', to: t.to || '', missing: String(t.missing ?? '50'), set: true }; save(); return clone(db.term); },
    async waitingWork() {
      const classOf = new Map(db.students.map((s) => [s.id, s.class_id]));
      return db.works.filter((w) => w.status === 'submitted' && classOf.has(w.student_id)).map((w) => ({ id: w.id, class_id: classOf.get(w.student_id), submitted_at: w.submitted_at || w.updated_at || '' }));
    },
    async classWork(classId) {
      const ids = new Set(db.students.filter((s) => s.class_id === classId).map((s) => s.id));
      return db.works.filter((w) => ids.has(w.student_id)).map((w) => ({ ...meta(clone(w)), grade: clone(db.grades.find((g) => g.work_id === w.id) || null) }));
    },
    async getWorkFull(id) {
      const w = db.works.find((x) => x.id === id);
      if (!w) return null;
      const team = teamOf(w.student_id, w.lesson_id);
      return { ...withGrade(w), student: publicStudent(db.students.find((s) => s.id === w.student_id)), team: team ? teamSummary(team) : null };
    },
    async saveGrade(id, g) {
      const { status, to_team: toTeam, ...grade } = g;
      const work = db.works.find((w) => w.id === id);
      const team = toTeam && teamOf(work.student_id, work.lesson_id);
      const targets = [work, ...(team ? db.works.filter((w) => team.members.includes(w.student_id) && w.lesson_id === work.lesson_id && w.id !== id && w.status === 'submitted') : [])];
      for (const w of targets) {
        db.grades = db.grades.filter((x) => x.work_id !== w.id);
        db.grades.push({ work_id: w.id, ...grade, graded_at: now() });
        w.status = status;
      }
      save();
    },
    async giveAward(studentId, badgeId, note) {
      db.awards = db.awards.filter((a) => !(a.student_id === studentId && a.badge_id === badgeId));
      db.awards.push({ id: uid(), student_id: studentId, badge_id: badgeId, note, created_at: now() });
      save();
    },

    async arcade(classId) {
      const ids = new Map(db.students.filter((s) => s.class_id === classId).map((s) => [s.id, s]));
      return db.works.filter((w) => w.shared && ids.has(w.student_id)).map((w) => ({ ...clone(w), student: publicStudent(ids.get(w.student_id)) }));
    },
    async arcadeAll() {
      const sess = readSession();
      const me = db.students.find((s) => s.id === sess.id);
      const votes = (db.arcadeVotes || []).filter((v) => v.stars >= 5);
      const byId = new Map(db.students.map((s) => [s.id, s]));
      const games = db.works.filter((w) => w.shared && byId.has(w.student_id)).map((w) => {
        const s = byId.get(w.student_id);
        const mine = votes.filter((v) => v.work_id === w.id);
        return { id: w.id, class_id: s.class_id, student_id: w.student_id, lesson_id: w.lesson_id, updated_at: w.updated_at, likes: mine.length, liked: mine.some((v) => v.student_id === sess.id), mine: w.student_id === sess.id,
          student: { display_name: s.display_name, avatar: s.avatar, game_name: s.game_name, path: s.path } };
      });
      const champs = champions(games);
      return clone({ my_class: me ? me.class_id : '', classes: db.classes.map((c) => ({ id: c.id, name: c.name })), games, champion: champs.all, class_champions: champs.classes, min_likes: MIN_LIKES });
    },
    async arcadeGame(id) {
      const w = db.works.find((x) => x.id === id && x.shared);
      if (!w) throw new Error('That game is not in the Arcade.');
      return clone({ id: w.id, code: w.code, assets: w.assets || {}, files: w.files || {} });
    },
    async likeGame(id, on) {
      const sid = readSession().id;
      const w = db.works.find((x) => x.id === id && x.shared);
      if (!w) throw new Error('That game is not in the Arcade.');
      if (w.student_id === sid) throw new Error('You cannot like your own game.');
      db.arcadeVotes = (db.arcadeVotes || []).filter((v) => !(v.student_id === sid && v.work_id === id));
      if (on) db.arcadeVotes.push({ student_id: sid, work_id: id, stars: 5 });
      save();
      return { liked: !!on };
    },
    async teacherUnshare(id) {
      db.works.find((w) => w.id === id).shared = false;
      save();
    },

    listSprites: async (classId) => clone(db.sprites.filter((s) => s.class_id === classId && s.published)),
    async mySprites() {
      const sid = readSession().id;
      return clone(db.sprites.filter((s) => s.student_id === sid || s.teacher_id === sid));
    },
    async saveSprite(s) {
      const sess = me();
      const owner = sess.role === 'student'
        ? { student_id: sess.student.id, class_id: sess.student.class_id, author_name: sess.student.display_name }
        : { teacher_id: sess.teacher.id, author_name: sess.teacher.display_name };
      const existing = s.id && db.sprites.find((x) => x.id === s.id);
      if (existing) { Object.assign(existing, s, owner); save(); return clone(existing); }
      const row = { ...s, ...owner, id: uid(), created_at: now() };
      db.sprites.push(row);
      save();
      return clone(row);
    },
    async deleteSprite(id) {
      db.sprites = db.sprites.filter((s) => s.id !== id);
      save();
    },

    listSongs: async (classId) => clone((db.songs || []).filter((s) => s.class_id === classId && s.published)),
    async mySongs() {
      const sid = readSession().id;
      return clone((db.songs || []).filter((s) => s.student_id === sid || s.teacher_id === sid));
    },
    async saveSong(s) {
      db.songs = db.songs || [];
      const sess = me();
      if (sess.role === 'student' && !db.classes.find((c) => c.id === sess.student.class_id)?.music_open) throw new Error('Your teacher has closed the Music Maker for now.');
      const owner = sess.role === 'student'
        ? { student_id: sess.student.id, class_id: sess.student.class_id, author_name: sess.student.display_name }
        : { teacher_id: sess.teacher.id, author_name: sess.teacher.display_name };
      const existing = s.id && db.songs.find((x) => x.id === s.id);
      if (existing) { Object.assign(existing, s, owner); save(); return clone(existing); }
      const row = { ...s, ...owner, id: uid(), created_at: now() };
      db.songs.push(row);
      save();
      return clone(row);
    },
    async deleteSong(id) {
      db.songs = (db.songs || []).filter((s) => s.id !== id);
      save();
    },
  };
}
