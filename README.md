# NEON DRIVE — BMW Career Edition

A browser-based, single-player 3D arcade circuit-racing game foundation. This branch reuses the visual direction of the existing Night Shift: Jaipur project while preserving the original Godot project on the default branch.

## Stack

- React 19 + TypeScript strict + Vite
- Three.js + React Three Fiber + Drei
- React Three Rapier (Rapier WASM)
- Zustand for low-frequency UI/settings state
- Howler.js audio abstraction
- Tailwind CSS v4 Vite plugin
- Vitest smoke tests

## Night Shift content reused

The original Night Shift project contains a Pink City Night environment profile, wet-asphalt shader behavior, volumetric streetlight-cone treatment, and low/medium/high rendering controls. This branch ports the relevant visual design into web-native TypeScript/Three.js configuration:

- \`src/config/nightShiftTheme.ts\` adapts the Pink City Night palette: slate sky, terracotta practical lights, dark ground and warm fog.
- \`src/components/scene/Road.tsx\` adapts the wet-asphalt roughness and clearcoat response.
- \`src/components/Scene.tsx\` uses the ported palette for background, fog and lighting.
- \`src/components/scene/CityBlocks.tsx\` uses the palette for building and streetlight accents.

Original reference files on the preserved Night Shift \`main\` branch:

- \`render/profiles/pink_city_night.tres\`
- \`render/shaders/wet_asphalt.gdshader\`
- \`render/shaders/volumetric_cone.gdshader\`
- \`systems/realism_manager.gd\`

These Godot assets are references, not runtime dependencies. Raw Godot scripts, shaders, scenes, missions, NPC data, Android export settings and Godot CI workflows are excluded from this browser-game branch. The original default branch and its history remain preserved.

## Phase 0 scope

Included:

- Responsive NEON DRIVE title/foundation screen.
- Procedural generic sports-car showcase (not a licensed BMW model).
- Instanced procedural city blocks and road.
- Night Shift Pink City Night color-profile port.
- PBR-style wet-asphalt material response using roughness and clearcoat.
- Procedural Lightformer environment, scene lighting, distance fog and soft-shadow setup.
- Rapier provider with a rigid-body chassis smoke test on a static floor.
- Zustand settings store; no per-frame physics state in Zustand.
- Howler audio abstraction, input abstraction and low/medium/high quality settings.

Not included yet:

- Raycast vehicle controller, suspension, steering, gearbox, drift or nitro.
- Spline track, checkpoints, laps, AI opponents or race ranking.
- BMW catalogue, licensed vehicle models, garage unlocks or career rewards.
- Production planar reflections, depth-aware volumetric shafts, tire smoke, sparks or skid marks.
- Final vehicle audio assets, fully wired mobile controls or publishing integration.

## Requirements

- Node.js 20.19+ or 22.12+
- npm 10+
- Browser with WebGL 2 support

## Install and run

\`\`\`bash
npm install
npm run dev
\`\`\`

## Verification

\`\`\`bash
npm run typecheck
npm test
npm run build
\`\`\`

Generate \`package-lock.json\` by running \`npm install\` in a network-enabled environment. No lockfile is fabricated. See \`PHASE0_VERIFICATION.md\` for checks performed and checks still pending.

## Next milestone

Phase 1: validate the Rapier \`DynamicRayCastVehicleController\` integration, then implement one controllable player chassis with four raycast suspension wheels. Do not add full AI or career progression before the player vehicle is stable.

## Asset and IP note

The placeholder vehicle uses original generic geometry. BMW marks, badges, official models and distinctive protected designs require appropriate rights before public or commercial distribution.
