// Ember Reef — tuning constants. One place for every number the designers
// (this session) chose, so balance can be changed without touching logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PLAYER = {
  radius: 18,
  accel: 2600,
  maxSpeed: 430,
  drag: 3.2,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.6,
  invulnTime: 1.4,
};

export const PEARL = {
  radius: 11,
  baseScore: 10,
  comboWindow: 3.0,
  maxCombo: 8,
  drift: 26,
};

export const URCHIN = {
  radius: 20,
  smashScore: 25,
  baseSpeed: 70,
};

export const EEL = {
  radius: 16,
  hitScore: 40,
  baseSpeed: 170,
  wiggle: 90,
};

export const WAVES = {
  // wave n spawns quota pearls and hazards; both grow, hazards faster.
  pearlQuota: (wave) => 6 + wave * 2,
  urchinQuota: (wave) => 3 + wave * 2,
  eelQuota: (wave) => (wave >= 2 ? wave - 1 : 0),
  spawnGap: (wave) => Math.max(0.45, 1.15 - wave * 0.09),
  speedScale: (wave) => 1 + (wave - 1) * 0.12,
  clearBonus: (wave) => 50 * wave,
};

export const SCORING = {
  nearMissScore: 5,
  nearMissRadius: 64,
  pearlStreakBonus: 2,
};

export const LIVES_START = 3;
export const CREDITS_START = 3;

export const COLORS = {
  deep: '#071022',
  reefFloor: '#0b1d33',
  foam: '#9be8ff',
  pearl: '#ffe9a8',
  pearlCore: '#fff6d8',
  urchin: '#ff5d73',
  urchinSpike: '#ff8ba0',
  eel: '#7dffce',
  eelBelly: '#c8ffe9',
  skiff: '#ffb347',
  skiffGlow: '#ff7847',
  hud: '#eaf6ff',
  hudDim: '#7fa8c9',
  danger: '#ff4757',
  gold: '#ffd166',
};
