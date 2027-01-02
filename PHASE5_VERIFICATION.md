# NEON DRIVE Phase 5 verification ledger

## Source snapshot

- Repository: `vinitprajapat0822-coder/night-shift-jaipur`.
- Feature branch: `neon-drive-bmw-career`.
- Base: verified Phase 4 HEAD `f519c391a42c59eac471e0712e709d785e904ec7`.
- Original Godot `main` remains out of scope and unchanged.
- No runtime dependencies added.

## Implemented

- Garage screen on the existing `garage` route.
- Three original generic vehicle setups: NEON S1, VOLT GT and APEX RS. They share existing procedural chassis geometry and vary by paint/performance profile; no unique/licensed BMW asset is claimed.
- Vehicle purchase/unlock with earned in-game credits.
- Powertrain, tyre-compound and steering-kit upgrades, each with three levels and escalating credit costs.
- Upgrades apply to the player Rapier vehicle controller: engine force, speed limit, wheel friction/side grip and steering authority. Chassis mass changes with vehicle selection.
- Career series: Rookie Night Run, Midnight Sprint and Pink City Grand Prix. Events unlock at 0, 1 and 3 career wins; event tiers scale AI rival pace.
- Race completion result panel and placement reward. Credits = event completion reward + placement bonus.
- Duplicate race completion is idempotent through stored race IDs. Locked event settlement is rejected.
- Career save persists in browser local storage with sanitization of malformed values, unknown vehicle IDs and out-of-range upgrade levels.
- Save includes credits, owned/selected vehicle, selected event, upgrades, wins, podiums, best place, event wins and recent settled race IDs.
- Phase 3 backfill included: asphalt PBR maps, one quality-gated puddle reflector, pooled rain points and procedural engine tone.

## Explicit boundaries

- Career data is local to the current browser profile; there is no account, cloud sync or cross-device save.
- Vehicle setups share the generic procedural car body. Distinct GLTF models, licensed brand designs and a full part-by-part visual customization system are not included.
- Race/event progression uses one existing circuit, with event difficulty represented by rival pace multipliers.
- No online multiplayer, server leaderboard, paid credits, ads or external payment flow.
- True volumetric fog, external HDRI and final LUT color grading remain pending.
- No browser hands-on acceptance, Android physical-device test, GPU/CPU profile or 60 FPS measurement is claimed.

## Acceptance matrix

| Check | Evidence | Result |
|---|---|---|
| Career save sanitization | `src/career/careerProgression.test.ts` | Added; exact-head CI pending |
| Vehicle purchase | Purchase validation and selected vehicle tests | Added; exact-head CI pending |
| Upgrade caps and prices | Level limit, escalation and modifier tests | Added; exact-head CI pending |
| Event unlocks | 0 / 1 / 3 wins gate tests | Added; exact-head CI pending |
| Race rewards | Placement payout and duplicate completion tests | Added; exact-head CI pending |
| Locked-event payout | Settlement rejects locked tier | Added; exact-head CI pending |
| Local persistence store | `src/store/careerStore.test.ts` | Added; exact-head CI pending |
| Strict TypeScript / tests / build | GitHub Actions | Pending exact final head |
| Garage mobile layout and keyboard | Browser interaction | Not manually tested |
| Full-race career payout | Complete multi-car 3-lap browser playtest | Not manually tested |

## Codelit planning status

- Product Plan, System Architecture, Supervised Agent Team and Connected Implementation Handoff templates were retrieved and used as planning references.
- The Codelit connector exposes public templates only in this workflow; no Codelit account draft, independent agent execution, deployment or external side effect is claimed.

## Release and recovery

- Work remains isolated to `neon-drive-bmw-career`.
- Existing draft PR #4 remains open, draft and targets `neon-drive-phase0`, not `main`.
- No merge or deployment is part of Phase 5.
