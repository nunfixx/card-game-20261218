// Canvas renderer for AETHERCLASH. Draws the whole table from a view
// object assembled by main.js; hit-testing geometry lives in layout.js.

import { CARD_BY_ID, ELEMENTS, keywordLabel } from './cards.js';
import { drawArt, drawElementIcon } from './art.js';
import { W, H, heroPos, boardSlot, handSlot, aiHandSlot, END_TURN, DECK_POS, PREVIEW_CARD } from './layout.js';

const SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const GOLD = '#e8c476';
const PARCHMENT = '#f3e5c3';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { font, color = '#fff', align = 'center', baseline = 'middle', shadow = true } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(str, x + 1.5, y + 1.5);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, maxLines) {
  const words = str.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}

// --- background -------------------------------------------------------------
function drawBackground(ctx, time) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, 120, W / 2, H * 0.5, 900);
  g.addColorStop(0, '#2c2350');
  g.addColorStop(0.55, '#1d173d');
  g.addColorStop(1, '#100c26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // felt table ellipse
  ctx.fillStyle = 'rgba(58,44,102,0.5)';
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.5, 560, 330, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,118,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.5, 560, 330, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,196,118,0.16)';
  ctx.beginPath(); ctx.ellipse(W / 2, H * 0.5, 520, 298, 0, 0, Math.PI * 2); ctx.stroke();
  // central rune circle, slowly rotating
  ctx.save();
  ctx.translate(W / 2, H * 0.5);
  ctx.rotate(time * 0.03);
  ctx.strokeStyle = 'rgba(185,140,255,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
  const els = ['ember', 'tide', 'grove', 'storm', 'stone'];
  els.forEach((el, i) => {
    const a = (i / els.length) * Math.PI * 2;
    drawElementIcon(ctx, el, Math.cos(a) * 107, Math.sin(a) * 107, 11);
  });
  ctx.restore();
  // corner filigree dots
  ctx.fillStyle = 'rgba(232,196,118,0.5)';
  for (const [x, y] of [[26, 26], [W - 26, 26], [26, H - 26], [W - 26, H - 26]]) {
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

// --- cards ------------------------------------------------------------------
export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, w * 0.09);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#3a2a6e'); g.addColorStop(0.5, '#241a4a'); g.addColorStop(1, '#170f33');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1.5, w * 0.02); ctx.stroke();
  rr(ctx, x + w * 0.07, y + h * 0.05, w * 0.86, h * 0.9, w * 0.06);
  ctx.strokeStyle = 'rgba(232,196,118,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  const cx = x + w / 2, cy = y + h / 2;
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1.2, w * 0.016);
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, w * 0.21, 0, Math.PI * 2); ctx.stroke();
  const els = ['ember', 'tide', 'grove', 'storm', 'stone'];
  els.forEach((el, i) => {
    const a = (i / els.length) * Math.PI * 2 - Math.PI / 2;
    drawElementIcon(ctx, el, cx + Math.cos(a) * w * 0.255, cy + Math.sin(a) * w * 0.255, w * 0.055);
  });
  // central gem
  ctx.fillStyle = '#b98cff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - w * 0.13); ctx.lineTo(cx + w * 0.09, cy); ctx.lineTo(cx, cy + w * 0.13); ctx.lineTo(cx - w * 0.09, cy);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function badge(ctx, cx, cy, r, fill, label, labelColor = '#fff') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,246,224,0.9)'; ctx.lineWidth = Math.max(1.4, r * 0.09); ctx.stroke();
  text(ctx, label, cx, cy + r * 0.04, { font: `900 ${r * 1.12}px ${SANS}`, color: labelColor });
  ctx.restore();
}

