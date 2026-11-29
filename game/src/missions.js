// Sandsmith — missions: three goals beyond free play. Each mission can set up
// its own scene (tower, cup, garden) and reports progress from 0 to 1 by
// counting cells in the world. Completing one earns a star and a chime.

import { GRID_W as W, GRID_H as H, T } from './config.js';

function towerRect() {
  return { x0: 108, y0: 58, x1: 148, y1: 118 };
}

function cupRect() {
  return { x0: 44, y0: 92, x1: 76, y1: 116 };
}

export const MISSIONS = [
  {
    id: 'tower',
    name: 'Burn the Tower',
    hint: 'Build or spark the wooden tower until it is ash.',
    setup(world) {
      const r = towerRect();
      // A wooden tower on a stone plinth, with a powder keg at its foot.
      world.fillRect(100, 118, 156, 122, T.STONE);
      for (let floor = 0; floor < 6; floor += 1) {
        const y0 = 112 - floor * 10;
        world.fillRect(110, y0, 146, y0 + 2, T.WOOD);
        world.fillRect(110, y0, 112, y0 + 10, T.WOOD);
        world.fillRect(144, y0, 146, y0 + 10, T.WOOD);
        if (floor % 2 === 0) world.fillRect(110, y0 + 4, 146, y0 + 6, T.WOOD);
      }
      world.fillDisc(128, 54, 3, T.WOOD);
      world.fillDisc(104, 116, 4, T.POWDER);
      this.totalWood = world.countInRect(T.WOOD, r.x0, r.y0, r.x1, r.y1);
    },
    progress(world) {
      const r = towerRect();
      if (!this.totalWood) return 0;
      const left = world.countInRect(T.WOOD, r.x0, r.y0, r.x1, r.y1);
      return Math.min(1, 1 - left / this.totalWood);
    },
    doneAt: 0.8,
  },
  {
    id: 'cup',
    name: 'Fill the Cup',
    hint: 'Paint water into the stone cup until it holds 120 drops.',
    setup(world) {
      const r = cupRect();
      // A stone U-cup; the player pours water in from above.
      world.fillRect(r.x0, r.y1 - 2, r.x1, r.y1, T.STONE);
      world.fillRect(r.x0, r.y0, r.x0 + 2, r.y1, T.STONE);
      world.fillRect(r.x1 - 2, r.y0, r.x1, r.y1, T.STONE);
      world.fillRect(r.x0 - 14, r.y0 - 26, r.x0 - 12, r.y0, T.STONE);
      world.fillRect(r.x0 - 14, r.y0 - 26, r.x1 + 14, r.y0 - 24, T.STONE);
    },
    progress(world) {
      const r = cupRect();
      const water = world.countInRect(T.WATER, r.x0 + 3, r.y0 + 1, r.x1 - 3, r.y1 - 3);
      return Math.min(1, water / 120);
    },
    doneAt: 1,
  },
  {
    id: 'garden',
    name: 'Grow a Garden',
    hint: 'Plant seeds on the soil and water them until 80 leaves grow.',
    setup(world) {
      // A soil bed with six seeds, and a water drop above it that falls
      // straight onto the bed and spreads around the seeds.
      world.fillRect(170, 116, 250, 122, T.STONE);
      world.fillRect(172, 114, 248, 116, T.SAND);
      for (let s = 0; s < 6; s += 1) {
        world.set(180 + s * 12, 113, T.PLANT);
      }
      world.fillDisc(210, 100, 6, T.WATER);
      world.fillDisc(200, 94, 4, T.WATER);
    },
    progress(world) {
      const plants = world.countInRect(T.PLANT, 170, 90, 252, 116);
      return Math.min(1, plants / 80);
    },
    doneAt: 1,
  },
];

export class MissionTracker {
  constructor() {
    this.states = MISSIONS.map((m) => ({ mission: m, progress: 0, done: false }));
  }

  // Run one mission's setup on the world and reset its progress.
  start(world, id) {
    const state = this.states.find((s) => s.mission.id === id);
    if (!state) return;
    state.mission.setup(world);
    state.progress = 0;
    state.done = false;
  }

  // Recompute every mission's progress; returns the ids that just completed.
  update(world) {
    const finished = [];
    for (const state of this.states) {
      if (state.done) continue;
      state.progress = state.mission.progress(world);
      if (state.progress >= state.mission.doneAt) {
        state.done = true;
        state.progress = 1;
        finished.push(state.mission.id);
      }
    }
    return finished;
  }

  get doneCount() {
    return this.states.filter((s) => s.done).length;
  }
}
