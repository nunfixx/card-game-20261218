// AETHERCLASH main: canvas setup, input, animation, AI pacing.
// Rules live in engine.js; drawing lives in render.js.

import {
  newGame, startTurn, playCard, attack, canPlay, canAttack,
  legalAttackTargets, aiNextAction, applyAiAction, foe,
} from './engine.js';
import { CARD_BY_ID, ELEMENTS } from './cards.js';
import { drawTable, drawTitle, drawEnd } from './render.js';
import { W, H, heroPos, boardSlot, handSlot, END_TURN, inRect, inCircle } from './layout.js';
import { ensureAudio, sfx } from './audio.js';
import { stagedShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || 7);

const view = {
  screen: 'title',
  state: null,
  round: 1,
  wins: 0,
  time: 0,
  hoverHand: -1,
  hoverBoard: null,
  selectedHand: -1,
  selectedAttacker: null,
  validTargets: null,
  targetingSpell: false,
  preview: null,
  aiReveal: null,
  banner: null,
  message: null,
  anim: new Map(),
  floaters: [],
  particles: [],
  heroShake: null,
  shake: 0,
};
let busy = false; // AI turn / animations in flight
let timers = [];
let titleButton = null;
let endButton = null;

function later(seconds, fn) {
  timers.push({ at: view.time + seconds, fn });
}

function announce(msg) {
  view.message = msg;
  if (statusEl) statusEl.textContent = msg || '';
}

// --- geometry helpers -------------------------------------------------------
function creaturePos(side, uid) {
  const board = view.state[side].board;
  const i = board.findIndex((c) => c.uid === uid);
  if (i < 0) return null;
  const slot = boardSlot(side, i, board.length);
  return { x: slot.cx, y: slot.cy };
}
function targetPos(target) {
  if (target.kind === 'hero') {
    const p = heroPos(target.side);
    return { x: p.x, y: p.y };
  }
  return creaturePos(target.side, target.uid);
}

function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      t: 0, life: 0.55 + Math.random() * 0.4,
      r: 1.8 + Math.random() * 2.8, color,
    });
  }
}
function floater(x, y, textStr, color, size = 30) {
  view.floaters.push({ x, y, text: textStr, color, size, t: 0, life: 1.05 });
}

// --- event visuals ----------------------------------------------------------
function showEvents(events, snapshot) {
  if (!events) return;
  for (const ev of events) {
    if (ev.type === 'summon') {
      const p = creaturePos(ev.side, ev.uid) || snapshot.get(ev.uid);
      if (p) burst(p.x, p.y + 30, ELEMENTS[CARD_BY_ID[ev.cardId].element].glow, 14, 90);
      sfx.summon();
    } else if (ev.type === 'spell') {
      sfx.spell();
      const p = ev.target ? targetPos(ev.target) || snapshot.get(ev.target.uid) : heroPos(ev.side);
      if (p) burst(p.x, p.y, ELEMENTS[CARD_BY_ID[ev.cardId].element].glow, 22, 160);
    } else if (ev.type === 'creatureDamage') {
      const p = creaturePos(ev.side, ev.uid) || snapshot.get(ev.uid);
      if (p) { floater(p.x, p.y - 52, `-${ev.amount}`, '#ff8a6a', 28); burst(p.x, p.y, '#ffb37a', 10, 110); }
      sfx.hurt();
    } else if (ev.type === 'heroDamage') {
      const p = heroPos(ev.side);
      floater(p.x, p.y - 74, `-${ev.amount}`, '#ff6a5a', 40);
      burst(p.x, p.y, '#ff7a6e', 20, 150);
      view.heroShake = { side: ev.side, amount: 9, until: view.time + 0.35 };
      if (ev.side === 'player') view.shake = 7;
      sfx.hurt();
    } else if (ev.type === 'heroHeal') {
      const p = heroPos(ev.side);
      floater(p.x, p.y - 74, `+${ev.amount}`, '#8cffaa', 34);
      burst(p.x, p.y, '#8cffaa', 14, 80);
      sfx.heal();
    } else if (ev.type === 'death') {
      const p = snapshot.get(ev.uid);
      if (p) burst(p.x, p.y, ELEMENTS[CARD_BY_ID[ev.cardId].element].color, 26, 170);
      sfx.death();
    } else if (ev.type === 'draw' && ev.side === 'player') {
      sfx.draw();
    } else if (ev.type === 'fatigue') {
      const p = heroPos(ev.side);
      floater(p.x, p.y - 104, 'FATIGUE', '#c9a8ff', 22);
    } else if (ev.type === 'burn' && ev.side === 'player') {
      announce(`Hand full — ${CARD_BY_ID[ev.cardId].name} burned!`);
    }
  }
}

