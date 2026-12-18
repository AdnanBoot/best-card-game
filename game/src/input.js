// Keyboard and pointer input. Number keys queue a card to play; one-shot
// presses (start, end turn, restart, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice. Card clicks reach the game through the hand's own
// listener, set up in main.js.

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput() {
  let actions = 0;
  let cardIndex = -1;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code.startsWith('Digit')) {
      const digit = Number(event.code.slice(5));
      if (digit >= 1 && digit <= 8) cardIndex = digit - 1;
    } else return;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The number-key card slot pressed since the last call, or -1. */
    takeCardIndex() {
      const taken = cardIndex;
      cardIndex = -1;
      return taken;
    },
  };
}
