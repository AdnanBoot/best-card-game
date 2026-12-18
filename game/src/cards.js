// The deck: one fresh copy of every card definition, shuffled with the
// seeded random, drawn from the top. When the draw pile runs out the
// discard pile is shuffled back in, so a duel never stalls.
import { CARD_DEFS } from './config.js';

/** A fresh, unshuffled deck: one card object per definition, each with its own id. */
export function buildDeck() {
  return CARD_DEFS.map((def, index) => ({ ...def, uid: index }));
}

/** Fisher-Yates shuffle, in place, driven by the seeded random. */
export function shuffle(pile, random) {
  for (let index = pile.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = pile[index];
    pile[index] = pile[other];
    pile[other] = held;
  }
  return pile;
}

/** Draw `count` cards from `drawPile` into `hand`, reshuffling the discard when empty. */
export function drawCards(drawPile, discardPile, hand, count, random, maxHand) {
  const drawn = [];
  for (let n = 0; n < count; n += 1) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      while (discardPile.length > 0) drawPile.push(discardPile.pop());
      shuffle(drawPile, random);
    }
    if (hand.length >= maxHand) break;
    const card = drawPile.pop();
    hand.push(card);
    drawn.push(card);
  }
  return drawn;
}
