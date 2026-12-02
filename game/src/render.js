// Ember Reef — everything the eye sees: the reef, the skiff, the hazards,
// the HUD (score on top, lives and credits in a corner, wave number) and
// the title / game-over screens. All art is drawn shapes, no image files.
import { VIEW_W, VIEW_H, COLORS, PEARL } from './config.js';

export class ReefRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * VIEW_W,
        y: Math.random() * VIEW_H,
        r: 0.6 + Math.random() * 1.8,
        tw: Math.random() * Math.PI * 2,
      });
    }
    this.corals = [];
    for (let i = 0; i < 14; i++) {
      this.corals.push({
        x: 30 + Math.random() * (VIEW_W - 60),
        h: 26 + Math.random() * 66,
        hue: Math.random(),
      });
    }
  }

  fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = VIEW_W * dpr;
    this.canvas.height = VIEW_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  drawBackground(time) {
    const c = this.ctx;
    const g = c.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#0a1f3d');
    g.addColorStop(0.6, COLORS.deep);
    g.addColorStop(1, '#04101f');
    c.fillStyle = g;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const s of this.stars) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.4 + s.tw));
      c.globalAlpha = a;
      c.fillStyle = '#bfe9ff';
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    // Reef floor with glowing coral fans.
    c.fillStyle = COLORS.reefFloor;
    c.beginPath();
    c.moveTo(0, VIEW_H);
    c.lineTo(0, VIEW_H - 46);
    for (let x = 0; x <= VIEW_W; x += 80) {
      c.quadraticCurveTo(x + 40, VIEW_H - 70 - Math.sin(x * 0.01) * 12, x + 80, VIEW_H - 46);
    }
    c.lineTo(VIEW_W, VIEW_H);
    c.closePath();
    c.fill();
    for (const coral of this.corals) {
      const sway = Math.sin(time * 0.9 + coral.x * 0.02) * 6;
      c.strokeStyle = coral.hue < 0.5 ? '#ff7ab8' : '#4dd8ff';
      c.globalAlpha = 0.5;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(coral.x, VIEW_H - 40);
      c.quadraticCurveTo(coral.x + sway, VIEW_H - 40 - coral.h * 0.6, coral.x + sway * 1.6, VIEW_H - 40 - coral.h);
      c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = coral.hue < 0.5 ? '#ff9ecf' : '#8fe8ff';
      c.beginPath();
      c.arc(coral.x + sway * 1.6, VIEW_H - 40 - coral.h, 4, 0, Math.PI * 2);
      c.fill();
    }
  }

  drawPearl(c, p, time) {
    const y = p.y + p.bob;
    const pulse = 1 + 0.12 * Math.sin(time * 5 + p.phase);
    const glow = c.createRadialGradient(p.x, y, 2, p.x, y, p.radius * 2.4 * pulse);
    glow.addColorStop(0, 'rgba(255, 233, 168, 0.9)');
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(p.x, y, p.radius * 2.4 * pulse, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = COLORS.pearlCore;
    c.beginPath();
    c.arc(p.x, y, p.radius * pulse, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(p.x - 3, y - 4, 3, 0, Math.PI * 2);
    c.fill();
  }

  drawUrchin(c, u) {
    c.save();
    c.translate(u.x, u.y);
    c.rotate(u.spin);
    c.strokeStyle = COLORS.urchinSpike;
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      c.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
      c.stroke();
    }
    c.fillStyle = COLORS.urchin;
    c.beginPath();
    c.arc(0, 0, u.radius - 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffd7de';
    c.beginPath();
    c.arc(-4, -5, 4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  drawEel(c, e) {
    c.save();
    c.translate(e.x, e.y);
    const segs = 5;
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const ox = Math.sin(e.age * 6 + e.phase - t * 2.4) * 10 * t;
      const oy = t * 34 * (e.vy > 0 ? -1 : 1);
      const r = e.radius * (1 - t * 0.55);
      c.fillStyle = i === 0 ? COLORS.eel : COLORS.eelBelly;
      c.globalAlpha = 1 - t * 0.45;
      c.beginPath();
      c.arc(ox, oy, Math.max(3, r), 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#06281c';
    c.beginPath();
    c.arc(-5, -3, 2.4, 0, Math.PI * 2);
    c.arc(5, -3, 2.4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  drawSkiff(c, skiff, time) {
    // Engine trail.
    for (const t of skiff.trail) {
      if (t.life <= 0) continue;
      c.globalAlpha = Math.max(0, t.life / 0.35) * 0.5;
      c.fillStyle = COLORS.skiffGlow;
      c.beginPath();
      c.arc(t.x, t.y, 7 * (t.life / 0.35) + 2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    const blink = skiff.invulnLeft > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) c.globalAlpha = 0.35;
    c.save();
    c.translate(skiff.x, skiff.y);
    c.rotate(skiff.angle);
    const glow = c.createRadialGradient(0, 0, 4, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255, 120, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 120, 71, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, 46, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = COLORS.skiff;
    c.beginPath();
    c.moveTo(24, 0);
    c.lineTo(-14, -13);
    c.lineTo(-8, 0);
    c.lineTo(-14, 13);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(4, 0, 6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7a3c00';
    c.beginPath();
    c.arc(4, 0, 2.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.globalAlpha = 1;
    if (skiff.dashLeft > 0) {
      c.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(skiff.x, skiff.y, skiff.radius + 10, 0, Math.PI * 2);
      c.stroke();
    }
  }

  drawSparks(c, sparks) {
    for (const s of sparks) {
      c.globalAlpha = Math.max(0, s.life / s.max);
      c.fillStyle = s.color;
      c.beginPath();
      c.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  drawPopups(c, popups) {
    c.textAlign = 'center';
    c.font = 'bold 20px system-ui, sans-serif';
    for (const p of popups) {
      c.globalAlpha = Math.max(0, p.life / p.max);
      c.fillStyle = p.color;
      c.fillText(p.text, p.x, p.y);
    }
    c.globalAlpha = 1;
  }

  drawHud(c, world) {
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    // Top-left: lives as hull hearts + credits.
    c.fillStyle = COLORS.hud;
    c.font = 'bold 22px system-ui, sans-serif';
    c.fillText('HULL', 24, 44);
    for (let i = 0; i < 3; i++) {
      const x = 100 + i * 32;
      const y = 36;
      c.fillStyle = i < world.lives ? '#ff5d73' : 'rgba(255, 93, 115, 0.22)';
      c.beginPath();
      c.moveTo(x, y + 7);
      c.bezierCurveTo(x - 11, y - 4, x - 5, y - 13, x, y - 5);
      c.bezierCurveTo(x + 5, y - 13, x + 11, y - 4, x, y + 7);
      c.fill();
    }
    c.fillStyle = COLORS.hudDim;
    c.font = 'bold 18px system-ui, sans-serif';
    c.fillText(`CREDITS ${world.credits}`, 24, 76);
    // Top-center: score.
    c.textAlign = 'center';
    c.fillStyle = COLORS.hud;
    c.font = 'bold 20px system-ui, sans-serif';
    c.fillText('SCORE', VIEW_W / 2, 34);
    c.fillStyle = COLORS.gold;
    c.font = 'bold 44px system-ui, sans-serif';
    c.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 76);
    if (world.best > 0) {
      c.fillStyle = COLORS.hudDim;
      c.font = 'bold 16px system-ui, sans-serif';
      c.fillText(`BEST ${world.best}`, VIEW_W / 2, 100);
    }
    // Top-right: wave.
    c.textAlign = 'right';
    c.fillStyle = COLORS.hud;
    c.font = 'bold 22px system-ui, sans-serif';
    c.fillText(`WAVE ${world.wave}`, VIEW_W - 24, 44);
    c.fillStyle = COLORS.hudDim;
    c.font = 'bold 16px system-ui, sans-serif';
    c.fillText(`PEARLS ${world.collected}  •  NEAR MISS ${world.nearMisses}`, VIEW_W - 24, 72);
    // Combo meter under the score.
    if (world.combo >= 2) {
      c.textAlign = 'center';
      c.fillStyle = COLORS.pearl;
      c.font = 'bold 20px system-ui, sans-serif';
      c.fillText(`COMBO x${world.combo}`, VIEW_W / 2, 128);
      const w = 120 * (world.comboLeft / PEARL.comboWindow);
      c.fillStyle = 'rgba(255, 233, 168, 0.3)';
      c.fillRect(VIEW_W / 2 - 60, 136, 120, 6);
      c.fillStyle = COLORS.pearl;
      c.fillRect(VIEW_W / 2 - 60, 136, Math.max(0, w), 6);
    }
    // Bottom-center: dash gauge.
    const bw = 180;
    const bx = VIEW_W / 2 - bw / 2;
    const by = VIEW_H - 30;
    c.textAlign = 'left';
    c.fillStyle = COLORS.hudDim;
    c.font = 'bold 14px system-ui, sans-serif';
    c.fillText('DASH', bx - 58, by + 13);
    c.fillStyle = 'rgba(234, 246, 255, 0.18)';
    c.fillRect(bx, by, bw, 10);
    c.fillStyle = world.dashReady ? '#7dffce' : '#4d7ea8';
    c.fillRect(bx, by, bw * world.dashFrac, 10);
    if (world.dashReady) {
      c.fillStyle = '#7dffce';
      c.fillText('READY — SPACE / CLICK', bx + bw + 12, by + 13);
    }
  }

  drawTitle(c, world, time) {
    c.fillStyle = 'rgba(4, 16, 31, 0.55)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = COLORS.gold;
    c.font = 'bold 84px system-ui, sans-serif';
    c.fillText('EMBER REEF', VIEW_W / 2, 250);
    c.fillStyle = COLORS.foam;
    c.font = 'bold 26px system-ui, sans-serif';
    c.fillText('A lantern-skiff arcade dive — gather glow pearls, dodge the reef', VIEW_W / 2, 300);
    c.fillStyle = COLORS.hud;
    c.font = '20px system-ui, sans-serif';
    c.fillText('Move: WASD / ARROWS or MOUSE      Dash (smash urchins): SPACE or CLICK', VIEW_W / 2, 360);
    c.fillText('Chain pearls for combo ×8  •  Graze a hazard for +5  •  Dash through urchins for +25', VIEW_W / 2, 392);
    c.fillText('Three hulls. Clear each wave for a bonus. How deep can you dive?', VIEW_W / 2, 424);
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    c.globalAlpha = pulse;
    c.fillStyle = COLORS.pearl;
    c.font = 'bold 30px system-ui, sans-serif';
    c.fillText('CLICK OR PRESS ENTER TO DIVE IN', VIEW_W / 2, 500);
    c.globalAlpha = 1;
    if (world.best > 0) {
      c.fillStyle = COLORS.hudDim;
      c.font = 'bold 18px system-ui, sans-serif';
      c.fillText(`BEST DIVE: ${world.best}`, VIEW_W / 2, 544);
    }
  }

  drawGameOver(c, world, time) {
    c.fillStyle = 'rgba(4, 10, 20, 0.72)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = COLORS.danger;
    c.font = 'bold 72px system-ui, sans-serif';
    c.fillText('GAME OVER', VIEW_W / 2, 240);
    c.fillStyle = COLORS.hud;
    c.font = '24px system-ui, sans-serif';
    c.fillText(world.overReason, VIEW_W / 2, 290);
    c.fillStyle = COLORS.hudDim;
    c.font = 'bold 20px system-ui, sans-serif';
    c.fillText('FINAL SCORE', VIEW_W / 2, 350);
    c.fillStyle = COLORS.gold;
    c.font = 'bold 76px system-ui, sans-serif';
    c.fillText(String(world.finalScore), VIEW_W / 2, 430);
    c.fillStyle = COLORS.hud;
    c.font = '20px system-ui, sans-serif';
    c.fillText(
      `WAVE ${world.wave}  •  PEARLS ${world.collected}  •  URCHINS SMASHED ${world.smashed}  •  NEAR MISSES ${world.nearMisses}`,
      VIEW_W / 2, 486,
    );
    if (world.finalScore >= world.best && world.finalScore > 0) {
      c.fillStyle = COLORS.pearl;
      c.font = 'bold 24px system-ui, sans-serif';
      c.fillText('★ NEW BEST DIVE ★', VIEW_W / 2, 528);
    } else {
      c.fillStyle = COLORS.hudDim;
      c.font = 'bold 20px system-ui, sans-serif';
      c.fillText(`BEST ${world.best}`, VIEW_W / 2, 528);
    }
    const pulse = 0.6 + 0.4 * Math.sin(time * 3);
    c.globalAlpha = pulse;
    c.fillStyle = COLORS.foam;
    c.font = 'bold 26px system-ui, sans-serif';
    c.fillText('PRESS R OR CLICK TO DIVE AGAIN', VIEW_W / 2, 590);
    c.globalAlpha = 1;
  }

  render(world, state, time) {
    const c = this.ctx;
    c.save();
    if (world.shake > 0) {
      c.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawBackground(time);
    for (const p of world.pearls) this.drawPearl(c, p, time);
    for (const u of world.urchins) this.drawUrchin(c, u);
    for (const e of world.eels) this.drawEel(c, e);
    this.drawSkiff(c, world.skiff, time);
    this.drawSparks(c, world.sparks);
    this.drawPopups(c, world.popups);
    c.restore();
    if (world.flash > 0) {
      c.fillStyle = `rgba(255, 71, 87, ${world.flash * 0.5})`;
      c.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (state === 'playing' || state === 'over') this.drawHud(c, world);
    if (state === 'title') this.drawTitle(c, world, time);
    if (state === 'over') this.drawGameOver(c, world, time);
  }
}
