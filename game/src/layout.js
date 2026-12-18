// Shared table geometry (logical 1280x820). Render draws with these and
// main hit-tests with them, so what you see is exactly what you click.

export const W = 1280;
export const H = 820;

export const BOARD_CARD = { w: 108, h: 144 };
export const HAND_CARD = { w: 126, h: 176 };
export const PREVIEW_CARD = { w: 216, h: 302 };

export function heroPos(side) {
  return side === 'ai' ? { x: 122, y: 152, r: 54 } : { x: 122, y: 646, r: 54 };
}

export function boardSlot(side, index, count) {
  const gap = 14;
  const total = count * BOARD_CARD.w + (count - 1) * gap;
  const x = W / 2 - total / 2 + index * (BOARD_CARD.w + gap);
  const y = side === 'ai' ? 292 - BOARD_CARD.h / 2 : 512 - BOARD_CARD.h / 2;
  return { x, y, w: BOARD_CARD.w, h: BOARD_CARD.h, cx: x + BOARD_CARD.w / 2, cy: y + BOARD_CARD.h / 2 };
}

// Fanned hand: returns centre, rotation per card.
export function handSlot(index, count) {
  const spacing = count <= 1 ? 0 : Math.min(98, 640 / (count - 1));
  const cx = W / 2 + (index - (count - 1) / 2) * spacing;
  const spread = count <= 1 ? 0 : (index - (count - 1) / 2) / Math.max(1, (count - 1) / 2);
  return {
    cx,
    cy: 714 + Math.abs(spread) * 8,
    rot: spread * 0.09,
    w: HAND_CARD.w, h: HAND_CARD.h,
  };
}

export function aiHandSlot(index, count) {
  const spacing = count <= 1 ? 0 : Math.min(52, 380 / (count - 1));
  const cx = W / 2 + (index - (count - 1) / 2) * spacing;
  const spread = count <= 1 ? 0 : (index - (count - 1) / 2) / Math.max(1, (count - 1) / 2);
  return { cx, cy: 46 + Math.abs(spread) * 8, rot: spread * -0.07, w: 66, h: 92 };
}

export const END_TURN = { x: 1104, y: 380, w: 152, h: 56 };
export const DECK_POS = {
  ai: { x: 1186, y: 108, w: 64, h: 90 },
  player: { x: 1186, y: 602, w: 64, h: 90 },
};

export function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
export function inCircle(px, py, c) {
  const dx = px - c.x, dy = py - c.y;
  return dx * dx + dy * dy <= c.r * c.r;
}
