# NEON DRIVE Phase 2 verification ledger

## Scope

Add a drivable closed-loop Pink City circuit and three-lap race progression on the isolated web-game branch. The original Night Shift Godot project on main must remain untouched.

## Implementation

- 16 m x-radius / 24 m z-radius oval route.
- 11.4 m road width with an indexed visual ribbon.
- 256 render segments and 128 static collision segments.
- Static road and two continuous barrier collider lines.
- Raised red/white curbs and four visually marked gates.
- Directional gate crossing using previous/current vehicle positions and interpolated gate-plane crossing.
- Legal-width test prevents a gate from registering when crossed outside the circuit.
- Ordered progression: Start -> Checkpoint 1 -> Checkpoint 2 -> Checkpoint 3 -> Finish.
- Three completed laps required to finish.
- Monotonic lap timing: total, current, last and best.
- Reset returns the vehicle to the start approach and resets the race state.
- City building instances moved outside the circuit envelope to preserve track clearance.

## Automated acceptance

| Check | Evidence | Status |
|---|---|---|
| Strict TypeScript | GitHub Actions PR run #29, job 164898444090 | PASS |
| Unit tests | 3 Vitest files, 25 tests | PASS |
| Production build | Vite transformed 585 modules and completed successfully | PASS |
| Browser runtime | Actual driving, barrier impact and lap completion | Not yet tested in a live browser |
| Mobile controls | Touch driving on Android device | Not yet tested on device |
| FPS/GPU | Representative-device profiling | Not measured |

## CI evidence

- Workflow: [NEON DRIVE Web CI PR run #29](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53247992002).
- Job: Typecheck, tests and production build (job ID 164898444090).
- Commit checked: af6175804ec0cc2dc807818b5645487f1815c760.
- Runner: Node.js 22.24.0 / npm 10.9.9.
- Dependency installation: 123 packages installed.
- Strict TypeScript passed.
- Vitest passed: 3 test files, 25 tests.
- Production build passed: 585 modules transformed; build completed in 819 ms.

## Known boundaries

- Three-lap solo circuit only; no AI rivals, ranking, multiplayer or career rewards.
- Oval course is a contained first circuit, not open-world spline streaming.
- Road collision uses fixed oriented cuboids along the sampled route.
- Track timing is frame-sampled and uses monotonic browser time; full server-authoritative timing is not in scope.
- External HDRI, planar reflections, true volumetric fog, particle systems and final color grade remain separate visual milestones.
- Physical phone tests and a measured 60 FPS target are not claimed without device evidence.

## Release gate

The source-code CI gate is green. Browser driving, checkpoint traversal, lap completion, reset recovery, physical Android touch testing, and measured FPS/GPU profiling have not been performed in a live browser/device session in this task. CI success is not presented as proof of those runtime checks.
