// The duel's rules and state, with no drawing and no browser in it: two
// fighters, their decks, hands, energy, shields and the combo rule; the
// rival's intent, so its next turn can be read and countered; and the win
// and loss. Every change is written to the log, so the table can show it.
//
// Turn order, one round: the player acts, ends the turn, the rival plays
// the cards its intent showed, the rival draws for its next turn, the
// turn number rises, the player draws and refills, and a new intent is
// planned from the rival's hand. A shield fades when its owner's turn
// begins, so a shield always guards exactly one enemy turn.
import {
  COMBO, DRAW_PER_TURN, HAND_SIZE, MAX_ENERGY, MAX_HAND,
  START_ENERGY, ENERGY_PER_TURN, START_HP,
} from './config.js';
import { buildDeck, drawCards, shuffle } from './cards.js';

export const PHASE_PLAYER = 'player';
export const PHASE_RIVAL = 'rival';
export const PHASE_OVER = 'over';

/** How a fighter starts: full health, an empty shield, a shuffled deck, a hand of five. */
function newFighter(random) {
  const drawPile = shuffle(buildDeck(), random);
  const fighter = {
    hp: START_HP, maxHp: START_HP, shield: 0,
    energy: START_ENERGY, maxEnergy: START_ENERGY,
    hand: [], drawPile, discard: [],
    drainNext: 0, weakenNext: 0, suitsPlayed: {},
  };
  drawCards(fighter.drawPile, fighter.discard, fighter.hand, HAND_SIZE, random, MAX_HAND);
  return fighter;
}

/** Score a card for the rival: damage first, unless it is hurt and needs healing or guarding. */
function rivalCardValue(card, self, foe) {
  if (card.effect === 'damage') return card.amount * 2 + (card.extra && card.extra.effect === 'drain' ? 1 : 0);
  if (card.effect === 'heal') return self.hp <= 10 ? card.amount * 3 : card.amount * 0.5;
  if (card.effect === 'shield') return foe.hp <= 6 ? card.amount : card.amount * 1.5;
  if (card.effect === 'draw') return 2;
  if (card.effect === 'drain') return 3;
  if (card.effect === 'weaken') return 3;
  if (card.effect === 'energy') return 2;
  return 1;
}

/** The cards the rival will play on its turn, in the order it plays them. */
function chooseRivalCards(rival, foe) {
  const chosen = [];
  let energy = rival.energy;
  const hand = [...rival.hand];
  while (hand.length > 0) {
    let best = -1;
    let bestValue = 0;
    for (let index = 0; index < hand.length; index += 1) {
      const card = hand[index];
      if (card.cost > energy) continue;
      const value = rivalCardValue(card, rival, foe) + (chosen.some((c) => c.suit === card.suit) ? 1 : 0);
      if (value > bestValue) {
        bestValue = value;
        best = index;
      }
    }
    if (best === -1) break;
    const card = hand.splice(best, 1)[0];
    chosen.push(card);
    energy -= card.cost;
  }
  return chosen;
}

/** What the rival's chosen cards add up to, for the intent bubble. */
function describeIntent(cards) {
  let damage = 0;
  let shield = 0;
  let heal = 0;
  for (const card of cards) {
    if (card.effect === 'damage') damage += card.amount;
    if (card.effect === 'shield') shield += card.amount;
    if (card.effect === 'heal') heal += card.amount;
    if (card.extra && card.extra.effect === 'damage') damage += card.extra.amount;
    if (card.extra && card.extra.effect === 'shield') shield += card.extra.amount;
    if (card.extra && card.extra.effect === 'heal') heal += card.extra.amount;
  }
  const parts = [];
  if (damage > 0) parts.push(`Strike ${damage}`);
  if (shield > 0) parts.push(`Guard ${shield}`);
  if (heal > 0) parts.push(`Heal ${heal}`);
  if (parts.length === 0) parts.push('Gathering…');
  return parts.join(' · ');
}

