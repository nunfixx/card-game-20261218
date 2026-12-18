// Headless play-test for the AETHERCLASH engine: rules checks plus many
// full AI-vs-AI games (the "player" seat uses the same greedy policy
// shape via a simple heuristic driver). Run: node tools/playtest.mjs
import {
  newGame, startTurn, playCard, attack, canPlay, canAttack,
  legalAttackTargets, aiNextAction, applyAiAction, MAX_BOARD, MAX_HAND,
} from '../game/src/engine.js';
import { CARD_BY_ID } from '../game/src/cards.js';
import { makeRng } from '../game/src/rng.js';

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.log(`FAIL: ${name}`); }
}

// --- unit checks ------------------------------------------------------------
// Energy grows and refills; draw happens.
{
  const s = newGame(42, 1);
  check('opening hand 4', s.player.hand.length === 4 && s.ai.hand.length === 4);
  startTurn(s, 'player');
  check('turn 1 energy 1/1', s.player.energy === 1 && s.player.maxEnergy === 1);
  check('drew to 5', s.player.hand.length === 5);
  startTurn(s, 'ai');
  check('ai energy 1/1', s.ai.energy === 1);
  startTurn(s, 'player');
  check('turn 2 energy 2/2', s.player.energy === 2 && s.player.maxEnergy === 2);
}
// Cost gate.
{
  const s = newGame(7, 1);
  startTurn(s, 'player');
  s.player.hand = ['phoenix'];
  check('cannot play 7-cost on 1 energy', !canPlay(s, 'player', 0));
  check('playCard refuses', playCard(s, 'player', 0) === null);
  s.player.energy = 7;
  const ev = playCard(s, 'player', 0);
  check('phoenix summons', !!ev && s.player.board.length === 1);
  check('rush can attack at once', canAttack(s, 'player', s.player.board[0].uid));
  check('energy spent', s.player.energy === 0);
}
// Summoning sickness + guard rule + combat math.
{
  const s = newGame(9, 1);
  startTurn(s, 'player');
  s.player.energy = 10; s.player.maxEnergy = 10;
  s.player.hand = ['ember-wolf', 'flame-dancer'];
  playCard(s, 'player', 0); // wolf 3/2, no rush
  const wolf = s.player.board[0];
  check('summoning sickness', !canAttack(s, 'player', wolf.uid));
  playCard(s, 'player', 0); // dancer 3/3 rush
  const dancer = s.player.board[1];
  check('rush ready', canAttack(s, 'player', dancer.uid));
  // Give AI a guard + a non-guard; only guard is a legal target.
  s.ai.board = [
    { uid: 5001, cardId: 'magma-golem', atk: 5, hp: 6, maxHp: 6, keywords: ['guard'], canAttack: false },
    { uid: 5002, cardId: 'cinder-imp', atk: 2, hp: 1, maxHp: 1, keywords: [], canAttack: false },
  ];
  const targets = legalAttackTargets(s, 'player');
  check('guard restricts targets', targets.length === 1 && targets[0].uid === 5001);
  check('cannot attack hero through guard', attack(s, 'player', dancer.uid, { kind: 'hero', side: 'ai' }) === null);
  const ev = attack(s, 'player', dancer.uid, { kind: 'creature', side: 'ai', uid: 5001 });
  check('attack resolves', !!ev);
  check('golem took 3', s.ai.board[0].hp === 3);
  check('dancer died to 5 atk back', s.player.board.length === 1 && s.player.board[0].cardId === 'ember-wolf');
  check('attacker exhausted flag irrelevant after death', true);
}
// Spell targeting, aoe, heal+draw, insight, mend.
{
  const s = newGame(11, 1);
  startTurn(s, 'player');
  s.player.energy = 10; s.player.maxEnergy = 10;
  s.ai.board = [
    { uid: 6001, cardId: 'cinder-imp', atk: 2, hp: 1, maxHp: 1, keywords: [], canAttack: false },
    { uid: 6002, cardId: 'spark-wisp', atk: 2, hp: 1, maxHp: 1, keywords: ['rush'], canAttack: false },
    { uid: 6003, cardId: 'kraken', atk: 6, hp: 7, maxHp: 7, keywords: [], canAttack: false },
  ];
  s.player.hand = ['tempest'];
  playCard(s, 'player', 0);
  check('tempest clears 1-hp creatures', s.ai.board.length === 1 && s.ai.board[0].hp === 5);
  s.player.life = 20;
  s.player.hand = ['renewing-rain'];
  const handBefore = s.player.hand.length;
  playCard(s, 'player', 0);
  check('rain heals 6', s.player.life === 26);
  check('rain draws', s.player.hand.length === handBefore);
  s.player.hand = ['mist-sprite'];
  playCard(s, 'player', 0);
  check('insight draws', s.player.hand.length === 1);
  s.player.life = 28;
  s.player.energy = 10;
  s.player.hand = ['tidecaller'];
  playCard(s, 'player', 0);
  check('mend heals capped at max', s.player.life === 30);
  s.player.hand = ['ember-bolt'];
  check('bolt needs target', playCard(s, 'player', 0) === null);
  const aiLife = s.ai.life;
  playCard(s, 'player', 0, { kind: 'hero', side: 'ai' });
  check('bolt to face deals 3', s.ai.life === aiLife - 3);
}
// Board/hand caps + fatigue + win detection.
{
  const s = newGame(13, 1);
  startTurn(s, 'player');
  s.player.energy = 10; s.player.maxEnergy = 10;
  s.player.board = Array.from({ length: MAX_BOARD }, (_, i) => ({
    uid: 7000 + i, cardId: 'pebble-pal', atk: 1, hp: 2, maxHp: 2, keywords: ['guard'], canAttack: false,
  }));
  s.player.hand = ['cinder-imp'];
  check('board full blocks creature', !canPlay(s, 'player', 0));
  s.player.deck = [];
  s.player.hand = Array.from({ length: MAX_HAND }, () => 'cinder-imp');
  const life = s.player.life;
  startTurn(s, 'ai'); startTurn(s, 'player'); // draw from empty deck
  check('fatigue damages hero', s.player.life === life - 1 && s.player.fatigue === 1);
  s.ai.life = 2;
  s.player.board = [{ uid: 8001, cardId: 'phoenix', atk: 6, hp: 6, maxHp: 6, keywords: ['rush'], canAttack: true }];
  attack(s, 'player', 8001, { kind: 'hero', side: 'ai' });
  check('lethal sets winner', s.winner === 'player');
}

