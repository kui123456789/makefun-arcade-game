// Ember Reef — staged screenshot scenes. Each shot builds its scene from the
// live game objects (real pearls, urchins, eels and the real skiff) and then
// freezes the simulation so the frame the browser captures is stable. The
// pictures are renders of the game's own code, never composited images.
import { VIEW_W, VIEW_H } from './config.js';
import { mulberry32 } from './world.js';
import { makePearl, makeUrchin, makeEel } from './entities.js';

function scatterPearls(world, rng, count) {
  for (let i = 0; i < count; i++) world.pearls.push(makePearl(rng));
}

function scatterUrchins(world, rng, count, speedScale) {
  for (let i = 0; i < count; i++) {
    const u = makeUrchin(rng, speedScale);
    u.x = 120 + rng() * (VIEW_W - 240);
    u.y = 110 + rng() * (VIEW_H - 320);
    world.urchins.push(u);
  }
}

function scatterEels(world, rng, count, speedScale) {
  for (let i = 0; i < count; i++) {
    const e = makeEel(rng, speedScale);
    e.x = 140 + rng() * (VIEW_W - 280);
    e.y = 130 + rng() * (VIEW_H - 360);
    world.eels.push(e);
  }
}

// Stage one named scene. `game` is the EmberReefGame controller from main.js.
export function applyShot(game, name, seed) {
  const rng = mulberry32(seed || 20261201);
  const world = game.world;
  if (name === 'start') {
    world.startRun(seed || 20261201);
    game.setState('title');
    scatterPearls(world, rng, 5);
    scatterUrchins(world, rng, 2, 1);
    world.skiff.x = VIEW_W / 2;
    world.skiff.y = VIEW_H - 130;
    game.frozen = true;
    return true;
  }
  if (name === 'play') {
    world.startRun(seed || 20261201);
    game.setState('playing');
    world.score = 120;
    world.collected = 9;
    world.combo = 3;
    world.comboLeft = 2.1;
    world.wave = 1;
    world.skiff.x = 560;
    world.skiff.y = 430;
    world.skiff.vx = 160;
    world.skiff.vy = -60;
    scatterPearls(world, rng, 6);
    scatterUrchins(world, rng, 4, 1);
    game.frozen = true;
    return true;
  }
  if (name === 'climax') {
    world.startRun(seed || 20261201);
    game.setState('playing');
    world.score = 1840;
    world.collected = 41;
    world.combo = 5;
    world.comboLeft = 2.6;
    world.nearMisses = 12;
    world.smashed = 7;
    world.wave = 4;
    world.lives = 1;
    world.skiff.x = 640;
    world.skiff.y = 380;
    world.skiff.vx = 320;
    world.skiff.vy = -140;
    world.skiff.dashLeft = 0.1;
    world.skiff.dashCooldown = 0.4;
    scatterPearls(world, rng, 7);
    scatterUrchins(world, rng, 8, 1.36);
    scatterEels(world, rng, 3, 1.36);
    game.frozen = true;
    return true;
  }
  if (name === 'end') {
    world.startRun(seed || 20261201);
    game.setState('playing');
    world.score = 2470;
    world.collected = 52;
    world.smashed = 9;
    world.nearMisses = 15;
    world.wave = 4;
    world.lives = 0;
    world.endRun('The reef took your last hull.');
    scatterPearls(world, rng, 4);
    scatterUrchins(world, rng, 3, 1.36);
    game.setState('over');
    game.frozen = true;
    return true;
  }
  return false;
}

export const SHOT_NAMES = ['start', 'play', 'climax', 'end'];
