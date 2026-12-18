// The AETHERCLASH card pool. Five elements, creatures with keywords,
// and spells. `art` names the procedural illustration drawn for the card.
//
// Keywords:
//   rush    — can attack the turn it is played
//   guard   — enemies must attack this creature first
//   insight — draw a card when played
//   mend N  — restore N life to your hero when played

export const ELEMENTS = {
  ember: { name: 'Ember', color: '#ff7a3c', deep: '#8f2d12', glow: '#ffb37a' },
  tide:  { name: 'Tide',  color: '#38b6d8', deep: '#14506e', glow: '#9fe6ff' },
  grove: { name: 'Grove', color: '#7ec850', deep: '#2e5c1e', glow: '#c4f09a' },
  storm: { name: 'Storm', color: '#b98cff', deep: '#4a2a7a', glow: '#e0ccff' },
  stone: { name: 'Stone', color: '#e8b34b', deep: '#7a5212', glow: '#ffe1a0' },
};

const C = (id, name, element, cost, atk, hp, keywords, art, text) =>
  ({ id, name, element, cost, atk, hp, keywords, art, text, kind: 'creature' });
const S = (id, name, element, cost, effect, art, text) =>
  ({ id, name, element, cost, effect, art, text, kind: 'spell' });

export const CARDS = [
  C('cinder-imp',     'Cinder Imp',      'ember', 1, 2, 1, [],            'imp',      'It giggles as the world burns.'),
  C('ember-wolf',     'Ember Wolf',      'ember', 2, 3, 2, [],            'wolf',     'Its pack is a wildfire.'),
  C('flame-dancer',   'Flame Dancer',    'ember', 3, 3, 3, ['rush'],      'dancer',   'Rush. First to the fire, first to strike.'),
  C('magma-golem',    'Magma Golem',     'ember', 5, 5, 6, ['guard'],     'golem',    'Guard. The mountain learned to walk.'),
  C('phoenix',        'Phoenix Matriarch','ember',7, 6, 6, ['rush'],      'phoenix',  'Rush. Ashes are just a beginning.'),

  C('mist-sprite',    'Mist Sprite',     'tide', 1, 1, 2, ['insight'],    'sprite',   'Insight: draw a card.'),
  C('reef-guardian',  'Reef Guardian',   'tide', 3, 2, 5, ['guard'],      'turtle',   'Guard. A reef that says no.'),
  C('tidecaller',     'Tidecaller',      'tide', 4, 3, 4, ['mend4'],      'caller',   'Mend 4: restore 4 life to your hero.'),
  C('kraken',         'Kraken Maw',      'tide', 6, 6, 7, [],             'kraken',   'The deep keeps its own counsel.'),

  C('sproutling',     'Sproutling',      'grove', 1, 1, 3, [],            'sprout',   'Small roots, long memory.'),
  C('thornback-boar', 'Thornback Boar',  'grove', 3, 4, 3, [],            'boar',     'Every thorn is a warning.'),
  C('grove-stag',     'Grove Stag',      'grove', 4, 4, 4, ['rush'],      'stag',     'Rush. Antlers first, questions later.'),
  C('elder-treant',   'Elder Treant',    'grove', 6, 4, 9, ['guard','mend4'], 'treant', 'Guard. Mend 4.'),

  C('spark-wisp',     'Spark Wisp',      'storm', 1, 2, 1, ['rush'],      'wisp',     'Rush. Gone before the thunder.'),
  C('storm-herald',   'Storm Herald',    'storm', 4, 4, 3, ['insight'],   'herald',   'Insight: draw a card.'),
  C('thunder-roc',    'Thunder Roc',     'storm', 5, 5, 4, ['rush'],      'roc',      'Rush. The sky folds its wings.'),

  C('pebble-pal',     'Pebble Pal',      'stone', 1, 1, 2, ['guard'],     'pebble',   'Guard. Loyal. Round. Unmovable.'),
  C('rune-colossus',  'Rune Colossus',   'stone', 8, 8, 9, ['guard'],     'colossus', 'Guard. Older than the duel itself.'),

  S('ember-bolt',     'Ember Bolt',      'ember', 2, { damage: 3 },     'bolt',     'Deal 3 damage to any target.'),
  S('renewing-rain',  'Renewing Rain',   'tide',  3, { heal: 6, draw: 1 }, 'rain',   'Restore 6 life to your hero. Draw a card.'),
  S('tempest',        'Tempest',         'storm', 5, { aoe: 2 },        'tempest',  'Deal 2 damage to all enemy creatures.'),
  S('aether-surge',   'Aether Surge',    'storm', 3, { draw: 2 },       'surge',    'Draw 2 cards.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// 24-card decks. The Hollow King (AI) leans heavier as rounds rise.
export const PLAYER_DECK = [
  'cinder-imp', 'spark-wisp', 'mist-sprite', 'sproutling', 'pebble-pal',
  'ember-wolf', 'ember-bolt', 'flame-dancer', 'reef-guardian', 'thornback-boar',
  'tidecaller', 'grove-stag', 'storm-herald', 'renewing-rain', 'aether-surge',
  'magma-golem', 'thunder-roc', 'ember-bolt', 'kraken', 'elder-treant',
  'tempest', 'phoenix', 'ember-wolf', 'flame-dancer',
];

export const AI_DECKS = [
  [ // round 1 — fair fight
    'cinder-imp', 'spark-wisp', 'sproutling', 'pebble-pal', 'mist-sprite',
    'ember-wolf', 'ember-bolt', 'thornback-boar', 'reef-guardian', 'flame-dancer',
    'grove-stag', 'tidecaller', 'storm-herald', 'renewing-rain', 'aether-surge',
    'magma-golem', 'thunder-roc', 'ember-bolt', 'kraken', 'elder-treant',
    'tempest', 'phoenix', 'ember-wolf', 'thornback-boar',
  ],
  [ // round 2 — heavier curve
    'spark-wisp', 'cinder-imp', 'pebble-pal', 'ember-wolf', 'ember-wolf',
    'flame-dancer', 'thornback-boar', 'ember-bolt', 'reef-guardian', 'grove-stag',
    'storm-herald', 'tidecaller', 'magma-golem', 'thunder-roc', 'renewing-rain',
    'kraken', 'elder-treant', 'tempest', 'phoenix', 'magma-golem',
    'ember-bolt', 'thunder-roc', 'kraken', 'rune-colossus',
  ],
  [ // round 3+ — the Hollow King means it
    'cinder-imp', 'spark-wisp', 'ember-wolf', 'flame-dancer', 'flame-dancer',
    'thornback-boar', 'ember-bolt', 'ember-bolt', 'grove-stag', 'storm-herald',
    'tidecaller', 'magma-golem', 'thunder-roc', 'thunder-roc', 'kraken',
    'elder-treant', 'tempest', 'phoenix', 'phoenix', 'magma-golem',
    'kraken', 'rune-colossus', 'elder-treant', 'tempest',
  ],
];

export function keywordLabel(kw) {
  if (kw === 'rush') return 'RUSH';
  if (kw === 'guard') return 'GUARD';
  if (kw === 'insight') return 'INSIGHT';
  if (kw.startsWith('mend')) return `MEND ${kw.slice(4)}`;
  return kw.toUpperCase();
}
