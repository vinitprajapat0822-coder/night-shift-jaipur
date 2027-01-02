# Phase 0 verification record

## Repository migration

- Source repository: \`vinitprajapat0822-coder/night-shift-jaipur\`.
- Browser game branch: \`neon-drive-bmw-career\`.
- The original Night Shift: Jaipur Godot project remains preserved on the original \`main\` branch and in its history.
- The browser branch is rebuilt as a clean React/Three.js project tree. Godot scenes, scripts, mission/NPC data, export presets, Android export workflows and Godot-specific CI files are intentionally excluded from this branch.
- The Pink City Night palette, wet-asphalt roughness/clearcoat response and streetlight color treatment were adapted from the original project into web-native TypeScript and Three.js.

## Source-level checks

- \`package.json\` and TypeScript configuration files are checked as JSON source.
- TypeScript/TSX source was syntax-checked locally with the globally available TypeScript transpiler.
- Responsive and reduced-motion CSS rules are included.
- These source checks are not a substitute for dependency installation, full typechecking or browser testing.

## Checks blocked or not yet run

- Dependency installation could not complete in the original workspace because npm registry DNS resolution returned \`EAI_AGAIN\`.
- No \`package-lock.json\` has been generated or fabricated.
- Full \`npm run typecheck\`, \`npm test\`, \`npm run build\` and browser runtime tests remain unverified until a network-enabled Node.js environment runs them.

## Required validation

Run from the project root with Node.js 22.12+ and npm 10+:

\`\`\`bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
\`\`\`

Do not start Phase 1 vehicle dynamics until typecheck, tests, production build and browser startup have been verified.
