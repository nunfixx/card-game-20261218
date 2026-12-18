// Procedural card illustrations. Every creature is a flat silhouette in
// its element's deep tone against a glowing gradient sky, with bright
// eyes and accent details — drawn fresh each frame, no image assets.

import { ELEMENTS } from './cards.js';

function sky(ctx, x, y, w, h, el) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, el.deep);
  g.addColorStop(0.62, el.color);
  g.addColorStop(1, el.glow);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // sun / moon disc
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.3, w * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.3, w * 0.26, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // drifting motes (deterministic pseudo-random from position)
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 14; i++) {
    const px = x + ((i * 37.7) % 1) * w + ((i * 13) % 7);
    const py = y + ((i * 53.3) % 1) * h * 0.8;
    ctx.beginPath(); ctx.arc(px % (x + w), py, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // ground silhouette
  ctx.fillStyle = 'rgba(10,8,24,0.55)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 1.08, w * 0.72, h * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

function eyes(ctx, cx, cy, gap, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx - gap, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + gap, cy, r, 0, Math.PI * 2); ctx.fill();
}

// Each painter receives (ctx, cx, baseY, s, el) — centre x, ground y, scale
// (roughly the creature's height), element palette. Silhouette colour:
const INK = '#17122b';

const PAINTERS = {
  imp(ctx, cx, by, s, el) {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.34, s * 0.3, s * 0.36, 0, 0, Math.PI * 2); ctx.fill(); // body
    ctx.beginPath(); ctx.arc(cx, by - s * 0.78, s * 0.24, 0, Math.PI * 2); ctx.fill(); // head
    for (const d of [-1, 1]) { // horns
      ctx.beginPath();
      ctx.moveTo(cx + d * s * 0.16, by - s * 0.95);
      ctx.quadraticCurveTo(cx + d * s * 0.42, by - s * 1.05, cx + d * s * 0.4, by - s * 0.78);
      ctx.quadraticCurveTo(cx + d * s * 0.26, by - s * 0.86, cx + d * s * 0.2, by - s * 0.8);
      ctx.fill();
      // arm
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.38, by - s * 0.42, s * 0.09, s * 0.24, d * 0.5, 0, Math.PI * 2); ctx.fill();
      // foot
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.18, by - s * 0.03, s * 0.14, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    }
    // tail with flame tip
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + s * 0.26, by - s * 0.2);
    ctx.quadraticCurveTo(cx + s * 0.62, by - s * 0.3, cx + s * 0.58, by - s * 0.62); ctx.stroke();
    ctx.fillStyle = el.glow;
    ctx.beginPath(); ctx.ellipse(cx + s * 0.58, by - s * 0.72, s * 0.09, s * 0.16, 0.3, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, cx, by - s * 0.8, s * 0.09, s * 0.035, el.glow);
  },

  quadruped(ctx, cx, by, s, el, variant) {
    ctx.fillStyle = INK;
    const bodyY = by - s * 0.52;
    ctx.beginPath(); ctx.ellipse(cx, bodyY, s * 0.52, s * 0.3, 0, 0, Math.PI * 2); ctx.fill(); // body
    for (const d of [-0.36, -0.2, 0.24, 0.4]) { // legs
      ctx.fillRect(cx + d * s - s * 0.05, bodyY + s * 0.12, s * 0.1, s * 0.42);
    }
    // tail
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * 0.5, bodyY - s * 0.1);
    ctx.quadraticCurveTo(cx - s * 0.78, bodyY - s * 0.34, cx - s * 0.72, bodyY + s * 0.16); ctx.stroke();
    // head
    const hx = cx + s * 0.58, hy = bodyY - s * 0.34;
    ctx.beginPath(); ctx.ellipse(hx, hy, s * 0.26, s * 0.22, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + s * 0.22, hy + s * 0.1, s * 0.16, s * 0.11, 0.2, 0, Math.PI * 2); ctx.fill(); // snout
    if (variant === 'wolf') {
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(hx + d * s * 0.12 - s * 0.05, hy - s * 0.16);
        ctx.lineTo(hx + d * s * 0.16, hy - s * 0.42);
        ctx.lineTo(hx + d * s * 0.12 + s * 0.09, hy - s * 0.14);
        ctx.fill();
      }
      // flame mane
      ctx.fillStyle = el.glow;
      for (let i = 0; i < 5; i++) {
        const fx = cx + s * (0.42 - i * 0.16), fy = bodyY - s * 0.3;
        ctx.beginPath();
        ctx.moveTo(fx - s * 0.07, fy);
        ctx.quadraticCurveTo(fx, fy - s * (0.3 - i * 0.03), fx + s * 0.09, fy);
        ctx.fill();
      }
    } else if (variant === 'boar') {
      // thorn ridge
      ctx.fillStyle = el.deep;
      for (let i = 0; i < 6; i++) {
        const fx = cx + s * (0.34 - i * 0.15), fy = bodyY - s * 0.28;
        ctx.beginPath();
        ctx.moveTo(fx - s * 0.06, fy + s * 0.06);
        ctx.lineTo(fx + s * 0.02, fy - s * 0.3);
        ctx.lineTo(fx + s * 0.1, fy + s * 0.06);
        ctx.fill();
      }
      ctx.fillStyle = '#fff6e0'; // tusk
      ctx.beginPath();
      ctx.moveTo(hx + s * 0.3, hy + s * 0.16);
      ctx.quadraticCurveTo(hx + s * 0.44, hy + s * 0.02, hx + s * 0.38, hy - s * 0.12);
      ctx.quadraticCurveTo(hx + s * 0.32, hy + s * 0.02, hx + s * 0.24, hy + s * 0.1);
      ctx.fill();
    } else if (variant === 'stag') {
      ctx.strokeStyle = INK; ctx.lineWidth = s * 0.055;
      for (const d of [-1, 1]) { // antlers
        ctx.beginPath();
        ctx.moveTo(hx + d * s * 0.08, hy - s * 0.18);
        ctx.quadraticCurveTo(hx + d * s * 0.2, hy - s * 0.55, hx + d * s * 0.34, hy - s * 0.72);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(hx + d * s * 0.16, hy - s * 0.44);
        ctx.lineTo(hx + d * s * 0.36, hy - s * 0.52);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(hx + d * s * 0.24, hy - s * 0.6);
        ctx.lineTo(hx + d * s * 0.44, hy - s * 0.64);
        ctx.stroke();
      }
      ctx.fillStyle = el.glow; // glowing chest rune
      ctx.beginPath(); ctx.arc(cx + s * 0.3, bodyY, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
    eyes(ctx, hx + s * 0.06, hy - s * 0.04, s * 0.001, s * 0.035, el.glow);
  },

  humanoid(ctx, cx, by, s, el, variant) {
    ctx.fillStyle = INK;
    // flowing robe
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.34, by);
    ctx.quadraticCurveTo(cx - s * 0.2, by - s * 0.62, cx - s * 0.13, by - s * 0.78);
    ctx.lineTo(cx + s * 0.13, by - s * 0.78);
    ctx.quadraticCurveTo(cx + s * 0.2, by - s * 0.62, cx + s * 0.34, by);
    ctx.quadraticCurveTo(cx, by - s * 0.1, cx - s * 0.34, by);
    ctx.fill();
    ctx.beginPath(); ctx.arc(cx, by - s * 0.92, s * 0.15, 0, Math.PI * 2); ctx.fill(); // head
    // hair / hood sweep
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.15, by - s * 0.98);
    ctx.quadraticCurveTo(cx - s * 0.34, by - s * 0.7, cx - s * 0.26, by - s * 0.44);
    ctx.quadraticCurveTo(cx - s * 0.12, by - s * 0.72, cx - s * 0.08, by - s * 0.9);
    ctx.fill();
    // raised arms
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + d * s * 0.12, by - s * 0.72);
      ctx.quadraticCurveTo(cx + d * s * 0.44, by - s * 0.86, cx + d * s * 0.5, by - s * 1.08);
      ctx.stroke();
    }
    // orb of power between hands
    const og = ctx.createRadialGradient(cx, by - s * 1.16, 1, cx, by - s * 1.16, s * 0.22);
    og.addColorStop(0, '#ffffff'); og.addColorStop(0.4, el.glow); og.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(cx, by - s * 1.16, s * 0.22, 0, Math.PI * 2); ctx.fill();
    if (variant === 'herald') { // storm wings of light
      ctx.fillStyle = el.color; ctx.globalAlpha = 0.8;
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + d * s * 0.1, by - s * 0.74);
        ctx.quadraticCurveTo(cx + d * s * 0.72, by - s * 1.0, cx + d * s * 0.8, by - s * 0.52);
        ctx.quadraticCurveTo(cx + d * s * 0.44, by - s * 0.62, cx + d * s * 0.12, by - s * 0.5);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    eyes(ctx, cx, by - s * 0.93, s * 0.055, s * 0.028, el.glow);
  },

  golem(ctx, cx, by, s, el, variant) {
    ctx.fillStyle = INK;
    const big = variant === 'colossus' ? 1.12 : 1;
    // massive torso
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.42 * big, by);
    ctx.lineTo(cx - s * 0.46 * big, by - s * 0.62);
    ctx.quadraticCurveTo(cx, by - s * 0.86, cx + s * 0.46 * big, by - s * 0.62);
    ctx.lineTo(cx + s * 0.42 * big, by);
    ctx.fill();
    // boulder arms
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.56 * big, by - s * 0.44, s * 0.17, s * 0.34, d * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + d * s * 0.6 * big, by - s * 0.1, s * 0.17, 0, Math.PI * 2); ctx.fill();
    }
    // small head sunk between shoulders
    ctx.beginPath(); ctx.arc(cx, by - s * 0.8, s * 0.15, 0, Math.PI * 2); ctx.fill();
    // glowing cracks
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.035; ctx.lineCap = 'round';
    const cracks = [[-0.2, 0.6, -0.05, 0.42], [0.16, 0.66, 0.05, 0.48], [0.02, 0.4, -0.12, 0.22], [0.24, 0.34, 0.12, 0.18]];
    for (const [x1, y1, x2, y2] of cracks) {
      ctx.beginPath();
      ctx.moveTo(cx + x1 * s, by - y1 * s);
      ctx.lineTo(cx + (x1 + x2) / 2 * s + s * 0.04, by - (y1 + y2) / 2 * s);
      ctx.lineTo(cx + x2 * s, by - y2 * s);
      ctx.stroke();
    }
    // core
    const cg = ctx.createRadialGradient(cx, by - s * 0.52, 1, cx, by - s * 0.52, s * 0.16);
    cg.addColorStop(0, '#fff'); cg.addColorStop(0.5, el.glow); cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(cx, by - s * 0.52, s * 0.16, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, cx, by - s * 0.81, s * 0.06, s * 0.03, el.glow);
  },

  bird(ctx, cx, by, s, el, variant) {
    const cy = by - s * 0.62;
    // great wings
    for (const d of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + d * s * 0.62, cy - s * 0.72, cx + d * s * 0.98, cy - s * 0.6);
      ctx.quadraticCurveTo(cx + d * s * 0.7, cy - s * 0.34, cx + d * s * 0.86, cy - s * 0.14);
      ctx.quadraticCurveTo(cx + d * s * 0.5, cy - s * 0.18, cx + d * s * 0.58, cy + s * 0.08);
      ctx.quadraticCurveTo(cx + d * s * 0.28, cy + s * 0.02, cx, cy + s * 0.16);
      ctx.fill();
      // feather glow tips
      ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.9, cy - s * 0.52, s * 0.14, s * 0.06, d * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // body + tail streamers
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.08, s * 0.2, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = el.color; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round';
    for (const d of [-0.14, 0, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(cx + d * s, cy + s * 0.36);
      ctx.quadraticCurveTo(cx + d * s * 2.2, cy + s * 0.62, cx + d * s * 1.4, cy + s * 0.88);
      ctx.stroke();
    }
    // head + crest + beak
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.34, s * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = el.glow;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.04, cy - s * 0.46);
    ctx.quadraticCurveTo(cx + s * 0.02, cy - s * 0.72, cx + s * 0.16, cy - s * 0.74);
    ctx.quadraticCurveTo(cx + s * 0.08, cy - s * 0.56, cx + s * 0.1, cy - s * 0.44);
    ctx.fill();
    ctx.beginPath(); // beak
    ctx.moveTo(cx + s * 0.1, cy - s * 0.38);
    ctx.lineTo(cx + s * 0.3, cy - s * 0.3);
    ctx.lineTo(cx + s * 0.1, cy - s * 0.24);
    ctx.fill();
    eyes(ctx, cx + s * 0.04, cy - s * 0.36, s * 0.001, s * 0.032, el.glow);
    if (variant === 'roc') { // lightning arcs
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = s * 0.03;
      for (const d of [-1, 1]) {
        ctx.beginPath();
        let px = cx + d * s * 0.7, py = cy + s * 0.1;
        ctx.moveTo(px, py);
        for (let i = 0; i < 3; i++) { px += d * s * 0.06; py += s * 0.14; ctx.lineTo(px + (i % 2 ? -1 : 1) * s * 0.05, py); }
        ctx.stroke();
      }
    }
  },

  orb(ctx, cx, by, s, el, variant) {
    const cy = by - s * 0.66;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.52);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, el.glow); g.addColorStop(0.75, el.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.52, 0, Math.PI * 2); ctx.fill();
    if (variant === 'sprite') { // gossamer wings
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(cx + d * s * 0.42, cy - s * 0.18, s * 0.34, s * 0.13, d * -0.55, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + d * s * 0.36, cy + s * 0.12, s * 0.26, s * 0.1, d * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // little body inside the glow
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.06, s * 0.17, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.2, s * 0.13, 0, Math.PI * 2); ctx.fill();
    // trailing sparkles
    ctx.fillStyle = el.glow;
    for (let i = 0; i < 6; i++) {
      const tx = cx + Math.sin(i * 2.4) * s * 0.3;
      const ty = cy + s * (0.34 + i * 0.11);
      ctx.beginPath(); ctx.arc(tx, ty, s * (0.045 - i * 0.005), 0, Math.PI * 2); ctx.fill();
    }
    eyes(ctx, cx, cy - s * 0.21, s * 0.05, s * 0.028, '#ffffff');
  },

  turtle(ctx, cx, by, s, el) {
    ctx.fillStyle = INK;
    // shell dome
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.3, s * 0.58, s * 0.42, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - s * 0.58, by - s * 0.32, s * 1.16, s * 0.1);
    // shell plates
    ctx.strokeStyle = el.color; ctx.lineWidth = s * 0.035;
    for (const [ox, oy, r] of [[-0.28, 0.42, 0.17], [0.08, 0.52, 0.2], [0.38, 0.38, 0.13]]) {
      ctx.beginPath(); ctx.arc(cx + ox * s, by - oy * s, r * s, 0, Math.PI * 2); ctx.stroke();
    }
    // coral growing on top
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
    for (const d of [-0.24, 0, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(cx + d * s, by - s * 0.68);
      ctx.quadraticCurveTo(cx + d * s * 1.4, by - s * 0.88, cx + d * s * 1.1, by - s * 1.0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + d * s * 1.25, by - s * 0.86);
      ctx.lineTo(cx + d * s * 1.25 + s * 0.12, by - s * 0.96);
      ctx.stroke();
    }
    // head + flippers
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx + s * 0.66, by - s * 0.34, s * 0.17, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    for (const d of [-0.42, 0.4]) {
      ctx.beginPath(); ctx.ellipse(cx + d * s, by - s * 0.08, s * 0.18, s * 0.08, d, 0, Math.PI * 2); ctx.fill();
    }
    eyes(ctx, cx + s * 0.7, by - s * 0.38, s * 0.001, s * 0.03, el.glow);
  },

  kraken(ctx, cx, by, s, el) {
    // tentacles rising from the deep
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    const tent = [[-0.62, 0.72, -0.5], [-0.34, 0.95, -0.16], [0.36, 0.9, 0.2], [0.64, 0.66, 0.52]];
    for (const [ox, hgt, lean] of tent) {
      ctx.lineWidth = s * 0.15;
      ctx.beginPath();
      ctx.moveTo(cx + ox * s, by);
      ctx.quadraticCurveTo(cx + ox * s, by - hgt * s * 0.6, cx + (ox + lean * 0.4) * s, by - hgt * s);
      ctx.stroke();
      ctx.fillStyle = el.glow; // sucker tip
      ctx.beginPath(); ctx.arc(cx + (ox + lean * 0.4) * s, by - hgt * s, s * 0.05, 0, Math.PI * 2); ctx.fill();
    }
    // great head dome
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.52, s * 0.4, s * 0.52, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - s * 0.4, by - s * 0.54, s * 0.8, s * 0.2);
    // one vast eye
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.62, s * 0.16, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.62, s * 0.05, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = el.glow;
    ctx.beginPath(); ctx.arc(cx + s * 0.05, by - s * 0.7, s * 0.035, 0, Math.PI * 2); ctx.fill();
    // beak hint
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.12, by - s * 0.34); ctx.lineTo(cx, by - s * 0.18); ctx.lineTo(cx + s * 0.12, by - s * 0.34);
    ctx.fill();
  },

  sprout(ctx, cx, by, s, el) {
    ctx.strokeStyle = INK; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, by); ctx.quadraticCurveTo(cx - s * 0.06, by - s * 0.4, cx, by - s * 0.66); ctx.stroke();
    // leaves
    ctx.fillStyle = INK;
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, by - s * 0.62);
      ctx.quadraticCurveTo(cx + d * s * 0.52, by - s * 0.98, cx + d * s * 0.66, by - s * 0.62);
      ctx.quadraticCurveTo(cx + d * s * 0.34, by - s * 0.52, cx, by - s * 0.62);
      ctx.fill();
      // arm leaves
      ctx.beginPath();
      ctx.moveTo(cx, by - s * 0.36);
      ctx.quadraticCurveTo(cx + d * s * 0.44, by - s * 0.44, cx + d * s * 0.5, by - s * 0.2);
      ctx.quadraticCurveTo(cx + d * s * 0.24, by - s * 0.18, cx, by - s * 0.36);
      ctx.fill();
    }
    // bulb body with face
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.24, s * 0.24, s * 0.27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = el.glow;
    ctx.beginPath(); ctx.arc(cx, by - s * 0.78, s * 0.07, 0, Math.PI * 2); ctx.fill(); // bud glow
    eyes(ctx, cx, by - s * 0.28, s * 0.08, s * 0.032, el.glow);
  },

  treant(ctx, cx, by, s, el) {
    ctx.fillStyle = INK;
    // trunk
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.3, by);
    ctx.quadraticCurveTo(cx - s * 0.18, by - s * 0.5, cx - s * 0.13, by - s * 0.72);
    ctx.lineTo(cx + s * 0.13, by - s * 0.72);
    ctx.quadraticCurveTo(cx + s * 0.18, by - s * 0.5, cx + s * 0.3, by);
    ctx.quadraticCurveTo(cx + s * 0.12, by - s * 0.08, cx + s * 0.06, by);
    ctx.lineTo(cx - s * 0.06, by);
    ctx.quadraticCurveTo(cx - s * 0.12, by - s * 0.08, cx - s * 0.3, by);
    ctx.fill();
    // branch arms with twig fingers
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (const d of [-1, 1]) {
      ctx.lineWidth = s * 0.11;
      ctx.beginPath();
      ctx.moveTo(cx + d * s * 0.14, by - s * 0.62);
      ctx.quadraticCurveTo(cx + d * s * 0.52, by - s * 0.72, cx + d * s * 0.66, by - s * 0.98);
      ctx.stroke();
      ctx.lineWidth = s * 0.045;
      for (const f of [-0.14, 0.02, 0.16]) {
        ctx.beginPath();
        ctx.moveTo(cx + d * s * 0.66, by - s * 0.98);
        ctx.lineTo(cx + d * s * (0.66 + f) + d * s * 0.1, by - s * 1.16);
        ctx.stroke();
      }
    }
    // canopy blobs
    for (const [ox, oy, r] of [[-0.34, 0.92, 0.3], [0, 1.06, 0.38], [0.36, 0.9, 0.3], [-0.14, 0.78, 0.26], [0.18, 0.76, 0.24]]) {
      ctx.beginPath(); ctx.arc(cx + ox * s, by - oy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    // fireflies in canopy
    ctx.fillStyle = el.glow;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.7) * s * 0.42, by - s * (0.82 + (i % 3) * 0.14), s * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    // face in the trunk: eyes + knot mouth
    eyes(ctx, cx, by - s * 0.56, s * 0.08, s * 0.034, el.glow);
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.arc(cx, by - s * 0.42, s * 0.06, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  },

  pebble(ctx, cx, by, s, el) {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.34, s * 0.42, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    // stubby arms + feet
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.46, by - s * 0.3, s * 0.1, s * 0.2, d * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + d * s * 0.2, by - s * 0.03, s * 0.15, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    }
    // crystal sprout on head
    ctx.fillStyle = el.glow;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.09, by - s * 0.68);
    ctx.lineTo(cx, by - s * 0.98);
    ctx.lineTo(cx + s * 0.1, by - s * 0.66);
    ctx.quadraticCurveTo(cx, by - s * 0.6, cx - s * 0.09, by - s * 0.68);
    ctx.fill();
    // moss patch
    ctx.fillStyle = '#7ec850';
    ctx.beginPath(); ctx.ellipse(cx - s * 0.24, by - s * 0.56, s * 0.16, s * 0.08, -0.4, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, cx, by - s * 0.42, s * 0.13, s * 0.045, '#ffffff');
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, by - s * 0.3, s * 0.09, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  },

  // --- spells ---------------------------------------------------------------
  bolt(ctx, cx, by, s, el) {
    ctx.fillStyle = '#fff3b0';
    ctx.strokeStyle = el.color; ctx.lineWidth = s * 0.03; ctx.lineJoin = 'round';
    const pts = [[0.16, 1.24], [-0.3, 0.58], [-0.02, 0.58], [-0.2, 0.02], [0.42, 0.72], [0.12, 0.72]];
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(cx + px * s, by - py * s) : ctx.moveTo(cx + px * s, by - py * s)));
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // impact burst
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.2 + Math.cos(a) * s * 0.16, by - s * 0.06 + Math.sin(a) * s * 0.1);
      ctx.lineTo(cx - s * 0.2 + Math.cos(a) * s * 0.34, by - s * 0.06 + Math.sin(a) * s * 0.22);
      ctx.stroke();
    }
  },

  rain(ctx, cx, by, s, el) {
    ctx.fillStyle = INK;
    for (const [ox, oy, r] of [[-0.3, 0.98, 0.28], [0.02, 1.1, 0.36], [0.34, 0.96, 0.27]]) {
      ctx.beginPath(); ctx.arc(cx + ox * s, by - oy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(cx - s * 0.56, by - s * 1.0, s * 1.12, s * 0.16);
    // rain streaks + healing sparkles
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.04; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const rx = cx + (i - 4) * s * 0.14;
      const ry = by - s * (0.62 - (i % 3) * 0.16);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - s * 0.06, ry + s * 0.2); ctx.stroke();
    }
    ctx.fillStyle = '#b8ffd0';
    for (const [ox, oy] of [[-0.3, 0.3], [0.12, 0.18], [0.4, 0.38]]) {
      const px = cx + ox * s, py = by - oy * s, r = s * 0.07;
      ctx.beginPath();
      ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.3, py - r * 0.3); ctx.lineTo(px + r, py);
      ctx.lineTo(px + r * 0.3, py + r * 0.3); ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.3, py + r * 0.3);
      ctx.lineTo(px - r, py); ctx.lineTo(px - r * 0.3, py - r * 0.3);
      ctx.closePath(); ctx.fill();
    }
    // sprout below
    PAINTERS.sprout(ctx, cx, by, s * 0.42, el);
  },

  tempest(ctx, cx, by, s, el) {
    // swirling vortex arcs
    for (let i = 0; i < 5; i++) {
      const r = s * (0.14 + i * 0.13);
      const cy = by - s * (0.16 + i * 0.2);
      ctx.strokeStyle = i % 2 ? el.glow : '#ffffff';
      ctx.globalAlpha = 0.95 - i * 0.13;
      ctx.lineWidth = s * 0.075; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(i * 1.7) * s * 0.05, cy, r, r * 0.34, 0, Math.PI * 0.08, Math.PI * 1.72);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // debris
    ctx.fillStyle = INK;
    for (const [ox, oy, rot] of [[-0.55, 0.7, 0.6], [0.6, 0.95, -0.4], [-0.42, 1.15, 0.2], [0.5, 0.42, 0.9]]) {
      ctx.save();
      ctx.translate(cx + ox * s, by - oy * s); ctx.rotate(rot);
      ctx.fillRect(-s * 0.09, -s * 0.03, s * 0.18, s * 0.06);
      ctx.restore();
    }
  },

  surge(ctx, cx, by, s, el) {
    // rising aether orbs on light pillars
    for (const [ox, hgt, r] of [[-0.42, 0.62, 0.13], [0, 1.05, 0.19], [0.42, 0.78, 0.15]]) {
      const px = cx + ox * s, py = by - hgt * s;
      const g = ctx.createLinearGradient(px, by, px, py);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, el.glow);
      ctx.fillStyle = g;
      ctx.fillRect(px - s * 0.045, py, s * 0.09, by - py);
      const og = ctx.createRadialGradient(px, py, 1, px, py, r * s * 1.7);
      og.addColorStop(0, '#fff'); og.addColorStop(0.45, el.glow); og.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(px, py, r * s * 1.7, 0, Math.PI * 2); ctx.fill();
    }
    // rune ring on the ground
    ctx.strokeStyle = el.glow; ctx.lineWidth = s * 0.035;
    ctx.beginPath(); ctx.ellipse(cx, by - s * 0.04, s * 0.62, s * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * s * 0.62, by - s * 0.04 + Math.sin(a) * s * 0.16, s * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};

