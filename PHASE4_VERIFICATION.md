# NEON DRIVE Phase 4 verification ledger

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Base: Phase 2 feature-branch head `fe1cfa0b6d6627945e348a858fdf050bcedf566f`.
- The original Godot `main` branch is out of scope and must remain unchanged.
- Existing draft PR #4 remains open and targets `neon-drive-phase0`, not `main`.

## Implemented

- Three deterministic AI rival configurations with fixed grid progress, lane offsets, paint variants and skill/speed profiles.
- Three independent dynamic Rapier chassis using the existing four-ray suspension vehicle controller; no new runtime packages.
- Spline look-ahead steering with lane-offset targets, bounded progress projection, and curvature-aware target speed/braking.
- Independent start/finish, ordered-checkpoint, lap, elapsed-time and finish state for each AI rival.
- Live four-car leaderboard using lap/spline progress; finishers sort ahead of active cars and finish ties use elapsed time.
- The existing player reset path restarts the AI grid with the player's race session.
- AI simulation state remains in refs and runs through the existing Rapier physics-step lifecycle; no per-frame Zustand/React state.

## Explicit boundaries

- This is deterministic circuit-following AI, not general traffic AI.
- Dynamic overtaking, collision-avoidance planning, blocking, rubber-banding, damage, race penalties, career progression and online multiplayer are not included.
- The visual car geometry remains original generic geometry, not a licensed BMW model.
- Phase 3 visual/handling work is still pending; Phase 4 does not claim Phase 3 is complete.
- Seven-pillar scene audit remains unchanged from Phase 2: PBR-style clearcoat is present; quality-gated soft shadows are present; lighting uses procedural Lightformers rather than an external HDRI; bounded planar reflections and GPU particles are not implemented; fog is distance fog, not true volumetric fog; ACES tone mapping is active, with final color grade pending.
- No browser playtest, Android physical-device test, GPU/CPU profiling or measured 60 FPS result is claimed.

## Acceptance evidence

| Check | Evidence | Result |
|---|---|---|
| Strict TypeScript | Push run #44 and PR run #45, exact code head `29e2ad0f507f64dcc36f5d2bacb56200e327b2e7` | PASS |
| Unit tests | Vitest, 6 test files | PASS — 35 tests |
| Production build | Vite production build, 590 modules transformed | PASS |
| AI steering and progress | `src/ai/rivalDriver.test.ts` | PASS — deterministic spawn, speed response, progress seam |
| Race ranking and reset pulse | `src/ai/rivalRace.test.ts` | PASS — grid ordering, lap ranking, finish-time ties, one-shot reset detection |
| Multi-car physics runtime | Four simultaneous Rapier vehicles in browser | Not manually tested |
| Reset flow | Reset-pulse unit test plus controller wiring | Automated logic PASS; in-browser multi-car reset still not manually tested |
| Mobile layout and touch | Browser/device interaction | Not manually tested |
| Performance | Device FPS/GPU/CPU profile | Not measured |

## CI run evidence

- Push workflow: [run #44](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53249290325) — SUCCESS on code commit `29e2ad0f507f64dcc36f5d2bacb56200e327b2e7`.
- Pull-request workflow: [run #45](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53249293613) — SUCCESS on the same head.
- Runner: Node.js 22.24.0 / npm 10.9.9.
- Dependency install: 123 packages.
- Strict TypeScript: PASS.
- Vitest: 6 files, 35 tests passed.
- Production build: PASS; 590 modules transformed.
- The run links above validate the AI implementation commit; the verification-ledger-only commit that updates this file will trigger a fresh exact-final-head CI run.

## Recovery and release

- Changes are isolated to `neon-drive-bmw-career`.
- No merge, release, deployment, or main-branch update is included.
- If CI fails, fix the source without weakening tests or thresholds, then rerun against the exact new head.
