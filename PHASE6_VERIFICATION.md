# NEON DRIVE Phase 6 verification ledger

## Status

**IN PROGRESS — not a release candidate.** Phase 6 is the stability, accessibility, performance-observability and acceptance gate for the existing browser racer. This ledger separates source changes from CI and physical-device evidence.

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Phase 6 implementation snapshot: `c9762af551e748aec1d4c8265f3607058c59dbc3`.
- Existing PR #4 remains open/draft and targets `neon-drive-phase0`, not `main`.
- Original Godot `main` is out of scope and remains untouched.
- No runtime or development dependencies were added.

## Implemented in this Phase 6 slice

- R3F Canvas switches to demand rendering on Home/Garage and continuous rendering only for an active race. Static menu screens therefore do not continuously redraw the 3D scene; the chase camera snaps to its static target while idle so it does not depend on a stopped animation loop.
- Rapier physics is paused while the game is on Home or Garage and resumes for an active race. The fixed simulation timestep remains `1/60`; the physics system is not replaced.
- The bounded puddle reflector is hidden outside an active race, avoiding its render pass while idle.
- Pooled rain particles stop CPU buffer updates while inactive or reduced motion is enabled; the rain Points object is hidden for reduced-motion users.
- Rain respawn time bucketing is calculated once per frame rather than repeatedly inside the particle loop.
- The chase camera's fixed look-target offset vector is reused instead of allocating a new `THREE.Vector3` on every frame.
- The scene component is memoized so frequent HUD-only telemetry, race-clock and leaderboard state updates do not unnecessarily reconcile the full R3F scene subtree when its gameplay props are unchanged.
- The elapsed race timer is no longer part of a polite live region that changes ten times per second. It is exposed as a timer with live announcements disabled; the checkpoint/race message is the polite status region.
- Initial reduced-motion state reads the operating-system `prefers-reduced-motion: reduce` setting. The in-game control remains available to change it for the current session.

## Exact-head CI evidence

