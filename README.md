# NEON DRIVE — BMW Career Edition

A browser-based 3D arcade racing game with a player-controlled car and three physics-driven AI rivals. This branch adapts the visual direction of the existing Night Shift: Jaipur project while preserving the original Godot project on the default branch.

## Stack

- React 19 + TypeScript strict + Vite
- Three.js + React Three Fiber + Drei
- React Three Rapier (Rapier WASM)
- Zustand for low-frequency UI/settings state
- Howler.js audio abstraction
- Tailwind CSS v4 Vite plugin
- Vitest unit tests

## Night Shift content reused

The original Night Shift project contains a Pink City Night environment profile, wet-asphalt shader behavior, volumetric streetlight-cone treatment, and low/medium/high rendering controls. This branch ports relevant visual direction into web-native TypeScript/Three.js configuration.

- `src/config/nightShiftTheme.ts` adapts the Pink City Night palette.
- `src/components/scene/Road.tsx` provides the night-ground backdrop.
- `src/components/scene/CircuitTrack.tsx` builds the closed circuit and static Rapier collision mesh.
- `src/components/Scene.tsx` owns lighting, physics, the circuit and the player vehicle.

Godot source, missions, NPC data, Android export settings and Godot CI are preserved on the original repository default branch and are not runtime dependencies of this browser game.

## Phase 0 foundation

- Responsive NEON DRIVE title screen and quality settings.
- Procedural Pink City Night visual identity.
- PBR-style wet-road response, procedural Lightformer environment, distance fog and soft shadows.
- Rapier physics provider and static collision world.

## Phase 1 — player driving

- Dynamic Rapier chassis with four raycast suspension wheels.
- Rear-wheel drive, front steering, service braking, reverse and handbrake.
- Speed-sensitive steering, wheel animation and smooth chase camera.
- Keyboard, standard gamepad axes/triggers and touch/pointer controls.
- Speed, gear, RPM and wheel-contact telemetry.

Gear and RPM are HUD estimates, not a simulated gearbox. The player vehicle is generic original geometry, not an official or licensed BMW asset.

## Phase 2 — closed-circuit race loop

- Closed Catmull–Rom spline circuit with generated road mesh and continuous barrier walls.
- Fixed Rapier triangle-mesh collision for the road and boundaries; a lower recovery floor prevents an endless fall.
- Visible start/finish gantry and three sequential checkpoints.
- Forward-direction gate crossing with lateral-bound checks.
- Three-lap timing state machine, elapsed time, last lap, best lap and finish state.
- Reset returns both the vehicle and race timing to the ready state.
- Race HUD and mobile layout.

The circuit geometry uses one static triangle mesh rather than hundreds of separate rigid bodies. Lap progression is based on crossing the expected gate in order, not just proximity to a checkpoint.

## Phase 4 — AI rivals and race order

- Three deterministic rival cars share the existing Rapier raycast-vehicle physics model; each has its own dynamic chassis, suspension rays, steering and wheel visuals.
- A seeded grid uses fixed spline progress and lane offsets so every race starts reproducibly.
- Rivals follow the closed Catmull–Rom centerline with look-ahead steering, lane targets and curvature-aware speed reduction/braking.
- Each rival has independent start-line, ordered-checkpoint, lap and finish state; the race remains a three-lap event.
- A live four-car leaderboard ranks active racers by lap plus spline progress and resolves finished-car ties by finish time.
- Pressing the existing reset control restarts the player and all rivals as one race session.
- AI decisions run from refs and the physics-step hook; per-frame driving state is not stored in Zustand or React state.

Phase 4 boundaries: this is spline-following circuit AI, not traffic simulation. Dynamic overtaking, collision avoidance, rubber-banding, strategic blocking, damage and career rewards are not implemented. The original generic car geometry is retained; no licensed vehicle model is claimed.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Accelerate | W / Arrow Up | Accelerate |
| Brake / reverse | S / Arrow Down | Brake / Reverse |
| Steer | A / D or Arrow Left / Right | Left / Right |
| Handbrake | Space | — |
| Camera | C | Camera button |
| Reset vehicle and lap timer | R | Reset button |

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

| Pillar | Current Phase 2 state |
|---|---|
| PBR materials | Automotive clearcoat, wet-road response and track surface material |
| Soft shadows | Drei SoftShadows, quality-gated |
| HDRI lighting | Procedural Lightformer environment; external HDRI not yet used |
| Planar reflections | Not implemented |
| Volumetric fog | Distance fog only |
| Particle systems | Not implemented |
| Color grading | ACES filmic tone mapping; final grade deferred |

## Later milestones

- Phase 3: still pending — track-handling pass, audio, particles, bounded wet-road reflections and stronger visual polish.
- Phase 4: implemented on this feature branch — three spline-following AI rivals, independent lap/checkpoint state and a live four-car leaderboard.
- Phase 5: garage, tuning, unlocks and career progression.
- Phase 6: optimization, accessibility, mobile device profiling and release packaging.

See `PHASE2_VERIFICATION.md` for the exact checks and remaining device-level validation.