export function createDuel(random) {
  const state = {
    player: null, rival: null, turn: 1, phase: PHASE_PLAYER,
    winner: null, log: [], damageDealt: 0, cardsPlayed: 0,
    intent: '', intentCards: [],
  };

  function logLine(text) {
    state.log.push(text);
    if (state.log.length > 6) state.log.shift();
  }

  /** The player's turn begins: shield fades, energy refills (drain bites), draw two. */
  function startPlayerTurn() {
    const fighter = state.player;
    fighter.shield = 0;
    fighter.suitsPlayed = {};
    const base = Math.min(MAX_ENERGY, START_ENERGY + (state.turn - 1) * ENERGY_PER_TURN);
    fighter.maxEnergy = base;
    fighter.energy = Math.max(1, base - fighter.drainNext);
    fighter.drainNext = 0;
    drawCards(fighter.drawPile, fighter.discard, fighter.hand, DRAW_PER_TURN, random, MAX_HAND);
    logLine(`Turn ${state.turn}: you draw ${DRAW_PER_TURN} cards, ${fighter.energy} energy.`);
  }

  function dealDamage(attacker, defender, amount, label) {
    let left = amount;
    if (defender.weakenNext > 0) {
      const cut = Math.min(defender.weakenNext, left);
      left -= cut;
      defender.weakenNext -= cut;
      logLine(`${label} is weakened: −${cut} damage.`);
    }
    let absorbed = 0;
    if (defender.shield > 0) {
      absorbed = Math.min(defender.shield, left);
      defender.shield -= absorbed;
      left -= absorbed;
    }
    defender.hp = Math.max(0, defender.hp - left);
    if (attacker === state.player) state.damageDealt += left;
    const shieldNote = absorbed > 0 ? ` (${absorbed} blocked)` : '';
    logLine(`${label} deals ${left} damage${shieldNote}.`);
    return left;
  }

  function applyEffect(fighter, foe, card, actorLabel) {
    // The drain and fog lines name the side they bite, so they read right whoever plays them.
    const foeLabel = actorLabel === 'You' ? "the rival's" : 'your';
    const applyOne = (effect, amount) => {
      if (effect === 'damage') dealDamage(fighter, foe, amount, `${actorLabel} · ${card.name}`);
      else if (effect === 'shield') {
        fighter.shield += amount;
        logLine(`${actorLabel} gains ${amount} shield.`);
      } else if (effect === 'heal') {
        const healed = Math.min(fighter.maxHp - fighter.hp, amount);
        fighter.hp += healed;
        logLine(`${actorLabel} heals ${healed}.`);
      } else if (effect === 'draw') {
        drawCards(fighter.drawPile, fighter.discard, fighter.hand, amount, random, MAX_HAND);
        logLine(`${actorLabel} draws ${amount} card${amount > 1 ? 's' : ''}.`);
      } else if (effect === 'energy') {
        fighter.energy = Math.min(fighter.maxEnergy, fighter.energy + amount);
        logLine(`${actorLabel} gains ${amount} energy.`);
      } else if (effect === 'drain') {
        foe.drainNext += amount;
        logLine(`${actorLabel} drain${actorLabel === 'You' ? '' : 's'} ${amount} of ${foeLabel} next energy.`);
      } else if (effect === 'weaken') {
        foe.weakenNext += amount;
        logLine(`${actorLabel} fog${actorLabel === 'You' ? '' : 's'} ${foeLabel === "the rival's" ? 'the rival' : 'you'}: next attack −${amount}.`);
      } else if (effect === 'selfDamage') {
        fighter.hp = Math.max(0, fighter.hp - amount);
        logLine(`${actorLabel} takes ${amount} damage from Wildfire.`);
      }
    };
    applyOne(card.effect, card.amount);
    if (card.extra) applyOne(card.extra.effect, card.extra.amount);
  }

  function applyCombo(fighter, foe, card, actorLabel) {
    const combo = COMBO[card.suit];
    if (!combo) return;
    if (combo.bonusDamage) dealDamage(fighter, foe, combo.bonusDamage, `${actorLabel} · ${combo.text}`);
    if (combo.bonusDraw) drawCards(fighter.drawPile, fighter.discard, fighter.hand, combo.bonusDraw, random, MAX_HAND);
    if (combo.bonusHeal) {
      const healed = Math.min(fighter.maxHp - fighter.hp, combo.bonusHeal);
      fighter.hp += healed;
    }
    if (combo.bonusDrain) foe.drainNext += combo.bonusDrain;
    logLine(`${actorLabel}: ${combo.text}.`);
  }

  /** Play a card from `fighter`'s hand. Returns false with a reason when it cannot be played. */
  function playCard(fighter, foe, handIndex, actorLabel) {
    const card = fighter.hand[handIndex];
    if (!card) return { ok: false, reason: 'no card there' };
    if (fighter.energy < card.cost) return { ok: false, reason: `needs ${card.cost} energy` };
    fighter.energy -= card.cost;
    fighter.hand.splice(handIndex, 1);
    fighter.discard.push(card);
    const combo = fighter.suitsPlayed[card.suit] > 0;
    fighter.suitsPlayed[card.suit] = (fighter.suitsPlayed[card.suit] || 0) + 1;
    applyEffect(fighter, foe, card, actorLabel);
    if (combo) applyCombo(fighter, foe, card, actorLabel);
    state.cardsPlayed += 1;
    checkEnd();
    return { ok: true, card };
  }

  function checkEnd() {
    if (state.winner) return;
    if (state.rival.hp <= 0) {
      state.winner = 'player';
      state.phase = PHASE_OVER;
      logLine('Vex falls! You win the duel.');
    } else if (state.player.hp <= 0) {
      state.winner = 'rival';
      state.phase = PHASE_OVER;
      logLine('Your ember gutters out. Vex wins.');
    }
  }

  /** The player's move: a card from the hand, by its position. */
  function playerPlay(handIndex) {
    if (state.phase !== PHASE_PLAYER) return { ok: false, reason: 'not your turn' };
    return playCard(state.player, state.rival, handIndex, 'You');
  }

  /** End the player's turn: the rival plays its planned cards, then a new turn begins. */
  function endTurn() {
    if (state.phase !== PHASE_PLAYER) return { ok: false, reason: 'not your turn' };
    state.phase = PHASE_RIVAL;
    // The rival's turn begins: its shield fades, its combo count resets.
    state.rival.shield = 0;
    state.rival.suitsPlayed = {};
    const played = [];
    for (const card of state.intentCards) {
      const index = state.rival.hand.findIndex((c) => c.uid === card.uid);
      if (index === -1) continue;
      const result = playCard(state.rival, state.player, index, 'Vex');
      if (result.ok) played.push(result.card);
      if (state.winner) break;
    }
    if (!state.winner) {
      // The rival draws for its next turn, then the player's turn begins and a new intent is planned.
      drawCards(state.rival.drawPile, state.rival.discard, state.rival.hand, DRAW_PER_TURN, random, MAX_HAND);
      state.turn += 1;
      startPlayerTurn();
      planIntent();
      state.phase = PHASE_PLAYER;
    }
    return { ok: true, played };
  }

  /** Choose the rival's next cards and show the intent, so the player can counter it. */
  function planIntent() {
    const base = Math.min(MAX_ENERGY, START_ENERGY + (state.turn - 1) * ENERGY_PER_TURN);
    state.rival.maxEnergy = base;
    state.rival.energy = Math.max(1, base - state.rival.drainNext);
    state.rival.drainNext = 0;
    state.intentCards = chooseRivalCards(state.rival, state.player);
    state.intent = describeIntent(state.intentCards);
  }

  function score() {
    const hpLeft = state.winner === 'player' ? state.player.hp : 0;
    return state.damageDealt + hpLeft * 2 + (state.winner === 'player' ? 50 : 0);
  }

  function reset() {
    state.player = newFighter(random);
    state.rival = newFighter(random);
    state.turn = 1;
    state.phase = PHASE_PLAYER;
    state.winner = null;
    state.log = [];
    state.damageDealt = 0;
    state.cardsPlayed = 0;
    planIntent();
    logLine('The duel begins. Vex bares ember teeth.');
    logLine(`Turn 1: your hand is dealt, ${state.player.energy} energy.`);
  }

  reset();
  return { state, reset, playerPlay, endTurn, planIntent, score, checkEnd };
}
