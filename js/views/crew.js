// Teams students pick. "Team up" in a lesson's header: a student asks a classmate on the same
// lesson, the classmate says yes or no, and either can leave. Everyone keeps their own computer and
// their own work; a team is who you ask first, with a name and a banner of its own, and the class
// display stands you together. The teacher asked for this so a lesson, and above all an open
// project, feels shared. Also here: the banner, the team board for the display, and the teacher's
// controls.
import { h, clear, modal, toast, attempt, later } from '../ui.js';
import { app, render } from '../main.js';
import { getLesson } from '../curriculum/engine.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { crewsOf, crewChoices, crewOn, CREW_MAX, bannerOf, bannerText, rankTeams, BANNER_COLORS, BANNER_PATTERNS, BANNER_MARKS, NAME_MAX, SHARE_LESSONS } from '../game/crew.js';
import { standingOn } from './map.js';
import { loadMe } from './student.js';

const ASKED = 'pixeltrail.teamask';

/** A team's banner: a little flag in its colour and pattern with its emblem. `b` is from bannerOf. */
export const bannerEl = (b, cls = '') => h(`b.banner.banner-${BANNER_PATTERNS[b.pattern]}${cls}`, { style: `--bc:${b.hex}`, 'aria-hidden': 'true', translate: 'no' }, h('i', BANNER_MARKS[b.mark]));