// Full card face. opts: { hp, atk, damaged, dim, glow, selected, playable }
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const el = ELEMENTS[card.element];
  const u = w / 126; // unit scale vs hand-card size
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.shadowColor = opts.glow ? el.color : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.glow ? 22 : 10;
  ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 10 * u);
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, el.deep);
  frame.addColorStop(0.5, '#241a3e');
  frame.addColorStop(1, '#171130');
  ctx.fillStyle = frame; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffe9a8' : GOLD;
  ctx.lineWidth = opts.selected ? 3.4 * u : 2 * u;
  ctx.stroke();
  rr(ctx, x + 3.5 * u, y + 3.5 * u, w - 7 * u, h - 7 * u, 8 * u);
  ctx.strokeStyle = 'rgba(232,196,118,0.4)'; ctx.lineWidth = 1 * u; ctx.stroke();

  // art window
  const ax = x + 8 * u, ay = y + 26 * u, aw = w - 16 * u, ah = h * 0.46;
  ctx.save();
  rr(ctx, ax, ay, aw, ah, 6 * u);
  ctx.clip();
  drawArt(ctx, card, ax, ay, aw, ah);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 6 * u);
  ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 1.6 * u; ctx.stroke();

  // name banner (shrink to fit between cost gem and element icon)
  let nameSize = 14.5 * u;
  ctx.font = `700 ${nameSize}px ${SERIF}`;
  while (ctx.measureText(card.name).width > w - 48 * u && nameSize > 8 * u) {
    nameSize -= 0.5 * u;
    ctx.font = `700 ${nameSize}px ${SERIF}`;
  }
  text(ctx, card.name, x + w / 2 + 2 * u, y + 14.5 * u, {
    font: `700 ${nameSize}px ${SERIF}`, color: PARCHMENT,
  });

  // cost gem (top-left) + element icon (top-right)
  const costR = 13.5 * u;
  const cg = ctx.createRadialGradient(x + 4 * u, y + 2 * u, 2, x + 8 * u, y + 8 * u, costR * 1.5);
  cg.addColorStop(0, '#cfe9ff'); cg.addColorStop(0.45, '#4aa3e8'); cg.addColorStop(1, '#1c4f8f');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.beginPath(); ctx.arc(x + 9 * u, y + 9 * u, costR, 0, Math.PI * 2);
  ctx.fillStyle = cg; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(x + 9 * u, y + 9 * u, costR, 0, Math.PI * 2);
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  text(ctx, String(card.cost), x + 9 * u, y + 9.5 * u, { font: `900 ${17 * u}px ${SANS}` });
  ctx.beginPath(); ctx.arc(x + w - 11 * u, y + 11 * u, 10 * u, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(16,12,38,0.85)'; ctx.fill();
  ctx.strokeStyle = el.color; ctx.lineWidth = 1.4 * u; ctx.stroke();
  drawElementIcon(ctx, card.element, x + w - 11 * u, y + 11 * u, 6.4 * u);

  // text box
  const ty = ay + ah + 7 * u;
  const th = y + h - ty - 9 * u;
  rr(ctx, ax, ty, aw, th, 6 * u);
  ctx.fillStyle = 'rgba(243,229,195,0.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,20,0.6)'; ctx.lineWidth = 1 * u; ctx.stroke();
  let cursorY = ty + 11 * u;
  if (card.kind === 'creature' && card.keywords.length) {
    // keyword chips
    const labels = card.keywords.map(keywordLabel);
    ctx.font = `800 ${9.5 * u}px ${SANS}`;
    const widths = labels.map((l) => ctx.measureText(l).width + 12 * u);
    let chipX = x + w / 2 - (widths.reduce((a, b) => a + b, 0) + (labels.length - 1) * 5 * u) / 2;
    labels.forEach((label, i) => {
      rr(ctx, chipX, cursorY - 8 * u, widths[i], 15 * u, 7.5 * u);
      ctx.fillStyle = el.deep; ctx.fill();
      text(ctx, label, chipX + widths[i] / 2, cursorY, { font: `800 ${9.5 * u}px ${SANS}`, color: '#fff', shadow: false });
      chipX += widths[i] + 5 * u;
    });
    cursorY += 17 * u;
  }
  if (card.kind === 'spell') {
    text(ctx, 'SPELL', x + w / 2, cursorY, { font: `800 ${10 * u}px ${SANS}`, color: el.deep, shadow: false });
    cursorY += 15 * u;
  }
  ctx.font = `italic 600 ${10.5 * u}px ${SERIF}`;
  ctx.fillStyle = '#3a2c14';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  wrapText(ctx, card.text, x + w / 2, cursorY + 2 * u, aw - 12 * u, 13 * u, 3);

  // attack / health badges
  if (card.kind === 'creature') {
    const atk = opts.atk ?? card.atk;
    const hp = opts.hp ?? card.hp;
    badge(ctx, x + 13 * u, y + h - 13 * u, 14 * u, '#c9862b', String(atk));
    badge(ctx, x + w - 13 * u, y + h - 13 * u, 14 * u, opts.damaged ? '#a81f2d' : '#c22e3e', String(hp));
  }

  if (opts.dim) {
    rr(ctx, x, y, w, h, 10 * u);
    ctx.fillStyle = 'rgba(8,6,20,0.45)'; ctx.fill();
  }
  if (opts.playable) {
    rr(ctx, x - 2.5 * u, y - 2.5 * u, w + 5 * u, h + 5 * u, 12 * u);
    ctx.strokeStyle = 'rgba(140,255,170,0.85)'; ctx.lineWidth = 2.4 * u; ctx.stroke();
  }
  ctx.restore();
}

