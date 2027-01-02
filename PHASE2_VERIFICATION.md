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
- Vehicle reset returns the race timer to the ready state; starting a fresh race session resets vehicle pose/velocities and internal lap state.
- Spawn position is behind the start/finish line and aligned with the circuit direction.
- Gate lateral tolerance is evaluated at the interpolated gate-plane crossing point, avoiding false misses when the vehicle moves laterally between rendered frames.
- Instanced city buildings and practical streetlights are placed around the actual circuit.
- Unit tests for lap sequencing, best-lap tracking, forward/reverse gate crossing, lateral bounds, and generated collision geometry.

## Automated acceptance evidence

| Check | Evidence | Result |
|---|---|---|
| Strict TypeScript | GitHub Actions PR run #37 | PASS |
| Unit tests | Vitest, four test files | PASS — 26 tests (10 vehicle, 9 race/gate, 4 geometry, 3 store) |
| Production build | GitHub Actions PR run #37 | PASS — Vite transformed 586 modules |
| Push workflow | [Run #36](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53248272525) | PASS |
| Pull-request workflow | [Run #37](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53248277405) | PASS |
| Geometry vertex/index validation | `src/track/trackGeometry.test.ts` | PASS — finite buffers, valid triangle indices, closed centerline and start direction |
| Browser driving | Live browser controls and collision inspection | Not run — browser session required |
| Phone controls | Touch/pointer driving on a physical device | Not run — device session required |
| Performance | FPS/GPU/CPU profiling at quality presets | Not measured |

## Known boundaries

- This is a single-player arcade circuit, not a licensed BMW vehicle simulation.
- No AI opponents, split timing, penalties, off-track recovery automation, damage, career unlocks or online leaderboard.
- Road and barrier collision share one static trimesh to avoid hundreds of physics bodies.
- Road uses the current PBR surface model. Bounded planar reflections, true volumetric fog and GPU particles remain deferred.
- A green CI run validates compilation, tests and build; it does not prove vehicle handling quality or 60 FPS on a phone.

## CI evidence

- Validated gameplay implementation commit: `e55b3d23c88bcfb7be1bd3bcfd6be6b67cc58c74`.
- Final documentation-updated feature-branch head: `525475afb3dceec08f6a9568194c6a10ef4ddc28`.
- GitHub Actions PR workflow: [run #37](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53248277405) — SUCCESS.
- GitHub Actions push workflow: [run #36](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53248272525) — SUCCESS.
- Runner: Node.js 22.24.0 / npm 10.9.9.
- Dependency installation: 123 packages.
- Strict TypeScript check: PASS.
- Vitest: 4 test files, 26 tests passed.
- Production build: PASS; 586 modules transformed; Vite build completed.

## Release gate

The Phase 2 source, race-state, gate-intersection and geometry-buffer CI gates are green on implementation commit `e55b3d23c88bcfb7be1bd3bcfd6be6b67cc58c74`; the documentation-updated final branch head `525475afb3dceec08f6a9568194c6a10ef4ddc28` also passed both push run #36 and pull-request run #37. Browser driving through all checkpoints and three laps, physical Android touch testing, and representative-device FPS/GPU profiling remain manual acceptance tasks. These have not been executed in this workflow and are not represented as completed.
