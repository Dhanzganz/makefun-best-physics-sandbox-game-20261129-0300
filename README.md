[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dhanzganz/makefun-best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dhanzganz/makefun-best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

# Sandsmith — Physics Sandbox

An original 2D falling-sand physics sandbox that runs offline in a desktop
browser from static files. Paint with **10 materials** (sand, water, oil,
wood, stone, metal, gunpowder, acid, lava, seed) and bend the world with
tools: **Eraser, Spark, Bomb, Wind, Quake**. Fourteen materials interact:
sand piles and sinks in water, oil floats and burns, lava boils water to
steam and turns to stone, acid eats metal, gunpowder chains into explosions,
and seeds grow into plants when watered.

Beyond free play there are **three missions** with live progress bars —
*Burn the Tower*, *Fill the Cup*, *Grow a Garden* — plus a shockwave ring,
particles, synthesized sound effects, and an FPS / cell-count HUD.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Drag to paint, right-drag to erase, mouse wheel changes brush size,
`1–0` pick a material, `Space` pauses, `C` clears, `Q` quakes.

## How it is built

Plain HTML, CSS and JavaScript — no libraries, no build step, no network.
The simulation is a cellular automaton in `game/src/world.js` (one step per
frame, seeded RNG, frame-stamped cells so nothing moves twice), split into
one file per job: `config.js` (materials), `rng.js`, `world.js`, `tools.js`,
`missions.js`, `render.js`, `audio.js`, `input.js`, `shots.js`, `main.js`.

Screenshot scenes are deterministic: opening the game with
`?shot=cover|collapse|build|mission&seed=7` stages a scene from the seed,
runs the real simulation forward a fixed number of steps, and leaves the
frame for capture — the screenshots in `screenshots/` are real renders of
the game's own code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the kit's vendored library
(`vendor/makefun-game.ts`).

Entry for the [make.fun physics sandbox bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