// --- heroes -----------------------------------------------------------------
function drawHeroPortrait(ctx, side, cx, cy, r, time) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  if (side === 'player') {
    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, '#7a2a10'); g.addColorStop(0.6, '#c2501e'); g.addColorStop(1, '#e88a3c');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // hooded warden silhouette
    ctx.fillStyle = '#1d1230';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.72, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.55, cy - r * 0.1, cx - r * 0.34, cy - r * 0.52);
    ctx.quadraticCurveTo(cx, cy - r * 0.92, cx + r * 0.34, cy - r * 0.52);
    ctx.quadraticCurveTo(cx + r * 0.55, cy - r * 0.1, cx + r * 0.72, cy + r);
    ctx.fill();
    // face shadow + glowing eyes
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.34, r * 0.3, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0820'; ctx.fill();
    ctx.fillStyle = '#ffb37a';
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.arc(cx + d * r * 0.13, cy - r * 0.38, r * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    // flame in hand
    const flick = Math.sin(time * 7) * r * 0.03;
    const fg = ctx.createRadialGradient(cx + r * 0.52, cy + r * 0.42, 1, cx + r * 0.52, cy + r * 0.42, r * 0.42);
    fg.addColorStop(0, '#fff6e0'); fg.addColorStop(0.4, '#ffb37a'); fg.addColorStop(1, 'rgba(255,122,60,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(cx + r * 0.52, cy + r * 0.36 + flick, r * 0.2, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    g.addColorStop(0, '#141b38'); g.addColorStop(0.6, '#2a2a5e'); g.addColorStop(1, '#4a2a7a');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // hollow king: crown + pale mask
    ctx.fillStyle = '#0d0a24';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.78, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.6, cy - r * 0.05, cx - r * 0.3, cy - r * 0.3);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.3);
    ctx.quadraticCurveTo(cx + r * 0.6, cy - r * 0.05, cx + r * 0.78, cy + r);
    ctx.fill();
    // mask
    ctx.fillStyle = '#e9e2d0';
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.3, r * 0.3, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14102c';
    for (const d of [-1, 1]) { // hollow eyes
      ctx.beginPath(); ctx.ellipse(cx + d * r * 0.13, cy - r * 0.4, r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.08, r * 0.05, r * 0.1, 0, 0, Math.PI * 2); ctx.fill(); // mouth
    ctx.fillStyle = '#7df0ff'; // cold eye glints
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.arc(cx + d * r * 0.13, cy - r * 0.42, r * 0.028, 0, Math.PI * 2); ctx.fill();
    }
    // crown
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    const cw = r * 0.42, topY = cy - r * 0.98, baseY = cy - r * 0.66;
    ctx.moveTo(cx - cw, baseY);
    ctx.lineTo(cx - cw, topY + r * 0.18); ctx.lineTo(cx - cw * 0.5, baseY - r * 0.08);
    ctx.lineTo(cx, topY); ctx.lineTo(cx + cw * 0.5, baseY - r * 0.08);
    ctx.lineTo(cx + cw, topY + r * 0.18); ctx.lineTo(cx + cw, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b98cff';
    ctx.beginPath(); ctx.arc(cx, baseY - r * 0.1, r * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // ring
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(232,196,118,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawHero(ctx, side, s, view) {
  const { x, y, r } = heroPos(side);
  const shake = view.heroShake && view.heroShake.side === side ? view.heroShake : null;
  const dx = shake ? (Math.random() - 0.5) * shake.amount : 0;
  const dy = shake ? (Math.random() - 0.5) * shake.amount : 0;
  const targetable = view.validTargets && view.validTargets.has(`hero:${side}`);
  if (targetable) {
    ctx.save();
    ctx.shadowColor = '#ff5a5a'; ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff7a6e'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  drawHeroPortrait(ctx, side, x + dx, y + dy, r, view.time);
  // name plate
  const name = side === 'ai' ? 'THE HOLLOW KING' : 'EMBER WARDEN';
  const nameY = side === 'ai' ? y + r + 22 : y - r - 22;
  text(ctx, name, x, nameY, { font: `700 15px ${SERIF}`, color: PARCHMENT });
  // life gem
  const lx = x + r * 0.78 + dx, ly = y + r * 0.78 + dy;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 21);
  ctx.quadraticCurveTo(lx + 17, ly - 8, lx + 13, ly + 7);
  ctx.quadraticCurveTo(lx + 8, ly + 19, lx, ly + 23);
  ctx.quadraticCurveTo(lx - 8, ly + 19, lx - 13, ly + 7);
  ctx.quadraticCurveTo(lx - 17, ly - 8, lx, ly - 21);
  const lg = ctx.createLinearGradient(lx, ly - 21, lx, ly + 23);
  lg.addColorStop(0, '#ff8a7a'); lg.addColorStop(0.5, '#d42a3a'); lg.addColorStop(1, '#8f1220');
  ctx.fillStyle = lg; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 21);
  ctx.quadraticCurveTo(lx + 17, ly - 8, lx + 13, ly + 7);
  ctx.quadraticCurveTo(lx + 8, ly + 19, lx, ly + 23);
  ctx.quadraticCurveTo(lx - 8, ly + 19, lx - 13, ly + 7);
  ctx.quadraticCurveTo(lx - 17, ly - 8, lx, ly - 21);
  ctx.stroke();
  text(ctx, String(Math.max(0, s.life)), lx, ly + 1, { font: `900 20px ${SANS}` });
  // energy crystals under player hero / above ai hero name
  drawEnergy(ctx, side, s, x, side === 'ai' ? y - r - 26 : y + r + 26);
}

function drawEnergy(ctx, side, s, cx, cy) {
  const max = Math.max(s.maxEnergy, 1);
  const spacing = 17;
  const startX = cx - ((max - 1) * spacing) / 2;
  for (let i = 0; i < max; i++) {
    const px = startX + i * spacing;
    const filled = i < s.energy;
    ctx.save();
    if (filled) { ctx.shadowColor = '#4aa3e8'; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(px, cy - 8); ctx.lineTo(px + 6, cy); ctx.lineTo(px, cy + 8); ctx.lineTo(px - 6, cy);
    ctx.closePath();
    ctx.fillStyle = filled ? '#5ab0f0' : 'rgba(90,110,160,0.35)';
    ctx.fill();
    ctx.strokeStyle = filled ? '#cfe9ff' : 'rgba(160,180,220,0.5)';
    ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }
  if (side === 'ai') {
    text(ctx, `${s.energy}/${s.maxEnergy}`, cx + ((max - 1) * spacing) / 2 + 14, cy, {
      font: `800 13px ${SANS}`, color: '#bfe0ff', align: 'left',
    });
  } else {
    text(ctx, `${s.energy}/${s.maxEnergy}`, cx, cy + 20, {
      font: `800 13px ${SANS}`, color: '#bfe0ff',
    });
  }
}

// --- table ------------------------------------------------------------------
export function drawTable(ctx, view) {
  const { state } = view;
  ctx.save();
  if (view.shake) ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  drawBackground(ctx, view.time);

  // top-left round/score plate
  text(ctx, `ROUND ${view.round}`, 26, 34, { font: `700 17px ${SERIF}`, color: GOLD, align: 'left' });
  text(ctx, `Wins ${view.wins} · Turn ${Math.max(1, state.turn)}`, 26, 58, { font: `600 13.5px ${SANS}`, color: '#cfc4ee', align: 'left' });

  // AI hand (card backs)
  state.ai.hand.forEach((_, i) => {
    const slot = aiHandSlot(i, state.ai.hand.length);
    ctx.save();
    ctx.translate(slot.cx, slot.cy); ctx.rotate(slot.rot);
    drawCardBack(ctx, -slot.w / 2, -slot.h / 2, slot.w, slot.h);
    ctx.restore();
  });
  if (state.ai.hand.length) {
    text(ctx, `${state.ai.hand.length} cards`, W / 2, 108, { font: `600 12.5px ${SANS}`, color: '#a99ad6' });
  }

  // decks + discard counts
  for (const side of ['ai', 'player']) {
    const d = DECK_POS[side];
    if (state[side].deck.length) drawCardBack(ctx, d.x, d.y, d.w, d.h);
    else {
      rr(ctx, d.x, d.y, d.w, d.h, 7);
      ctx.strokeStyle = 'rgba(232,196,118,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    text(ctx, `Deck ${state[side].deck.length}`, d.x + d.w / 2, d.y + d.h + 16, { font: `700 13px ${SANS}`, color: '#cfc4ee' });
    text(ctx, `Discard ${state[side].discard}`, d.x + d.w / 2, d.y + d.h + 34, { font: `600 12px ${SANS}`, color: '#8d7fc0' });
  }

  drawHero(ctx, 'ai', state.ai, view);
  drawHero(ctx, 'player', state.player, view);

  // board slot guides
  for (const side of ['ai', 'player']) {
    const count = state[side].board.length;
    for (let i = 0; i < Math.max(count, 1); i++) {
      const slot = boardSlot(side, i, Math.max(count, 1));
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 10);
      ctx.strokeStyle = 'rgba(232,196,118,0.14)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }

  // board creatures
  for (const side of ['ai', 'player']) {
    const board = state[side].board;
    board.forEach((creature, i) => {
      const slot = boardSlot(side, i, board.length);
      const anim = view.anim.get(creature.uid) || {};
      const card = CARD_BY_ID[creature.cardId];
      const ready = side === 'player' && state.active === 'player' && creature.canAttack && !state.winner;
      const targetable = view.validTargets && view.validTargets.has(`creature:${creature.uid}`);
      ctx.save();
      ctx.translate(slot.cx + (anim.dx || 0), slot.cy + (anim.dy || 0));
      if (anim.scale) ctx.scale(anim.scale, anim.scale);
      if (ready && view.selectedAttacker !== creature.uid) {
        ctx.shadowColor = '#8cffaa'; ctx.shadowBlur = 16;
      }
      if (targetable) { ctx.shadowColor = '#ff5a5a'; ctx.shadowBlur = 22; }
      drawCard(ctx, card, -slot.w / 2, -slot.h / 2, slot.w, slot.h, {
        hp: creature.hp, atk: creature.atk,
        damaged: creature.hp < creature.maxHp,
        dim: side === 'player' && state.active === 'player' && !creature.canAttack,
        selected: view.selectedAttacker === creature.uid,
        alpha: anim.alpha,
      });
      ctx.restore();
      if (targetable) {
        rr(ctx, slot.x - 3, slot.y - 3, slot.w + 6, slot.h + 6, 12);
        ctx.strokeStyle = '#ff7a6e'; ctx.lineWidth = 3; ctx.stroke();
      }
      if (creature.keywords.includes('guard')) {
        // shield pip
        const sx = slot.cx, sy = slot.y - 2;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy - 11); ctx.lineTo(sx + 9, sy - 7); ctx.lineTo(sx + 9, sy + 3);
        ctx.quadraticCurveTo(sx + 9, sy + 10, sx, sy + 14);
        ctx.quadraticCurveTo(sx - 9, sy + 10, sx - 9, sy + 3);
        ctx.lineTo(sx - 9, sy - 7);
        ctx.closePath();
        ctx.fillStyle = '#8d9db8'; ctx.fill();
        ctx.strokeStyle = '#eaf0ff'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
      }
    });
  }

  // player hand
  const hand = state.player.hand;
  hand.forEach((cardId, i) => {
    const slot = handSlot(i, hand.length);
    const card = CARD_BY_ID[cardId];
    const hovered = view.hoverHand === i;
    const selected = view.selectedHand === i;
    const lift = selected ? 46 : hovered ? 30 : 0;
    const playable = state.active === 'player' && !state.winner && card.cost <= state.player.energy &&
      (card.kind !== 'creature' || state.player.board.length < 5);
    ctx.save();
    ctx.translate(slot.cx, slot.cy - lift);
    ctx.rotate(hovered || selected ? 0 : slot.rot);
    const scale = hovered || selected ? 1.14 : 1;
    ctx.scale(scale, scale);
    drawCard(ctx, card, -slot.w / 2, -slot.h / 2, slot.w, slot.h, {
      playable: playable && !hovered && !selected,
      selected,
      dim: state.active === 'player' && !playable,
      glow: hovered || selected,
    });
    ctx.restore();
    // number key hint above the card
    text(ctx, String(i + 1), slot.cx, slot.cy - slot.h / 2 - 13 - lift, {
      font: `700 12px ${SANS}`, color: 'rgba(207,196,238,0.75)',
    });
  });

  // End Turn button
  const myTurn = state.active === 'player' && !state.winner;
  ctx.save();
  if (myTurn) { ctx.shadowColor = 'rgba(232,196,118,0.7)'; ctx.shadowBlur = 16; }
  rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 14);
  const bg = ctx.createLinearGradient(END_TURN.x, END_TURN.y, END_TURN.x, END_TURN.y + END_TURN.h);
  if (myTurn) { bg.addColorStop(0, '#a86f1e'); bg.addColorStop(0.5, '#d99a35'); bg.addColorStop(1, '#a86f1e'); }
  else { bg.addColorStop(0, '#3a3460'); bg.addColorStop(1, '#2a2450'); }
  ctx.fillStyle = bg; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = myTurn ? '#ffe9a8' : 'rgba(160,150,200,0.5)'; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, myTurn ? 'END TURN' : 'ENEMY TURN', END_TURN.x + END_TURN.w / 2, END_TURN.y + END_TURN.h / 2 + 1, {
    font: `800 19px ${SERIF}`, color: myTurn ? '#fff6e0' : '#9a8fc4',
  });
  ctx.restore();
  if (myTurn) {
    text(ctx, 'press E', END_TURN.x + END_TURN.w / 2, END_TURN.y + END_TURN.h + 16, {
      font: `600 12px ${SANS}`, color: 'rgba(207,196,238,0.7)',
    });
  }

  // hover preview (big card, left)
  if (view.preview) {
    const card = CARD_BY_ID[view.preview];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30;
    drawCard(ctx, card, 24, H / 2 - PREVIEW_CARD.h / 2, PREVIEW_CARD.w, PREVIEW_CARD.h, { glow: true });
    ctx.restore();
  }

  // AI reveal: card the AI just played, shown centre-top
  if (view.aiReveal) {
    const card = CARD_BY_ID[view.aiReveal];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 34;
    drawCard(ctx, card, W / 2 - 86, 128, 172, 240, { glow: true });
    ctx.restore();
    text(ctx, 'The Hollow King plays', W / 2, 112, { font: `700 16px ${SERIF}`, color: '#e0ccff' });
  }

  // particles + floaters
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floaters) {
    const a = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y - f.t * 46, { font: `900 ${f.size || 30}px ${SANS}`, color: f.color });
  }
  ctx.globalAlpha = 1;

  // turn banner
  if (view.banner && view.banner.t < 1.4) {
    const t = view.banner.t;
    const alpha = t < 0.18 ? t / 0.18 : t > 1.05 ? Math.max(0, (1.4 - t) / 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 520, bh = 74;
    rr(ctx, W / 2 - bw / 2, H / 2 - bh / 2, bw, bh, 16);
    ctx.fillStyle = 'rgba(16,12,38,0.88)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, view.banner.text, W / 2, H / 2 + 2, { font: `700 36px ${SERIF}`, color: PARCHMENT });
    ctx.restore();
  }

  // hint / message line (clear band between player board and hand)
  if (view.message) {
    text(ctx, view.message, W / 2, 602, { font: `600 15.5px ${SANS}`, color: '#e6dcff' });
  }
  ctx.restore();
}

// --- title & end screens ----------------------------------------------------
const SAMPLE_CARDS = ['phoenix', 'kraken', 'elder-treant', 'thunder-roc'];

export function drawTitle(ctx, view) {
  drawBackground(ctx, view.time);
  // fanned sample cards behind the title
  SAMPLE_CARDS.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const cx = W / 2 + (i - 1.5) * 196;
    ctx.save();
    ctx.translate(cx, 330 + Math.abs(i - 1.5) * 22);
    ctx.rotate((i - 1.5) * 0.1);
    drawCard(ctx, card, -84, -118, 168, 236, { glow: true });
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(10,8,26,0.45)';
  ctx.fillRect(0, 0, W, 196);
  text(ctx, 'AETHERCLASH', W / 2, 78, { font: `900 76px ${SERIF}`, color: GOLD });
  text(ctx, 'E L E M E N T A L   C A R D   D U E L S', W / 2, 132, { font: `700 21px ${SERIF}`, color: '#e6dcff' });
  text(ctx, 'Outplay the Hollow King. Five elements, one crown.', W / 2, 166, { font: `italic 600 17px ${SERIF}`, color: '#b8a8e0' });

  // how-to panel
  const px = W / 2 - 430, py = 508, pw = 860, ph = 196;
  rr(ctx, px, py, pw, ph, 16);
  ctx.fillStyle = 'rgba(16,12,38,0.9)'; ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,118,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  const lines = [
    ['HOW TO PLAY', 'Spend energy to play creatures and spells. Attack with ready creatures —'],
    ['', 'click a creature, then its target. Reduce the Hollow King to 0 life.'],
    ['RUSH', 'attacks the turn it is played.   GUARD must be attacked first.'],
    ['INSIGHT', 'draws a card when played.   MEND restores your hero\'s life.'],
    ['KEYS', '1–9 select a card · Enter play/confirm · E end turn · R restart'],
  ];
  lines.forEach(([label, body], i) => {
    const ly = py + 34 + i * 33;
    if (label) text(ctx, label, px + 128, ly, { font: `800 15px ${SANS}`, color: GOLD, align: 'right' });
    text(ctx, body, px + 146, ly, { font: `600 16.5px ${SANS}`, color: '#efe8ff', align: 'left' });
  });

  // start button
  const bx = W / 2 - 150, by = 728, bw = 300, bh = 58;
  ctx.save();
  ctx.shadowColor = 'rgba(232,196,118,0.65)'; ctx.shadowBlur = 20;
  rr(ctx, bx, by, bw, bh, 15);
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#a86f1e'); bg.addColorStop(0.5, '#d99a35'); bg.addColorStop(1, '#a86f1e');
  ctx.fillStyle = bg; ctx.fill();
  ctx.restore();
  rr(ctx, bx, by, bw, bh, 15);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, 'BEGIN THE DUEL', W / 2, by + bh / 2 + 1, { font: `800 23px ${SERIF}`, color: '#fff6e0' });
  return { x: bx, y: by, w: bw, h: bh };
}

