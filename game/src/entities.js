// Ember Reef — the things that move: the skiff, pearls, urchins, eels,
// sparks and floating score popups. Pure motion and shape; the rules that
// score them live in world.js.
import { PLAYER, PEARL, URCHIN, EEL, VIEW_W, VIEW_H } from './config.js';

export function makeSkiff() {
  return {
    x: VIEW_W / 2,
    y: VIEW_H - 130,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    dashLeft: 0,
    dashCooldown: 0,
    invulnLeft: 0,
    trail: [],
  };
}

export function steerSkiff(skiff, input, dt) {
  const steer = input.steerVector();
  if (steer.active) {
    skiff.vx += steer.x * PLAYER.accel * dt;
    skiff.vy += steer.y * PLAYER.accel * dt;
  } else if (input.pointer.active) {
    // The pointer pulls the skiff like a magnet: gentle, so keys stay king.
    const dx = input.pointer.x - skiff.x;
    const dy = input.pointer.y - skiff.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 24) {
      const pull = Math.min(1, dist / 220);
      skiff.vx += (dx / dist) * PLAYER.accel * 0.55 * pull * dt;
      skiff.vy += (dy / dist) * PLAYER.accel * 0.55 * pull * dt;
    }
  }
  const speed = Math.hypot(skiff.vx, skiff.vy);
  const cap = skiff.dashLeft > 0 ? PLAYER.dashSpeed : PLAYER.maxSpeed;
  if (speed > cap) {
    skiff.vx = (skiff.vx / speed) * cap;
    skiff.vy = (skiff.vy / speed) * cap;
  }
  const drag = Math.exp(-PLAYER.drag * dt);
  skiff.vx *= drag;
  skiff.vy *= drag;
  skiff.x += skiff.vx * dt;
  skiff.y += skiff.vy * dt;
  skiff.x = Math.max(skiff.radius, Math.min(VIEW_W - skiff.radius, skiff.x));
  skiff.y = Math.max(skiff.radius, Math.min(VIEW_H - skiff.radius, skiff.y));
  if (speed > 40) skiff.angle = Math.atan2(skiff.vy, skiff.vx);
  skiff.dashLeft = Math.max(0, skiff.dashLeft - dt);
  skiff.dashCooldown = Math.max(0, skiff.dashCooldown - dt);
  skiff.invulnLeft = Math.max(0, skiff.invulnLeft - dt);
  skiff.trail.push({ x: skiff.x, y: skiff.y, life: 0.35 });
  if (skiff.trail.length > 22) skiff.trail.shift();
  for (const t of skiff.trail) t.life -= dt;
}

export function tryDash(skiff) {
  if (skiff.dashCooldown > 0 || skiff.dashLeft > 0) return false;
  const speed = Math.hypot(skiff.vx, skiff.vy);
  const dirX = speed > 30 ? skiff.vx / speed : Math.cos(skiff.angle);
  const dirY = speed > 30 ? skiff.vy / speed : Math.sin(skiff.angle);
  skiff.vx = dirX * PLAYER.dashSpeed;
  skiff.vy = dirY * PLAYER.dashSpeed;
  skiff.dashLeft = PLAYER.dashTime;
  skiff.dashCooldown = PLAYER.dashCooldown;
  skiff.invulnLeft = Math.max(skiff.invulnLeft, PLAYER.dashTime + 0.1);
  return true;
}

export function makePearl(rng) {
  const x = 60 + rng() * (VIEW_W - 120);
  const y = 90 + rng() * (VIEW_H - 260);
  return {
    kind: 'pearl',
    x,
    y,
    radius: PEARL.radius,
    phase: rng() * Math.PI * 2,
    bob: 0,
    born: 0,
  };
}

export function driftPearl(pearl, dt, time) {
  pearl.bob = Math.sin(time * 2.2 + pearl.phase) * 6;
  pearl.born += dt;
}

export function makeUrchin(rng, speedScale) {
  const fromLeft = rng() < 0.5;
  return {
    kind: 'urchin',
    x: fromLeft ? -30 : VIEW_W + 30,
    y: 80 + rng() * (VIEW_H - 200),
    vx: (fromLeft ? 1 : -1) * URCHIN.baseSpeed * speedScale * (0.8 + rng() * 0.5),
    vy: (rng() - 0.5) * 46,
    radius: URCHIN.radius,
    spin: rng() * Math.PI * 2,
    spinSpeed: (rng() - 0.5) * 3.2,
    grazed: false,
  };
}

export function driftUrchin(u, dt) {
  u.x += u.vx * dt;
  u.y += u.vy * dt;
  u.spin += u.spinSpeed * dt;
  if (u.y < 60 || u.y > VIEW_H - 60) u.vy *= -1;
}

export function makeEel(rng, speedScale) {
  const fromTop = rng() < 0.5;
  return {
    kind: 'eel',
    x: 80 + rng() * (VIEW_W - 160),
    y: fromTop ? -30 : VIEW_H + 30,
    vx: (rng() - 0.5) * 60,
    vy: (fromTop ? 1 : -1) * EEL.baseSpeed * speedScale * (0.85 + rng() * 0.4),
    radius: EEL.radius,
    phase: rng() * Math.PI * 2,
    age: 0,
    grazed: false,
  };
}

export function driftEel(e, dt) {
  e.age += dt;
  e.x += (e.vx + Math.sin(e.age * 3.1 + e.phase) * EEL.wiggle) * dt;
  e.y += e.vy * dt;
}

export function makeSpark(x, y, color, count, speed) {
  const sparks = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.3, max: 0.8, color, size: 2 + Math.random() * 3 });
  }
  return sparks;
}

export function stepSparks(sparks, dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.96;
    s.vy *= 0.96;
    s.life -= dt;
    if (s.life <= 0) sparks.splice(i, 1);
  }
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, max: 1.1 };
}

export function stepPopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 34 * dt;
    p.life -= dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}
