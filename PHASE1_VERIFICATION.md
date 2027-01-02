# NEON DRIVE Phase 1 verification ledger

## Scope

Controllable single-player vehicle foundation on `neon-drive-bmw-career`. The original Night Shift Godot project on `main` is out of scope and must remain untouched.

## Implemented in this phase commit

- Rapier dynamic chassis with four raycast wheels and per-wheel suspension tuning.
- Rear-wheel-drive engine force, front-wheel steering, service braking, reverse and rear handbrake.
- Speed-sensitive steering and speed-limited engine command model.
- Runtime wheel suspension position, steering and rotation driven from Rapier wheel state.
- Smooth two-mode follow camera.
- Keyboard, gamepad, and pointer/touch input abstraction.
- Speed, gear, RPM and wheel-contact telemetry.
- Reset and camera controls.
- Pure unit tests for command calculation, speed limiting, reversing, steering and telemetry bands.
- Responsive touch control surface, keyboard help, focus-visible and reduced-motion settings retained.

## Acceptance evidence

| Check | Required evidence | Status before CI |
|---|---|---|
| Strict TypeScript | `npm run typecheck` | PASS — workflow run #10 |
| Unit tests | `npm test` | PASS — 2 files, 13 tests |
| Production build | `npm run build` | PASS — Vite transformed 582 modules |
| GitHub Actions | PR workflow run #10, job 164889182604 | PASS — commit `b841c4ee44e95021f3cfab91c4689713560d46c5` |
| Browser runtime | Live browser interaction and console inspection | Not run — needs browser session |
| Mobile runtime | Touch driving on a representative phone | Not run — needs device session |
| 60 FPS target | Device profiling at low/medium/high presets | Not measured — no device profile evidence |
| Browser runtime | Live browser interaction and console inspection | Not available through repository API |
| Mobile runtime | Touch driving on a representative phone | Not available through repository API |
| 60 FPS target | Device profiling at low/medium/high presets | Not measured |

## Known limitations

- No licensed BMW model or trademarked vehicle geometry is included; the car is original generic geometry.
- Gear/RPM are HUD telemetry approximations, not a simulated transmission.
- The current scene uses procedural Lightformer environment lighting, not an external HDRI texture.
- Wet-road response uses PBR clearcoat/roughness, not a bounded planar reflection render target.
- Fog is distance fog; volumetric light shafts and GPU particles are not part of this milestone.
- AI opponents, lap/checkpoint logic, track barriers, car damage, tuning garage, career progression, audio polish and cloud save are later phases.

## CI evidence

- Workflow: [NEON DRIVE Web CI run #10](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53245105523).
- Job: `Typecheck, tests and production build` (job ID `164889182604`).
- Validated application-code commit: `b841c4ee44e95021f3cfab91c4689713560d46c5`.
- Runner: Node.js 22.24.0 / npm 10.9.9.
- Dependency installation: 123 packages installed.
- Strict typecheck, 13 unit tests, and production build all passed.

## Release gate

The source-level Phase 1 CI gate is green. Full playable-release sign-off still requires hands-on browser interaction, a representative phone test, and measured FPS/GPU performance at the quality presets. These are explicitly unverified here; do not present them as completed.