const ALIASES = {
  wolf: (c, x, y, s, e) => PAINTERS.quadruped(c, x, y, s, e, 'wolf'),
  boar: (c, x, y, s, e) => PAINTERS.quadruped(c, x, y, s, e, 'boar'),
  stag: (c, x, y, s, e) => PAINTERS.quadruped(c, x, y, s, e, 'stag'),
  dancer: (c, x, y, s, e) => PAINTERS.humanoid(c, x, y, s, e, 'dancer'),
  caller: (c, x, y, s, e) => PAINTERS.humanoid(c, x, y, s, e, 'caller'),
  herald: (c, x, y, s, e) => PAINTERS.humanoid(c, x, y, s, e, 'herald'),
  golem: (c, x, y, s, e) => PAINTERS.golem(c, x, y, s, e, 'golem'),
  colossus: (c, x, y, s, e) => PAINTERS.golem(c, x, y, s, e, 'colossus'),
  phoenix: (c, x, y, s, e) => PAINTERS.bird(c, x, y, s, e, 'phoenix'),
  roc: (c, x, y, s, e) => PAINTERS.bird(c, x, y, s, e, 'roc'),
  sprite: (c, x, y, s, e) => PAINTERS.orb(c, x, y, s, e, 'sprite'),
  wisp: (c, x, y, s, e) => PAINTERS.orb(c, x, y, s, e, 'wisp'),
};

