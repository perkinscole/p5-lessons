// The Arcade: games students chose to share, from every class of their teacher, grouped by class.
// Classmates like the games they enjoy, and the most-liked game is the Arcade champion. The list
// carries no code; a game's code is fetched when it is played.
import { h, clear, modal, attempt, toast, confirmBox, later, loading } from '../ui.js';
import { app } from '../main.js';
import { getLesson } from '../curriculum/engine.js';
import { PATHS } from '../curriculum/graph.js';
import { createPlayer } from '../sandbox.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { rankGames } from '../game/arcade.js';

const nameOf = (g) => g.student.game_name || (getLesson(g.lesson_id) || { title: 'A game' }).title;

function playGame(g, { canRate, onRated }) {
  let player;
  modal((close) => {
    player = createPlayer(() => {}, { askCamera: true });
    const stage = h('div.game-frame', loading());
    // One button: like it, or take the like back. There is nothing to press that counts against a game.
    const rate = h('div.arcade-rate');
    const drawRate = () => {
      clear(rate).append(h('button.btn.arcade-like', { type: 'button', class: g.liked ? 'on' : '', 'aria-pressed': String(!!g.liked),
        onclick: () => {
          const on = !g.liked;
          g.liked = on;
          g.likes += on ? 1 : -1;
          drawRate();
          onRated();
          later(() => app.store.likeGame(g.id, on), 'Your like did not save.', () => { g.liked = !on; g.likes += on ? -1 : 1; drawRate(); onRated(); });
        } }, g.liked ? '👍 You liked this' : '👍 Like this game'));
    };
    if (canRate) drawRate();
    (async () => {
      const game = await attempt(() => app.store.arcadeGame(g.id));
      if (!game) { clear(stage).append(h('p', 'This game could not be loaded.')); return; }
      clear(stage).append(player.el);
      player.run(game.code, game.assets || {}, game.files || {});
    })();
    return h('div.stack',
      h('div.row.between', h('div', h('h2', { translate: 'no' }, nameOf(g)), h('p.muted', 'by ', h('span', { translate: 'no' }, g.student.display_name))), h('button.btn', { onclick: close }, 'Close')),
      stage,
      h('p.muted.small', 'Click the game so it can hear your keyboard.'),
      canRate && rate,
      g.mine && h('p.muted.small', 'This is your game, so you cannot like it.'));
  }, { wide: true, onClose: () => player && player.destroy() });
}

export async function viewArcade(_main, classIdParam) {
  const isStudent = app.session.role === 'student';
  const data = await app.store.arcadeAll();
  const home = isStudent ? data.my_class : classIdParam || '';
  const root = h('div.stack');

  function draw() {
    // The server names the champions, since it also hands out their badges.
    const champs = { all: data.champion || '', classes: data.class_champions || {} };
    const champion = data.games.find((g) => g.id === champs.all);
    const card = (g) => {
      const tile = h('article.card.arcade-card', { class: g.id === champs.all ? 'champion' : champs.classes[g.class_id] === g.id ? 'class-champion' : '', style: g.student.path ? `--road:${PATHS[g.student.path].color}` : null },
        g.id === champs.all ? h('p.arcade-crown', '🏆 Arcade champion') : champs.classes[g.class_id] === g.id ? h('p.arcade-crown', '👑 Class champion') : null,
        h('img', { src: avatarURL(g.student.avatar || defaultAvatar(g.student_id), 5), alt: '' }),
        h('h3', { translate: 'no' }, nameOf(g)),
        h('p.muted', 'by ', h('span', { translate: 'no' }, g.student.display_name), g.mine ? ' (you)' : ''),
        g.likes > 0 ? h('p.arcade-score', h('strong', `👍 ${g.likes}`), h('span.muted.small', g.likes === 1 ? ' like' : ' likes')) : null,
        h('div.row',
          h('button.btn.primary', { onclick: () => playGame(g, { canRate: isStudent && !g.mine && !app.session.preview, onRated: draw }) }, 'Play'),
          !isStudent && h('button.btn', {
            onclick: async () => {
              if (!(await confirmBox('Remove this game from the Arcade?', 'The student keeps their work. It just stops being shared.', 'Remove'))) return;
              toast('Removed from the Arcade.');
              const at = data.games.indexOf(g);
              data.games.splice(at, 1);
              draw();
              later(() => app.store.teacherUnshare(g.id), 'That game could not be removed from the Arcade.', () => { data.games.splice(at, 0, g); draw(); });
            },
          }, 'Remove')));
      return tile;
    };
    // The student's own class comes first, then the others by name.
    const classes = [...data.classes].sort((a, b) => (a.id === home ? -1 : b.id === home ? 1 : a.name.localeCompare(b.name)));
    const sections = classes.map((c) => {
      const games = rankGames(data.games.filter((g) => g.class_id === c.id));
      if (!games.length && c.id !== home) return null;
      return h('details.arcade-class', { open: c.id === home || classes.length <= 3 || games.some((g) => g.id === champs.all) },
        h('summary', h('strong', { translate: 'no' }, c.name), c.id === home && isStudent ? ' · your class' : '', h('span.muted', ` · ${games.length} game${games.length === 1 ? '' : 's'}`)),
        games.length ? h('div.arcade-grid', games.map(card)) : h('p.muted', 'No games yet. Be the first to share one!'));
    }).filter(Boolean);
    clear(root).append(
      champion && h('section.card.arcade-champ',
        h('span.arcade-trophy', { 'aria-hidden': 'true' }, '🏆'),
        h('div', h('p.eyebrow', 'Arcade champion'), h('h2', { translate: 'no' }, nameOf(champion)),
          h('p', 'by ', h('strong', { translate: 'no' }, champion.student.display_name), ' · ', h('span', { translate: 'no' }, (data.classes.find((c) => c.id === champion.class_id) || { name: '' }).name), ` · 👍 ${champion.likes} likes`)),
        h('button.btn.primary', { onclick: () => playGame(champion, { canRate: isStudent && !champion.mine && !app.session.preview, onRated: draw }) }, 'Play')),
      ...(sections.length ? sections : [h('div.card', h('p', 'No games yet. Be the first to share one!'))]));
  }
  draw();
  return h('div.stack',
    h('div', h('h1', 'The Arcade'), h('p.muted', isStudent
      ? 'Games shared by every class. Play them, and like the ones you enjoy. The most-liked game is the champion, and its maker earns a badge and a trophy.'
      : `Games shared by all your classes, with the likes classmates gave them. A game needs ${data.min_likes || 3} likes to be a champion.`)),
    root);
}

export { clear };
