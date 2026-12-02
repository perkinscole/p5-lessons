// Code cards: every card must drop cleanly into every road's finished game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PLACES, addCard, addPiece, hasPiece, mainOf, placeText } from '../js/curriculum/cards.js';
import { buildSolution } from '../js/curriculum/engine.js';
import { PATH_IDS } from '../js/curriculum/graph.js';

const words = (t) => String(t).replace(/`/g, '').split(/\s+/).filter(Boolean).length;
const parses = (code) => { try { new Function(code); return ''; } catch (e) { return e.message; } };

test('each card is short, explains every piece, and says how to make it yours', () => {
  assert.ok(CARDS.length >= 6);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
  for (const card of CARDS) {
    assert.ok(card.icon && card.title && card.does && card.yours, card.id);
    assert.ok(words(card.does) <= 22, `${card.id}: what it does is too long`);
    assert.ok(card.pieces.length >= 1 && card.pieces.length <= 4, `${card.id}: one to four pieces`);
    for (const piece of card.pieces) {
      assert.ok(PLACES[piece.where], `${card.id}: unknown place ${piece.where}`);
      assert.ok(piece.how && words(piece.how) <= 40, `${card.id}: each piece needs a short "how it works"`);
      assert.ok(piece.code.split('\n').length <= 12, `${card.id}: a piece is at most 12 lines`);
    }
  }
});

test('every card adds to every road\'s finished game, alone and all together', () => {
  for (const path of PATH_IDS) {
    const game = buildSolution('c6', path);
    assert.equal(parses(game), '', `${path}: the finished game itself should parse`);
    assert.equal(mainOf(game), 'playGame');
    let all = game;
    for (const card of CARDS) {
      const one = addCard(game, card);
      assert.equal(one.skipped.length, 0, `${path}/${card.id}: a piece had nowhere to go`);
      assert.equal(parses(one.code), '', `${path}/${card.id}: does not parse`);
      for (const piece of card.pieces) assert.ok(hasPiece(one.code, piece), `${path}/${card.id}: a piece is missing`);
      // Every piece really went in: the code grew by each piece's lines.
      assert.ok(one.code.split('\n').length >= game.split('\n').length + card.pieces.reduce((n, pc) => n + pc.code.split('\n').length, 0), `${path}/${card.id}: a piece was left out`);
      assert.equal(addCard(one.code, card).code, one.code, `${path}/${card.id}: adding twice changes nothing`);
      all = addCard(all, card).code;
    }
    assert.equal(parses(all), '', `${path}: all the cards together do not parse`);
  }
});

test('a card still works in a game that has no playGame or resetGame yet', () => {
  const early = buildSolution('t6');
  assert.equal(mainOf(early), 'draw');
  const timer = CARDS.find((c) => c.id === 'timer');
  const out = addCard(early, timer);
  assert.equal(out.skipped.length, 1, 'only the resetGame piece has nowhere to go');
  assert.equal(parses(out.code), '');
  assert.match(placeText(timer.pieces[1], early), /draw\(\)/);
  assert.throws(() => addPiece(early, timer.pieces[2]));
});
