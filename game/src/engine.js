// AETHERCLASH rules engine. Pure logic, no DOM: the browser UI and the
// headless play-test both drive games through these functions. Every
// mutating call returns a list of events describing what happened, so
// the UI can animate them in order.

import { CARD_BY_ID, PLAYER_DECK, AI_DECKS } from './cards.js';
import { makeRng } from './rng.js';

export const MAX_BOARD = 5;
export const MAX_HAND = 8;
export const MAX_ENERGY = 10;

let nextUid = 1;

function makeSide(deckIds, rng, life) {
  const deck = rng.shuffle(deckIds.slice());
  return {
    life, maxLife: life,
    energy: 0, maxEnergy: 0,
    deck, hand: [], board: [], discard: 0, fatigue: 0,
  };
}

export function newGame(seed = 1, round = 1) {
  const rng = makeRng(seed * 7919 + round * 104729);
  const aiDeck = AI_DECKS[Math.min(round - 1, AI_DECKS.length - 1)];
  const aiLife = 30 + Math.max(0, round - 1) * 3;
  const state = {
    seed, round, turn: 0, active: 'player', winner: null,
    player: makeSide(PLAYER_DECK, rng, 30),
    ai: makeSide(aiDeck, rng, aiLife),
    rngState: rng,
  };
  // Opening hands: player 4, AI 4 (AI draws its turn card as normal).
  for (let i = 0; i < 4; i++) drawCard(state, 'player', []);
  for (let i = 0; i < 4; i++) drawCard(state, 'ai', []);
  return state;
}

export const foe = (side) => (side === 'player' ? 'ai' : 'player');

export function drawCard(state, side, events) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    damageHero(state, side, s.fatigue, events, 'fatigue');
    events.push({ type: 'fatigue', side, amount: s.fatigue });
    return null;
  }
  const cardId = s.deck.pop();
  if (s.hand.length >= MAX_HAND) {
    s.discard += 1;
    events.push({ type: 'burn', side, cardId });
    return null;
  }
  s.hand.push(cardId);
  events.push({ type: 'draw', side, cardId });
  return cardId;
}

export function startTurn(state, side) {
  const events = [];
  state.active = side;
  if (side === 'player') state.turn += 1;
  const s = state[side];
  s.maxEnergy = Math.min(MAX_ENERGY, s.maxEnergy + 1);
  s.energy = s.maxEnergy;
  for (const c of s.board) c.canAttack = true;
  drawCard(state, side, events);
  events.push({ type: 'turn', side, turn: state.turn });
  checkWinner(state, events);
  return events;
}

function damageHero(state, side, amount, events, source) {
  const s = state[side];
  s.life -= amount;
  events.push({ type: 'heroDamage', side, amount, source, life: s.life });
}

function healHero(state, side, amount, events) {
  const s = state[side];
  const healed = Math.min(amount, s.maxLife - s.life);
  s.life += healed;
  if (healed > 0) events.push({ type: 'heroHeal', side, amount: healed, life: s.life });
  return healed;
}

function sweepDeaths(state, events) {
  for (const side of ['player', 'ai']) {
    const s = state[side];
    const dead = s.board.filter((c) => c.hp <= 0);
    if (dead.length) {
      s.board = s.board.filter((c) => c.hp > 0);
      for (const c of dead) {
        s.discard += 1;
        events.push({ type: 'death', side, uid: c.uid, cardId: c.cardId });
      }
    }
  }
}

function checkWinner(state, events) {
  if (state.winner) return;
  const p = state.player.life <= 0;
  const a = state.ai.life <= 0;
  if (p || a) {
    state.winner = p && a ? 'draw' : p ? 'ai' : 'player';
    events.push({ type: 'gameOver', winner: state.winner });
  }
}

export function canPlay(state, side, handIndex) {
  if (state.winner || state.active !== side) return false;
  const s = state[side];
  const cardId = s.hand[handIndex];
  if (!cardId) return false;
  const card = CARD_BY_ID[cardId];
  if (card.cost > s.energy) return false;
  if (card.kind === 'creature' && s.board.length >= MAX_BOARD) return false;
  return true;
}