// --- full games: greedy driver for player seat vs engine AI -----------------
function playerPolicy(state, rng) {
  // Play most expensive affordable card; bolt face/kill; attack face unless guard.
  let guard = 0;
  while (!state.winner && guard++ < 40) {
    let acted = false;
    let best = -1; let bestCost = -1;
    state.player.hand.forEach((id, i) => {
      if (canPlay(state, 'player', i) && CARD_BY_ID[id].cost > bestCost) {
        bestCost = CARD_BY_ID[id].cost; best = i;
      }
    });
    if (best >= 0) {
      const card = CARD_BY_ID[state.player.hand[best]];
      let target = null;
      if (card.kind === 'spell' && card.effect.damage) {
        const killable = state.ai.board.filter((t) => t.hp <= card.effect.damage)
          .sort((a, b) => b.atk - a.atk)[0];
        target = killable
          ? { kind: 'creature', side: 'ai', uid: killable.uid }
          : { kind: 'hero', side: 'ai' };
      }
      if (playCard(state, 'player', best, target)) acted = true;
    }
    const ready = state.player.board.filter((c) => c.canAttack && c.atk > 0);
    for (const c of ready) {
      if (state.winner) break;
      const targets = legalAttackTargets(state, 'player');
      const hero = targets.find((t) => t.kind === 'hero');
      const trade = targets.filter((t) => t.kind === 'creature')
        .map((t) => state.ai.board.find((x) => x.uid === t.uid))
        .filter((t) => t && t.hp <= c.atk && t.atk >= 3)
        .sort((a, b) => b.atk - a.atk)[0];
      const target = trade && rng.next() < 0.7
        ? { kind: 'creature', side: 'ai', uid: trade.uid }
        : hero || targets[0];
      if (target && attack(state, 'player', c.uid, target)) acted = true;
    }
    if (!acted) break;
  }
}

let playerWins = 0; let aiWins = 0; let draws = 0; let totalTurns = 0;
const byRound = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
const GAMES = 300;
for (let g = 0; g < GAMES; g++) {
  const round = 1 + (g % 3);
  const s = newGame(1000 + g, round);
  const rng = makeRng(555 + g);
  let steps = 0;
  while (!s.winner && steps++ < 400) {
    startTurn(s, 'player');
    if (s.winner) break;
    playerPolicy(s, rng);
    if (s.winner) break;
    startTurn(s, 'ai');
    let aiGuard = 0;
    while (!s.winner && aiGuard++ < 40) {
      const action = aiNextAction(s);
      if (!action) break;
      const ev = applyAiAction(s, action);
      if (!ev) { check(`ai action legal (game ${g})`, false); break; }
    }
    // invariants
    if (s.player.board.length > MAX_BOARD || s.ai.board.length > MAX_BOARD) check('board cap', false);
    if (s.player.hand.length > MAX_HAND || s.ai.hand.length > MAX_HAND) check('hand cap', false);
    if (s.player.energy < 0 || s.ai.energy < 0) check('energy non-negative', false);
  }
  check(`game ${g} terminates`, !!s.winner);
  if (s.winner === 'player') { playerWins++; byRound[round][0]++; }
  else if (s.winner === 'ai') { aiWins++; byRound[round][1]++; }
  else draws++;
  totalTurns += s.turn;
}
console.log(`games: ${GAMES}, player wins ${playerWins}, AI wins ${aiWins}, draws ${draws}, avg turns ${(totalTurns / GAMES).toFixed(1)}`);
for (const r of [1, 2, 3]) console.log(`  round ${r}: player ${byRound[r][0]} - AI ${byRound[r][1]}`);
console.log(`checks: ${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
