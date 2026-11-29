// Sandsmith — rendering: the cell grid to canvas, plus screen-space particles
// (sparks, splashes, smoke puffs) and the shockwave ring of the latest blast.
// Empty cells are transparent, so the sky gradient behind the grid shows through.

import { GRID_W as W, GRID_H as H, CELL, MATERIALS } from './config.js';

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
}

// [material id][shade] -> [r, g, b, a]
const PALETTE = MATERIALS.map((m) => {
  const a = m.alpha ?? 255;
  return m.colors.map((c) => hexToRgba(c, a));
});

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cellCanvas = document.createElement('canvas');
    this.cellCanvas.width = W;
    this.cellCanvas.height = H;
    this.cellCtx = this.cellCanvas.getContext('2d');
    this.image = this.cellCtx.createImageData(W, H);
    this.particles = [];
    // Sky gradient, built once.
    const g = this.ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, '#1b2a4a');
    g.addColorStop(0.55, '#27395e');
    g.addColorStop(1, '#3a2f4d');
    this.sky = g;
  }

  spawnBurst(px, py, colors, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x: px, y: py,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - speed * 0.4,
        life: 24 + Math.random() * 20, max: 44,
        size: 2 + Math.random() * 3,
        color: colors[(Math.random() * colors.length) | 0],
      });
    }
  }

  spawnSplash(px, py, color) {
    for (let i = 0; i < 8; i += 1) {
      this.particles.push({
        x: px, y: py,
        vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80,
        life: 14 + Math.random() * 10, max: 24, size: 2, color,
      });
    }
  }

  draw(world) {
    const { ctx, canvas } = this;
    ctx.fillStyle = this.sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Paint the grid into the small buffer, one pixel per cell.
    const data = this.image.data;
    const type = world.type;
    const shade = world.shade;
    const life = world.life;
    for (let i = 0; i < type.length; i += 1) {
      const t = type[i];
      const o = i * 4;
      if (t === 0) {
        data[o + 3] = 0;
        continue;
      }
      // Fire flickers as its life runs down; other cells keep their shade.
      const s = t === 9 ? (life[i] % 4) : shade[i] % PALETTE[t].length;
      const c = PALETTE[t][s];
      data[o] = c[0];
      data[o + 1] = c[1];
      data[o + 2] = c[2];
      data[o + 3] = c[3];
    }
    this.cellCtx.putImageData(this.image, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.cellCanvas, 0, 0, canvas.width, canvas.height);

    // Shockwave ring of the latest blast, fading over ~25 frames.
    const blast = world.lastBlast;
    if (blast && world.frame - blast.frame < 25) {
      const age = (world.frame - blast.frame) / 25;
      const r = blast.radius * CELL * (0.4 + age * 1.6);
      this.ctx.beginPath();
      this.ctx.arc(blast.x * CELL, blast.y * CELL, r, 0, Math.PI * 2);
      this.ctx.strokeStyle = `rgba(255, 220, 120, ${(1 - age) * 0.9})`;
      this.ctx.lineWidth = 3;
      this.ctx.stroke();
    }

    // Particles.
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= 1;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 3.2;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      this.ctx.globalAlpha = Math.min(1, p.life / p.max + 0.25);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    this.ctx.globalAlpha = 1;
  }
}
