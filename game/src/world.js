// Ember Reef — the rules: waves, spawning, collisions, scoring, lives.
// world.js owns the numbers the HUD shows: score, lives, credits, wave.
import {
  VIEW_W, VIEW_H, PLAYER, PEARL, URCHIN, EEL, WAVES, SCORING,
  LIVES_START, CREDITS_START, COLORS,
} from './config.js';
import {
  makeSkiff, steerSkiff, tryDash, makePearl, driftPearl, makeUrchin,
  driftUrchin, makeEel, driftEel, makeSpark, stepSparks, makePopup, stepPopups,
} from './entities.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class ReefWorld {
  constructor(audio) {
    this.audio = audio;
    this.rng = mulberry32((Date.now() % 2147483647) || 1);
    this.reset();
  }

  reset() {
    this.skiff = makeSkiff();
    this.pearls = [];
    this.urchins = [];
    this.eels = [];
    this.sparks = [];
    this.popups = [];
    this.score = 0;
    this.best = 0;
    this.lives = LIVES_START;
    this.credits = CREDITS_START;
    this.wave = 1;
    this.combo = 0;
    this.comboLeft = 0;
    this.time = 0;
    this.waveTime = 0;
    this.spawnLeft = 0;
    this.spawnedPearls = 0;
    this.spawnedUrchins = 0;
    this.spawnedEels = 0;
    this.collected = 0;
    this.nearMisses = 0;
    this.smashed = 0;
    this.shake = 0;
    this.flash = 0;
    this.over = false;
    this.overReason = '';
    this.finalScore = 0;
    this.waveCleared = false;
  }

  startRun(seed) {
    if (seed) this.rng = mulberry32(seed);
    this.reset();
    this.best = ReefWorld.loadBest();
    for (let i = 0; i < 4; i++) this.pearls.push(makePearl(this.rng));
    this.spawnedPearls = 4;
  }

  static loadBest() {
    try {
      return Number(window.localStorage.getItem('ember-reef-best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  static saveBest(score) {
    try {
      window.localStorage.setItem('ember-reef-best', String(score));
    } catch {
      // Storage may be unavailable (private mode, hosted sandbox): best is
      // then session-only, which is fine.
    }
  }

  get dashReady() {
    return this.skiff.dashCooldown <= 0;
  }

  get dashFrac() {
    return 1 - this.skiff.dashCooldown / PLAYER.dashCooldown;
  }

  addScore(points, x, y, label, color) {
    this.score += points;
    if (x !== undefined) {
      this.popups.push(makePopup(x, y - 18, `${label || ''}+${points}`, color || COLORS.gold));
    }
  }

  collectPearl(pearl, index) {
    this.pearls.splice(index, 1);
    this.collected++;
    this.combo = Math.min(this.combo + 1, PEARL.maxCombo);
    this.comboLeft = PEARL.comboWindow;
    const points = PEARL.baseScore * this.combo + (this.combo >= 4 ? SCORING.pearlStreakBonus * this.combo : 0);
    this.addScore(points, pearl.x, pearl.y, this.combo > 1 ? `x${this.combo} ` : '', COLORS.pearl);
    this.sparks.push(...makeSpark(pearl.x, pearl.y, COLORS.pearl, 10, 160));
    this.audio.pickup(this.combo);
  }

  smashUrchin(urchin, index) {
    this.urchins.splice(index, 1);
    this.smashed++;
    this.addScore(URCHIN.smashScore, urchin.x, urchin.y, 'SMASH ', COLORS.urchinSpike);
    this.sparks.push(...makeSpark(urchin.x, urchin.y, COLORS.urchin, 16, 260));
    this.audio.smash();
    this.shake = Math.max(this.shake, 5);
  }

  hurtSkiff(hazard, index, listName) {
    this[listName].splice(index, 1);
    this.lives -= 1;
    this.combo = 0;
    this.comboLeft = 0;
    this.skiff.invulnLeft = PLAYER.invulnTime;
    this.skiff.x = VIEW_W / 2;
    this.skiff.y = VIEW_H - 130;
    this.skiff.vx = 0;
    this.skiff.vy = 0;
    // Clear hazards hugging the respawn point, so the next death is the
    // player's fault, never a spawn on top of them.
    const clearNear = (list) => {
      for (let i = list.length - 1; i >= 0; i--) {
        if (Math.hypot(list[i].x - this.skiff.x, list[i].y - this.skiff.y) < 130) list.splice(i, 1);
      }
    };
    clearNear(this.urchins);
    clearNear(this.eels);
    this.sparks.push(...makeSpark(hazard.x, hazard.y, COLORS.danger, 22, 300));
    this.shake = 12;
    this.flash = 0.35;
    this.audio.hurt();
    if (this.lives <= 0) this.endRun('The reef took your last hull.');
  }

  endRun(reason) {
    this.over = true;
    this.overReason = reason;
    this.finalScore = this.score;
    if (this.score > this.best) {
      this.best = this.score;
      ReefWorld.saveBest(this.score);
    }
    this.audio.gameOver();
  }

  spawnTick(dt) {
    this.spawnLeft -= dt;
    if (this.spawnLeft > 0) return;
    this.spawnLeft = WAVES.spawnGap(this.wave);
    const speedScale = WAVES.speedScale(this.wave);
    if (this.spawnedPearls < WAVES.pearlQuota(this.wave) && this.pearls.length < 9) {
      this.pearls.push(makePearl(this.rng));
      this.spawnedPearls++;
      return;
    }
    if (this.spawnedUrchins < WAVES.urchinQuota(this.wave) && this.urchins.length < 10) {
      this.urchins.push(makeUrchin(this.rng, speedScale));
      this.spawnedUrchins++;
      return;
    }
    if (this.spawnedEels < WAVES.eelQuota(this.wave) && this.eels.length < 5) {
      this.eels.push(makeEel(this.rng, speedScale));
      this.spawnedEels++;
    }
  }

  checkWaveClear() {
    const quotaDone =
      this.spawnedPearls >= WAVES.pearlQuota(this.wave) &&
      this.spawnedUrchins >= WAVES.urchinQuota(this.wave) &&
      this.spawnedEels >= WAVES.eelQuota(this.wave);
    if (!quotaDone || this.pearls.length > 0) return;
    const bonus = WAVES.clearBonus(this.wave);
    this.addScore(bonus, this.skiff.x, this.skiff.y - 40, 'WAVE CLEAR ', COLORS.gold);
    this.audio.waveClear();
    this.wave += 1;
    this.spawnedPearls = 0;
    this.spawnedUrchins = 0;
    this.spawnedEels = 0;
    this.spawnLeft = 0.6;
    this.waveTime = 0;
    for (let i = 0; i < 3; i++) this.pearls.push(makePearl(this.rng));
    this.spawnedPearls = 3;
  }

  collide() {
    const s = this.skiff;
    const dashing = s.dashLeft > 0;
    for (let i = this.pearls.length - 1; i >= 0; i--) {
      const p = this.pearls[i];
      if (Math.hypot(p.x - s.x, p.y + p.bob - s.y) < s.radius + p.radius + 4) {
        this.collectPearl(p, i);
      }
    }
    for (let i = this.urchins.length - 1; i >= 0; i--) {
      const u = this.urchins[i];
      const d = Math.hypot(u.x - s.x, u.y - s.y);
      if (d < s.radius + u.radius) {
        if (dashing) this.smashUrchin(u, i);
        else if (s.invulnLeft <= 0) this.hurtSkiff(u, i, 'urchins');
        if (this.over) return;
      } else if (!u.grazed && d < s.radius + u.radius + SCORING.nearMissRadius && s.invulnLeft <= 0) {
        u.grazed = true;
        this.nearMisses++;
        this.addScore(SCORING.nearMissScore, u.x, u.y - 24, 'CLOSE! ', COLORS.foam);
        this.audio.nearMiss();
      }
    }
    for (let i = this.eels.length - 1; i >= 0; i--) {
      const e = this.eels[i];
      const d = Math.hypot(e.x - s.x, e.y - s.y);
      if (d < s.radius + e.radius) {
        if (dashing) {
          this.eels.splice(i, 1);
          this.addScore(EEL.hitScore, e.x, e.y, 'ZAP ', COLORS.eel);
          this.sparks.push(...makeSpark(e.x, e.y, COLORS.eel, 14, 240));
          this.audio.smash();
        } else if (s.invulnLeft <= 0) {
          this.hurtSkiff(e, i, 'eels');
        }
        if (this.over) return;
      } else if (!e.grazed && d < s.radius + e.radius + SCORING.nearMissRadius && s.invulnLeft <= 0) {
        e.grazed = true;
        this.nearMisses++;
        this.addScore(SCORING.nearMissScore, e.x, e.y - 24, 'CLOSE! ', COLORS.foam);
        this.audio.nearMiss();
      }
    }
  }

  update(input, dt) {
    if (this.over) return;
    this.time += dt;
    this.waveTime += dt;
    this.comboLeft -= dt;
    if (this.comboLeft <= 0) this.combo = 0;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.flash = Math.max(0, this.flash - dt);
    if (input.consumeDash()) {
      if (tryDash(this.skiff)) this.audio.dash();
    }
    steerSkiff(this.skiff, input, dt);
    this.spawnTick(dt);
    for (const p of this.pearls) driftPearl(p, dt, this.time);
    for (let i = this.urchins.length - 1; i >= 0; i--) {
      driftUrchin(this.urchins[i], dt);
      const u = this.urchins[i];
      if (u.x < -60 || u.x > VIEW_W + 60) this.urchins.splice(i, 1);
    }
    for (let i = this.eels.length - 1; i >= 0; i--) {
      driftEel(this.eels[i], dt);
      const e = this.eels[i];
      if (e.y < -80 || e.y > VIEW_H + 80) this.eels.splice(i, 1);
    }
    stepSparks(this.sparks, dt);
    stepPopups(this.popups, dt);
    this.collide();
    if (!this.over) this.checkWaveClear();
  }
}
