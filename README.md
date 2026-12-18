# AETHERCLASH — Elemental Card Duels

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/nunfixx/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/nunfixx/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original elemental card battler that runs offline in a desktop browser.
You are the Ember Warden; across the table sits the Hollow King. Five
elements — Ember, Tide, Grove, Storm, Stone — 22 hand-drawn-by-code cards,
one crown.

![Title screen](screenshots/1-start.jpg)
![Mid-duel table](screenshots/2-play.jpg)

## How to play

- Each turn your energy grows by one (up to 10) and refills. Spend it to
  play creature and spell cards from your hand.
- Creatures attack the turn after they are played — unless they have
  **RUSH**. Click a ready creature, then click its target: an enemy
  creature or the Hollow King himself.
- **GUARD** creatures must be attacked first. **INSIGHT** draws a card when
  played. **MEND** restores your hero's life.
- Creatures deal damage to each other when they clash. Reduce the Hollow
  King from 30 life to 0 before he does the same to you.
- Win a round and the next begins at once: the King's deck grows heavier
  and his life total rises. Lose, and the run restarts.
- Drawing from an empty deck causes escalating fatigue damage.

## Controls

- Mouse: click a hand card to select it, click again (or press Enter) to
  play it; damage spells then ask for a target. Hover any card for a
  large preview.
- Keys: `1`–`9` select a hand card, `Enter` play/confirm, `E` end turn,
  `Esc` cancel, `R` restart.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no assets: every card illustration, portrait
and sound effect is generated procedurally in code (canvas + WebAudio).

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`)
  - `engine.js` — pure rules (also driven headlessly by the play-test)
  - `cards.js` — the 22-card pool and decks
  - `art.js` — procedural card illustrations
  - `render.js` / `layout.js` — canvas table rendering and geometry
  - `main.js` — input, animation, AI pacing
  - `shots.js` — deterministic staged states for screenshots
- `main.ts` — packages `game/` + `screenshots/` and writes `dossier.json`
  with the vendored make.fun library (`vendor/makefun-game.ts`)
- `tools/playtest.mjs` — rules checks + 300 full AI-vs-AI games
- `tools/capture.mjs` — recaptures the dossier screenshots

Hand-in check:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
