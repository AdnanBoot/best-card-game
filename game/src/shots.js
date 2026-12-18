// The screenshot scenes behind ?shot=start|play|win|loss. Each one plays the
// real rules forward from a fresh duel for a fixed number of turns, steered
// by a simple autopilot, so the frame is what a real game looks like and
// the same seed always gives the same frame. The win scene's pilot plays
// to hurt; the loss scene's pilot never plays a card, so the rival grinds
// it down; the play scene stops mid-duel with a full hand.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_TURNS = 3;
const LIMIT_TURNS = 60;

/** Score a card for the autopilot: hurt first, guard when a blow is coming, heal when hurt. */
function playerCardValue(card, duel) {
  const { player, rival } = duel.state;
  const combo = (player.suitsPlayed[card.suit] || 0) > 0 ? 2 : 0;
  const intentDamage = Number((duel.state.intent.match(/Strike (\d+)/) || [0, 0])[1]);
  if (card.effect === 'damage') return card.amount * 2 + combo * 2;
  if (card.effect === 'shield') return Math.min(card.amount, intentDamage) * 1.5 + 0.5;
  if (card.effect === 'heal') return ((player.maxHp - player.hp) / player.maxHp) * card.amount * 2 + 0.5;
  if (card.effect === 'draw') return 2;
  if (card.effect === 'drain') return 2;
  if (card.effect === 'weaken') return intentDamage > 0 ? 3 : 0.5;
  if (card.effect === 'energy') return 1.5;
  return 1;
}

/** One greedy player turn: play the best affordable card until none is worth it. */
function autopilotTurn(duel, mode) {
  if (mode === 'passive') return;
  const { player } = duel.state;
  for (;;) {
    let best = -1;
    let bestValue = mode === 'aggressive' ? 0.5 : 2;
    for (let index = 0; index < player.hand.length; index += 1) {
      const card = player.hand[index];
      if (card.cost > player.energy) continue;
      const value = mode === 'aggressive' ? playerCardValue(card, duel) * 1.5 : playerCardValue(card, duel);
      if (value > bestValue) {
        bestValue = value;
        best = index;
      }
    }
    if (best === -1) break;
    if (duel.playerPlay(best).ok === false) break;
    if (duel.state.winner) return;
  }
}

/** Play whole rounds until `stop` says enough, or the duel ends. */
function playRounds(duel, stop, mode) {
  while (!duel.state.winner && !stop(duel)) {
    autopilotTurn(duel, mode);
    if (duel.state.winner) break;
    duel.endTurn();
  }
}

/**
 * Set `duel` to the named scene (start, play, win or loss; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, duel) {
  duel.reset();
  if (name !== 'play' && name !== 'win' && name !== 'loss') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playRounds(duel, (d) => d.state.turn > PLAY_TURNS, 'balanced');
    return { screen: SCREEN_PLAY, best: duel.score() };
  }
  if (name === 'win') {
    playRounds(duel, (d) => d.state.turn > LIMIT_TURNS, 'aggressive');
    // A fallback the autopilot should never need: one last ember to the face.
    if (!duel.state.winner) {
      duel.state.rival.hp = 1;
      const index = duel.state.player.hand.findIndex((c) => c.effect === 'damage' && c.cost <= duel.state.player.energy);
      if (index !== -1) duel.playerPlay(index);
    }
    return { screen: duel.state.winner ? SCREEN_OVER : SCREEN_PLAY, best: duel.score() };
  }
  // Loss: the pilot passes every turn, so the rival's blows land unanswered.
  playRounds(duel, (d) => d.state.turn > LIMIT_TURNS, 'passive');
  return { screen: duel.state.winner ? SCREEN_OVER : SCREEN_PLAY, best: duel.score() };
}
