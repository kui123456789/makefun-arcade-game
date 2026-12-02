[![Ember Reef on make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Ember Reef leaderboard](https://make.fun/badge/best-arcade-game-20261201-2000/kui123456789/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard)
[![Ember Reef reward](https://make.fun/badge/best-arcade-game-20261201-2000/kui123456789/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Ember Reef

An original arcade dive: steer a little lantern skiff over a bioluminescent
reef, gather glow pearls, dodge spike urchins and current eels, and dash
through danger for bonus points. Three hulls, escalating waves, instant
restarts — how deep can you dive?

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no files outside `game/`.

- **Move:** WASD / arrow keys, or steer with the mouse — the skiff follows
  your pointer.
- **Dash:** Space or click. A dash gives a burst of speed and a blink of
  invulnerability, and smashes straight through urchins (+25) and eels (+40).
  It needs 1.6 s to recharge; the gauge sits at the bottom of the screen.
- **Score:** pearls are +10 each, chained into a combo up to ×8 while you
  keep collecting within 3 s. Grazing a hazard without touching it is +5.
  Clearing a wave pays a bonus of 50 × wave.
- **Lives:** three hulls, shown top-left with your credits. A hit costs one
  hull and resets your combo; losing the last hull ends the dive.
- **Waves:** each wave spawns more pearls, urchins and (from wave 2) eels,
  all a little faster. The wave number sits top-right; your score sits
  top-center.
- **Restart:** press R or click on the game-over screen — instant, no wait.
- **Sound:** all effects and the bass pulse are synthesized live with
  WebAudio; there are no audio files. Press M to mute.

## Files

- `game/index.html` — the page; everything else loads from `game/`
- `game/src/config.js` — tuning constants (speeds, scores, wave tables)
- `game/src/audio.js` — WebAudio synth: pickups, dash, smash, hurt, fanfares
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — skiff, pearls, urchins, eels, sparks, popups
- `game/src/world.js` — waves, spawning, collisions, scoring, lives
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — staged screenshot scenes (real renders, frozen frames)
- `game/src/main.js` — game loop and state machine
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders: title, play, climax, game over

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built for the make.fun bounty `best-arcade-game-20261201-2000`.