/** The Team up button for a lesson's header. `me` is what loadMe gave; `offer()` asks once at the start. */
export function crewControl(lessonId, me, project = false, group = null) {
  let board = me.board;
  let mine = { crew_id: '', ask: null, asked: [] };
  let known = null; // the team the page last showed, so a change made elsewhere is noticed
  let redraw = null; // set while the panel is open
  let asking = false; // an invitation's pop-up is open
  let offered = ''; // the offer to share one project that has been shown as a pop-up
  const canShare = SHARE_LESSONS.includes(lessonId);
  const meId = me.student.id;
  const lesson = getLesson(lessonId);
  const button = h('button.btn.crew-btn', { type: 'button', onclick: () => open() });
  const myRow = () => board.find((s) => s.id === meId);
  const mates = () => { const id = crewOn(myRow(), lessonId); return id ? (crewsOf(board).get(id) || []).filter((s) => s.id !== meId) : []; };
  const nameOf = (id) => (board.find((s) => s.id === id) || {}).display_name || 'A classmate';
  // A team carries on to the next lesson with its name, banner and points. The student's own row is
  // moved here at once, so the page shows the team, and the server is told behind it.
  const had = myRow() && myRow().crew;
  if (had && had.id && had.lesson_id !== lessonId && !group && crewsOf(board).has(had.id)) {
    had.lessons = [...new Set([...(had.lessons || [had.lesson_id]), lessonId])];
    had.lesson_id = lessonId;
    app.store.keepCrew(lessonId).catch(() => { /* The team is asked for again the next time the lesson opens. */ });
  }
  const stepOf = (s) => {
    const w = (s.works || []).find((x) => x.lesson_id === lessonId);
    if (!w) return 'Not started yet';
    if (w.status === 'submitted' || w.status === 'approved') return 'Handed in';
    return `On step ${Math.min((Number(w.step_at) || 0) + 1, lesson.steps.length)} of ${lesson.steps.length}`;
  };
  const face = (s) => h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 3), alt: '' });

  function label() {
    const team = mates();
    const crew = team.length ? myRow().crew : null;
    button.className = `btn crew-btn ${team.length ? 'on' : ''} ${mine.ask ? 'asked' : ''}`;
    clear(button).append(...(mine.ask && !team.length ? ['📨 A team invitation']
      : team.length ? [bannerEl(bannerOf(crew), '.tiny'), ' ', h('span', { translate: 'no' }, crew.name || team.map((s) => s.display_name).join(' + '))] : ['👥 Team up']));
    button.title = team.length ? 'Your team for this lesson' : 'Pick a partner or a small group for this lesson';
  }

  // Ask the server how things stand. Often at first and while an invitation is out, then seldom.
  const opened = Date.now();
  let last = 0;
  let mounted = false;
  async function check(force) {
    if (document.body.contains(button)) mounted = true;
    else if (mounted) { clearInterval(timer); return; }
    if (document.hidden && !force) return;
    // An invitation that could not be shown over another pop-up is shown as soon as that one closes.
    if (!force && mine.ask && mine.ask.lesson_id === lessonId && !crewOn(myRow(), lessonId)) invite();
    // Often only while an invitation is out; otherwise seldom, so a whole class in a lesson is a
    // trickle of requests and not a stream.
    const waiting = mine.ask || mine.asked.length || mine.share;
    const early = Date.now() - opened < 5 * 60000;
    if (!force && Date.now() - last < (waiting ? 25000 : early ? 50000 : 180000)) return;
    last = Date.now();
    let now;
    try { now = await app.store.myCrew(); } catch (_) { return; }
    const changed = known !== null && now.crew_id !== known;
    mine = now;
    known = now.crew_id;
    if (changed || force) { const fresh = await app.store.classBoard(me.cls.id).catch(() => null); if (fresh) board = fresh; }
    if (changed && mates().length) toast(`You are on a team with ${mates().map((s) => s.display_name).join(' and ')}.`);
    // The team agreed to build one game (or it was ended): open the lesson again, as a group or alone.
    if (canShare && mounted && !!now.shared !== !!group && (now.shared || (group && group.made_by === 'students'))) {
      clearInterval(timer);
      toast(now.shared ? 'Your team is now building one game together.' : 'You are back on your own project.');
      render();
      return;
    }
    label();
    if (redraw) redraw();
    if (mine.ask && mine.ask.lesson_id === lessonId && !crewOn(myRow(), lessonId)) invite();
    // A teammate offered to build one game together: show it once, as a pop-up.
    if (mine.share && !mine.share.agreed.includes(meId) && offered !== mine.share.lead && !redraw && !document.querySelector('.backdrop')) { offered = mine.share.lead; open(); }
  }
  const timer = setInterval(() => check(false), 7000);

  /** Somebody asked: say yes or no. Waits for any other pop-up to be closed first. */
  function invite() {
    if (asking || document.querySelector('.backdrop')) return;
    asking = true;
    const ask = mine.ask;
    const answer = async (yes, close) => {
      close();
      const ok = await attempt(async () => { await app.store.answerCrew(yes); return true; });
      mine = { ...mine, ask: null };
      if (ok) await check(true);
      label();
    };
    modal((close) => h('div.stack',
      h('h2', '📨 Team up?'),
      h('p', h('strong', { translate: 'no' }, ask.name || nameOf(ask.from)), ' asked you to be on a team for this lesson.'),
      h('p.muted.small', 'You each still build your own on your own computer.'),
      h('div.row.end', h('button.btn', { type: 'button', onclick: () => answer(false, close) }, 'No thanks'), h('button.btn.primary', { type: 'button', onclick: () => answer(true, close) }, 'Yes, team up'))),
    { onClose: () => { asking = false; } });
  }

  /** The name and banner, for anyone on the team to change. */
  function editor(crew, done) {
    const b = { ...bannerOf(crew) };
    const name = h('input', { type: 'text', maxlength: String(NAME_MAX), value: crew.name || '', placeholder: 'Team name', 'aria-label': 'Team name', translate: 'no' });
    const preview = h('div.banner-preview');
    const picks = h('div.stack.tight');
    const draw = () => {
      b.hex = BANNER_COLORS[b.color];
      clear(preview).append(bannerEl(b, '.big'));
      const row = (title, list, key, show) => h('div.banner-row', { role: 'group', 'aria-label': title }, list.map((x, i) => h('button.banner-pick', { type: 'button', class: b[key] === i ? 'on' : '', 'aria-pressed': String(b[key] === i), title, onclick: () => { b[key] = i; draw(); } }, show(x, i))));
      clear(picks).append(
        row('Colour', BANNER_COLORS, 'color', (x) => h('span.banner-swatch', { style: `background:${x}` })),
        row('Pattern', BANNER_PATTERNS, 'pattern', (_, i) => bannerEl({ ...b, pattern: i, mark: b.mark }, '.tiny')),
        row('Emblem', BANNER_MARKS, 'mark', (x) => h('span', { translate: 'no' }, x)));
    };
    draw();
    return h('div.stack.banner-edit',
      h('div.row', preview, h('label.field.grow', h('span', 'Team name'), name)),
      picks,
      h('div.row.end', h('button.btn.primary', { type: 'button', onclick: async (e) => {
        e.target.disabled = true;
        const ok = await attempt(async () => { await app.store.nameCrew(name.value, bannerText(b)); return true; });
        if (ok) { await check(true); toast('Team banner saved.'); }
        done();
      } }, 'Save banner')));
  }

  /** On a project: the offer to build one game together, and everyone's answer to it. */
  function sharing(team, draw) {
    if (group) return h('p.crew-shared', '🤝 Your team is building one game together. Each person edits a different file.');
    const say = async (lead, said) => {
      const out = await attempt(() => app.store.shareCrew(lead));
      if (out && said && !out.shared) toast(said);
      last = 0;
      await check(true);
      if (redraw) draw();
    };
    const share = mine.share;
    if (share) {
      const whose = share.lead === meId ? 'your' : `${nameOf(share.lead)}'s`;
      const said = share.agreed.includes(meId);
      const waiting = [...team.map((s) => s.id), meId].filter((x) => !share.agreed.includes(x)).map((x) => (x === meId ? 'you' : nameOf(x)));
      return h('div.stack.tight.crew-share',
        h('strong', '🤝 Build one game together?'),
        h('p.small', { translate: 'no' }, `The team would share one project, starting from ${whose} game. Everyone has to say yes.`),
        !said && share.lead !== meId && h('p.small', 'Your own work on this lesson would be replaced by the shared game.'),
        h('p.muted.small', { translate: 'no' }, `Waiting for: ${waiting.join(', ')}`),
        h('div.row.end', h('button.btn.small', { type: 'button', onclick: () => say('', '') }, said ? 'Take it back' : 'No thanks'),
          !said && h('button.btn.primary.small', { type: 'button', onclick: () => say(share.lead, 'You said yes.') }, 'Yes, share one game')));
    }
    const pick = h('select', { 'aria-label': 'Whose game to start from' }, h('option', { value: meId }, 'My game'), team.map((s) => h('option', { value: s.id, translate: 'no' }, `${s.display_name}'s game`)));
    return h('details.crew-share',
      h('summary', '🤝 Build one game together'),
      h('div.stack.tight',
        h('p.small', 'Your team can share one project. Each person edits a different file, and everyone hands in the same game. Everyone has to say yes.'),
        h('p.small', 'The others\' own work on this lesson is replaced by the shared game.'),
        h('div.row', h('label.field.small.grow', h('span', 'Start from'), pick), h('button.btn.primary.small', { type: 'button', onclick: () => say(pick.value, 'Asked your team. Everyone needs to say yes.') }, 'Ask my team'))));
  }

  function open(first) {
    let editing = false;
    modal((close) => {
      const body = h('div.stack');
      const draw = () => {
        const team = mates();
        const crew = team.length ? myRow().crew : null;
        const room = team.length + 1 < CREW_MAX && !group;
        const choices = room ? crewChoices(board, meId, lessonId, standingOn) : [];
        const ask = async (s, e) => {
          e.target.disabled = true;
          const out = await attempt(() => app.store.askCrew(lessonId, s.id));
          if (out && out.asked) { mine = { ...mine, asked: [...mine.asked, s.id] }; toast(`Asked ${s.display_name}. They need to say yes.`); }
          last = 0;
          if (out && out.joined) await check(true); else draw();
        };
        clear(body).append(...[
          h('h2', team.length ? ['👥 ', h('span', { translate: 'no' }, crew.name || 'Your team')] : '👥 Team up'),
          mine.ask && !team.length && h('div.crew-row.crew-invite', h('div.grow', h('strong', { translate: 'no' }, mine.ask.name || nameOf(mine.ask.from)), ' asked you to team up.'),
            h('button.btn.primary.small', { type: 'button', onclick: () => { close(); invite(); } }, 'Answer')),
          h('p', group ? 'You are building one game together, each on your own computer.' : team.length
            ? 'You each build your own on your own computer. Stuck? Ask your team first.'
            : project
              ? 'This is an open project. Ask a partner or a small group. You each build your own game, share ideas, and playtest for each other.'
              : 'Ask a partner or a small group for this lesson. You each build your own on your own computer, and help each other.'),
          team.length > 0 && !editing && h('div.row.crew-standard', bannerEl(bannerOf(crew), '.big'), h('button.btn.small', { type: 'button', onclick: () => { editing = true; draw(); } }, bannerOf(crew).made || crew.name ? '✏️ Change name and banner' : '🚩 Name your team and make its banner')),
          team.length > 0 && editing && editor(crew, () => { editing = false; draw(); }),
          team.length > 0 && h('ul.crew-list', team.map((s) => h('li.crew-row.crew-mine', { style: `--crew:${bannerOf(crew).hex}` }, face(s), h('div.grow', h('strong', { translate: 'no' }, s.display_name), h('div.muted.small', stepOf(s)))))),
          team.length > 0 && room && choices.length > 0 && h('h3', 'Ask one more'),
          choices.length > 0 && h('ul.crew-list', choices.map((s) => {
            const theirs = crewOn(s, lessonId) ? (crewsOf(board).get(s.crew.id) || []).filter((x) => x.id !== s.id) : [];
            const waiting = mine.asked.includes(s.id);
            return h('li.crew-row', face(s),
              h('div.grow', h('strong', { translate: 'no' }, s.display_name), h('div.muted.small', { translate: 'no' }, theirs.length ? `With ${theirs.map((x) => x.display_name).join(' + ')}` : stepOf(s))),
              waiting ? h('span.muted.small', 'Asked. Waiting for a yes…') : h('button.btn.primary.small', { type: 'button', onclick: (e) => ask(s, e) }, 'Ask'));
          })),
          !team.length && !choices.length && h('p.muted', 'Nobody else is on this lesson right now. Look again when a classmate starts it.'),
          team.length > 0 && !room && !group && h('p.muted.small', 'A team is 2 or 3 people, so yours is full.'),
          team.length > 0 && canShare && sharing(team, draw),
          team.length > 0 && h('p.small', h('a', { href: '#/teams', onclick: close }, '🏆 See the team board')),
          h('div.row.end',
            team.length > 0 && h('button.btn', { type: 'button', onclick: async () => { const ok = await attempt(async () => { await app.store.leaveCrew(); return true; }); if (ok) { await check(true); toast('You left the team.'); draw(); } } }, 'Leave the team'),
            h('button.btn.primary', { type: 'button', onclick: close }, team.length ? 'Done' : first ? 'Work on my own' : 'Close'))].filter(Boolean));
      };
      redraw = draw;
      draw();
      return body;
    }, { onClose: () => { redraw = null; } });
  }

  label();
  check(true);
  return {
    el: button,
    /** Ask once for this lesson in this browser, when there is somebody to pick and no team yet. */
    offer() {
      const key = `${ASKED}.${meId}.${lessonId}`;
      try { if (localStorage.getItem(key)) return; } catch (_) { return; }
      if (mates().length || !crewChoices(board, meId, lessonId, standingOn).length) return;
      // Wait for the lesson's opening card to be closed, so two pop-ups never sit on each other.
      let tries = 0;
      const wait = setInterval(() => {
        tries++;
        if (!document.body.contains(button) || tries > 600) { clearInterval(wait); return; }
        if (document.querySelector('.backdrop') || document.hidden) return;
        clearInterval(wait);
        try { localStorage.setItem(key, '1'); } catch (_) { /* It will ask again next time. */ }
        if (!mates().length && !mine.ask) open(true);
      }, 700);
    },
  };
}