function snapshotPositions() {
  const map = new Map();
  for (const side of ['player', 'ai']) {
    for (const c of view.state[side].board) {
      const p = creaturePos(side, c.uid);
      if (p) map.set(c.uid, p);
    }
  }
  return map;
}

function lunge(uid, fromSide, target, done) {
  const from = creaturePos(fromSide, uid);
  const to = targetPos(target);
  if (!from || !to) { done && done(); return; }
  const dx = (to.x - from.x) * 0.62;
  const dy = (to.y - from.y) * 0.62;
  const start = view.time;
  const step = () => {
    const t = (view.time - start) / 0.42;
    if (t >= 1) { view.anim.delete(uid); done && done(); return; }
    const k = t < 0.45 ? (t / 0.45) ** 2 : 1 - ((t - 0.45) / 0.55) ** 2;
    view.anim.set(uid, { dx: dx * k, dy: dy * k, scale: 1 + 0.13 * k });
    requestAnimationFrame(step);
  };
  step();
}

// --- game flow --------------------------------------------------------------
function startDuel(round) {
  view.round = round;
  view.state = newGame((Math.random() * 1e9) | 0, round);
  view.screen = 'play';
  view.selectedHand = -1;
  view.selectedAttacker = null;
  view.validTargets = null;
  view.targetingSpell = false;
  view.aiReveal = null;
  busy = false;
  const events = startTurn(view.state, 'player');
  showEvents(events, new Map());
  view.banner = { text: round === 1 ? 'YOUR TURN' : `ROUND ${round} — YOUR TURN`, t: 0 };
  announce('Your turn. Play cards with energy, attack with ready creatures, then End Turn (E).');
  sfx.turn();
}

function checkGameOver() {
  const { state } = view;
  if (!state.winner || view.screen !== 'play') return false;
  busy = true;
  const won = state.winner === 'player';
  later(1.15, () => {
    if (won) { view.wins += 1; sfx.win(); } else sfx.lose();
    view.screen = won ? 'win' : 'lose';
    busy = false;
    announce(won ? 'Victory!' : 'Defeat.');
  });
  return true;
}

function playerPlay(handIndex, target = null) {
  const card = CARD_BY_ID[view.state.player.hand[handIndex]];
  const snap = snapshotPositions();
  const events = playCard(view.state, 'player', handIndex, target);
  if (!events) { sfx.error(); return false; }
  sfx.play();
  showEvents(events, snap);
  view.selectedHand = -1;
  view.targetingSpell = false;
  view.validTargets = null;
  view.preview = null;
  announce(card.kind === 'creature' && card.keywords.includes('rush')
    ? `${card.name} can attack right away!`
    : 'Your move.');
  checkGameOver();
  return true;
}

function playerAttack(uid, target) {
  const snap = snapshotPositions();
  const events = attack(view.state, 'player', uid, target);
  if (!events) { sfx.error(); return false; }
  sfx.attack();
  lunge(uid, 'player', target);
  showEvents(events, snap);
  view.selectedAttacker = null;
  view.validTargets = null;
  announce('Your move.');
  checkGameOver();
  return true;
}

function endPlayerTurn() {
  if (busy || view.screen !== 'play' || view.state.active !== 'player' || view.state.winner) return;
  view.selectedHand = -1;
  view.selectedAttacker = null;
  view.validTargets = null;
  view.targetingSpell = false;
  view.preview = null;
  busy = true;
  view.banner = { text: 'ENEMY TURN', t: 0 };
  announce('The Hollow King stirs…');
  const events = startTurn(view.state, 'ai');
  showEvents(events, snapshotPositions());
  if (checkGameOver()) return;
  later(0.85, aiStep);
}

