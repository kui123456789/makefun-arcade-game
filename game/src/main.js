// Ember Reef — the game loop and state machine: title -> playing -> game
// over -> title. Owns the frame clock, the state transitions and the debug
// handle the play-test drives (window.__emberReef).
import { VIEW_W, VIEW_H } from './config.js';
import { ReefAudio } from './audio.js';
import { ReefInput } from './input.js';
import { ReefWorld } from './world.js';
import { ReefRenderer } from './render.js';
import { applyShot } from './shots.js';

export class EmberReefGame {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.statusEl = statusEl;
    this.audio = new ReefAudio();
    this.input = new ReefInput(canvas);
    this.world = new ReefWorld(this.audio);
    this.renderer = new ReefRenderer(canvas);
    this.state = 'title';
    this.frozen = false;
    this.time = 0;
    this.lastNow = 0;
    this.frames = 0;
    this.startedAt = 0;
    this.shotApplied = false;
    this.params = new URLSearchParams(window.location.search);
    this.world.best = ReefWorld.loadBest();
    this.renderer.fit();
    window.addEventListener('resize', () => this.renderer.fit());
  }

  setState(next) {
    this.state = next;
    if (this.statusEl) {
      const lines = {
        title: 'Ember Reef title screen. Press Enter or click to dive in.',
        playing: `Playing Ember Reef. Score ${this.world.score}, wave ${this.world.wave}, ${this.world.lives} hulls left.`,
        over: `Game over. Final score ${this.world.finalScore}. Press R or click to dive again.`,
      };
      this.statusEl.textContent = lines[next] || '';
    }
  }

  startRun() {
    this.audio.unlock();
    this.audio.click();
    this.frozen = false;
    this.world.startRun();
    this.setState('playing');
    this.startedAt = performance.now();
  }

  restart() {
    this.startRun();
  }

  step(now) {
    const dt = Math.min(0.05, (now - this.lastNow) / 1000 || 0.016);
    this.lastNow = now;
    this.time += dt;
    this.frames++;

    // Staged screenshot scenes (?shot=start|play|climax|end&seed=N) are
    // applied once, after the first real frame, from the live game objects.
    if (!this.shotApplied) {
      this.shotApplied = true;
      const shot = this.params.get('shot');
      if (shot) {
        const seed = Number(this.params.get('seed') || 20261201);
        if (applyShot(this, shot, seed)) {
          this.renderer.render(this.world, this.state, this.time);
          return;
        }
      }
    }

    if (this.state === 'title') {
      this.world.time += dt;
      if (this.input.consumeStart()) this.startRun();
    } else if (this.state === 'playing') {
      if (this.input.anyGesture) this.audio.unlock();
      if (!this.frozen) this.world.update(this.input, dt);
      if (this.world.over) this.setState('over');
    } else if (this.state === 'over') {
      if (this.input.consumeRestart() || this.input.consumeStart()) this.restart();
    }
    // Keep the HUD's score line honest for screen readers once a second.
    if (this.frames % 60 === 0 && this.state === 'playing') this.setState('playing');
    this.renderer.render(this.world, this.state, this.time);
  }

  run() {
    const loop = (now) => {
      this.step(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = new EmberReefGame(canvas, statusEl);
game.run();

// Debug / play-test handle. The screenshots and the local play-test drive
// the game through this; it changes nothing about how the game plays.
window.__emberReef = {
  game,
  get world() {
    return game.world;
  },
  get state() {
    return game.state;
  },
  get score() {
    return game.world.score;
  },
  get lives() {
    return game.world.lives;
  },
  get wave() {
    return game.world.wave;
  },
  get frames() {
    return game.frames;
  },
  start() {
    game.startRun();
  },
  pressEnter() {
    game.input.startQueued = true;
  },
  restart() {
    game.restart();
  },
  hurtOnce() {
    const w = game.world;
    if (w.urchins.length === 0) return false;
    const u = w.urchins[0];
    w.skiff.x = u.x;
    w.skiff.y = u.y;
    w.skiff.invulnLeft = 0;
    w.collide();
    return true;
  },
  forceOver() {
    game.world.endRun('The reef took your last hull.');
    game.setState('over');
  },
};