/** The team board for the class display: every team ranked by team XP, under its banner. */
export function teamBoard(board, meId = '') {
  const teams = rankTeams(board);
  if (!teams.length) return h('p.pj-empty', meId ? 'No teams yet. Make one with 👥 Team up at the top of a lesson.' : 'No teams yet. Students make one with 👥 Team up in a lesson.');
  const top = Math.max(1, ...teams.map((t) => t.xp));
  const mine = (t) => !!meId && t.members.some((s) => s.id === meId);
  return h('ol.team-board', teams.map((t, i) => h('li.team-line', { class: mine(t) ? 'mine' : '', style: `--bc:${t.banner.hex}` },
    h('b.team-place', String(i + 1)),
    bannerEl(t.banner, '.flag'),
    h('div.team-who', h('strong', h('span', { translate: 'no' }, t.name), mine(t) && h('span.tag.team-you', 'Your team')),
      h('span.team-mates', { translate: 'no' }, t.members.map((s) => h('span', h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 2), alt: '' }), s.display_name)))),
    h('div.team-bar', h('i', { style: `width:${Math.round((t.xp / top) * 100)}%` })),
    h('b.team-xp', { translate: 'no' }, `${t.xp} XP`))));
}

/** The student's page: their class's teams ranked by team XP, with their own marked. */
export async function viewTeams() {
  const me = await loadMe();
  return h('div.stack.team-page',
    h('div', h('h1', '🏆 Team board'), h('p.muted', 'Team XP is what a team has earned on the lessons it has done together, shared between its members. Steps, handing in and stretch goals all count.')),
    teamBoard(me.board, me.student.id));
}

