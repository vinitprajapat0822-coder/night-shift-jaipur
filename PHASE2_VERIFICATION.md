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
| Strict TypeScript | GitHub Actions for final Phase 2 commit | Pending |
| Unit tests | Vehicle + race progression Vitest | Pending |
| Production build | Vite production build | Pending |
| Browser runtime | Actual driving, barrier impact and lap completion | Not yet tested in a live browser |
| Mobile controls | Touch driving on Android device | Not yet tested on device |
| FPS/GPU | Representative-device profiling | Not measured |

## Known boundaries

- Three-lap solo circuit only; no AI rivals, ranking, multiplayer or career rewards.
- Oval course is a contained first circuit, not open-world spline streaming.
- Road collision uses fixed oriented cuboids along the sampled route.
- Track timing is frame-sampled and uses monotonic browser time; full server-authoritative timing is not in scope.
- External HDRI, planar reflections, true volumetric fog, particle systems and final color grade remain separate visual milestones.
- Physical phone tests and a measured 60 FPS target are not claimed without device evidence.

## Release gate

Do not mark Phase 2 fully playtested until browser driving, checkpoint order, lap completion, reset recovery, mobile touch handling and performance have been observed. CI success alone is not evidence of successful gameplay.
