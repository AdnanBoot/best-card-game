// Drawing only: the duel's state and the current screen in, DOM out. The
// 1280x720 table is scaled to fit the window and centred. The hand is
// rebuilt only when its cards or the energy change, so a frame allocates
// nothing while the player thinks.
import { FIELD, SUITS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function el(id) {
  return document.getElementById(id);
}

/** The number a card shows big in its middle: its main amount. */
function cardValue(card) {
  return card.amount;
}

export function createRenderer() {
  const table = el('table');
  const handEl = el('hand');
  const rivalHandEl = el('rival-hand');
  const logEl = el('log');
  let lastHandKey = '';
  let lastLogKey = '';

  function fitTable() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    table.style.transform = `scale(${scale})`;
  }
  fitTable();
  window.addEventListener('resize', fitTable);

  function hpFill(fillEl, textEl, fighter) {
    const pct = Math.max(0, (fighter.hp / fighter.maxHp) * 100);
    fillEl.style.width = `${pct}%`;
    textEl.textContent = `${fighter.hp} / ${fighter.maxHp} HP`;
  }

  function buildCard(card, index, energy) {
    const suit = SUITS[card.suit];
    const node = document.createElement('div');
    node.className = `card suit-${card.suit}${card.cost > energy ? ' unaffordable' : ''}`;
    node.dataset.index = String(index);
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `${card.name}, ${suit.name}, cost ${card.cost}. ${card.text}`);
    node.innerHTML =
      `<span class="cost">${card.cost}</span>` +
      `<span class="glyph" style="color:${suit.color}">${suit.glyph}</span>` +
      `<span class="value">${cardValue(card)}</span>` +
      `<span class="name">${card.name}</span>` +
      `<span class="text">${card.text}</span>` +
      `<span class="key-hint">${index + 1}</span>`;
    return node;
  }

  /** Paint one frame of the table for `state` on `screen`. */
  function render(state, screen, best, score) {
    const { player, rival } = state;
    el('turn-label').textContent = state.winner ? 'Duel over' : `Turn ${state.turn}`;
    el('score-label').textContent = `Score ${score} · Best ${best}`;
    hpFill(el('rival-hp-fill'), el('rival-hp-text'), rival);
    hpFill(el('player-hp-fill'), el('player-hp-text'), player);
    el('rival-shield').textContent = rival.shield > 0 ? `🛡 ${rival.shield}` : '';
    el('player-shield').textContent = player.shield > 0 ? `🛡 ${player.shield}` : '';
    el('rival-intent').textContent = state.winner ? 'The duel is decided.' : `Vex plans: ${state.intent}`;
    el('deck-count').textContent = String(player.drawPile.length);
    el('discard-count').textContent = String(player.discard.length);

    const pips = el('energy-pips');
    pips.innerHTML = '';
    for (let index = 0; index < player.maxEnergy; index += 1) {
      const pip = document.createElement('span');
      pip.className = `pip${index < player.energy ? ' on' : ''}`;
      pips.appendChild(pip);
    }

    // The rival's hand, face down: one back per card.
    if (rivalHandEl.childElementCount !== rival.hand.length) {
      rivalHandEl.innerHTML = '';
      for (let index = 0; index < rival.hand.length; index += 1) {
        const back = document.createElement('div');
        back.className = 'card-back';
        rivalHandEl.appendChild(back);
      }
    }

    // The player's hand, rebuilt when its cards or the energy change.
    const handKey = `${player.hand.map((c) => c.uid).join(',')}|${player.energy}`;
    if (handKey !== lastHandKey) {
      lastHandKey = handKey;
      handEl.innerHTML = '';
      player.hand.forEach((card, index) => {
        handEl.appendChild(buildCard(card, index, player.energy));
      });
    }

    const logKey = state.log.join('\n');
    if (logKey !== lastLogKey) {
      lastLogKey = logKey;
      logEl.innerHTML = state.log.map((line) => `<div>${line}</div>`).join('');
      logEl.scrollTop = logEl.scrollHeight;
    }

    el('end-turn').disabled = screen !== SCREEN_PLAY;
    el('title-screen').classList.toggle('hidden', screen !== SCREEN_TITLE);
    const endScreen = el('end-screen');
    endScreen.classList.toggle('hidden', screen !== SCREEN_OVER);
    if (screen === SCREEN_OVER) {
      const won = state.winner === 'player';
      const title = el('end-title');
      title.textContent = won ? 'VICTORY' : 'DEFEAT';
      title.classList.toggle('lost', !won);
      el('end-lines').textContent = won
        ? 'Vex bows its ember head. The court is yours — for now.'
        : 'Vex bares ember teeth and the court keeps its champion.';
      el('end-score').textContent =
        `Score ${score} · Best ${Math.max(best, score)} · ${state.turn} turn${state.turn > 1 ? 's' : ''} · ${state.damageDealt} damage dealt`;
    }
  }

  return { render, fitTable };
}