// Draw a card's illustration into the box (x, y, w, h), clipped by caller.
export function drawArt(ctx, card, x, y, w, h) {
  const el = ELEMENTS[card.element];
  sky(ctx, x, y, w, h, el);
  const painter = ALIASES[card.art] || PAINTERS[card.art];
  if (painter) painter(ctx, x + w / 2, y + h * 0.96, h * 0.78, el);
}

// Element icon (flame / droplet / leaf / bolt / gem) centred at cx, cy.
export function drawElementIcon(ctx, element, cx, cy, r) {
  const el = ELEMENTS[element];
  ctx.save();
  ctx.fillStyle = el.glow;
  ctx.strokeStyle = el.glow;
  if (element === 'ember') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.1, cx + r * 0.55, cy + r * 0.55);
    ctx.quadraticCurveTo(cx + r * 0.3, cy + r, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.3, cy + r, cx - r * 0.55, cy + r * 0.55);
    ctx.quadraticCurveTo(cx - r * 0.85, cy - r * 0.1, cx, cy - r);
    ctx.fill();
  } else if (element === 'tide') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.8, cy + r * 0.25, cx + r * 0.62, cy + r * 0.55);
    ctx.arc(cx, cy + r * 0.42, r * 0.62, 0.1, Math.PI - 0.1);
    ctx.quadraticCurveTo(cx - r * 0.8, cy + r * 0.25, cx, cy - r);
    ctx.fill();
  } else if (element === 'grove') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy + r * 0.8);
    ctx.quadraticCurveTo(cx - r * 0.75, cy - r * 0.5, cx + r * 0.75, cy - r * 0.85);
    ctx.quadraticCurveTo(cx + r * 0.7, cy + r * 0.55, cx - r * 0.7, cy + r * 0.8);
    ctx.fill();
    ctx.strokeStyle = el.deep; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.6, cy + r * 0.72);
    ctx.quadraticCurveTo(cx, cy, cx + r * 0.6, cy - r * 0.7); ctx.stroke();
  } else if (element === 'storm') {
    ctx.beginPath();
    const pts = [[0.25, -1], [-0.55, 0.18], [-0.08, 0.18], [-0.3, 1], [0.6, -0.28], [0.1, -0.28]];
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(cx + px * r, cy + py * r) : ctx.moveTo(cx + px * r, cy + py * r)));
    ctx.closePath(); ctx.fill();
  } else { // stone gem
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.75, cy - r * 0.25);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.75, cy - r * 0.25);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = el.deep; ctx.lineWidth = r * 0.13;
    ctx.beginPath(); ctx.moveTo(cx - r * 0.75, cy - r * 0.25); ctx.lineTo(cx + r * 0.75, cy - r * 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  }
  ctx.restore();
}
