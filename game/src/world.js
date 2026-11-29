// Sandsmith — the cellular world: a grid of materials that fall, flow, burn,
// dissolve and explode. One step() advances the whole grid once. All randomness
// comes from the world's own seeded generator, so a seeded world replays exactly.

import { GRID_W as W, GRID_H as H, T, KIND, MATERIAL_BY_ID } from './config.js';
import { makeRng } from './rng.js';

const N = W * H;

export class World {
  constructor(seed) {
    this.rng = makeRng(seed >>> 0 || 1);
    this.type = new Uint8Array(N);
    this.life = new Uint8Array(N);
    this.shade = new Uint8Array(N);
    this.stamp = new Uint32Array(N);
    this.frame = 0;
    // Events the frame's step produced (explosions), read by main.js for
    // sound and particles, then cleared.
    this.events = [];
    // Last blast, kept for the renderer to draw a shockwave ring.
    this.lastBlast = null;
  }

  index(x, y) {
    return y * W + x;
  }

  inside(x, y) {
    return x >= 0 && x < W && y >= 0 && y < H;
  }

  // Outside the grid counts as stone: nothing falls out of the world.
  at(x, y) {
    if (!this.inside(x, y)) return T.STONE;
    return this.type[this.index(x, y)];
  }

  set(x, y, type, life = 0) {
    if (!this.inside(x, y)) return;
    const i = this.index(x, y);
    this.type[i] = type;
    this.life[i] = life;
    this.shade[i] = this.rng.int(4);
    if (type === T.FIRE) this.life[i] = life || 25 + this.rng.int(25);
    if (type === T.STEAM) this.life[i] = life || 60 + this.rng.int(60);
    if (type === T.SMOKE) this.life[i] = life || 50 + this.rng.int(60);
  }

  clear() {
    this.type.fill(0);
    this.life.fill(0);
    this.shade.fill(0);
    this.events.length = 0;
    this.lastBlast = null;
  }

  reset(seed) {
    this.rng = makeRng(seed >>> 0 || 1);
    this.clear();
    this.frame = 0;
  }

  // Move the cell at (x, y) to (x + dx, y + dy) when the target is empty or a
  // lighter liquid the mover can sink through. Returns true when it moved.
  tryMove(x, y, dx, dy) {
    const nx = x + dx;
    const ny = y + dy;
    if (!this.inside(nx, ny)) return false;
    const i = this.index(x, y);
    const j = this.index(nx, ny);
    if (this.stamp[j] === this.frame) return false;
    const mover = MATERIAL_BY_ID.get(this.type[i]);
    const target = this.type[j];
    if (target === T.EMPTY) {
      this.swapCells(i, j);
      return true;
    }
    const targetMat = MATERIAL_BY_ID.get(target);
    if (targetMat.kind === KIND.LIQUID && mover.density > targetMat.density) {
      this.swapCells(i, j);
      return true;
    }
    return false;
  }

  swapCells(i, j) {
    const t = this.type[i]; this.type[i] = this.type[j]; this.type[j] = t;
    const l = this.life[i]; this.life[i] = this.life[j]; this.life[j] = l;
    const s = this.shade[i]; this.shade[i] = this.shade[j]; this.shade[j] = s;
    this.stamp[i] = this.frame;
    this.stamp[j] = this.frame;
  }