function aiStep() {
  const { state } = view;
  if (state.winner) { checkGameOver(); return; }
  const action = aiNextAction(state);
  if (!action) {
    // Back to the player.
    const events = startTurn(state, 'player');
    showEvents(events, snapshotPositions());
    view.banner = { text: 'YOUR TURN', t: 0 };
    announce('Your turn.');
    sfx.turn();
    busy = false;
    checkGameOver();
    return;
  }
  const snap = snapshotPositions();
  if (action.do === 'play') {
    const cardId = state.ai.hand[action.handIndex];
    const events = applyAiAction(state, action);
    view.aiReveal = cardId;
    sfx.play();
    later(0.95, () => {
      view.aiReveal = null;
      showEvents(events, snap);
      if (!checkGameOver()) later(0.4, aiStep);
    });
  } else {
    const events = applyAiAction(state, action);
    sfx.attack();
    lunge(action.uid, 'ai', action.target);
    later(0.3, () => {
      showEvents(events, snap);
      if (!checkGameOver()) later(0.45, aiStep);
    });
  }
}

// --- input ------------------------------------------------------------------
function toLogical(evt) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (evt.clientX - rect.left - ox) / scale,
    y: (evt.clientY - rect.top - oy) / scale,
  };
}

function handAt(px, py) {
  const hand = view.state.player.hand;
  for (let i = hand.length - 1; i >= 0; i--) {
    const slot = handSlot(i, hand.length);
    const lift = view.selectedHand === i ? 46 : view.hoverHand === i ? 30 : 0;
    if (Math.abs(px - slot.cx) <= slot.w / 2 && Math.abs(py - (slot.cy - lift)) <= slot.h / 2) return i;
  }
  return -1;
}
function boardAt(px, py) {
  for (const side of ['ai', 'player']) {
    const board = view.state[side].board;
    for (let i = 0; i < board.length; i++) {
      const slot = boardSlot(side, i, board.length);
      if (inRect(px, py, slot)) return { side, uid: board[i].uid };
    }
  }
  return null;
}

function selectHand(i) {
  const card = CARD_BY_ID[view.state.player.hand[i]];
  if (!canPlay(view.state, 'player', i)) {
    sfx.error();
    announce(card.cost > view.state.player.energy
      ? `Not enough energy for ${card.name} (costs ${card.cost}).`
      : 'Your battlefield is full.');
    return;
  }
  view.selectedAttacker = null;
  view.validTargets = null;
  view.targetingSpell = false;
  if (view.selectedHand === i) { confirmSelected(); return; }
  view.selectedHand = i;
  sfx.select();
  announce(card.kind === 'spell' && card.effect.damage
    ? `${card.name}: click a target, or press Enter to hit the Hollow King.`
    : `${card.name}: click again or press Enter to play.`);
}

function confirmSelected() {
  const i = view.selectedHand;
  if (i < 0) return;
  const card = CARD_BY_ID[view.state.player.hand[i]];
  if (card.kind === 'spell' && card.effect.damage) {
    view.targetingSpell = true;
    const targets = new Set(['hero:ai', 'hero:player']);
    for (const side of ['ai', 'player']) {
      for (const c of view.state[side].board) targets.add(`creature:${c.uid}`);
    }
    view.validTargets = targets;
    announce(`Choose a target for ${card.name}.`);
    return;
  }
  playerPlay(i);
}

function selectAttacker(uid) {
  view.selectedHand = -1;
  view.targetingSpell = false;
  view.selectedAttacker = uid;
  const targets = legalAttackTargets(view.state, 'player');
  view.validTargets = new Set(targets.map((t) => (t.kind === 'hero' ? `hero:${t.side}` : `creature:${t.uid}`)));
  const creature = view.state.player.board.find((c) => c.uid === uid);
  const guards = view.state.ai.board.some((c) => c.keywords.includes('guard'));
  announce(guards
    ? `${CARD_BY_ID[creature.cardId].name} must attack a Guard first.`
    : `${CARD_BY_ID[creature.cardId].name}: click an enemy creature or the Hollow King.`);
  sfx.select();
}

function cancelSelection() {
  view.selectedHand = -1;
  view.selectedAttacker = null;
  view.validTargets = null;
  view.targetingSpell = false;
}

