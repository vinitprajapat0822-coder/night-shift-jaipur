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
- Vehicle reset also resets race timing to ready.
- Spawn position moved behind the start/finish line, aligned with the track direction.
- Race timing and gate-crossing unit tests.

## Automated acceptance criteria

| Check | Required evidence | Status |
|---|---|---|
| TypeScript strict | `npm run typecheck` | Pending CI for Phase 2 commit |
| Unit tests | `npm test` | Pending CI for Phase 2 commit |
| Production build | `npm run build` | Pending CI for Phase 2 commit |
| GitHub Actions | Green exact-head workflow | Pending |
| Track geometry | All positions finite; road/wall collider arrays non-empty | Covered by track geometry tests |
| Race order | Start → CP1 → CP2 → CP3 → finish | Covered by state-machine tests |
| Wrong-way crossing | Reverse crossing rejected | Covered by gate tests |
| Off-track crossing | Gate crossing outside lateral bounds rejected | Covered by gate tests |
| Browser driving | Live browser controls and collision inspection | Not run — browser session required |
| Phone controls | Touch/pointer driving on a physical device | Not run — device session required |
| Performance | FPS/GPU/CPU profiling at quality presets | Not measured |

## Known boundaries

- This is a single-player arcade circuit, not a licensed BMW vehicle simulation.
- No AI opponents, split timing, penalties, off-track recovery automation, damage, career unlocks or online leaderboard.
- Road and barrier collision share a static trimesh to avoid hundreds of physics bodies.
- Road uses the current PBR surface model. Bounded planar reflections, true volumetric fog and GPU particles remain deferred.
- A green CI run validates compilation, tests and build; it does not prove vehicle handling quality or 60 FPS on a phone.

## Release gate

Do not claim Phase 2 is fully accepted until exact-head CI passes and the circuit has been manually driven through all checkpoints and three laps in a browser. Physical Android test and representative-device FPS profiling remain separately required.