  // Fill a disc of cells with a material (brushes, blasts, scene staging).
  fillDisc(cx, cy, radius, type) {
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= radius * radius) {
          this.set(x, y, type);
        }
      }
    }
  }

  fillRect(x0, y0, x1, y1, type) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += 1) {
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) {
        this.set(x, y, type);
      }
    }
  }

  // A line of cells between two points (brush strokes).
  fillLine(x0, y0, x1, y1, radius, type) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s += 1) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      this.fillDisc(x, y, radius, type);
    }
  }

  countType(type) {
    let n = 0;
    for (let i = 0; i < N; i += 1) if (this.type[i] === type) n += 1;
    return n;
  }

  countInRect(type, x0, y0, x1, y1) {
    let n = 0;
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y += 1) {
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x += 1) {
        if (this.type[this.index(x, y)] === type) n += 1;
      }
    }
    return n;
  }

  // ---- explosions ---------------------------------------------------------

  detonate(cx, cy, radius) {
    this.events.push({ kind: 'explosion', x: cx, y: cy, radius });
    this.lastBlast = { x: cx, y: cy, radius, frame: this.frame };
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > radius || !this.inside(x, y)) continue;
        const i = this.index(x, y);
        const type = this.type[i];
        if (type === T.EMPTY) continue;
        if (type === T.STONE || type === T.METAL) {
          if (this.rng.chance(0.5)) continue;
        }
        if (d < radius * 0.45) {
          this.set(x, y, T.FIRE);
        } else if (d < radius * 0.7) {
          this.set(x, y, this.rng.chance(0.5) ? T.FIRE : T.SMOKE);
        } else {
          this.set(x, y, T.EMPTY);
        }
      }
    }
    // Chain: powder caught in the blast goes off too, one step later.
    for (let y = Math.floor(cy - radius - 2); y <= Math.ceil(cy + radius + 2); y += 1) {
      for (let x = Math.floor(cx - radius - 2); x <= Math.ceil(cx + radius + 2); x += 1) {
        if (this.at(x, y) === T.POWDER && this.rng.chance(0.6)) {
          this.set(x, y, T.FIRE);
        }
      }
    }
  }

  // A quake shears the world sideways: loose material is shoved one cell in
  // a random direction, row by row, which pushes a settled pile's edges out
  // and leaves overhangs that collapse on the steps that follow. Several
  // shear-and-settle rounds slump a tall pile flat.
  quake() {
    for (let round = 0; round < 6; round += 1) {
      this.frame += 1;
      const dir = this.rng.chance(0.5) ? 1 : -1;
      for (let y = H - 1; y >= 0; y -= 1) {
        const xs = [];
        for (let x = 0; x < W; x += 1) xs.push(x);
        if (dir > 0) xs.reverse();
        for (const x of xs) {
          const i = this.index(x, y);
          if (this.stamp[i] === this.frame) continue;
          const mat = MATERIAL_BY_ID.get(this.type[i]);
          if (mat.kind !== KIND.POWDER && mat.kind !== KIND.LIQUID) continue;
          if (!this.rng.chance(0.6)) continue;
          const nx = x + dir;
          if (!this.inside(nx, y)) continue;
          const j = this.index(nx, y);
          if (this.stamp[j] === this.frame) continue;
          const nmat = MATERIAL_BY_ID.get(this.type[j]);
          if (this.type[j] === T.EMPTY || nmat.kind === KIND.POWDER || nmat.kind === KIND.LIQUID) {
            this.swapCells(i, j);
          }
        }
      }
      for (let s = 0; s < 2; s += 1) this.step();
    }
  }

  // A gust shoves loose material sideways across the whole world.
  wind(dir) {
    for (let y = H - 1; y >= 0; y -= 1) {
      const xs = dir > 0 ? [...Array(W).keys()].reverse() : [...Array(W).keys()];
      for (const x of xs) {
        const i = this.index(x, y);
        const mat = MATERIAL_BY_ID.get(this.type[i]);
        if (mat.kind !== KIND.POWDER && mat.kind !== KIND.LIQUID && mat.kind !== KIND.GAS) continue;
        if (!this.rng.chance(0.6)) continue;
        this.tryMove(x, y, dir, 0);
      }
    }
  }

  // ---- the step -----------------------------------------------------------

  step() {
    this.frame += 1;
    const leftToRight = this.frame % 2 === 0;
    for (let y = H - 1; y >= 0; y -= 1) {
      for (let xi = 0; xi < W; xi += 1) {
        const x = leftToRight ? xi : W - 1 - xi;
        const i = this.index(x, y);
        if (this.stamp[i] === this.frame) continue;
        const type = this.type[i];
        if (type === T.EMPTY) continue;
        const mat = MATERIAL_BY_ID.get(type);
        if (mat.kind === KIND.POWDER) this.stepPowder(x, y, i, type);
        else if (mat.kind === KIND.LIQUID) this.stepLiquid(x, y, i, type);
        else if (mat.kind === KIND.FLAME) this.stepFire(x, y, i);
        else if (mat.kind === KIND.GAS) this.stepGas(x, y, i, type);
        else if (type === T.PLANT) this.stepPlant(x, y, i);
      }
    }
  }

  stepPowder(x, y, i, type) {
    const dir = this.rng.chance(0.5) ? 1 : -1;
    if (this.tryMove(x, y, 0, 1)) return;
    if (this.tryMove(x, y, dir, 1)) return;
    if (this.tryMove(x, y, -dir, 1)) return;
    this.stamp[i] = this.frame;
  }

  stepLiquid(x, y, i, type) {
    // Lava creeps: it only spreads sideways every third frame.
    const slow = type === T.LAVA && this.frame % 3 !== 0;
    if (this.tryMove(x, y, 0, 1)) return;
    const dir = this.rng.chance(0.5) ? 1 : -1;
    if (this.tryMove(x, y, dir, 1)) return;
    if (this.tryMove(x, y, -dir, 1)) return;
    if (!slow) {
      // Dispersion: run sideways across a clear stretch, up to 4 cells.
      for (let d = 1; d <= 4; d += 1) {
        const nx = x + dir * d;
        if (!this.inside(nx, y) || this.type[this.index(nx, y)] !== T.EMPTY) break;
        if (d === 4 || this.rng.chance(0.5)) {
          if (this.tryMove(x, y, dir * d, 0)) return;
          break;
        }
      }
      if (this.tryMove(x, y, -dir, 0)) return;
    }
    if (type === T.LAVA) this.lavaContacts(x, y);
    if (type === T.ACID) this.acidContacts(x, y);
    this.stamp[i] = this.frame;
  }

  lavaContacts(x, y) {
    // Lava touching water turns to stone and boils the water to steam.
    // Lava touching anything flammable sets it alight.
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inside(nx, ny)) continue;
      const ntype = this.type[this.index(nx, ny)];
      if (ntype === T.WATER) {
        this.set(x, y, T.STONE);
        this.set(nx, ny, T.STEAM);
        return;
      }
      const nmat = MATERIAL_BY_ID.get(ntype);
      if (nmat.flammable && this.rng.chance(nmat.flammable * 2)) {
        if (ntype === T.POWDER) this.detonate(nx, ny, 7);
        else this.set(nx, ny, T.FIRE);
      }
    }
  }

  acidContacts(x, y) {
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inside(nx, ny)) continue;
      const ntype = this.type[this.index(nx, ny)];
      if (ntype === T.WATER && this.rng.chance(0.03)) {
        this.set(x, y, T.WATER);
        return;
      }
      if (ntype === T.METAL && this.rng.chance(0.06)) {
        this.set(nx, ny, T.EMPTY);
        if (this.rng.chance(0.5)) this.set(x, y, T.EMPTY);
        return;
      }
      if (ntype === T.WOOD && this.rng.chance(0.006)) {
        this.set(nx, ny, T.EMPTY);
        return;
      }
      if (ntype === T.STONE && this.rng.chance(0.002)) {
        this.set(nx, ny, T.EMPTY);
        return;
      }
    }
  }

  stepFire(x, y, i) {
    this.life[i] -= 1;
    if (this.life[i] <= 0) {
      this.set(x, y, this.rng.chance(0.25) ? T.SMOKE : T.EMPTY);
      this.stamp[i] = this.frame;
      return;
    }
    // Spread first, while the flame is still touching fuel: a flame that
    // rises away before spreading would never catch anything alight. And a
    // flame with fuel beside it clings to it instead of rising: flames rise
    // only once there is nothing left to burn here.
    let hasFuel = false;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inside(nx, ny)) continue;
      const ntype = this.type[this.index(nx, ny)];
      const nmat = MATERIAL_BY_ID.get(ntype);
      if (!nmat.flammable) continue;
      hasFuel = true;
      if (!this.rng.chance(nmat.flammable)) continue;
      if (ntype === T.POWDER) this.detonate(nx, ny, 7);
      else this.set(nx, ny, T.FIRE);
    }
    // Then lick upward, only when there is no fuel left beside it.
    if (!hasFuel && this.rng.chance(0.5)) {
      const dir = this.rng.chance(0.5) ? 1 : -1;
      if (this.tryMove(x, y, dir, -1)) return;
      if (this.tryMove(x, y, 0, -1)) return;
    }
    this.stamp[i] = this.frame;
  }

  stepGas(x, y, i, type) {
    this.life[i] -= 1;
    if (this.life[i] <= 0) {
      if (type === T.STEAM && this.rng.chance(0.2)) this.set(x, y, T.WATER);
      else this.set(x, y, T.EMPTY);
      this.stamp[i] = this.frame;
      return;
    }
    const dir = this.rng.chance(0.5) ? 1 : -1;
    if (this.tryMove(x, y, dir, -1)) return;
    if (this.tryMove(x, y, 0, -1)) return;
    if (this.tryMove(x, y, dir, 0)) return;
    this.stamp[i] = this.frame;
  }

  stepPlant(x, y, i) {
    // A seed grows when water touches it, spreading into empty cells.
    let waterNear = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (this.at(nx, ny) === T.WATER) waterNear = [nx, ny];
    }
    if (waterNear && this.rng.chance(0.05)) {
      // Try the neighbouring spots in a random order and take the first
      // empty one, so a plant ringed by water still finds room to grow.
      const spots = [[0, -1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, 1]];
      for (let s = spots.length - 1; s > 0; s -= 1) {
        const k = this.rng.int(s + 1);
        [spots[s], spots[k]] = [spots[k], spots[s]];
      }
      for (const [dx, dy] of spots) {
        const nx = x + dx;
        const ny = y + dy;
        if (this.inside(nx, ny) && this.type[this.index(nx, ny)] === T.EMPTY) {
          this.set(nx, ny, T.PLANT);
          if (this.rng.chance(0.15)) this.set(waterNear[0], waterNear[1], T.EMPTY);
          break;
        }
      }
    }
    this.stamp[i] = this.frame;
  }
}
