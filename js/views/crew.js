// "Team up": a student picks a partner or a small group for the lesson they are on. Everyone keeps
// their own computer and their own work; a team is who you ask first, and the class display stands
// you together. The teacher asked for this so a lesson, and above all an open project, feels shared.
import { h, clear, modal, toast, attempt } from '../ui.js';
import { app } from '../main.js';
import { getLesson } from '../curriculum/engine.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { crewsOf, crewColors, crewChoices, crewOn, CREW_MAX } from '../game/crew.js';
import { standingOn } from './map.js';

const ASKED = 'pixeltrail.teamask';

/** The Team up button for a lesson's header. `me` is what loadMe gave; `offer()` asks once, for a project. */
export function crewControl(lessonId, me, project = false) {
  let board = me.board;
  const meId = me.student.id;
  const lesson = getLesson(lessonId);
  const button = h('button.btn.crew-btn', { type: 'button', onclick: () => open() });
  const mates = () => { const id = crewOn(board.find((s) => s.id === meId), lessonId); return id ? (crewsOf(board).get(id) || []).filter((s) => s.id !== meId) : []; };
  const stepOf = (s) => {
    const w = (s.works || []).find((x) => x.lesson_id === lessonId);
    if (!w) return 'Not started yet';
    if (w.status === 'submitted' || w.status === 'approved') return 'Handed in';
    return `On step ${Math.min((Number(w.step_at) || 0) + 1, lesson.steps.length)} of ${lesson.steps.length}`;
  };
  const face = (s) => h('img', { src: avatarURL(s.avatar || defaultAvatar(s.id), 3), alt: '' });

  function label() {
    const team = mates();
    const color = team.length ? crewColors(board).get(board.find((s) => s.id === meId).crew.id) : '';
    button.className = `btn crew-btn ${team.length ? 'on' : ''}`;
    button.style.setProperty('--crew', color || 'transparent');
    clear(button).append(...(team.length ? ['👥 ', h('span', { translate: 'no' }, team.map((s) => s.display_name).join(' + '))] : ['👥 Team up']));
    button.title = team.length ? 'Your team for this lesson' : 'Pick a partner or a small group for this lesson';
  }

  async function act(work, done) {
    const ok = await attempt(async () => { await work(); return true; });
    if (!ok) return false;
    const fresh = await attempt(() => app.store.classBoard(me.cls.id));
    if (fresh) board = fresh;
    label();
    if (done) toast(done);
    return true;
  }

  function open(first) {
    modal((close) => {
      const body = h('div.stack');
      const draw = () => {
        const team = mates();
        const room = team.length + 1 < CREW_MAX;
        const choices = room ? crewChoices(board, meId, lessonId, standingOn) : [];
        clear(body).append(...[
          h('h2', team.length ? '👥 Your team' : '👥 Team up'),
          h('p', team.length
            ? 'You each build your own on your own computer. Stuck? Ask your team first.'
            : project
              ? 'This is an open project. Pick a partner or a small group. You each build your own game, share ideas, and playtest for each other.'
              : 'Pick a partner or a small group for this lesson. You each build your own on your own computer, and help each other.'),
          team.length > 0 && h('ul.crew-list', team.map((s) => h('li.crew-row.crew-mine', { style: `--crew:${crewColors(board).get(s.crew.id) || ''}` }, face(s), h('div.grow', h('strong', { translate: 'no' }, s.display_name), h('div.muted.small', stepOf(s)))))),
          team.length > 0 && room && choices.length > 0 && h('h3', 'Add one more'),
          choices.length > 0 && h('ul.crew-list', choices.map((s) => {
            const theirs = crewOn(s, lessonId) ? (crewsOf(board).get(s.crew.id) || []).filter((x) => x.id !== s.id) : [];
            return h('li.crew-row', face(s),
              h('div.grow', h('strong', { translate: 'no' }, s.display_name), h('div.muted.small', { translate: 'no' }, theirs.length ? `With ${theirs.map((x) => x.display_name).join(' + ')}` : stepOf(s))),
              h('button.btn.primary.small', { type: 'button', onclick: async (e) => { e.target.disabled = true; if (await act(() => app.store.joinCrew(lessonId, s.id), `You and ${s.display_name} are a team.`)) draw(); else e.target.disabled = false; } }, theirs.length ? 'Join' : 'Team up'));
          })),
          !team.length && !choices.length && h('p.muted', 'Nobody else is on this lesson right now. Look again when a classmate starts it.'),
          team.length > 0 && !room && h('p.muted.small', 'A team is 2 or 3 people, so yours is full.'),
          h('div.row.end',
            team.length > 0 && h('button.btn', { type: 'button', onclick: async () => { if (await act(() => app.store.leaveCrew(), 'You left the team.')) draw(); } }, 'Leave the team'),
            h('button.btn.primary', { type: 'button', onclick: close }, team.length ? 'Done' : first ? 'Work on my own' : 'Close'))].filter(Boolean));
      };
      draw();
      return body;
    });
  }

  label();
  return {
    el: button,
    /** Ask once for this lesson in this browser, when there is somebody to pick and no team yet. */
    offer() {
      const key = `${ASKED}.${meId}.${lessonId}`;
      try { if (localStorage.getItem(key)) return; } catch (_) { return; }
      if (mates().length || !crewChoices(board, meId, lessonId, standingOn).length) return;
      // Wait for the lesson's opening card to be closed, so two pop-ups never sit on each other.
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        if (!document.body.contains(button) || tries > 600) { clearInterval(timer); return; }
        if (document.querySelector('.backdrop') || document.hidden) return;
        clearInterval(timer);
        try { localStorage.setItem(key, '1'); } catch (_) { /* It will ask again next time. */ }
        if (!mates().length) open(true);
      }, 700);
    },
  };
}
