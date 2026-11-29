// Sandsmith — mouse, touch and keyboard input on the playfield.
// Converts pointer positions to grid cells, draws strokes through the tools,
// and turns keys into toolbar actions. It knows nothing about the world.

import { GRID_W as W, GRID_H as H, BRUSH_KEYS, BRUSH_MATERIALS } from './config.js';

export class Input {
  // hooks: onStroke(x0, y0, x1, y1, erase), onTap(x, y), onWheel(dir),
  //   onSelectMaterial(key), onAction(name) for pause/clear/quake/mute.
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.down = false;
    this.erasing = false;
    this.last = null;

    canvas.addEventListener('pointerdown', (e) => this.press(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', () => this.release());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      hooks.onWheel(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('keydown', (e) => this.key(e));
  }

  cellOf(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * W);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * H);
    return [Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y))];
  }

  press(event) {
    event.preventDefault();
    // Pointer capture keeps the stroke on the canvas if the pointer leaves
    // it mid-drag; some buttons (notably the right one, in some browsers)
    // cannot be captured, so a failure here must not drop the stroke.
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // No capture: the stroke still tracks pointer moves over the canvas.
    }
    const [x, y] = this.cellOf(event);
    this.down = true;
    this.erasing = event.button === 2;
    this.last = [x, y];
    if (this.erasing) this.hooks.onStroke(x, y, x, y, true);
    else this.hooks.onTap(x, y);
  }

  move(event) {
    if (!this.down || !this.last) return;
    const [x, y] = this.cellOf(event);
    const [lx, ly] = this.last;
    if (x === lx && y === ly) return;
    this.hooks.onStroke(lx, ly, x, y, this.erasing);
    this.last = [x, y];
  }

  release() {
    this.down = false;
    this.last = null;
  }

  key(event) {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const k = event.key.toLowerCase();
    const matIndex = BRUSH_KEYS.indexOf(event.key);
    if (matIndex >= 0) {
      this.hooks.onSelectMaterial(BRUSH_MATERIALS[matIndex]);
      return;
    }
    if (k === ' ') {
      event.preventDefault();
      this.hooks.onAction('pause');
    } else if (k === 'c') this.hooks.onAction('clear');
    else if (k === 'q') this.hooks.onAction('quake');
    else if (k === 'e') this.hooks.onAction('eraser');
    else if (k === 's') this.hooks.onAction('spark');
    else if (k === 'b') this.hooks.onAction('bomb');
    else if (k === 'm') this.hooks.onAction('mute');
  }
}
