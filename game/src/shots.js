// Sandsmith — deterministic screenshot scenes. Each shot builds a scene from a
// seeded world, runs the real simulation forward a fixed number of steps, and
// leaves the frame for the browser to capture. The same seed always gives the
// same frame: screenshots are real renders of the game's own code.

import { T, SHOT_STEPS, SHOT_BURN_STEPS } from './config.js';

// A stone basin with a water pool inside it.
function basin(world, x0, y0, x1, y1) {
  world.fillRect(x0, y1 - 2, x1, y1, T.STONE);
  world.fillRect(x0, y0, x0 + 2, y1, T.STONE);
  world.fillRect(x1 - 2, y0, x1, y1, T.STONE);
  world.fillRect(x0 + 3, y1 - 8, x1 - 3, y1 - 3, T.WATER);
}

// A wooden tower with floors and pillars, on a stone plinth.
function tower(world, x0, top, x1, base) {
  world.fillRect(x0 - 8, base, x1 + 8, base + 4, T.STONE);
  const floors = Math.floor((base - top) / 10);
  for (let f = 0; f < floors; f += 1) {
    const y0 = base - 10 - f * 10;
    world.fillRect(x0, y0, x1, y0 + 2, T.WOOD);
    world.fillRect(x0, y0, x0 + 2, y0 + 10, T.WOOD);
    world.fillRect(x1 - 2, y0, x1, y0 + 10, T.WOOD);
    if (f % 2 === 0) world.fillRect(x0, y0 + 4, x1, y0 + 6, T.WOOD);
  }
  world.fillDisc((x0 + x1) / 2, top - 4, 3, T.WOOD);
}

function ground(world) {
  world.fillRect(0, 122, 255, 127, T.STONE);
  // Rolling sand dunes on the floor.
  world.fillDisc(30, 120, 9, T.SAND);
  world.fillDisc(210, 121, 8, T.SAND);
  world.fillDisc(120, 121, 6, T.SAND);
}

function runSteps(world, n) {
  for (let i = 0; i < n; i += 1) world.step();
}

// The cover: everything at once — a tall burning tower, a second tower
// joined by a metal bridge, a waterfall pouring into a basin, a lava bowl,
// an oil slick, a powder keg and a garden, mid-motion. The fire is lit only
// at the end of staging, so the frame catches the tower still standing with
// flames just catching at its foot.
function stageCover(world) {
  ground(world);
  tower(world, 100, 30, 140, 118);
  tower(world, 178, 58, 206, 118);
  world.fillRect(140, 66, 178, 68, T.METAL);
  world.fillDisc(96, 116, 4, T.POWDER);
  basin(world, 8, 96, 62, 120);
  // A waterfall from a stone spout at the top, pouring into the basin.
  world.fillRect(18, 0, 44, 4, T.STONE);
  world.fillDisc(31, 8, 6, T.WATER);
  world.fillDisc(35, 88, 10, T.WATER);
  world.fillDisc(35, 78, 4, T.OIL);
  // Lava bowl on the right, under the second tower.
  world.fillRect(214, 110, 250, 112, T.STONE);
  world.fillRect(214, 100, 216, 112, T.STONE);
  world.fillRect(248, 100, 250, 112, T.STONE);
  world.fillRect(217, 104, 247, 111, T.LAVA);
  // Garden strip, bottom right.
  world.fillRect(172, 116, 250, 118, T.SAND);
  for (let s = 0; s < 5; s += 1) world.set(180 + s * 12, 115, T.PLANT);
  world.fillRect(160, 60, 168, 66, T.WATER);
  // Sand piles and a powder trail to the tower.
  world.fillDisc(70, 118, 7, T.SAND);
  world.fillDisc(90, 121, 2, T.POWDER);
  world.fillDisc(93, 121, 2, T.POWDER);
  runSteps(world, SHOT_STEPS.cover - SHOT_BURN_STEPS.cover);
  // Light the tower foot and the keg trail, then catch the first flames.
  world.set(102, 116, T.FIRE);
  world.set(138, 116, T.FIRE);
  runSteps(world, SHOT_BURN_STEPS.cover);
}

