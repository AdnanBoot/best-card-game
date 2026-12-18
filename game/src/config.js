// Ember Court — every tuning number, suit and card in one place.
// The table is a fixed 1280x720 logical area; CSS scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

export const PLAYER_NAME = 'You, Ember Warden';
export const RIVAL_NAME = 'Vex, the Cinder Fox';

export const START_HP = 24;
export const HAND_SIZE = 5;
export const DRAW_PER_TURN = 2;
export const START_ENERGY = 3;
export const ENERGY_PER_TURN = 1;
export const MAX_ENERGY = 6;
export const MAX_HAND = 8;

/** One combo boon per suit, when a second card of that suit is played in a turn. */
export const COMBO = {
  ember: { text: 'Ember combo: +3 damage', bonusDamage: 3 },
  tide: { text: 'Tide combo: draw 1 card', bonusDraw: 1 },
  leaf: { text: 'Leaf combo: heal 3', bonusHeal: 3 },
  storm: { text: 'Storm combo: rival loses 1 energy', bonusDrain: 1 },
};

/** Suits are told apart by colour AND shape, never by text alone. */
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#e5534b', dark: '#8f2b25', glow: '#ff8a7a' },
  tide: { name: 'Tide', glyph: '●', color: '#4fc3f7', dark: '#1d6f96', glow: '#9adcff' },
  leaf: { name: 'Leaf', glyph: '◆', color: '#7bc96f', dark: '#3d7a33', glow: '#b3e6a4' },
  storm: { name: 'Storm', glyph: '✦', color: '#b388ff', dark: '#6447a8', glow: '#d3b8ff' },
};

/**
 * The deck: 24 cards, 6 per suit. Every card does one thing, written on it.
 * effect: damage | shield | heal | draw | energy | drain | weaken
 * amount: the number the effect uses. extra: a second effect (draw/energy).
 */
export const CARD_DEFS = [
  // Ember — damage.
  { id: 'spark', name: 'Spark', suit: 'ember', cost: 1, effect: 'damage', amount: 3, text: 'Deal 3 damage.' },
  { id: 'flame-lash', name: 'Flame Lash', suit: 'ember', cost: 2, effect: 'damage', amount: 5, text: 'Deal 5 damage.' },
  { id: 'cinder-burst', name: 'Cinder Burst', suit: 'ember', cost: 3, effect: 'damage', amount: 8, text: 'Deal 8 damage.' },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', cost: 2, effect: 'damage', amount: 4, extra: { effect: 'selfDamage', amount: 1 }, text: 'Deal 4 damage. Take 1 damage.' },
  { id: 'kindling', name: 'Kindling', suit: 'ember', cost: 0, effect: 'damage', amount: 1, extra: { effect: 'draw', amount: 1 }, text: 'Deal 1 damage. Draw 1 card.' },
  { id: 'blaze', name: 'Blaze', suit: 'ember', cost: 4, effect: 'damage', amount: 11, text: 'Deal 11 damage.' },
  // Tide — shield and draw.
  { id: 'still-water', name: 'Still Water', suit: 'tide', cost: 1, effect: 'shield', amount: 4, text: 'Gain 4 shield.' },
  { id: 'deep-current', name: 'Deep Current', suit: 'tide', cost: 2, effect: 'shield', amount: 7, text: 'Gain 7 shield.' },
  { id: 'tidal-pull', name: 'Tidal Pull', suit: 'tide', cost: 1, effect: 'draw', amount: 2, text: 'Draw 2 cards.' },
  { id: 'mist-veil', name: 'Mist Veil', suit: 'tide', cost: 2, effect: 'shield', amount: 5, extra: { effect: 'draw', amount: 1 }, text: 'Gain 5 shield. Draw 1 card.' },
  { id: 'floodgate', name: 'Floodgate', suit: 'tide', cost: 3, effect: 'shield', amount: 10, text: 'Gain 10 shield.' },
  { id: 'riptide', name: 'Riptide', suit: 'tide', cost: 2, effect: 'damage', amount: 2, extra: { effect: 'shield', amount: 4 }, text: 'Deal 2 damage. Gain 4 shield.' },
  // Leaf — heal and growth.
  { id: 'sprout', name: 'Sprout', suit: 'leaf', cost: 1, effect: 'heal', amount: 3, text: 'Heal 3.' },
  { id: 'bloom', name: 'Bloom', suit: 'leaf', cost: 2, effect: 'heal', amount: 6, text: 'Heal 6.' },
  { id: 'thorn-vine', name: 'Thorn Vine', suit: 'leaf', cost: 1, effect: 'damage', amount: 2, extra: { effect: 'heal', amount: 2 }, text: 'Deal 2 damage. Heal 2.' },
  { id: 'root-deep', name: 'Root Deep', suit: 'leaf', cost: 2, effect: 'heal', amount: 4, extra: { effect: 'shield', amount: 3 }, text: 'Heal 4. Gain 3 shield.' },
  { id: 'canopy', name: 'Canopy', suit: 'leaf', cost: 3, effect: 'heal', amount: 9, text: 'Heal 9.' },
  { id: 'seed-burst', name: 'Seed Burst', suit: 'leaf', cost: 0, effect: 'heal', amount: 1, extra: { effect: 'draw', amount: 1 }, text: 'Heal 1. Draw 1 card.' },
  // Storm — disruption.
  { id: 'static', name: 'Static', suit: 'storm', cost: 1, effect: 'drain', amount: 2, text: 'Rival loses 2 energy next turn.' },
  { id: 'gale', name: 'Gale', suit: 'storm', cost: 2, effect: 'damage', amount: 3, extra: { effect: 'drain', amount: 1 }, text: 'Deal 3 damage. Drain 1 energy.' },
  { id: 'thunderclap', name: 'Thunderclap', suit: 'storm', cost: 3, effect: 'damage', amount: 6, extra: { effect: 'drain', amount: 2 }, text: 'Deal 6 damage. Drain 2 energy.' },
  { id: 'fog', name: 'Fog', suit: 'storm', cost: 1, effect: 'weaken', amount: 3, text: "Rival's next attack deals 3 less." },
  { id: 'lightning-rod', name: 'Lightning Rod', suit: 'storm', cost: 2, effect: 'damage', amount: 4, extra: { effect: 'energy', amount: 1 }, text: 'Deal 4 damage. Gain 1 energy.' },
  { id: 'tempest', name: 'Tempest', suit: 'storm', cost: 4, effect: 'damage', amount: 9, extra: { effect: 'drain', amount: 2 }, text: 'Deal 9 damage. Rival loses 2 energy.' },
];

export const PALETTE = {
  backdrop: '#171019',
  table: '#241a26',
  tableEdge: '#3a2b3e',
  felt: '#2e2133',
  panel: '#2b2030',
  panelEdge: '#4a3650',
  text: '#f4ead9',
  muted: '#b3a3b8',
  gold: '#f2c94c',
  energy: '#7fd4ff',
  hp: '#e5534b',
  hpBack: '#402227',
  shield: '#4fc3f7',
  cardBack: '#4a2b4e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-court.best';