- Push workflow: [run #66](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53255353832) — SUCCESS on `c9762af551e748aec1d4c8265f3607058c59dbc3`.
- Pull-request workflow: [run #67](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/53255357401) — SUCCESS on the same head.
- Both jobs completed dependency installation, strict TypeScript validation, unit tests and production build successfully.
- This evidence is code/CI validation only. It does not certify browser acceptance, visual artifact quality, device stability or any FPS target.

## Existing implementation retained

- Fixed-step Rapier vehicle simulation and four raycast suspension wheels.
- Instanced city-block building geometry.
- Existing quality profiles for DPR, shadows, building count, reflection resolution and rain count.
- Procedural asphalt albedo, roughness and normal textures with sRGB/linear data-space handling.
- One bounded planar puddle reflection, three physics-driven AI rivals, three-lap checkpoint progression and local career persistence.
- No asset, physics, race progression or career-economy redesign was introduced in this slice.

## Seven-pillar visual status

| Pillar | Current implementation | Phase 6 disposition |
|---|---|---|
| PBR materials | Procedural asphalt albedo/roughness/normal maps; clearcoat paint; separate glass/rubber materials | Keep; visually inspect roughness, normal strength, tire/glass response and highlight clipping |
| Soft shadows | Quality-gated Drei SoftShadows and directional shadow map | Keep; profile GPU cost and inspect acne/peter-panning on target devices |
| HDRI lighting | Procedural Lightformer environment map | Valid current environment-lighting approach; an external HDRI is optional, not a requirement by itself |
| Planar reflections | One bounded Three Reflector puddle, medium/high only | Keep bounded; hidden outside races; inspect artifacts and frame cost before expanding |
| Volumetric fog | Distance fog only | True volumetric fog/godrays remain pending; first evaluate restrained fake light shafts/height falloff, not a full-screen raymarch by default |
| Particle systems | One pooled CPU-updated `THREE.Points` rain field | Adequate until measurements show CPU cost; GPU simulation framework is not justified yet |
| Color grading | ACES filmic tone mapping and exposure | A final LUT/look pass remains optional visual polish; define a fixed reference camera before tuning |

## Work deliberately excluded from this racer

The following supplied prompts do not solve a current NEON DRIVE requirement and are not planned for this phase:

- Ocean/Gerstner waves, cloth/PBD simulation, character inverse kinematics, motorcycle-specific physics, winter snow systems and open-world biome/chunk streaming.
- Globe, isometric, scale and bar-race visualizations. They are not part of the circuit-racing user journey.
- Whisper/Librosa/FFmpeg/Remotion/HyperFrames media automation. These are separate video-production workflows.
- Scrapling, Obscura, Blender MCP, REA, Pixelcore, Blender Anything, 3Dviz Pro Max and blanket skill/CLI installers. No verified need exists for these in the current codebase.
- Three Quarks, wawa-vfx, three-mesh-bvh, GSAP, Framer Motion and other additional packages. Add only after profiling identifies a concrete bottleneck or feature requirement.
- Unique vehicle GLTFs are a later art asset task. Any imported model must have a verified licence, sane scale/orientation, optimized meshes/materials and an acceptable mobile memory budget. Current cars remain original generic procedural shapes, not licensed BMW assets.

## Remaining Phase 6 gates

| Gate | Required evidence | Status |
|---|---|---|
| Exact-head CI | strict TypeScript, Vitest, production build on the final documentation/code head | Run against each new head; check linked Actions run |
| Reproducible install | reviewed `package-lock.json`, then CI `npm ci` | NOT DONE — no lockfile exists; do not fabricate transitive integrity data |
| Browser acceptance | full race, reset, finish/reward, garage purchase/upgrade, save/reload, console and WebGL checks | NOT RUN |
| Accessibility | keyboard-only flow, focus order/visibility, screen-reader announcements, reduced-motion behavior, contrast and touch target audit | Source fixes started; manual/a11y automation NOT RUN |
| Performance instrumentation | renderer calls/triangles/geometries/textures plus frame-time sampling; separate browser/GPU profiling | NOT RUN |
| Target-device profiling | representative desktop and Android device at low/medium/high presets, repeatable three-minute race | NOT RUN |
| 60 FPS evaluation | time-series frame-time evidence; 16.67 ms/frame budget for 60 FPS | NOT MEASURED |
| Audio acceptance | start gesture, mute/unmute, throttle response, exit/restart and listening inspection | NOT RUN |
| Reflection/fog/color review | fixed camera screenshots, artifact checks, GPU cost comparison | NOT RUN |
| Release candidate | final exact-head CI, browser acceptance, device results, build artifact and recovery notes | BLOCKED |

## Proposed acceptance protocol

1. Run Home → Garage → Race → 3-lap finish → result payout → Garage → Race Again.
2. Verify the three checkpoints must be crossed in order; reset must reset player, rivals and race timer together.
3. Verify duplicate finish handling gives one payout only; verify locked events remain unavailable until the required wins.
4. Reload the same browser profile and confirm credits, owned vehicles, upgrades, event unlocks and selected vehicle restore. Do not imply cross-device sync.
5. Check keyboard, gamepad and touch controls; verify pointer cancel/lost capture releases virtual controls.
6. Check reduced-motion enabled from OS settings and via the in-game toggle. Confirm particles stop and the camera behavior is less aggressive.
7. Use a screen reader to verify race messages announce checkpoint/lap changes but the elapsed clock does not announce every 100 ms.
8. Inspect the console for errors, WebGL context loss, failed texture loads and Rapier warnings.
9. Record low/medium/high measurements during the same repeatable three-minute race: average FPS, 95th-percentile frame time, 1% low, renderer draw calls, triangles, geometries, textures, JS heap where available and device/GPU/browser details.
10. Treat `renderer.info` as draw-call/geometry/texture/triangle instrumentation, not a direct GPU-time measurement. Obtain GPU timing separately where browser/device tooling supports it.
11. Compare all visual changes from a fixed camera and lighting setup. Do not add raymarching, GPU particles, additional reflections or a large HDRI solely to satisfy a checklist.
12. Do not lower tests, quality thresholds or acceptance targets to obtain a green run.

## Reproducibility and release notes

- Current package metadata pins direct dependency versions, but there is no `package-lock.json`.
- Current CI uses `npm install --no-audit --no-fund`. Once a lockfile is generated and reviewed in a network-enabled environment, switch CI to `npm ci` in a separate verified change.
- Automated unit/type/build success does not establish browser operation, audio quality, mobile touch behavior, GPU performance or 60 FPS.
- No deployment, merge, Play Store package or release is included in this phase.
- The existing PR stays isolated from the original Godot `main` branch.
