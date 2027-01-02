# NEON DRIVE Phase 3 verification ledger

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Implemented as a backfill on the Phase 4 feature branch; it does not alter original Godot `main`.
- No runtime dependencies were added.

## Implemented

- Vehicle dynamics command model accepts bounded engine, maximum-speed, grip, steering and mass modifiers.
- Deterministic procedural asphalt albedo, roughness and tangent-space normal maps.
- Correct texture color-space contract: albedo is sRGB; roughness and normal maps are linear.
- One bounded planar Reflector puddle, quality-gated to medium/high with capped 256/384 resolution.
- One pooled `THREE.Points` rain field. Particle positions are mutated in place and draw-call count is one for the particle field.
- Procedural Web Audio engine tone with a user-visible mute toggle.
- Existing ACES filmic output and procedural Lightformer environment retained.

## Remaining visual limits

- No external HDRI image asset.
- No true depth-aware raymarched volumetric fog or godrays. Existing distance fog remains.
- Particle buffers are CPU-updated; no GPU particle simulation framework was introduced.
- No final LUT/3D color-grade pass.
- Planar reflection is one bounded puddle only; no full-track reflection pass.
- The reflector's actual GPU cost and artifacts are not measured on a physical target device.

## Acceptance matrix

| Check | Evidence | Result |
|---|---|---|
| Asphalt map generation | `src/materials/asphaltTextures.test.ts` | Added; exact-head CI pending |
| Texture color spaces | Unit assertion for sRGB albedo and linear roughness/normal maps | Added; exact-head CI pending |
| Vehicle modifier regression | `src/physics/vehicleDynamics.test.ts` | Added; exact-head CI pending |
| Reflection lifecycle | `BoundedPuddleReflector` useMemo/dispose and quality gate | Source implemented; browser artifact inspection pending |
| Particle lifecycle | Pooled BufferGeometry, in-place updates, cleanup | Source implemented; device profiling pending |
| Audio lifecycle | User gesture start, mute, stop and unmount cleanup | Source implemented; listening test pending |
| Strict TypeScript / tests / build | GitHub Actions | Pending exact final head |
| GPU/CPU and 60 FPS | Representative browser/Android profile | Not measured |

## Quality pillar status

- PBR: procedural asphalt maps and automotive clearcoat implemented.
- Soft shadows: existing Drei SoftShadows retained, quality-gated.
- HDRI: procedural Lightformer environment; external HDRI pending.
- Planar reflections: bounded puddle reflector implemented, medium/high only.
- Volumetric fog: distance fog only; true volumetric pass pending.
- Particles: pooled CPU-updated rain points; GPU particles pending.
- Color grading: ACES filmic tone mapping; final LUT grade pending.

## Release boundary

A source-level CI pass does not establish reflection quality, sound quality, mobile stability or 60 FPS. Manual visual, audio and device checks remain unverified.
