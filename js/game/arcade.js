// The Arcade's likes, with no screen code so they can be tested. Likes come from classmates only,
// never from grades. The teacher worried star ratings could hurt a student, so there are only
// likes: a like can add to a game and nothing can take away from it.
export const MIN_LIKES = 3;

/** Most liked first, then newest. */
export function rankGames(games) {
  return [...games].sort((a, b) => b.likes - a.likes || String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
}

/**
 * The champion of everything, and of each class: { all: id or '', classes: { classId: id } }.
 * A game needs a few likes first, and a tie goes to the game shared first. The server does the
 * same sum (arcadeChamps_ in Code.gs), since it also hands out the champion's badge.
 */
export function champions(games) {
  const rated = games.filter((g) => g.likes >= MIN_LIKES)
    .sort((x, y) => y.likes - x.likes || String(x.updated_at).localeCompare(String(y.updated_at)) || String(x.id).localeCompare(String(y.id)));
  const classes = {};
  for (const g of rated) if (!classes[g.class_id]) classes[g.class_id] = g.id;
  return { all: rated.length ? rated[0].id : '', classes };
}
