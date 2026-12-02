// Code cards on screen: a deck of features, and one card opened to its pieces. Inside a lesson a
// piece can be added to the student's code with one press; anywhere else it can be copied. It asks
// the server for nothing and stores nothing.
import { h, clear, modal, md, toast } from '../ui.js';
import { CARDS, placeText, hasPiece, addPiece } from '../curriculum/cards.js';

/**
 * The deck. `editor`, when given, is the open lesson's code: { get(), set(code), show(code) }.
 * `show` draws code the way the lesson page does; without it code is plain text.
 */
export function cardsBody(editor) {
  const box = h('div.stack.code-cards');
  const code = () => (editor ? editor.get() : '');
  const draw = (text) => (editor && editor.show ? editor.show(text) : h('pre.card-code', { translate: 'no' }, text));
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into your code.'); } catch (_) { toast('Could not copy. Select the code and copy it by hand.', 'error'); }
  };

  const deck = () => {
    clear(box).append(
      h('p.eyebrow', 'For your own game'),
      h('h2', '🃏 Code cards'),
      h('p', 'Pick something to add to your game. Each card gives you the code in small pieces and says how it works.'),
      h('div.card-deck', CARDS.map((card) => h('button.code-card', { type: 'button', onclick: () => open(card) },
        h('span.code-card-icon', { 'aria-hidden': 'true' }, card.icon), h('strong', card.title), h('span.small', card.does)))));
  };

  const open = (card) => {
    const pieces = h('ol.card-pieces');
    const drawPieces = () => {
      clear(pieces).append(...card.pieces.map((piece, i) => {
        const there = editor && hasPiece(code(), piece);
        return h('li', { class: there ? 'done' : '' },
          h('p.card-where', h('b', `Piece ${i + 1}. `), md(placeText(piece, code()))),
          draw(piece.code),
          h('p.card-how', h('b', 'How it works: '), md(piece.how)),
          h('div.row',
            editor && h('button.btn.primary', { type: 'button', disabled: there, onclick: () => {
              try { editor.set(addPiece(code(), piece)); drawPieces(); } catch (_) { toast('I could not find where this goes in your code. Copy it and put it in by hand.', 'error'); }
            } }, there ? 'In your code ✓' : 'Add it for me'),
            h('button.btn', { type: 'button', onclick: () => copy(piece.code) }, 'Copy')));
      }));
    };
    drawPieces();
    clear(box).append(
      h('button.btn.small', { type: 'button', onclick: deck }, '← All cards'),
      h('h2', `${card.icon} ${card.title}`),
      h('p', card.does),
      pieces,
      h('p.card-yours', h('b', 'Make it yours: '), md(card.yours)),
      editor && h('p.muted.small', 'Add the pieces in order, then press Run. Read each one first: you will change it later.'));
  };

  deck();
  return box;
}

export function openCodeCards(editor) {
  modal((close) => h('div.stack', cardsBody(editor), h('div.row.end', h('button.btn.primary', { type: 'button', onclick: close }, 'Close'))), { wide: true });
}

/** The deck as a page, from the Tools menu when no lesson is open: read and copy only. */
export async function viewCards() {
  return h('div.card.stack', cardsBody(null), h('p.muted.small', 'Open a lesson to add a card to your game with one press.'));
}
