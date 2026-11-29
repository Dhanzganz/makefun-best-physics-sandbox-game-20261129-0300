// Sandsmith — grid constants and the material table.
// One cell is 5 screen pixels; the playfield is 256 x 128 cells (1280 x 640 px).
// Every material's behaviour is read from this table by world.js, so adding a
// material means adding one row here plus its update rule there.

export const GRID_W = 256;
export const GRID_H = 128;
export const CELL = 5;
export const CANVAS_W = GRID_W * CELL;
export const CANVAS_H = GRID_H * CELL;

// Cell type ids. Keep EMPTY at 0: the grid arrays start zeroed.
export const T = {
  EMPTY: 0,
  SAND: 1,
  WATER: 2,
  OIL: 3,
  WOOD: 4,
  STONE: 5,
  METAL: 6,
  POWDER: 7,
  ACID: 8,
  FIRE: 9,
  STEAM: 10,
  LAVA: 11,
  PLANT: 12,
  SMOKE: 13,
};

// Behaviour kinds the stepper understands.
export const KIND = {
  EMPTY: 'empty',
  POWDER: 'powder',
  LIQUID: 'liquid',
  SOLID: 'solid',
  GAS: 'gas',
  FLAME: 'flame',
};

// Density decides sinking: a heavier powder or liquid swaps with a lighter
// liquid below it (sand sinks in water, oil floats on it).
export const MATERIALS = [
  { id: T.EMPTY, key: 'empty', name: 'Empty', kind: KIND.EMPTY, density: 0, colors: ['#00000000'] },
  { id: T.SAND, key: 'sand', name: 'Sand', kind: KIND.POWDER, density: 30, colors: ['#e8c15a', '#dcb34a', '#f0cf6e', '#d9a83e'] },
  { id: T.WATER, key: 'water', name: 'Water', kind: KIND.LIQUID, density: 20, colors: ['#2f7fe0', '#2a72c9', '#3a8fe8', '#2568b8'], alpha: 215 },
  { id: T.OIL, key: 'oil', name: 'Oil', kind: KIND.LIQUID, density: 10, colors: ['#4a3421', '#3d2b1a', '#5a4028', '#33240f'], alpha: 235, flammable: 0.12 },
  { id: T.WOOD, key: 'wood', name: 'Wood', kind: KIND.SOLID, density: 99, colors: ['#8a5a2b', '#7a4e24', '#9c6a33', '#6e4520'], flammable: 0.08 },
  { id: T.STONE, key: 'stone', name: 'Stone', kind: KIND.SOLID, density: 99, colors: ['#8d8d94', '#7d7d84', '#9a9aa1', '#75757c'] },
  { id: T.METAL, key: 'metal', name: 'Metal', kind: KIND.SOLID, density: 99, colors: ['#b8bcc4', '#a8adb6', '#c8ccd4', '#98a0aa'] },
  { id: T.POWDER, key: 'powder', name: 'Gunpowder', kind: KIND.POWDER, density: 30, colors: ['#3a3a3f', '#2e2e33', '#46464c', '#242428'], flammable: 1 },
  { id: T.ACID, key: 'acid', name: 'Acid', kind: KIND.LIQUID, density: 20, colors: ['#7ee83a', '#6bd42e', '#8df24d', '#5cc424'], alpha: 225 },
  { id: T.FIRE, key: 'fire', name: 'Fire', kind: KIND.FLAME, density: 0, colors: ['#ffdd33', '#ff9a1f', '#ff5a1f', '#ffec66'] },
  { id: T.STEAM, key: 'steam', name: 'Steam', kind: KIND.GAS, density: 0, colors: ['#cfd8e3', '#bcc8d6', '#dde5ee'], alpha: 120 },
  { id: T.LAVA, key: 'lava', name: 'Lava', kind: KIND.LIQUID, density: 25, colors: ['#ff6a00', '#ff8c1a', '#e84e00', '#ffb347'], flammable: 0 },
  { id: T.PLANT, key: 'plant', name: 'Seed', kind: KIND.SOLID, density: 99, colors: ['#3fae4a', '#359c40', '#4cbf58', '#2f8f38'], flammable: 0.06 },
  { id: T.SMOKE, key: 'smoke', name: 'Smoke', kind: KIND.GAS, density: 0, colors: ['#6a6a6e', '#5a5a5e', '#7a7a7e'], alpha: 110 },
];

export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));
export const MATERIAL_BY_KEY = new Map(MATERIALS.map((m) => [m.key, m]));

// The palette the toolbar offers, in order. Fire and steam are tools of the
// world, not brushes: fire comes from the Spark tool, steam from lava + water.
export const BRUSH_MATERIALS = ['sand', 'water', 'oil', 'wood', 'stone', 'metal', 'powder', 'acid', 'lava', 'plant'];

// Keyboard shortcuts for the brush materials, in toolbar order.
export const BRUSH_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

// Brush radii in cells, cycled with the mouse wheel or the size button.
export const BRUSH_SIZES = [1, 3, 6, 11];

// How many simulation steps a shot scene runs before its frame is taken.
// Cover and collapse run in two phases: settle first, then light the fire,
// so the frame catches the tower still standing with flames just catching.
export const SHOT_STEPS = { cover: 175, collapse: 145, build: 140, mission: 170 };
export const SHOT_BURN_STEPS = { cover: 35, collapse: 55 };
