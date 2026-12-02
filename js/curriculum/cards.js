// Code cards: ready-made features a student can add to their own game, the way Scratch cards
// work. The teacher asked for them for the open projects, where nobody hands out the code: a card
// says "if you want this in your game, add this", in a few small pieces, with a line on how each
// piece works and one thing to change to make it theirs.
//
// No screen code here, so the tests can add every card to every road's finished game.
//
// Cards are written against the names every road shares (playerX, playerY, playerSize, score, won,
// lost, resetGame, and the main function playGame, or draw before the game states lesson). A piece
// goes in one of five places every game has, so "Add it for me" always knows where:
//   top     with the variables, at the very top
//   start   the first line inside the main function
//   end     the end of the main function
//   reset   inside resetGame(), so a new round starts fresh
//   bottom  below everything, for a new function
// Each card's own variables have names no road uses, so adding one never clashes.
import { applyEdit } from './engine.js';

export const PLACES = {
  top: 'At the very top, with your other variables',
  start: 'Just below the line `function playGame() {`',
  end: 'At the end of `playGame()`, above its closing `}`',
  reset: 'Inside `resetGame()`, just below its first line',
  bottom: 'At the very bottom, below everything else',
};

export const CARDS = [
  {
    id: 'timer', icon: '⏱️', title: 'Countdown timer', does: 'The player has 30 seconds. When time runs out, the game is lost.',
    pieces: [
      { where: 'top', code: 'let timeLeft = 30;', how: 'A variable that holds how many seconds are left.' },
      { where: 'end', code: `  // countdown timer
  timeLeft = timeLeft - 1 / 60;
  fill(255);
  textSize(18);
  text("Time: " + ceil(timeLeft), 160, 24);
  if (timeLeft <= 0) {
    lost = true;
  }`, how: 'The game draws 60 frames a second, so taking away 1/60 each frame takes away 1 each second. `ceil` rounds up to a whole number.' },
      { where: 'reset', code: '  timeLeft = 30;', how: 'A new round gets a full clock again.' },
    ],
    yours: 'Change both `30`s to make the round longer or shorter.',
  },
  {
    id: 'bonus', icon: '⭐', title: 'Bonus star', does: 'A star appears. Touching it gives 5 points and moves it somewhere new.',
    pieces: [
      { where: 'top', code: 'let bonusX = 200;\nlet bonusY = 150;', how: 'Two variables for where the star is.' },
      { where: 'end', code: `  // bonus star
  fill(255, 230, 90);
  ellipse(bonusX, bonusY, 16, 16);
  if (dist(playerX + playerSize / 2, playerY + playerSize / 2, bonusX, bonusY) < playerSize) {
    score = score + 5;
    bonusX = random(30, 370);
    bonusY = random(60, 300);
  }`, how: '`dist` measures from the middle of the player to the star. When that is small they touch, so the score goes up and `random` picks a new spot.' },
    ],
    yours: 'Change the `5` to make the star worth more, or change its color.',
  },
  {
    id: 'shield', icon: '🛡️', title: 'Shield', does: 'Press S for 3 safe seconds. Then the shield needs 5 seconds to recharge.',
    pieces: [
      { where: 'top', code: 'let shieldTime = -300;', how: 'Counts frames. Above 0 the shield is on. At -300 or lower it is ready to use.' },
      { where: 'end', code: `  // shield: press S for 3 safe seconds
  if (keyIsDown(83) && shieldTime <= -300) {
    shieldTime = 180;
  }
  shieldTime = shieldTime - 1;
  if (shieldTime > 0) {
    lost = false;
    noFill();
    stroke(120, 220, 255);
    ellipse(playerX + playerSize / 2, playerY + playerSize / 2, playerSize * 2, playerSize * 2);
    noStroke();
  }`, how: '83 is the S key. 180 frames is 3 seconds. While the shield is on, `lost` is set back to false, so nothing can end the game.' },
      { where: 'reset', code: '  shieldTime = -300;', how: 'A new round starts with the shield ready.' },
    ],
    yours: 'Change `180` to make the shield last longer, or `-300` to change the recharge.',
  },
  {
    id: 'shake', icon: '💥', title: 'Screen shake', does: 'The whole screen shakes for a moment every time the score goes up.',
    pieces: [
      { where: 'top', code: 'let shake = 0;\nlet shakeScore = 0;', how: '`shake` is how hard to shake right now. `shakeScore` remembers the score from the frame before.' },
      { where: 'start', code: `  // screen shake
  if (shake > 0) {
    translate(random(-shake, shake), random(-shake, shake));
    shake = shake - 1;
  }`, how: '`translate` slides everything drawn after it. A small random slide each frame looks like shaking, and it fades as `shake` counts down.' },
      { where: 'end', code: `  // shake when the score goes up
  if (score > shakeScore) {
    shake = 8;
  }
  shakeScore = score;`, how: 'If the score is bigger than it was last frame, something good just happened, so start a shake.' },
    ],
    yours: 'Change the `8` for a bigger or smaller shake.',
  },
  {
    id: 'trail', icon: '✨', title: 'Player trail', does: 'A fading trail follows the player, showing where they have just been.',
    pieces: [
      { where: 'top', code: 'let trail = [];', how: 'An empty list. It will hold the last few places the player stood.' },
      { where: 'end', code: `  // trail behind the player
  trail.push({ x: playerX, y: playerY });
  if (trail.length > 12) {
    trail.shift();
  }
  for (let i = 0; i < trail.length; i = i + 1) {
    fill(255, 255, 255, i * 8);
    rect(trail[i].x + playerSize / 4, trail[i].y + playerSize / 4, playerSize / 2, playerSize / 2);
  }`, how: '`push` adds where the player is now, and `shift` drops the oldest spot. The loop draws each one. The fourth number in `fill` is how see-through it is.' },
    ],
    yours: 'Change `12` for a longer trail, or change the color in `fill`.',
  },
  {
    id: 'best', icon: '🏆', title: 'Best score', does: 'Shows the best score so far, and keeps it when a new round starts.',
    pieces: [
      { where: 'top', code: 'let best = 0;', how: 'A variable for the highest score yet. `resetGame()` does not touch it, so it lasts between rounds.' },
      { where: 'end', code: `  // best score so far
  if (score > best) {
    best = score;
  }
  fill(255);
  textSize(14);
  text("Best: " + best, 10, 390);`, how: 'Whenever the score beats the best, the best becomes the score. `text` shows it at the bottom.' },
    ],
    yours: 'Move it by changing `10, 390`, or change the word "Best".',
  },
  {
    id: 'chaser', icon: '👾', title: 'A chaser', does: 'A new enemy slowly follows the player. If it touches them, the game is lost.',
    pieces: [
      { where: 'top', code: 'let chaserX = 380;\nlet chaserY = 380;', how: 'Where the chaser is. It starts in the bottom corner.' },
      { where: 'end', code: `  // a chaser that follows the player
  if (chaserX < playerX) { chaserX = chaserX + 0.8; }
  if (chaserX > playerX) { chaserX = chaserX - 0.8; }
  if (chaserY < playerY) { chaserY = chaserY + 0.8; }
  if (chaserY > playerY) { chaserY = chaserY - 0.8; }
  fill(200, 60, 200);
  rect(chaserX, chaserY, 20, 20);
  if (dist(chaserX + 10, chaserY + 10, playerX + playerSize / 2, playerY + playerSize / 2) < playerSize / 2 + 8) {
    lost = true;
  }`, how: 'Four rules: if the chaser is left of the player it moves right, and so on. `dist` checks whether it has caught them.' },
      { where: 'reset', code: '  chaserX = 380;\n  chaserY = 380;', how: 'A new round sends the chaser back to its corner.' },
    ],
    yours: 'Change every `0.8` to make it faster or slower. Try 0.5 or 1.5.',
  },
  {
    id: 'pop', icon: '🎉', title: 'Score pop-up', does: 'A word floats up from the player every time they score.',
    pieces: [
      { where: 'top', code: 'let popTime = 0;\nlet popScore = 0;', how: '`popTime` counts down while the word shows. `popScore` remembers the score from the frame before.' },
      { where: 'end', code: `  // pop-up when you score
  if (score > popScore) {
    popTime = 40;
  }
  popScore = score;
  if (popTime > 0) {
    fill(255, 240, 120);
    textSize(16);
    text("Nice!", playerX, playerY - 10 - (40 - popTime) / 2);
    popTime = popTime - 1;
  }`, how: 'A bigger score starts a 40-frame countdown. While it runs, the word is drawn a little higher each frame, so it floats up.' },
    ],
    yours: 'Change "Nice!" to your own word, or make it last longer than `40`.',
  },
];

