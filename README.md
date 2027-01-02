# NEON DRIVE — BMW Career Edition

A browser-based, single-player 3D arcade racing foundation, built as a separate web-game branch from Night Shift: Jaipur. The original Godot project remains on the default branch.

## Stack

- React 19 + TypeScript strict + Vite
- Three.js + React Three Fiber + Drei
- React Three Rapier (Rapier WASM)
- Zustand for low-frequency UI/settings state
- Howler.js audio abstraction
- Tailwind CSS v4 Vite plugin
- Vitest unit tests

## Phase 0 — Pink City foundation

- Responsive NEON DRIVE title screen and quality settings.
- Procedural city blocks and Pink City Night color profile.
- PBR-style wet asphalt, procedural Lightformer environment, distance fog and soft shadows.

## Phase 1 — playable vehicle foundation

- One dynamic Rapier chassis with four raycast suspension wheels.
- Rear-wheel-drive acceleration, front steering, service braking, reverse and handbrake.
- Speed-sensitive steering and configurable speed limiter.
- Wheel pose and rotation synchronized to Rapier wheel state.
- Smooth chase camera, keyboard/gamepad/touch input and speed/gear/RPM/wheel-contact HUD.

RPM and gear are HUD estimates, not a simulated gearbox. The car uses original generic geometry, not an official or licensed BMW asset.

## Phase 2 — Pink City circuit race

- Closed-loop oval circuit with a 11.4 m drivable width and 256-segment visual road ribbon.
- 128-segment static Rapier collision layout for road surface and twin safety barriers.
- Procedural raised curbs and four visible race gates.
- Directional start/finish crossing and three ordered checkpoints.
- Three-lap race flow with checkpoint order validation.
- Total race time, current lap time, last lap and best lap.
- Vehicle reset returns to the grid and restarts race progression.
- City buildings are arranged outside the circuit envelope.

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

No package lockfile is fabricated. Generate and review one in a network-enabled environment before adopting npm ci.

## Seven visual quality pillars

| Pillar | Current status |
|---|---|
| PBR materials | Automotive clearcoat, wet asphalt and raised curbs |
| Soft shadows | Drei SoftShadows, quality-gated |
| HDRI lighting | Procedural Lightformer environment, not external HDRI |
| Planar reflections | Deferred |
| Volumetric fog | Distance fog only |
| Particle systems | Deferred |
| Color grading | ACES filmic tone mapping |

## Later milestones

- Phase 3: handling iteration, audio, particles, wet-road reflections and environmental polish.
- Phase 4: AI rivals, race ranking and start-grid flow.
- Phase 5: garage, tuning, unlocks and career progression.
- Phase 6: optimization, accessibility, physical-device profiling and release packaging.

See PHASE2_VERIFICATION.md for the implementation ledger, CI evidence and remaining playtest requirements.