// target: for damage spells, { kind:'hero', side } | { kind:'creature', side, uid }
export function playCard(state, side, handIndex, target = null) {
  if (!canPlay(state, side, handIndex)) return null;
  const s = state[side];
  const cardId = s.hand[handIndex];
  const card = CARD_BY_ID[cardId];
  if (card.kind === 'spell' && card.effect.damage && !target) return null;
  s.hand.splice(handIndex, 1);
  s.energy -= card.cost;
  const events = [{ type: 'play', side, cardId, cost: card.cost }];

  if (card.kind === 'creature') {
    const creature = {
      uid: nextUid++, cardId, atk: card.atk, hp: card.hp, maxHp: card.hp,
      keywords: card.keywords.slice(),
      canAttack: card.keywords.includes('rush'),
    };
    s.board.push(creature);
    events.push({ type: 'summon', side, uid: creature.uid, cardId });
    for (const kw of card.keywords) {
      if (kw === 'insight') drawCard(state, side, events);
      if (kw.startsWith('mend')) healHero(state, side, Number(kw.slice(4)), events);
    }
  } else {
    s.discard += 1;
    const fx = card.effect;
    events.push({ type: 'spell', side, cardId, target });
    if (fx.damage && target) {
      if (target.kind === 'hero') damageHero(state, target.side, fx.damage, events, 'spell');
      else {
        const t = state[target.side].board.find((c) => c.uid === target.uid);
        if (t) {
          t.hp -= fx.damage;
          events.push({ type: 'creatureDamage', side: target.side, uid: t.uid, amount: fx.damage, hp: t.hp });
        }
      }
    }
    if (fx.aoe) {
      for (const c of state[foe(side)].board) {
        c.hp -= fx.aoe;
        events.push({ type: 'creatureDamage', side: foe(side), uid: c.uid, amount: fx.aoe, hp: c.hp });
      }
    }
    if (fx.heal) healHero(state, side, fx.heal, events);
    if (fx.draw) for (let i = 0; i < fx.draw; i++) drawCard(state, side, events);
  }
  sweepDeaths(state, events);
  checkWinner(state, events);
  return events;
}

export function legalAttackTargets(state, side) {
  const enemy = state[foe(side)];
  const guards = enemy.board.filter((c) => c.keywords.includes('guard'));
  if (guards.length) return guards.map((c) => ({ kind: 'creature', side: foe(side), uid: c.uid }));
  return [
    ...enemy.board.map((c) => ({ kind: 'creature', side: foe(side), uid: c.uid })),
    { kind: 'hero', side: foe(side) },
  ];
}

export function canAttack(state, side, uid) {
  if (state.winner || state.active !== side) return false;
  const c = state[side].board.find((x) => x.uid === uid);
  return !!c && c.canAttack && c.atk > 0;
}

export function attack(state, side, uid, target) {
  if (!canAttack(state, side, uid)) return null;
  const legal = legalAttackTargets(state, side);
  const ok = legal.some((t) => t.kind === target.kind && (t.kind === 'hero' || t.uid === target.uid));
  if (!ok) return null;
  const attacker = state[side].board.find((c) => c.uid === uid);
  attacker.canAttack = false;
  const events = [{ type: 'attack', side, uid, cardId: attacker.cardId, target }];
  if (target.kind === 'hero') {
    damageHero(state, foe(side), attacker.atk, events, 'attack');
  } else {
    const defender = state[foe(side)].board.find((c) => c.uid === target.uid);
    defender.hp -= attacker.atk;
    events.push({ type: 'creatureDamage', side: foe(side), uid: defender.uid, amount: attacker.atk, hp: defender.hp });
    attacker.hp -= defender.atk;
    events.push({ type: 'creatureDamage', side, uid: attacker.uid, amount: defender.atk, hp: attacker.hp });
  }
  sweepDeaths(state, events);
  checkWinner(state, events);
  return events;
}