export function drawEnd(ctx, view, won) {
  drawTable(ctx, { ...view, banner: null, message: null, preview: null, aiReveal: null });
  ctx.fillStyle = won ? 'rgba(24,18,4,0.55)' : 'rgba(8,4,20,0.68)';
  ctx.fillRect(0, 0, W, H);
  // readable panel behind the result text
  rr(ctx, W / 2 - 380, won ? 330 : 248, 760, won ? 168 : 176, 18);
  ctx.fillStyle = 'rgba(14,10,34,0.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,118,0.45)'; ctx.lineWidth = 1.8; ctx.stroke();
  const cx = W / 2;
  if (won) {
    // trophy
    ctx.save();
    ctx.shadowColor = 'rgba(232,196,118,0.8)'; ctx.shadowBlur = 34;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx - 52, 168); ctx.lineTo(cx + 52, 168);
    ctx.quadraticCurveTo(cx + 48, 248, cx + 14, 262);
    ctx.lineTo(cx + 14, 288); ctx.lineTo(cx + 34, 288); ctx.lineTo(cx + 34, 306);
    ctx.lineTo(cx - 34, 306); ctx.lineTo(cx - 34, 288); ctx.lineTo(cx - 14, 288);
    ctx.lineTo(cx - 14, 262);
    ctx.quadraticCurveTo(cx - 48, 248, cx - 52, 168);
    ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 11; ctx.lineCap = 'round';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + d * 50, 186);
      ctx.quadraticCurveTo(cx + d * 92, 196, cx + d * 62, 238);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#8f5f14';
    ctx.beginPath(); // star on cup
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 11 : 26;
      const px = cx + Math.cos(a) * r, py = 212 + Math.sin(a) * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    text(ctx, 'VICTORY!', cx, 372, { font: `900 72px ${SERIF}`, color: GOLD });
    text(ctx, `The Hollow King falls. Round ${view.round} is yours — wins: ${view.wins}.`, cx, 428, {
      font: `italic 600 20px ${SERIF}`, color: '#efe8ff',
    });
    text(ctx, `Your life: ${Math.max(0, view.state.player.life)} · Turns taken: ${view.state.turn}`, cx, 462, {
      font: `600 16px ${SANS}`, color: '#cfc4ee',
    });
  } else {
    text(ctx, 'DEFEAT', cx, 300, { font: `900 72px ${SERIF}`, color: '#b98cff' });
    text(ctx, 'The Hollow King keeps his crown… this time.', cx, 356, {
      font: `italic 600 20px ${SERIF}`, color: '#efe8ff',
    });
    text(ctx, `Enemy life remaining: ${Math.max(0, view.state.ai.life)} · Round reached: ${view.round} · Wins: ${view.wins}`, cx, 392, {
      font: `600 16px ${SANS}`, color: '#cfc4ee',
    });
  }
  const bx = cx - 170, by = won ? 512 : 452, bw = 340, bh = 58;
  ctx.save();
  ctx.shadowColor = 'rgba(232,196,118,0.6)'; ctx.shadowBlur = 18;
  rr(ctx, bx, by, bw, bh, 15);
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#a86f1e'); bg.addColorStop(0.5, '#d99a35'); bg.addColorStop(1, '#a86f1e');
  ctx.fillStyle = bg; ctx.fill();
  ctx.restore();
  rr(ctx, bx, by, bw, bh, 15);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, won ? `FACE ROUND ${view.round + 1}` : 'DUEL AGAIN', cx, by + bh / 2 + 1, {
    font: `800 22px ${SERIF}`, color: '#fff6e0',
  });
  text(ctx, 'press R', cx, by + bh + 22, { font: `600 13px ${SANS}`, color: 'rgba(207,196,238,0.8)' });
  return { x: bx, y: by, w: bw, h: bh };
}
