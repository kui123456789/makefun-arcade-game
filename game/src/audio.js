// Ember Reef — synthesized sound. Every sound is a WebAudio oscillator or
// filtered noise burst built at run time; the game ships no audio files.
export class ReefAudio {
  constructor() {
    this.ctx = null;
    this.musicTimer = null;
    this.muted = false;
    this.master = null;
  }

  // Must be called from a user gesture at least once; browsers block audio
  // before that. Safe to call repeatedly.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
    this.startBassPulse();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noiseBurst(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  pickup(combo) {
    const base = 520 + Math.min(combo, 8) * 45;
    this.tone(base, 0.12, 'sine', 0.5, base * 1.6);
    this.tone(base * 2, 0.08, 'triangle', 0.18);
  }

  dash() {
    this.noiseBurst(0.18, 0.4, 2400);
    this.tone(180, 0.16, 'sawtooth', 0.16, 720);
  }

  smash() {
    this.noiseBurst(0.12, 0.5, 3200);
    this.tone(320, 0.1, 'square', 0.25, 90);
  }

  nearMiss() {
    this.tone(880, 0.07, 'sine', 0.22, 1320);
  }

  hurt() {
    this.tone(220, 0.35, 'sawtooth', 0.5, 55);
    this.noiseBurst(0.25, 0.45, 900);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.35), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.4, 'triangle', 0.35), i * 170);
    });
  }

  click() {
    this.tone(660, 0.06, 'square', 0.2);
  }

  // A slow two-note bass pulse that keeps the reef humming under play.
  startBassPulse() {
    if (!this.ctx || this.musicTimer) return;
    let step = 0;
    const notes = [110, 110, 130.8, 98];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      if (document.hidden) return;
      this.tone(notes[step % notes.length], 0.5, 'sine', 0.1);
      step++;
    }, 480);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
