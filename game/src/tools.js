// Sandsmith — the player's tools: brushes, eraser, spark, bomb, wind, quake.
// Tools act on the world through its public cell API; they hold no state of
// their own except the current brush material, size and active tool.

import { T } from './config.js';

export const TOOL = {
  BRUSH: 'brush',
  ERASER: 'eraser',
  SPARK: 'spark',
  BOMB: 'bomb',
  WIND_LEFT: 'wind-left',
  WIND_RIGHT: 'wind-right',
  QUAKE: 'quake',
};

export class Tools {
  constructor(world) {
    this.world = world;
    this.active = TOOL.BRUSH;
    this.brushMaterial = 'sand';
    this.brushSize = 1; // index into BRUSH_SIZES
  }

  // Paint the active tool along a stroke from the last cell to this one.
  paint(x0, y0, x1, y1, radius) {
    const w = this.world;
    if (this.active === TOOL.ERASER) {
      w.fillLine(x0, y0, x1, y1, radius, T.EMPTY);
      return;
    }
    if (this.active === TOOL.SPARK) {
      // Spark lights one cell: flammables catch, powder blows.
      const type = w.at(x1, y1);
      if (type === T.POWDER) w.detonate(x1, y1, 7);
      else if (type !== T.EMPTY && type !== T.STONE && type !== T.METAL && type !== T.WATER) {
        w.set(x1, y1, T.FIRE);
      } else if (type === T.EMPTY) {
        w.set(x1, y1, T.FIRE);
      }
      return;
    }
    if (this.active === TOOL.BOMB) {
      w.detonate(x1, y1, 12);
      return;
    }
    const type = T[this.brushMaterial.toUpperCase()];
    w.fillLine(x0, y0, x1, y1, radius, type);
  }

  windLeft() {
    this.world.wind(-1);
  }

  windRight() {
    this.world.wind(1);
  }

  quake() {
    this.world.quake();
  }
}
