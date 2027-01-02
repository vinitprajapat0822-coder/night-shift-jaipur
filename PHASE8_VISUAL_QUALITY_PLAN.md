# NEON DRIVE Phase 8 — visual quality and asset-production plan

**Status:** Proposed implementation plan, grounded in repository source at commit `4e0800d4034a42c5babfb2ddaebde760b1d789c3`. This document is not proof that any visual milestone has shipped.

## Product outcome

Turn the current playable browser racing prototype into a cohesive, premium-styled Pink City night racing experience. The target is a detailed, readable arcade racer with convincing vehicle silhouettes, a recognizable Jaipur-inspired circuit environment, strong material response, deliberate lighting, useful road detail, stable controls and device-appropriate performance.

The quality bar is not “add every effect”. Every visual pass must improve the screenshot at the fixed review cameras and remain within measured frame-time and memory budgets.

## Verified baseline

Already implemented:
- React 19 + strict TypeScript + Vite; Three.js through React Three Fiber; Drei helpers; Rapier vehicle physics; Zustand career persistence.
- A closed spline race circuit, three ordered checkpoints, three laps and a player vehicle with four raycast wheels.
- Three independently simulated AI rivals, career garage, upgrades, unlocks and local save.
- Seeded instanced city blocks, procedural asphalt data textures, procedural Lightformer environment, distance fog, quality-gated soft shadows, one bounded planar puddle reflection and pooled rain points.
- Playwright desktop/mobile acceptance harness and opt-in renderer counters.

Observed quality gaps:
- Player and rival cars are broad RoundedBox-based placeholder bodies with simple cylinders and rectangular lamps. They do not yet have a production vehicle silhouette, detailed wheel/tire geometry or authored interior/glass.
- CityBlocks is a single InstancedMesh of plain boxes. It has no coherent Jaipur facade language, window grids, balconies, arches, parapets or differentiated street-level dressing.
- The road backdrop still includes a visible GridHelper. Circuit asphalt has no developed kerb system, racing line, seam/decal pass, drainage or varied roadside treatment.
- Asphalt maps are 128px seeded independent noise. Color-space tags are correct (albedo sRGB; roughness/normal linear), but the normal field is not a coherent height-derived surface.
- Environment lighting is procedural Lightformer only; there is no bundled local HDRI asset.
- Fog is distance fog only; no true depth-aware volumetric effect exists.
- Rain is a CPU-updated THREE.Points buffer, not a GPU particle system; there is no tire spray, impact mist or controlled skid dust.
- The Reflector is a single fixed puddle and updates with the active render loop. It needs visibility/update throttling and device profiling.
- ACES tone mapping is present, but no deliberately tuned color-grade/postprocessing pass has been evaluated.
- The 1024 shadow map covers a large directional-light frustum, reducing useful texel density near the road.

## Architecture decision

**Keep the current engine and physics stack. Do not rewrite the renderer or replace the game loop.**

- React Three Fiber owns scene composition and component lifecycle.
- Three.js owns geometry, materials, textures, render targets, InstancedMesh and shaders.
- Drei owns reusable scene utilities and GLTF loading/environment helpers.
- React Three Rapier remains responsible for chassis physics, wheel controller and collision.
- Zustand remains for low-frequency menu/career/settings state. Do not move per-frame transforms, physics values or particle buffers into React state.
- Use `useFrame` / physics-step hooks with refs and bounded updates. Keep visual meshes separate from Rapier collision bodies.
- Share authored geometry/materials and instance repeated scenery. Dispose textures, geometries and render targets at component teardown.
- Preserve the existing Low / Medium / High selector and expand its explicit budgets rather than adding an unbounded “ultra” mode.

## Seven-pillar quality matrix

| Pillar | Current implementation | Phase 8 target | Acceptance evidence |
|---|---|---|---|
| PBR materials | Basic asphalt albedo/roughness/normal DataTextures; simple clearcoat vehicle paint | Authored coherent asphalt height/normal detail, correct sRGB/linear map semantics, layered clearcoat paint, separate rubber/glass/trim/brake materials, controlled emissive lamps | Material test scene, map color-space assertions, fixed-camera captures, no blown highlights |
| Soft shadows | Drei SoftShadows and a wide 1024 directional shadow map | Fit shadow camera to playable road/camera region; quality-specific map/sample budget; contact cues without excessive AO | Shadow edge/acne review at all presets; renderer metrics |
| HDRI lighting | Procedural Lightformer environment, resolution 64 | Bundle one licensed local HDRI under `public/hdri`; use a controlled rotation/intensity and layered key/fill/rim/practical lights | No runtime CDN dependency; repeatable material response on desktop and mobile |
| Planar reflections | One fixed 256/384 Reflector puddle, every active frame | Bounded road-wetness zones; update only when visible and on a measured cadence; reduce resolution/disable on Low | Reflection artifact review and measured render cost |
| Volumetric fog | Distance fog | Keep cheap distance/height fog on Low/Medium; evaluate a depth-aware cone/raymarch only on High and only if frame-time budget allows | Depth/occlusion test, no full-screen fog on low tier, GPU profile |
| Particle systems | CPU-updated rain Points (220/360) | GPU-friendly pooled rain plus localized tire spray, subtle brake dust and sparse sparks; deterministic seeds and hard particle caps | Stable particle count, bounded overdraw, no unbounded allocations, mobile profile |
| Color grading | ACES Filmic tone mapping and fixed exposure | Tuned exposure/contrast/saturation and restrained bloom/vignette only after a postprocessing spike proves stable; avoid neon clipping | Before/after fixed-camera image set, highlight and readability review |

