# NEON DRIVE — BMW Career Edition

A browser-based, single-player 3D arcade racing game foundation. This branch adapts the visual direction of the existing Night Shift: Jaipur project while preserving the original Godot project on the default branch.

## Stack

- React 19 + TypeScript strict + Vite
- Three.js + React Three Fiber + Drei
- React Three Rapier (Rapier WASM)
- Zustand for low-frequency UI/settings state
- Howler.js audio abstraction
- Tailwind CSS v4 Vite plugin
- Vitest unit tests

## Night Shift content reused

The original Night Shift project contains a Pink City Night environment profile, wet-asphalt shader behavior, volumetric streetlight-cone treatment, and low/medium/high rendering controls. This branch ports relevant visual direction into web-native TypeScript/Three.js configuration:

- `src/config/nightShiftTheme.ts` adapts the Pink City Night palette.
- `src/components/scene/Road.tsx` adapts the wet-asphalt roughness and clearcoat response.
- `src/components/Scene.tsx` uses the palette for background, fog and lighting.
- `src/components/scene/CityBlocks.tsx` uses the palette for buildings and streetlight accents.

Original reference files remain on the preserved Night Shift `main` branch. Godot scripts, shaders, scenes, missions, NPC data, Android export settings and Godot CI workflows are not runtime dependencies of this browser game.

## Phase 0 foundation

- Responsive NEON DRIVE title screen and quality settings.
- Procedural city blocks, road and Pink City Night color profile.
- PBR-style wet asphalt with clearcoat/roughness response.
- Procedural Lightformer environment, scene lighting, distance fog and soft shadows.
- Rapier physics provider and static road collision surface.

## Phase 1 — playable driving foundation

- One dynamic Rapier chassis with four raycast suspension wheels.
- Rear-wheel-drive acceleration, front steering, service braking, reverse and handbrake.
- Speed-sensitive steering and a configurable speed limiter.
- Wheel pose and rotation synchronized to Rapier's raycast-wheel state.
- Smooth chase camera with two camera distances.
- Keyboard, standard gamepad axes/triggers and touch/pointer controls.
- Speed, gear, RPM and wheel-contact HUD telemetry.
- Reset and camera-mode controls.

RPM and gear are HUD estimates, not a simulated gearbox. This phase uses a generic original sports-car body, not an official or licensed BMW asset.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Accelerate | W / Arrow Up | Accelerate |
| Brake / reverse | S / Arrow Down | Brake / Reverse |
| Steer | A / D or Arrow Left / Right | Left / Right |
| Handbrake | Space | — |
| Camera | C | Camera button |
| Reset | R | Reset button |

## Install and verify

Requirements: Node.js 20.19+ or 22.12+, npm 10+, and a browser with WebGL 2.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

No package lockfile is fabricated. Generate and review one in a network-enabled environment before adopting `npm ci`.

## Seven visual quality pillars

| Pillar | Current Phase 1 state |
|---|---|
| PBR materials | Vehicle clearcoat and wet-road roughness response |
| Soft shadows | Drei SoftShadows quality-gated |
| HDRI lighting | Procedural Lightformer environment; external HDRI not yet used |
| Planar reflections | Not implemented |
| Volumetric fog | Distance fog only; true volumetric pass not implemented |
| Particle systems | Not implemented |
| Color grading | ACES filmic tone mapping; final grade deferred |

## Later milestones

- Phase 2: drivable circuit geometry, barriers, checkpoints, lap and timer.
- Phase 3: vehicle handling iteration, audio, particles, wet-road reflection and visual polish.
- Phase 4: AI rivals, race ranking and start/finish flow.
- Phase 5: garage, tuning, unlocks and career progression.
- Phase 6: optimization, accessibility, mobile device profiling and release packaging.

See `PHASE1_VERIFICATION.md` for the exact verification ledger and limitations.