// Mid-collapse: a tall tower overloaded with a thin sand load, lit at the
// foot after settling, so the frame shows it burning at the base with the
// roof still on and the load starting to sag.
function stageCollapse(world) {
  ground(world);
  tower(world, 100, 28, 156, 118);
  world.fillDisc(104, 116, 4, T.POWDER);
  // A thin sand load on the roof, and a stone bridge to the right with sand.
  world.fillRect(104, 22, 152, 25, T.SAND);
  world.fillDisc(128, 20, 4, T.SAND);
  world.fillRect(170, 90, 250, 92, T.WOOD);
  world.fillDisc(210, 84, 8, T.SAND);
  runSteps(world, SHOT_STEPS.collapse - SHOT_BURN_STEPS.collapse);
  world.set(102, 116, T.FIRE);
  world.set(154, 116, T.FIRE);
  world.quake();
  runSteps(world, SHOT_BURN_STEPS.collapse);
}

// The build: a dam nearly finished, water pouring into the cup behind it,
// with a high tank on a stone platform pouring down into a second basin and
// a wooden scaffold beside the dam, so the frame fills top to bottom.
function stageBuild(world) {
  ground(world);
  // A dam wall going up across a channel, with water held back on the left.
  world.fillRect(40, 60, 42, 122, T.STONE);
  world.fillRect(40, 60, 120, 62, T.STONE);
  world.fillRect(118, 62, 120, 122, T.STONE);
  world.fillRect(44, 66, 116, 100, T.WATER);
  // Wooden planks leaning on the dam, sand piled beside it.
  world.fillRect(124, 96, 126, 118, T.WOOD);
  world.fillRect(128, 100, 130, 118, T.WOOD);
  world.fillDisc(140, 118, 8, T.SAND);
  world.fillDisc(150, 116, 5, T.SAND);
  // A scaffold tower beside the dam.
  world.fillRect(136, 70, 138, 118, T.WOOD);
  world.fillRect(152, 70, 154, 118, T.WOOD);
  world.fillRect(136, 70, 154, 72, T.WOOD);
  world.fillRect(136, 92, 154, 94, T.WOOD);
  // A high tank on a stone platform, leaking through a gap in its floor so
  // a stream pours down into the second basin.
  world.fillRect(150, 28, 205, 32, T.STONE);
  world.fillRect(150, 28, 152, 44, T.STONE);
  world.fillRect(203, 28, 205, 44, T.STONE);
  world.fillRect(150, 42, 196, 44, T.STONE);
  world.fillRect(154, 36, 200, 41, T.WATER);
  basin(world, 180, 96, 232, 120);
  world.fillDisc(206, 88, 5, T.WATER);
  runSteps(world, SHOT_STEPS.build);
}

// The mission: the garden growing and the cup filling at once. The water is
// poured late, so the frame catches the streams mid-air, the cup half full
// and the garden already green under its trellis.
function stageMission(world, missions) {
  ground(world);
  missions.start(world, 'cup');
  missions.start(world, 'garden');
  // A wooden trellis over the garden bed for the plants to climb.
  world.fillRect(174, 84, 176, 114, T.WOOD);
  world.fillRect(246, 84, 248, 114, T.WOOD);
  world.fillRect(174, 84, 248, 86, T.WOOD);
  runSteps(world, SHOT_STEPS.mission - 50);
  // Pour water over the cup from a spout, and over the garden bed.
  world.fillDisc(60, 70, 6, T.WATER);
  world.fillDisc(60, 60, 4, T.WATER);
  world.fillDisc(60, 50, 3, T.WATER);
  world.fillDisc(200, 96, 6, T.WATER);
  world.fillDisc(210, 90, 4, T.WATER);
  runSteps(world, 50);
}

export function stageShot(name, world, missions) {
  if (name === 'collapse') stageCollapse(world);
  else if (name === 'build') stageBuild(world);
  else if (name === 'mission') stageMission(world, missions);
  else stageCover(world);
}