export const cardById = (id) => CARDS.find((c) => c.id === id) || null;

/** The main function of this game: playGame once it has game states, draw before that. */
export const mainOf = (code) => (/function\s+playGame\s*\(/.test(code) ? 'playGame' : 'draw');

/** Where a piece goes in this code, in words, with the right function name. */
export const placeText = (piece, code) => PLACES[piece.where].replace(/playGame/g, mainOf(code));

/** Is this piece already in the code? Judged by its first real line. */
export function hasPiece(code, piece) {
  // A whole line must match: `timeLeft = 30;` inside resetGame is not `let timeLeft = 30;` at the top.
  const tidy = (l) => l.trim().replace(/\s+/g, ' ');
  const first = piece.code.split('\n').map(tidy).find((l) => l && !l.startsWith('//'));
  return !!first && code.split('\n').some((l) => tidy(l) === first);
}

/** The code with one piece added. Throws if the place it goes in is not there. */
export function addPiece(code, piece) {
  const main = `function ${mainOf(code)}`;
  if (piece.where === 'top') return applyEdit(code, piece.code, { top: true });
  if (piece.where === 'bottom') return applyEdit(code, piece.code, { end: true });
  if (piece.where === 'start') return applyEdit(code, piece.code, { after: main });
  if (piece.where === 'reset') return applyEdit(code, piece.code, { after: 'function resetGame' });
  return applyEdit(code, `\n${piece.code}`, { endOf: main });
}

/** The code with every piece of a card that is not there yet. A piece with nowhere to go is skipped. */
export function addCard(code, card) {
  let out = code;
  const skipped = [];
  for (const piece of card.pieces) {
    if (hasPiece(out, piece)) continue;
    try { out = addPiece(out, piece); } catch (_) { skipped.push(piece); }
  }
  return { code: out, skipped };
}
