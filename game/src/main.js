// Sandsmith — bootstrap: builds the toolbar and mission panel, runs the
// simulation loop, and stages deterministic screenshot scenes when the page
// is opened with ?shot=<name>&seed=<n>.

import { BRUSH_MATERIALS, BRUSH_SIZES, MATERIAL_BY_KEY, T } from './config.js';
import { World } from './world.js';
import { Tools, TOOL } from './tools.js';
import { MISSIONS, MissionTracker } from './missions.js';
import { Renderer } from './render.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const world = new World((Date.now() % 2147483647) || 7);
const tools = new Tools(world);
const renderer = new Renderer(canvas);
const sound = new Sound();
let missions = new MissionTracker();

let paused = false;
let brushSizeIdx = 1;
let lastTick = 0;

const $ = (id) => document.getElementById(id);
const toastEl = $('toast');
let toastTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function refreshToolbar() {
  document.querySelectorAll('[data-mat]').forEach((b) => {
    b.classList.toggle('active', tools.active === TOOL.BRUSH && tools.brushMaterial === b.dataset.mat);
  });
  document.querySelectorAll('[data-tool]').forEach((b) => {
    b.classList.toggle('active', tools.active === b.dataset.tool);
  });
  $('brush-size').textContent = `Brush ${BRUSH_SIZES[brushSizeIdx]}`;
  $('pause-btn').textContent = paused ? '▶ Resume' : '⏸ Pause';
}

function selectMaterial(key) {
  tools.brushMaterial = key;
  tools.active = TOOL.BRUSH;
  refreshToolbar();
}

function selectTool(name) {
  if (name === TOOL.WIND_LEFT) {
    tools.windLeft();
    toast('Wind blows left');
    return;
  }
  if (name === TOOL.WIND_RIGHT) {
    tools.windRight();
    toast('Wind blows right');
    return;
  }
  if (name === TOOL.QUAKE) {
    tools.quake();
    toast('The ground shakes');
    return;
  }
  tools.active = name;
  refreshToolbar();
}

function updateMissionPanel() {
  for (const state of missions.states) {
    const card = $(`mission-${state.mission.id}`);
    if (!card) continue;
    card.querySelector('.bar i').style.width = `${Math.round(state.progress * 100)}%`;
    card.querySelector('.star').textContent = state.done ? '★' : '☆';
    card.classList.toggle('done', state.done);
  }
  $('mission-count').textContent = `${missions.doneCount} / ${missions.states.length} missions`;
}

function updateHud(fps) {
  $('fps').textContent = fps > 0 ? `${fps} fps` : '— fps';
  const sand = world.countType(T.SAND);
  const water = world.countType(T.WATER);
  const fire = world.countType(T.FIRE);
  const plants = world.countType(T.PLANT);
  $('counts').textContent = `sand ${sand} · water ${water} · fire ${fire} · plants ${plants}`;
  $('paused-badge').style.display = paused ? '' : 'none';
}

// ---- wire the toolbar ------------------------------------------------------

document.querySelectorAll('[data-mat]').forEach((b) => {
  b.addEventListener('click', () => selectMaterial(b.dataset.mat));
});
document.querySelectorAll('[data-tool]').forEach((b) => {
  b.addEventListener('click', () => selectTool(b.dataset.tool));
});
document.querySelectorAll('[data-setup]').forEach((b) => {
  b.addEventListener('click', () => {
    const mission = MISSIONS.find((m) => m.id === b.dataset.setup);
    missions.start(world, b.dataset.setup);
    updateMissionPanel();
    toast(`Mission set up: ${mission.name}`);
  });
});
$('brush-size').addEventListener('click', () => {
  brushSizeIdx = (brushSizeIdx + 1) % BRUSH_SIZES.length;
  refreshToolbar();
});
$('pause-btn').addEventListener('click', () => {
  paused = !paused;
  refreshToolbar();
  updateHud(lastFps);
});
$('clear-btn').addEventListener('click', () => {
  world.clear();
  missions = new MissionTracker();
  updateMissionPanel();
  toast('World cleared');
});
$('sound-btn').addEventListener('click', () => {
  const muted = sound.toggleMute();
  $('sound-btn').textContent = muted ? '🔇 Muted' : '🔊 Sound';
});

// ---- pointer input ---------------------------------------------------------

new Input(canvas, {
  onStroke(x0, y0, x1, y1, erase) {
    const radius = BRUSH_SIZES[brushSizeIdx];
    if (erase) world.fillLine(x0, y0, x1, y1, radius, T.EMPTY);
    else tools.paint(x0, y0, x1, y1, radius);
    const now = performance.now();
    if (now - lastTick > 70) {
      lastTick = now;
      sound.tick();
    }
  },
  onTap(x, y) {
    const radius = BRUSH_SIZES[brushSizeIdx];
    tools.paint(x, y, x, y, radius);
    sound.tick();
  },
  onWheel(dir) {
    brushSizeIdx = (brushSizeIdx + dir + BRUSH_SIZES.length) % BRUSH_SIZES.length;
    refreshToolbar();
  },
  onSelectMaterial(key) {
    selectMaterial(key);
  },
  onAction(name) {
    if (name === 'pause') {
      paused = !paused;
      refreshToolbar();
      updateHud(lastFps);
    } else if (name === 'clear') {
      world.clear();
      missions = new MissionTracker();
      updateMissionPanel();
    } else if (name === 'quake') {
      tools.quake();
      toast('The ground shakes');
    } else if (name === 'eraser') selectTool(TOOL.ERASER);
    else if (name === 'spark') selectTool(TOOL.SPARK);
    else if (name === 'bomb') selectTool(TOOL.BOMB);
    else if (name === 'mute') {
      const muted = sound.toggleMute();
      $('sound-btn').textContent = muted ? '🔇 Muted' : '🔊 Sound';
    }
  },
});

// ---- the loop --------------------------------------------------------------

let frames = 0;
let lastFps = 60;
let lastHud = performance.now();

function frame(now) {
  if (!paused) {
    world.step();
    for (const event of world.events) {
      if (event.kind === 'explosion') {
        sound.boom();
        renderer.spawnBurst(event.x * 5, event.y * 5, ['#ffdd33', '#ff9a1f', '#ff5a1f', '#888888'], 26, 260);
      }
    }
    world.events.length = 0;
    const finished = missions.update(world);
    for (const id of finished) {
      const mission = MISSIONS.find((m) => m.id === id);
      sound.chime();
      toast(`Mission complete: ${mission.name} ★`);
    }
    updateMissionPanel();
  }
  renderer.draw(world);
  frames += 1;
  if (now - lastHud >= 500) {
    lastFps = Math.round((frames * 1000) / (now - lastHud));
    frames = 0;
    lastHud = now;
    updateHud(lastFps);
  }
  requestAnimationFrame(frame);
}

// ---- screenshot scenes -----------------------------------------------------

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 7);
  world.reset(seed);
  stageShot(shot, world, missions);
  missions.update(world);
  updateMissionPanel();
  renderer.draw(world);
  updateHud(0);
  refreshToolbar();
  window.__shotReady = true;
} else {
  // Free play opens on a small starter scene so the canvas is never empty.
  world.fillRect(0, 122, 255, 127, T.STONE);
  world.fillDisc(30, 120, 9, T.SAND);
  world.fillDisc(210, 121, 8, T.SAND);
  refreshToolbar();
  updateMissionPanel();
  requestAnimationFrame(frame);
}
