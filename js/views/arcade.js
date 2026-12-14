// The Arcade: games students chose to share, from every class of their teacher, grouped by class.
// Classmates rate games with stars, and the best-rated game is the Arcade champion. The list
// carries no code; a game's code is fetched when it is played.
import { h, clear, modal, attempt, toast, confirmBox, later, loading } from '../ui.js';
import { app } from '../main.js';
import { getLesson } from '../curriculum/engine.js';
import { PATHS } from '../curriculum/graph.js';
import { createPlayer } from '../sandbox.js';
import { avatarURL, defaultAvatar } from '../game/avatar.js';
import { MIN_VOTES, starsOf, rankGames, champions } from '../game/arcade.js';

const nameOf = (g) => g.student.game_name || (getLesson(g.lesson_id) || { title: 'A game' }).title;
const starText = (g) => (starsOf(g) === null ? 'New' : `⭐ ${starsOf(g).toFixed(1)}`);

function playGame(g, { canRate, onRated }) {
  let player;
  modal((close) => {
    player = createPlayer(() => {}, { askCamera: true });
    const stage = h('div.game-frame', loading());
    // Five stars to tap. Tapping again changes your rating.
    const rate = h('div.arcade-rate');
    const drawRate = () => {
      clear(rate).append(h('span', g.my_stars ? 'Your rating:' : 'Rate this game:'),
        h('span.arcade-stars', { role: 'group', 'aria-label': 'Rate this game from 1 to 5 stars' }, [1, 2, 3, 4, 5].map((n) => h('button', {
          type: 'button', class: n <= g.my_stars ? 'on' : '', 'aria-label': `${n} star${n === 1 ? '' : 's'}`, 'aria-pressed': String(n === g.my_stars),
          onclick: () => {
            const before = { my: g.my_stars, sum: g.sum, votes: g.votes };
            g.sum += n - g.my_stars;
            if (!g.my_stars) g.votes += 1;
            g.my_stars = n;
            drawRate();
            onRated();
            later(() => app.store.rateGame(g.id, n), 'Your rating did not save.', () => { g.my_stars = before.my; g.sum = before.sum; g.votes = before.votes; drawRate(); onRated(); });
          },
        }, n <= g.my_stars ? '★' : '☆'))));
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
      g.mine && h('p.muted.small', 'This is your game, so you cannot rate it.'));
  }, { wide: true, onClose: () => player && player.destroy() });
}

export async function viewArcade(_main, classIdParam) {
  const isStudent = app.session.role === 'student';
  const data = await app.store.arcadeAll();
  const home = isStudent ? data.my_class : classIdParam || '';
  const root = h('div.stack');

  function draw() {
    const champs = champions(data.games);
    const champion = data.games.find((g) => g.id === champs.all);
    const card = (g) => {
      const tile = h('article.card.arcade-card', { class: g.id === champs.all ? 'champion' : champs.classes[g.class_id] === g.id ? 'class-champion' : '', style: g.student.path ? `--road:${PATHS[g.student.path].color}` : null },
        g.id === champs.all ? h('p.arcade-crown', '🏆 Arcade champion') : champs.classes[g.class_id] === g.id ? h('p.arcade-crown', '👑 Class champion') : null,
        h('img', { src: avatarURL(g.student.avatar || defaultAvatar(g.student_id), 5), alt: '' }),
        h('h3', { translate: 'no' }, nameOf(g)),
        h('p.muted', 'by ', h('span', { translate: 'no' }, g.student.display_name), g.mine ? ' (you)' : ''),
        h('p.arcade-score', { title: starsOf(g) === null ? `Stars show after ${MIN_VOTES} ratings` : `${g.votes} ratings` }, h('strong', starText(g)), starsOf(g) !== null ? h('span.muted.small', ` (${g.votes})`) : g.votes > 0 ? h('span.muted.small', ` · ${g.votes} of ${MIN_VOTES} ratings`) : null),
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
          h('p', 'by ', h('strong', { translate: 'no' }, champion.student.display_name), ' · ', h('span', { translate: 'no' }, (data.classes.find((c) => c.id === champion.class_id) || { name: '' }).name), ` · ${starText(champion)} from ${champion.votes} ratings`)),
        h('button.btn.primary', { onclick: () => playGame(champion, { canRate: isStudent && !champion.mine && !app.session.preview, onRated: draw }) }, 'Play')),
      ...(sections.length ? sections : [h('div.card', h('p', 'No games yet. Be the first to share one!'))]));
  }
  draw();
  return h('div.stack',
    h('div', h('h1', 'The Arcade'), h('p.muted', isStudent
      ? `Games shared by every class. Play them and rate them with stars. The best-rated game is the champion. Stars show after ${MIN_VOTES} ratings.`
      : `Games shared by all your classes, with the stars classmates gave them. Stars show after ${MIN_VOTES} ratings.`)),
    root);
}

export { clear };