## Implementation sequence

### 8A — reset/acceptance foundation (blocker)

1. Make reset signaling durable across the physics and render loops; reset the player, rivals, timer, leaderboard and result settlement as one race-session transition.
2. Add deterministic unit coverage for reset sequencing and retain the existing Playwright assertions unchanged.
3. Re-run strict TypeScript, Vitest, production build and desktop/mobile browser acceptance on the exact resulting commit.
4. Record each check against the exact SHA. Do not label the phase green until the entire workflow passes.

### 8B — vehicle asset and material foundation

1. Replace the one-piece box silhouette with a modular vehicle scene: main shell, hood, front/rear fascia, fenders, side skirts, wheel arches, glazing, mirrors, spoiler/diffuser, light clusters and authored wheel assemblies.
2. Prefer an original, properly licensed GLB authored in Blender. Keep the existing Rapier chassis/colliders as the physics source; GLB meshes are visual children only.
3. Keep a procedural fallback if the GLB is missing or fails to load. Never claim a BMW model or use an unlicensed scan/trademark asset.
4. Use `gltfjsx` only when it materially improves typed component integration; optimize delivered GLB meshes/textures with `gltfpack` after inspecting silhouette, normals, pivots, scale and draw calls.
5. Create reusable material variants for metallic paint, clearcoat, window glass, rubber, alloy, brake metal and emissive lights. Avoid one generic material for every surface.
6. Add at least one fixed garage/showcase camera for visual comparison before/after.

### 8C — Jaipur street and circuit composition

1. Replace anonymous cuboids with a modular facade kit: warm sandstone/plaster base, repeated window bays, jharokha-like projections, shallow arches, parapets, roofline chhatri silhouettes and restrained shopfront emissives.
2. Keep repetition efficient: shared geometry/materials, InstancedMesh for windows/trim/lamps and deterministic placement on both sides of the track.
3. Remove the debug-style GridHelper from the final environment. Use authored asphalt shoulders, lane edges, rumble strips, alternating kerbs, barriers, drains and sparse painted markings.
4. Add roadside composition layers with near/mid/far silhouettes and controlled fog falloff. Avoid filling every view with props.
5. Add a small number of recognizable Jaipur-inspired landmark silhouettes as distant backdrops; do not use fabricated “exact Jaipur map” claims.

### 8D — surface, lighting and effects

1. Generate a coherent tileable asphalt height field, derive its tangent-space normal from neighboring height samples, and author roughness variation at road scale. Maintain correct color-space handling.
2. Add a local, bundled HDRI chosen for the wet-night palette. Keep all production environment assets self-hosted; no runtime dependency on a preset CDN.
3. Fit shadow camera bounds to the actual circuit and chase-camera region. Tune shadow bias, normal bias and resolution by quality tier.
4. Keep planar reflections bounded; throttle them by visibility and cadence. Low disables, Medium uses reduced resolution/cadence, High uses the best profiled budget.
5. Evaluate GPU particles in a separate compatibility spike. `wawa-vfx` is a candidate R3F-oriented VFX library, but it must be tested against this exact Three/Fiber build before adoption. Otherwise use a small custom shader-driven Points/instanced path.
6. Evaluate `@react-three/postprocessing` behind a dedicated visual spike. Current npm publishes 3.2.4; do not install until exact peer resolution, bundle impact, mobile behavior and output color-space/tone-mapping order pass CI. Keep bloom restrained and disabled on Low.
7. Do not add raymarched god-rays or full-screen volumetric fog by default. First prove depth correctness and GPU cost on High; cheaper distance/height fog remains the fallback.

### 8E — performance, accessibility and release candidate

