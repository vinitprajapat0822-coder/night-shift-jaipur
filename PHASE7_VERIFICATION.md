# NEON DRIVE Phase 7 verification ledger

## Status

**IMPLEMENTED — automated browser acceptance harness added; physical-device and full manual acceptance remain pending.** This phase converts a portion of the previously manual QA list into repeatable CI coverage and adds opt-in performance observability. It does not certify release readiness.

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Starting Phase 6 HEAD: `c4095e37542f1e5ac144c810d79f1ee75a149c01`.
- PR #4 stays open/draft and targets `neon-drive-phase0`, not `main`.
- Original Godot `main` remains untouched.
- Playwright Test is pinned as a dev dependency at `1.66.1`; no runtime dependency is added.

## Implemented

- Added `@playwright/test@1.66.1` as a pinned development dependency.
- Added `npm run test:e2e`.
- Added desktop Chromium E2E coverage for:
  - Home/physics-ready/canvas boot.
  - Garage access and the default career-event unlock state.
  - Powertrain purchase and localStorage save restoration after reload.
  - Race HUD, three AI rival names, timer semantics, reset, audio toggle and exit.
  - OS reduced-motion preference initialization.
  - Opt-in frame/renderer metrics collection during an active race.
- Added mobile-size Chromium emulation coverage for garage and race horizontal overflow, touch-control visibility, touch target dimensions and viewport containment.
- Added an opt-in `PerformanceProbe`, enabled only by `?debugPerf=1`. It publishes a rolling frame-time estimate (average and P95) plus Three.js draw calls, triangles, points, geometry and texture counts.
- Configured the headless CI Chromium instance to opt in to SwiftShader WebGL with `--enable-unsafe-swiftshader`; Chromium now requires this explicit flag when software WebGL fallback is used in headless tests.
- Added Playwright browser installation, E2E execution and diagnostic artifact upload to GitHub Actions.
- Added `tsconfig.e2e.json` to the root project references so browser tests and Playwright config are included in strict TypeScript project-build validation.
- Updated README commands and milestone status.

## What the browser harness does not prove

- Chromium mobile emulation is not a physical Android device and does not reproduce a specific phone's GPU, thermal behavior, memory pressure, touch latency or native browser implementation.
- Headless Chromium under SwiftShader is not representative GPU performance. The `--enable-unsafe-swiftshader` flag is scoped only to the CI test browser and is not a runtime requirement of the game.
- Three.js `renderer.info` reports render counters and resource counts, not direct GPU time.
- A short E2E race smoke test does not replace a complete three-lap human-driven race acceptance test.
- Current e2e suite does not assert 60 FPS. No FPS target is claimed.

## Remaining acceptance gates

| Gate | Status | Required proof |
|---|---|---|
| Strict TypeScript | Run on exact final head | CI job success |
| Unit tests | Run on exact final head | Vitest output |
| Production build | Run on exact final head | Vite build success |
| Desktop browser acceptance | Added | Playwright CI results and report artifact |
| Mobile layout/touch emulation | Added | Playwright CI results and report artifact |
| Save reload | Added | Browser localStorage round-trip assertion |
| Accessibility smoke checks | Added | Timer live-announcement semantics and reduced-motion initialization; full WCAG audit still pending |
| Browser console/page errors | Added to core flows | No uncaught page errors in test output |
| Renderer/frame observability | Added | `?debugPerf=1` artifact payload |
| Lockfile reproducibility | PENDING | Generate and review `package-lock.json` in network-enabled environment, then switch CI to `npm ci` |
| Physical Android | PENDING | Real device/browser run and captured device details |
| Real GPU/CPU profiling | PENDING | Browser/device profiler output |
| Measured 60 FPS | PENDING | Repeatable 3-minute target-device profile; 16.67 ms frame budget |
| Manual full race | PENDING | Human playthrough covering ordered gates, three laps, reset, finish, payouts and garage return |
| Visual/audio inspection | PENDING | Fixed-camera captures, reflection/shadow/fog review and listening check |
| Release candidate | BLOCKED | All above required gates reconciled and reviewed |

## Proposed repeatable manual acceptance protocol

1. Start at Home and wait for physics-ready status.
2. Enter Garage; verify credits, owned vehicle, locked events and upgrade levels.
3. Purchase one affordable upgrade; reload; verify credits and upgrade level persist.
4. Start Rookie Night Run; verify the player and three rivals, speed/gear telemetry, race clock and ordered checkpoint display.
5. Drive all three laps through the expected gates; reset once mid-race and verify player/rivals/timing reset together.
6. Complete the race; verify one reward settlement and placement panel. Start another race and verify the race session resets.
7. Return to Garage; verify the stored career progression.
8. Repeat on physical Android at low, medium and high quality, collecting browser/GPU/CPU details.
9. During a separate three-minute run with `?debugPerf=1`, record frame-time samples and renderer counters. Use browser profiling for GPU time; do not infer GPU time from draw calls.
10. Capture one fixed camera angle at each visual quality preset; inspect asphalt/PBR, automotive clearcoat, shadow artifacts, puddle reflection, fog depth, rain and tone mapping.
11. Test keyboard-only navigation, focus order, screen reader checkpoint announcements, reduced-motion OS setting, touch target reachability and viewport overflow.
12. Keep CI, browser-emulation and physical-device results as separate evidence categories.

## Dependency and install reproducibility boundary

- The direct Playwright dependency is pinned to `1.66.1`, verified against the npm registry current tag when this phase was planned.
- A committed lockfile is not generated in this environment because registry access is unavailable. Do not fabricate integrity hashes or transitive package resolutions.
- CI currently uses `npm install --no-audit --no-fund`; `npm ci` remains blocked until a real reviewed lockfile is committed.
- Playwright installs only Chromium in CI, which keeps the browser matrix bounded to the actual project requirement.

## Release boundary

- No merge, deployment, APK, Play Store submission or production release is included.
- PR #4 remains isolated from the original Godot `main`.
- A green E2E workflow is acceptance-harness evidence, not a declaration that the game is release-ready.
