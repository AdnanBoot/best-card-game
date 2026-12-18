// Boot and the one loop: input is read every frame, the duel advances on
// the player's moves, and the renderer paints what is there. The game moves
// between three screens: title, play and duel over.
//
// ?seed=N fixes the shuffle. ?shot=start|play|win|loss (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createDuel, PHASE_OVER, PHASE_PLAYER } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const duel = createDuel(createRandom(seed));
const renderer = createRenderer();
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, duel);
  let painted = 0;
  function paint() {
    renderer.render(duel.state, scene.screen, scene.best, duel.score());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let version = 0;
  let paintedVersion = -1;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each blow.
  function announce(message) {
    status.textContent = message;
  }

  function touch() {
    version += 1;
  }

  function startGame() {
    duel.reset();
    screen = SCREEN_PLAY;
    touch();
    sound.play();
    announce(`Duel begins. Turn 1, ${duel.state.player.energy} energy. Vex plans: ${duel.state.intent}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const finalScore = duel.score();
    if (duel.state.winner === 'player') {
      if (finalScore > best) {
        best = finalScore;
        saveBest(best);
      }
      sound.win();
      announce(`Victory. Score ${finalScore}. Best ${best}.`);
    } else {
      sound.lose();
      announce(`Defeat. Score ${finalScore}. Best ${best}.`);
    }
    touch();
  }

  function playCardAt(index) {
    if (screen !== SCREEN_PLAY || duel.state.phase !== PHASE_PLAYER) return;
    const beforeRivalHp = duel.state.rival.hp;
    const beforePlayerHp = duel.state.player.hp;
    const card = duel.state.player.hand[index];
    const result = duel.playerPlay(index);
    if (!result.ok) {
      const node = document.querySelector(`.card[data-index="${index}"]`);
      if (node) {
        node.classList.remove('shake');
        void node.offsetWidth;
        node.classList.add('shake');
      }
      announce(`Cannot play that card: ${result.reason}.`);
      return;
    }
    if (card.effect === 'heal' || card.suit === 'leaf') sound.heal();
    else if (duel.state.rival.hp < beforeRivalHp) sound.hit();
    else sound.play();
    if (duel.state.rival.hp < beforeRivalHp || duel.state.player.hp < beforePlayerHp) {
      announce(`${card.name} played. Vex ${duel.state.rival.hp} health, you ${duel.state.player.hp}.`);
    }
    touch();
    if (duel.state.phase === PHASE_OVER) endGame();
  }

  function endTurn() {
    if (screen !== SCREEN_PLAY || duel.state.phase !== PHASE_PLAYER) return;
    const beforeHp = duel.state.player.hp;
    duel.endTurn();
    if (duel.state.player.hp < beforeHp) sound.hit();
    else sound.play();
    touch();
    if (duel.state.phase === PHASE_OVER) endGame();
    else announce(`Turn ${duel.state.turn}. Vex plans: ${duel.state.intent}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY) endTurn();
    }
    const cardIndex = input.takeCardIndex();
    if (cardIndex !== -1) playCardAt(cardIndex);
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    if (version !== paintedVersion) {
      paintedVersion = version;
      renderer.render(duel.state, screen, best, duel.score());
    }
  }

  document.getElementById('hand').addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (card) {
      playCardAt(Number(card.dataset.index));
      // A clicked card keeps keyboard focus; Space would re-click it while the
      // confirm handler also ends the turn, so let go of the focus here.
      if (document.activeElement) document.activeElement.blur();
    }
  });
  document.getElementById('end-turn').addEventListener('click', (event) => {
    endTurn();
    event.currentTarget.blur();
  });
  document.getElementById('title-screen').addEventListener('click', () => {
    if (screen === SCREEN_TITLE) startGame();
  });
  document.getElementById('end-screen').addEventListener('click', () => {
    if (screen === SCREEN_OVER) startGame();
  });

  // Leaving the tab never loses a turn: a card duel waits for the player.
  announce('Ember Court. Press Space or click to begin the duel.');
  renderer.render(duel.state, screen, best, duel.score());
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
