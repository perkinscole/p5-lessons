// The Arcade's ratings, with no screen code so they can be tested. Stars come from classmates
// only, never from grades. A game needs a few ratings before its stars show or it can be champion,
// so one friend's five stars cannot crown a game, and one unkind rating is never shown by itself.
export const MIN_VOTES = 3;

/** Average stars to one decimal place, or null until enough classmates have rated it. */
export const starsOf = (g) => (g.votes >= MIN_VOTES ? Math.round((g.sum / g.votes) * 10) / 10 : null);

/** For ranking: the average pulled toward 3.5 while there are few ratings, so 4.6 from 20 beats 5.0 from 3. */
export const rankScore = (g) => (g.sum + 3.5 * 4) / (g.votes + 4);

/** Best first: rated games by score, then the rest newest first. */
export function rankGames(games) {
  return [...games].sort((a, b) => {
    const ra = a.votes >= MIN_VOTES;
    const rb = b.votes >= MIN_VOTES;
    if (ra !== rb) return ra ? -1 : 1;
    if (ra && rankScore(a) !== rankScore(b)) return rankScore(b) - rankScore(a);
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
  });
}

/** The champion of everything, and of each class: { all: id or '', classes: { classId: id } }. */
export function champions(games) {
  const rated = rankGames(games.filter((g) => g.votes >= MIN_VOTES));
  const classes = {};
  for (const g of rated) if (!classes[g.class_id]) classes[g.class_id] = g.id;
  return { all: rated.length ? rated[0].id : '', classes };
}
