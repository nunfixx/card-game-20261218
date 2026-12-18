// Deterministic staged states for ?shot=start|play|action|end&seed=N.
// Each builds a real engine state, then arranges a representative moment
// of a duel so the screenshot is a genuine render of the shipped game.

import { newGame } from './engine.js';
import { CARD_BY_ID } from './cards.js';

let uid = 9000;
function creature(cardId, { hp = null, canAttack = true } = {}) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: uid++, cardId, atk: card.atk,
    hp: hp ?? card.hp, maxHp: card.hp,
    keywords: card.keywords.slice(), canAttack,
  };
}

function baseState(seed) {
  const state = newGame(seed, 1);
  state.turn = 6;
  state.active = 'player';
  return state;
}

export function stagedShot(shot, seed = 7) {
  uid = 9000;
  if (shot === 'start') {
    return { screen: 'title', state: baseState(seed), round: 1, wins: 0 };
  }

  if (shot === 'play') {
    const state = baseState(seed);
    state.player.life = 24; state.ai.life = 21;
    state.player.energy = 6; state.player.maxEnergy = 6;
    state.ai.energy = 0; state.ai.maxEnergy = 6;
    state.player.board = [
      creature('ember-wolf', { hp: 1 }),
      creature('reef-guardian'),
      creature('flame-dancer'),
    ];
    state.ai.board = [
      creature('thornback-boar', { hp: 2 }),
      creature('magma-golem'),
      creature('spark-wisp'),
    ];
    state.player.hand = ['kraken', 'ember-bolt', 'mist-sprite', 'grove-stag', 'phoenix'];
    state.ai.hand = ['ember-wolf', 'tempest', 'tidecaller', 'cinder-imp'];
    state.player.deck = state.player.deck.slice(0, 14);
    state.ai.deck = state.ai.deck.slice(0, 13);
    state.player.discard = 5; state.ai.discard = 6;
    const dancer = state.player.board[2];
    const golem = state.ai.board[1];
    return {
      screen: 'play', state, round: 1, wins: 0,
      selectedAttacker: dancer.uid,
      validTargets: new Set([`creature:${golem.uid}`]),
      message: 'Flame Dancer is ready — the Magma Golem\'s Guard blocks the way. Click it to attack!',
    };
  }

  if (shot === 'action') {
    const state = baseState(seed);
    state.turn = 9;
    state.player.life = 9; state.ai.life = 5;
    state.player.energy = 2; state.player.maxEnergy = 8;
    state.ai.energy = 0; state.ai.maxEnergy = 8;
    const phoenix = creature('phoenix');
    state.player.board = [creature('grove-stag', { hp: 2 }), phoenix, creature('elder-treant', { hp: 6 })];
    state.ai.board = [creature('kraken', { hp: 4 }), creature('storm-herald')];
    state.player.hand = ['ember-bolt', 'renewing-rain', 'cinder-imp'];
    state.ai.hand = ['rune-colossus', 'tempest'];
    state.player.deck = state.player.deck.slice(0, 9);
    state.ai.deck = state.ai.deck.slice(0, 8);
    state.player.discard = 11; state.ai.discard = 12;
    // Phoenix mid-lunge at the Hollow King, damage number bursting.
    const anim = new Map([[phoenix.uid, { dx: -408, dy: -282, scale: 1.18 }]]);
    const particles = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      particles.push({
        x: 122 + Math.cos(a) * (26 + (i % 5) * 9),
        y: 152 + Math.sin(a) * (22 + (i % 4) * 8),
        vx: 0, vy: 0, t: 0.1, life: 0.9,
        r: 2.4 + (i % 3), color: i % 3 ? '#ffb37a' : '#ff7a3c',
      });
    }
    return {
      screen: 'play', state, round: 1, wins: 0,
      selectedAttacker: phoenix.uid,
      anim, particles,
      floaters: [{ x: 196, y: 104, text: '-6', color: '#ff6a5a', t: 0.12, life: 1.1, size: 46 }],
      heroShake: { side: 'ai', amount: 7 },
      message: 'Phoenix Matriarch strikes for lethal!',
    };
  }

  // end: victory over the table
  const state = baseState(seed);
  state.turn = 10;
  state.player.life = 14; state.ai.life = 0;
  state.winner = 'player';
  state.player.energy = 3; state.player.maxEnergy = 9;
  state.ai.energy = 0; state.ai.maxEnergy = 9;
  state.player.board = [creature('phoenix'), creature('elder-treant', { hp: 5 }), creature('ember-wolf')];
  state.ai.board = [creature('thornback-boar', { hp: 1 })];
  state.player.hand = ['mist-sprite', 'ember-bolt'];
  state.ai.hand = ['kraken', 'tempest', 'cinder-imp'];
  state.player.deck = state.player.deck.slice(0, 7);
  state.ai.deck = state.ai.deck.slice(0, 6);
  state.player.discard = 13; state.ai.discard = 14;
  const particles = [];
  const colors = ['#e8c476', '#ff7a3c', '#38b6d8', '#7ec850', '#b98cff'];
  for (let i = 0; i < 70; i++) {
    particles.push({
      x: 140 + ((i * 173) % 1000), y: 60 + ((i * 97) % 420),
      vx: 0, vy: 0, t: 0.15, life: 1.6,
      r: 2 + (i % 4), color: colors[i % colors.length],
    });
  }
  return { screen: 'win', state, round: 1, wins: 1, particles };
}