// --- AI ---------------------------------------------------------------------
// Returns the next single action for the AI, or null when its turn is done.
// The UI calls this repeatedly with pacing delays; the play-test loops it.
// Action: { do:'play', handIndex, target } | { do:'attack', uid, target }
export function aiNextAction(state) {
  const side = 'ai';
  if (state.winner || state.active !== side) return null;
  const s = state.ai;
  const enemy = state.player;

  // Lethal check: burn spells + ready attackers at the hero.
  const readyAtk = s.board.filter((c) => c.canAttack).reduce((n, c) => n + c.atk, 0);
  const hasGuard = enemy.board.some((c) => c.keywords.includes('guard'));
  const burn = s.hand.reduce((n, id) => {
    const c = CARD_BY_ID[id];
    return n + (c.kind === 'spell' && c.effect.damage && c.cost <= s.energy ? c.effect.damage : 0);
  }, 0);
  const lethal = !hasGuard && readyAtk + burn >= enemy.life;

  // 1. Play the most expensive affordable card (spells with judgement).
  let best = -1;
  let bestScore = -1;
  s.hand.forEach((id, i) => {
    if (!canPlay(state, side, i)) return;
    const c = CARD_BY_ID[id];
    let score = c.cost * 10;
    if (c.kind === 'spell') {
      if (c.effect.damage) {
        // Bolt: kill something worthwhile, or go face for lethal.
        const killable = enemy.board.some((t) => t.hp <= c.effect.damage && t.atk >= 3);
        if (!killable && !lethal) score = -1;
        else score += 5;
      }
      if (c.effect.aoe) {
        const hits = enemy.board.filter((t) => t.hp <= c.effect.aoe).length;
        if (enemy.board.length < 2 || hits === 0) score = -1;
        else score += hits * 8;
      }
      if (c.effect.heal && s.life > s.maxLife - 5) score = -1;
    }
    if (score > bestScore) { bestScore = score; best = i; }
  });
  if (best >= 0 && bestScore >= 0) {
    const card = CARD_BY_ID[s.hand[best]];
    let target = null;
    if (card.kind === 'spell' && card.effect.damage) {
      if (lethal) target = { kind: 'hero', side: 'player' };
      else {
        const killable = enemy.board
          .filter((t) => t.hp <= card.effect.damage)
          .sort((a, b) => b.atk - a.atk)[0];
        target = killable
          ? { kind: 'creature', side: 'player', uid: killable.uid }
          : { kind: 'hero', side: 'player' };
      }
    }
    return { do: 'play', handIndex: best, target };
  }

  // 2. Attack with each ready creature.
  const attacker = s.board.find((c) => c.canAttack && c.atk > 0);
  if (attacker) {
    const targets = legalAttackTargets(state, side);
    const creatureTargets = targets.filter((t) => t.kind === 'creature');
    // Prefer a favourable trade: kill it and survive, biggest threat first.
    const trades = creatureTargets
      .map((t) => enemy.board.find((c) => c.uid === t.uid))
      .filter((t) => t.hp <= attacker.atk && t.atk < attacker.hp)
      .sort((a, b) => b.atk - a.atk);
    if (trades.length && !lethal) {
      return { do: 'attack', uid: attacker.uid, target: { kind: 'creature', side: 'player', uid: trades[0].uid } };
    }
    // Must clear a guard even at a loss if it blocks a lot of damage.
    const guards = creatureTargets
      .map((t) => enemy.board.find((c) => c.uid === t.uid))
      .filter((t) => t.keywords.includes('guard'));
    if (guards.length) {
      const g = guards.sort((a, b) => a.hp - b.hp)[0];
      return { do: 'attack', uid: attacker.uid, target: { kind: 'creature', side: 'player', uid: g.uid } };
    }
    // Remove a big threat if we can kill it outright.
    const threat = creatureTargets
      .map((t) => enemy.board.find((c) => c.uid === t.uid))
      .filter((t) => t.atk >= 5 && t.hp <= attacker.atk)
      .sort((a, b) => b.atk - a.atk)[0];
    if (threat && !lethal) {
      return { do: 'attack', uid: attacker.uid, target: { kind: 'creature', side: 'player', uid: threat.uid } };
    }
    return { do: 'attack', uid: attacker.uid, target: { kind: 'hero', side: 'player' } };
  }
  return null;
}

export function applyAiAction(state, action) {
  if (!action) return null;
  if (action.do === 'play') return playCard(state, 'ai', action.handIndex, action.target);
  return attack(state, 'ai', action.uid, action.target);
}