1. Keep renderer counters and add repeatable capture metadata: device/browser, quality, DPR, viewport, average/P95 frame time, draw calls, triangles, textures, geometries and test duration.
2. Profile a sustained three-minute race, not a short menu load. Separate SwiftShader CI numbers from physical-device GPU performance.
3. Tune the Low preset first for the Redmi Note 7S class of device (Android 10, 4GB RAM); use a realistic sustained 30 FPS budget as a target, not an unverified promise. Desktop 60 FPS is a separate measured target.
4. Test viewport overflow, touch target size, keyboard-only navigation, focus visibility, reduced motion, live announcements, audio toggle and recovery/reset behavior.
5. Capture fixed views at Home/Garage, track start, one corner, chase camera, finish and each quality preset. Review materials, silhouette, lighting, fog and reflections side by side.
6. Do not merge PR #4 or ship a release until CI, the complete race flow and physical-device acceptance are reconciled.

## Dependency decisions

| Candidate | Decision | Reason |
|---|---|---|
| Three / R3F / Drei / Rapier | Keep current pinned versions | The current major-version pairing is supported: Fiber v9 pairs with React 19; Rapier v2 supports Fiber v9 + React 19 |
| `@react-three/postprocessing` | Evaluate in an isolated spike; not installed by this plan | Useful for a short effects chain, but output/tone-mapping order and mobile cost must be verified |
| `wawa-vfx` | Evaluate in an isolated spike; not installed by this plan | R3F-oriented particles; exact compatibility with the pinned project stack is not yet proven |
| `three-mesh-bvh` | Defer | No measured bottleneck currently justifies adding an additional acceleration dependency |
| `three-good-godrays` | Reject for baseline | A full-screen/raymarch pass is not justified before profiling |
| Blender + GLB + gltfpack | Use for authored visual assets | Asset preparation and optimization, not a replacement runtime engine |
| Open-world streaming, ocean, cloth, IK, bike-game systems, video/Remotion/HyperFrames | Out of scope | They do not solve the current closed-circuit racer’s visible quality gaps |

## Design presets: applicable scope

- `/zack-d-films`: garage vehicle showcase, intro/result cinematics and material close-ups; do not slow or obstruct the driving camera.
- `/versus`: same-camera, same-lighting vehicle comparison in the garage.
- `/scale`: use only for a clearly labeled garage specification/size comparison, not as gameplay dressing.
- `/isometric`: optional track overview / event-selection preview.
- `/globe`: not applicable to a compact closed-circuit Jaipur racer.
- `/bar-race`: not applicable to the real-time driving loop.

## Acceptance matrix

| ID | Requirement | Test / evidence |
|---|---|---|
| Q-01 | Reset restarts the complete race session | Unit test + Playwright: player, all rivals, timer, gates, leaderboard and result settlement reset together |
| Q-02 | Full race can finish | E2E or deterministic race-state test covering start, ordered gates, three laps, payout exactly once and return to garage |
| Q-03 | Vehicle visuals are not colliders | Physics regression: unchanged chassis mass, wheel layout and collision behavior after GLB addition |
| Q-04 | Repeated city dressing remains efficient | Draw-call/instance counter before and after, same fixed camera |
| Q-05 | PBR maps use correct color spaces | Tests: albedo sRGB, normal/roughness/AO/metalness linear |
| Q-06 | Local HDRI works offline | Block outbound network; environment and material response still render |
| Q-07 | Reflections stay bounded | Low disabled; Medium/High resolution and update cadence recorded |
| Q-08 | Fog is depth-correct and budgeted | Occlusion/edge test and target-device frame profile |
| Q-09 | Particle system has bounded work | Deterministic particle cap, allocation check and three-minute profile |
| Q-10 | Grade is readable | No clipped emissive highlights; HUD/road edge contrast preserved |
| Q-11 | Mobile input/layout remains usable | 360px emulation plus real Android touch run |
| Q-12 | No false performance claim | Report SwiftShader and physical-device numbers separately |

## Current blockers and release boundary

- The latest known Web CI run #94 at SHA `4e0800d4034a42c5babfb2ddaebde760b1d789c3` passed typecheck, unit tests and production build, but failed the desktop race acceptance flow at reset-state verification. Mobile acceptance passed. Fixing reset signaling is the first gate.
- No HDRI, vehicle GLB, GPU VFX framework or postprocessing dependency has been added by this plan.
- Physical Android install/runtime, sustained FPS, thermal behavior and full manual three-lap acceptance remain unverified.
- PR #4 remains Draft and targets `neon-drive-phase0`, not the repository's original Godot `main`. No merge or deployment is authorized by this plan.

## Reference documentation

- React Three Fiber compatibility and renderer model: https://r3f.docs.pmnd.rs/getting-started/installation
- React Three Rapier v2 compatibility: https://pmndrs.github.io/react-three-rapier/
- Drei Environment and local HDRI files: https://drei.docs.pmnd.rs/staging/environment
- Three.js Reflector limits: https://threejs.org/docs/pages/Reflector.html
- Poly Haven CC0 asset license: https://polyhaven.com/license
- React Three Postprocessing: https://www.npmjs.com/package/@react-three/postprocessing
- Wawa VFX: https://github.com/wass08/wawa-vfx