/** The teacher's part of the class page: every team, with ways to rename it, take someone out or end it. */
export function teamsTab(cls, board, refresh) {
  const teams = rankTeams(board);
  let open = cls.teams !== 'off';
  const sw = h('button.btn', { type: 'button', onclick: () => {
    open = !open; drawSwitch();
    later(() => app.store.setTeamsOpen(cls.id, open), 'That did not save. Press the button again.', () => { open = !open; drawSwitch(); });
  } });
  const drawSwitch = () => { sw.textContent = open ? 'Students can pick teams: on' : 'Students can pick teams: off'; sw.className = `btn ${open ? 'primary' : ''}`; sw.setAttribute('aria-pressed', String(open)); };
  drawSwitch();
  const act = async (what, said) => { const ok = await attempt(async () => { await app.store.crewAdmin(cls.id, what); return true; }); if (ok) { toast(said); refresh(); } };
  return h('div.stack',
    h('section.card.stack',
      h('div.row', sw, teams.length > 0 && h('button.btn', { type: 'button', onclick: () => { if (window.confirm('End every team in this class? Nobody loses any work.')) act({ action: 'all' }, 'Every team was ended.'); } }, 'End all teams')),
      h('p.muted.small', 'A student asks a classmate on the same lesson with 👥 Team up, and the classmate says yes. They each do their own work. A team stays together from lesson to lesson until someone leaves. Team XP is what its members have earned on the lessons they have done as a team, averaged; it never uses a grade.')),
    teams.length ? teams.map((t) => {
      const name = h('input', { type: 'text', value: t.members[0].crew.name || '', maxlength: String(NAME_MAX), placeholder: 'No name yet', 'aria-label': 'Team name', translate: 'no' });
      return h('section.card.stack.tight.team-card', { style: `--bc:${t.banner.hex}` },
        h('div.row', bannerEl(t.banner, '.flag'), h('strong.grow', { translate: 'no' }, t.name), h('span.muted.small', `${getLesson(t.lesson_id)?.title || t.lesson_id} · ${t.xp} team XP`)),
        h('ul.crew-list', t.members.map((s) => h('li.crew-row', h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 3), alt: '' }), h('strong.grow', { translate: 'no' }, s.display_name),
          h('button.btn.small', { type: 'button', onclick: () => act({ action: 'remove', student_id: s.id }, `${s.display_name} was taken off the team.`) }, 'Take off the team')))),
        h('div.row', name, h('button.btn.small', { type: 'button', onclick: () => act({ action: 'rename', crew_id: t.id, name: name.value }, name.value.trim() ? 'The name was changed.' : 'The name was cleared.') }, 'Save name'),
          h('button.btn.small', { type: 'button', onclick: () => act({ action: 'break', crew_id: t.id }, 'The team was ended.') }, 'End this team')));
    }) : h('p.muted', 'No teams yet.'));
}