canvas.addEventListener('pointermove', (evt) => {
  if (shotName || view.screen !== 'play') return;
  const { x, y } = toLogical(evt);
  view.hoverHand = handAt(x, y);
  view.hoverBoard = boardAt(x, y);
  if (view.hoverHand >= 0) view.preview = view.state.player.hand[view.hoverHand];
  else if (view.hoverBoard) {
    const c = view.state[view.hoverBoard.side].board.find((k) => k.uid === view.hoverBoard.uid);
    view.preview = c ? c.cardId : null;
  } else view.preview = null;
  canvas.style.cursor = (view.hoverHand >= 0 || view.hoverBoard || inRect(x, y, END_TURN)) ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (evt) => {
  ensureAudio();
  if (shotName) return;
  const { x, y } = toLogical(evt);
  if (view.screen === 'title') {
    if (titleButton && inRect(x, y, titleButton)) startDuel(1);
    return;
  }
  if (view.screen === 'win' || view.screen === 'lose') {
    if (endButton && inRect(x, y, endButton)) {
      const wasWin = view.screen === 'win';
      if (!wasWin) view.wins = 0;
      startDuel(wasWin ? view.round + 1 : 1);
    }
    return;
  }
  if (busy || view.state.active !== 'player' || view.state.winner) return;

  if (inRect(x, y, END_TURN)) { endPlayerTurn(); return; }

  // Targeting a spell or an attack?
  if (view.validTargets) {
    const hit = boardAt(x, y);
    if (hit && view.validTargets.has(`creature:${hit.uid}`)) {
      if (view.targetingSpell) playerPlay(view.selectedHand, { kind: 'creature', side: hit.side, uid: hit.uid });
      else playerAttack(view.selectedAttacker, { kind: 'creature', side: hit.side, uid: hit.uid });
      return;
    }
    for (const side of ['ai', 'player']) {
      if (view.validTargets.has(`hero:${side}`) && inCircle(x, y, { ...heroPos(side), r: heroPos(side).r + 8 })) {
        if (view.targetingSpell) playerPlay(view.selectedHand, { kind: 'hero', side });
        else if (side === 'ai') playerAttack(view.selectedAttacker, { kind: 'hero', side: 'ai' });
        return;
      }
    }
    cancelSelection();
    announce('Your move.');
    return;
  }

  const hi = handAt(x, y);
  if (hi >= 0) { selectHand(hi); return; }
  const hit = boardAt(x, y);
  if (hit && hit.side === 'player') {
    if (canAttack(view.state, 'player', hit.uid)) selectAttacker(hit.uid);
    else {
      sfx.error();
      announce('That creature cannot attack yet (summoning sickness, or already attacked).');
    }
    return;
  }
  cancelSelection();
});

window.addEventListener('keydown', (evt) => {
  ensureAudio();
  if (shotName) return;
  const key = evt.key.toLowerCase();
  if (view.screen === 'title') {
    if (key === 'enter' || key === ' ') startDuel(1);
    return;
  }
  if (view.screen === 'win' || view.screen === 'lose') {
    if (key === 'r' || key === 'enter') {
      const next = view.screen === 'win' ? view.round + 1 : 1;
      if (view.screen === 'lose') view.wins = 0;
      startDuel(next);
    }
    return;
  }
  if (key === 'r') { view.wins = 0; startDuel(1); return; }
  if (busy || view.state.active !== 'player') return;
  if (key >= '1' && key <= '9') {
    const i = Number(key) - 1;
    if (i < view.state.player.hand.length) selectHand(i);
  } else if (key === 'enter') {
    if (view.targetingSpell) playerPlay(view.selectedHand, { kind: 'hero', side: 'ai' });
    else confirmSelected();
  } else if (key === 'e') {
    endPlayerTurn();
  } else if (key === 'escape') {
    cancelSelection();
    announce('Your move.');
  }
});

// --- render loop ------------------------------------------------------------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

if (shotName) {
  const staged = stagedShot(shotName, seedParam);
  Object.assign(view, staged);
  view.anim = staged.anim || new Map();
  view.floaters = staged.floaters || [];
  view.particles = staged.particles || [];
  view.time = 2.4;
  if (staged.message) view.message = staged.message;
} else {
  view.state = newGame(12345, 1);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    view.time += dt;
    if (view.banner) view.banner.t += dt;
    for (const f of view.floaters) f.t += dt;
    view.floaters = view.floaters.filter((f) => f.t < f.life);
    for (const p of view.particles) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    }
    view.particles = view.particles.filter((p) => p.t < p.life);
    if (view.heroShake && view.time > view.heroShake.until) view.heroShake = null;
    view.shake = Math.max(0, view.shake - dt * 26);
    const due = timers.filter((t) => t.at <= view.time);
    timers = timers.filter((t) => t.at > view.time);
    for (const t of due) t.fn();
  }

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0a20';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  if (view.screen === 'title') titleButton = drawTitle(ctx, view);
  else if (view.screen === 'win') endButton = drawEnd(ctx, view, true);
  else if (view.screen === 'lose') endButton = drawEnd(ctx, view, false);
  else drawTable(ctx, view);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
