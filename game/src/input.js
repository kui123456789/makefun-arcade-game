// Ember Reef — keyboard + mouse input. The skiff follows the keys and the
// pointer at the same time: keys steer, the mouse steers too, Space or a
// click dashes, Enter/click starts, R restarts after game over.
export class ReefInput {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 640, y: 360, down: false, active: false };
    this.dashQueued = false;
    this.startQueued = false;
    this.restartQueued = false;
    this.anyGesture = false;
    this.handlers = [];

    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.key.toLowerCase());
      this.anyGesture = true;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') this.dashQueued = true;
      if (e.key === 'Enter') this.startQueued = true;
      if (e.key.toLowerCase() === 'r') this.restartQueued = true;
    };
    const onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 1280,
        y: ((e.clientY - rect.top) / rect.height) * 720,
      };
    };
    const onMove = (e) => {
      const p = toLocal(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.active = true;
    };
    const onDown = (e) => {
      const p = toLocal(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.active = true;
      this.anyGesture = true;
      this.dashQueued = true;
      this.startQueued = true;
    };
    const onUp = () => {
      this.pointer.down = false;
    };
    const onBlur = () => this.keys.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    this.handlers.push(
      ['keydown', onKeyDown], ['keyup', onKeyUp], ['blur', onBlur],
    );
    this.canvasHandlers = [['pointermove', onMove], ['pointerdown', onDown]];
    this.windowUp = onUp;
  }

  // Steering vector from keys: -1..1 on each axis, normalised.
  steerVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) x += 1;
    if (this.keys.has('arrowup') || this.keys.has('w')) y -= 1;
    if (this.keys.has('arrowdown') || this.keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y, active: x !== 0 || y !== 0 };
  }

  consumeDash() {
    const q = this.dashQueued;
    this.dashQueued = false;
    return q;
  }

  consumeStart() {
    const q = this.startQueued;
    this.startQueued = false;
    return q;
  }

  consumeRestart() {
    const q = this.restartQueued;
    this.restartQueued = false;
    return q;
  }
}
