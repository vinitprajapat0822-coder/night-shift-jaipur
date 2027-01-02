# NEON DRIVE Phase 2 verification ledger

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Phase 1 base: `62cde9c02d82ff46eedbcf4398a614b734e98882`.
- Original Godot `main` remains out of scope and must not be changed by this work.

## Implemented

- Closed Catmull–Rom spline circuit sampled into a deterministic road mesh.
- Road width, checkpoint spacing, wall dimensions and sample density centralized in `src/track/trackGeometry.ts`.
- Single static Rapier trimesh collider for road surface and continuous barrier-wall mesh.
- Visual start/finish gantry with checker line and three visual checkpoint gates.
- Forward-only gate crossing with lateral tolerance.
- Race state machine requires start line, checkpoint 1, checkpoint 2, checkpoint 3, then finish line.
- Three-lap target with elapsed race time, last lap, best lap and finish state.
- Vehicle reset returns the race timer to the ready state.
- Spawn position is behind the start/finish line and aligned with the circuit direction.
- Unit tests for lap sequencing, best-lap tracking, forward/reverse gate crossing, lateral bounds, and generated collision geometry.

## Automated acceptance evidence

| Check | Evidence | Result |
|---|---|---|
| Strict TypeScript | GitHub Actions run #16 | PASS |
| Unit tests | Vitest, geometry + race state + Phase 1 tests | PASS — 3 files before geometry-buffer additions |
| Production build | GitHub Actions run #16 | PASS — Vite transformed 586 modules |
| Push workflow | [Run #15](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53247534184) | PASS |
| Pull-request workflow | [Run #16](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53247540391) | PASS |
| Geometry vertex/index validation | `src/track/trackGeometry.test.ts` | Pending next exact-head CI |
| Browser driving | Live browser controls and collision inspection | Not run — browser session required |
| Phone controls | Touch/pointer driving on a physical device | Not run — device session required |
| Performance | FPS/GPU/CPU profiling at quality presets | Not measured |

## Known boundaries

- This is a single-player arcade circuit, not a licensed BMW vehicle simulation.
- No AI opponents, split timing, penalties, off-track recovery automation, damage, career unlocks or online leaderboard.
- Road and barrier collision share one static trimesh to avoid hundreds of physics bodies.
- Road uses the current PBR surface model. Bounded planar reflections, true volumetric fog and GPU particles remain deferred.
- A green CI run validates compilation, tests and build; it does not prove vehicle handling quality or 60 FPS on a phone.

## Release gate

Exact-head CI must pass with geometry-buffer tests included. Browser driving through all three checkpoints and three laps, physical Android touch testing, and representative-device FPS profiling remain manual acceptance tasks.
