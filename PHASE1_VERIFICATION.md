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
| Strict TypeScript | `npm run typecheck` | Pending |
| Unit tests | `npm test` | Pending |
| Production build | `npm run build` | Pending |
| GitHub Actions | Successful run for this exact commit | Pending |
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

## Release gate

Do not call Phase 1 fully verified until strict typecheck, tests, production build, and a successful GitHub Actions run for the Phase 1 commit have all been observed. Browser/mobile playtesting and performance profiling remain separately reported evidence requirements.
