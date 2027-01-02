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

## Phase 3 — handling, audio and wet-night visual pass

- Vehicle dynamics now accept bounded performance modifiers for engine force, maximum speed, tire grip and steering authority; Phase 5 garage tuning consumes the same interface.
- Ground and the main circuit asphalt mesh use deterministic procedural albedo, roughness and tangent-space normal textures. Albedo is tagged sRGB; roughness and normal data remain linear.
- A single bounded Three.js `Reflector` puddle patch is enabled on medium/high quality. Low quality disables the reflection pass.
- Rain uses one pooled `THREE.Points` buffer with deterministic initial positions and a quality-bounded particle count. It is CPU-updated in-place, not a GPU particle simulation.
- Engine tone is synthesized with Web Audio oscillators after the user starts a race; it uses no third-party sound samples and can be muted.
- Existing ACES filmic tone mapping, procedural Lightformer lighting and quality-gated soft shadows remain active.

Phase 3 limits: this is a visual/handling backfill, not a full seven-pillar sign-off. No external HDRI image is included; there is no depth-aware raymarched volumetric fog or final LUT color-grade pass. The rain field is pooled CPU-updated points, not a GPU particle framework. The bounded reflector runs every render at a capped 256/384 texture resolution on medium/high and still requires representative-device profiling.

## Phase 4 — AI rivals and race order

- Three deterministic rival cars share the existing Rapier raycast-vehicle physics model; each has its own dynamic chassis, suspension rays, steering and wheel visuals.
- A seeded grid uses fixed spline progress and lane offsets so every race starts reproducibly.
- Rivals follow the closed Catmull–Rom centerline with look-ahead steering, lane targets and curvature-aware speed reduction/braking.
- Each rival has independent start-line, ordered-checkpoint, lap and finish state; the race remains a three-lap event.
- A live four-car leaderboard ranks active racers by lap plus spline progress and resolves finished-car ties by finish time.
- Pressing the existing reset control restarts the player and all rivals as one race session.
- AI decisions run from refs and the physics-step hook; per-frame driving state is not stored in Zustand or React state.

Phase 4 boundaries: this is spline-following circuit AI, not traffic simulation. Dynamic overtaking, collision avoidance, rubber-banding, strategic blocking, damage and career rewards are not implemented. The original generic car geometry is retained; no licensed vehicle model is claimed.

## Phase 5 — garage, tuning and career progression

- Garage screen offers three original generic vehicle setups: NEON S1, VOLT GT and APEX RS. These use the existing procedural car body with different performance profiles and paint colours; they are not unique GLTF body models or licensed BMW assets.
- Vehicle unlocks are purchased with in-game credits earned by completing races.
- Powertrain, tyre compound and steering-kit upgrades have three levels each and apply directly to the player car's Rapier controller modifiers.
- Rookie Night Run is open at the start. Midnight Sprint unlocks after one career win; Pink City Grand Prix unlocks after three wins. Event tier scales rival target pace.
- Race completion awards an event payout plus a placement bonus. The completion ledger stores recent race IDs so duplicate finish callbacks do not award credits twice.
- Credits, owned vehicles, selected setup, upgrades and career results persist in this browser's local storage. There is no account sync, server save or cross-device restore.
- A finish panel displays placement and career credits; the next race can be started from the result panel.

## Browser acceptance and performance QA

- `npm run test:e2e` runs desktop Chromium acceptance flows and a mobile-size Chromium emulation project.
- Browser acceptance covers Home/Garage, local save restoration, career-event locks, race HUD/rivals/controls, reduced-motion initialization and touch-control viewport bounds.
- Append `?debugPerf=1` to opt in to `window.__NEON_DRIVE_PERF__`, which exposes rolling frame-time estimates and Three.js renderer counters for QA. These are observational metrics, not direct GPU-time or physical-device FPS certification.
- CI installs Chromium and uploads Playwright HTML reports, traces, screenshots and videos on failure.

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
npm run test:e2e
npm run build
npm run dev
```

No package lockfile is fabricated. Generate and review one in a network-enabled environment before adopting `npm ci`.

## Seven visual quality pillars

| Pillar | Current state |
|---|---|
| PBR materials | Procedural asphalt albedo/roughness/normal maps with color-space handling; automotive clearcoat |
| Soft shadows | Drei SoftShadows, quality-gated |
| HDRI lighting | Procedural Lightformer environment; external HDRI still pending |
| Planar reflections | One bounded Reflector puddle, medium/high only |
| Volumetric fog | Distance fog only; true volumetric/raymarched fog pending |
| Particle systems | Pooled CPU-updated rain points; GPU particle simulation pending |
| Color grading | ACES filmic tone mapping; final LUT/color-grade pass pending |

## Later milestones

- Phase 3: code backfill implemented — handling modifiers, procedural engine tone, bounded reflections, rain points and asphalt PBR maps. True volumetric fog, external HDRI and final LUT grading remain pending.
- Phase 4: implemented — three spline-following AI rivals, independent lap/checkpoint state and a live four-car leaderboard.
- Phase 5: implemented — local career save, garage, vehicle unlocks, three upgrade tracks, event tiers and race rewards.
- Phase 6: in progress — idle simulation/render-work gating and reduced-motion/live-region fixes are implemented; browser/device acceptance, reproducible installs, measured performance budgets and release-candidate checks remain. See `PHASE6_VERIFICATION.md`.

Previous Phase 5 exact-head verification: strict TypeScript PASS; 9 Vitest files / 51 tests PASS; production build PASS (598 modules transformed). Phase 6 changes and current acceptance status are recorded separately in `PHASE6_VERIFICATION.md`; do not treat CI success as browser/device or FPS evidence.

See `PHASE3_VERIFICATION.md`, `PHASE4_VERIFICATION.md`, `PHASE5_VERIFICATION.md`, `PHASE6_VERIFICATION.md` and `PHASE7_VERIFICATION.md` for implementation scope and remaining validation.
