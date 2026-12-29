# M4 QA Runbook — NIGHT SHIFT: JAIPUR

## Scope and status semantics

This runbook covers checks that require a Godot editor/runtime, a desktop GPU, or a physical Android device. The GitHub CI contract validator is not a substitute for these checks. Record each item as **PASS**, **FAIL**, or **NOT RUN** with the Godot version, device/OS, renderer, build identifier, and evidence.

## PC — Godot 4.8 stable / Forward+

1. Open the project in Godot 4.8 stable and select the **Forward+** renderer. Run the project from a clean user-data profile; confirm the Jaipur slice, mission HUD, dialogue overlay, phone UI, and input actions initialize without parser, resource, or runtime errors.
2. Save/load round-trip:
   - Start a clean slot and progress M01, then M02.
   - In M03, complete the two prerequisite objectives and choose each custody branch in separate test saves.
   - Save, quit the process, relaunch, and load each slot. Confirm the selected branch, canon flag, trust/heat/exposure deltas, completed objectives, unlocked clues, active/completed mission lists, and NPC memory remain consistent.
   - Advance story time across a schedule boundary and repeat the save/load check. Confirm schedule restoration and the saved day/minute state.
3. Audio buses: play a permitted VNV test track only when its manifest flag is Boolean true; verify an unverified or missing-rights entry remains blocked. Exercise Radio, Phone, and HUD volume independently, confirm all route to Master, and check there is no clipping, stuck playback, or audio after stop/pause.
4. Rendering and visual parity:
   - Check PBR material response on wet asphalt under direct and ambient light; verify roughness/ORM changes are visible rather than flat albedo-only shading.
   - Inspect soft-shadow stability, Environment/HDRI contribution, and the Forward+ planar-reflection hook from multiple camera angles.
   - Inspect volumetric-cone depth/falloff and wet-weather response; confirm particle effects (where placed in the slice) do not obscure navigation or subtitles.
   - Cycle Pink City Night, Monsoon Slate, Winter Fog, and Summer Gold. Confirm color grading is consistent across world materials, UI legibility, and subtitle contrast.
5. Accessibility and interaction: navigate dialogue choices with keyboard and gamepad; change subtitle scale; verify touch controls remain usable in the editor's touch emulation; confirm camera-shake preference is respected.

## Android — Godot 4.8 stable / Compatibility

Target the lower-end Android baseline represented by a Redmi Note 7S-class device (Android 10, 4 GB RAM, Snapdragon 660). Use the **Compatibility** mobile renderer; do not infer device success from a desktop Compatibility preview.

1. Confirm Android export templates and a valid Android export preset are installed/configured. Export a debug APK. If either prerequisite is absent, record APK export as **NOT RUN / BLOCKED**, not PASS.
2. Install the APK on the physical device, cold-launch it, background/resume it, and relaunch after force-stop. Check for startup crashes, missing resources, audio-device failures, and save migration issues.
3. Save/load round-trip: repeat M01 → M02 → M03 progression, branch selection, process restart, NPC memory, and story-clock restoration checks. Verify the same persistent state seen on PC.
4. Audio buses: test Radio, Phone, and HUD independently at low/medium/high volume; verify stop/pause behavior, output routing, and the VNV Boolean rights block on device speakers and headphones.
5. Shader parity: inspect wet asphalt, fog/cone materials, environment profiles, shadow fallback, reflections, and particles under Compatibility. Record features that are intentionally reduced or unsupported; confirm fallbacks do not become black/transparent materials or hide gameplay cues.
6. Touch and responsiveness: test joystick, Interact, phone navigation, dialogue-choice buttons, subtitle scaling, safe-area margins, orientation behavior, and small-screen layout. Check sustained frame pacing, memory pressure, thermal throttling, and scene transitions during a 10-minute play session.

## Evidence record

| Target | Required evidence | Status |
|---|---|---|
| CI / Python contracts | [GitHub Actions run #9](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52478429942); 63 deterministic contract checks | PASS |
| Godot import + GDScript parse | Godot 4.8 stable; headless import; standalone check-only; 14 project-context scripts loaded with 0 parse failures | PASS |
| M3 Godot QA script | [Run #9 log](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52478429942); 21 assertions passed, 0 failed | PASS |
| PC Forward+ | GPU/driver, save slots, audio, visual and accessibility captures | NOT RUN |
| Android Compatibility | Device/OS, APK build ID, cold-launch and round-trip evidence | NOT RUN |
| Android APK export | Export preset/template versions and export log | NOT RUN |

Run #9 emitted one expected warning: RadioController blocked the deliberately unverified VNV test track. The job had no error-level failures. CI/headless results do not certify PC Forward+ gameplay, physical Android Compatibility behavior, or APK export. Do not change those device rows to PASS without their actual run log or hardware evidence.
