# M5 Release Gate — NIGHT SHIFT: JAIPUR

## Merge sequence

Merge these feature branches into `main` in dependency order. Each pull request must target the already-updated `main`; do not merge a later milestone ahead of its prerequisite.

1. `m0-foundation` — core project, autoloads, save/time/weather/radio singletons.
2. `m1-jaipur-slice` — Jaipur slice, render profiles, shaders and accessibility HUD.
3. `m2-core-systems` — NPC scheduler, fitness, phone OS and radio integration.
4. `m3-narrative-slice` — mission chain, branching choice and persistence QA.
5. `m4-ci-runtime-gate` — Godot 4.8 headless CI and repository contracts.
6. `m5-android-export-ci` — export presets, Android export validation and release checklist.

For each PR: verify the base branch is current; inspect the complete diff; confirm the milestone's CI checks are green; verify no unrelated files or secrets were introduced; and merge only after required review. M5 must not change the four M0 autoload signatures, M1–M3 gameplay/render assets, or M4 validation behavior.

## Android export profile

The committed `export_presets.cfg` contains:

- **Android (Compatibility):** Android platform, package ID `com.vinitnightvibes.nightshiftjaipur`, ARM64-v8a and armeabi-v7a enabled, x86/x86_64 disabled, minimum SDK 24, target SDK 36, signed APK output.
- **Desktop Linux/X11 (Forward+):** x86_64 desktop export. The renderer is provided by `project.godot`: desktop `forward_plus`, mobile `gl_compatibility`.

The APK workflow runs on manual dispatch, pull requests targeting `main`, and release tags matching `v*`. It intentionally has no routine branch-push trigger. A green validation job does not mean an APK was built: the selected signing-secret set and matching Godot 4.8 export templates must both be available. Otherwise, the workflow summary reports **APK BUILD: SKIPPED** and uploads no APK.

## GitHub Actions signing secrets

Add secrets under **Repository → Settings → Secrets and variables → Actions → New repository secret**. Keep the keystore files, passwords and aliases out of Git, issue comments, workflow logs and artifacts.

| Secret | Purpose |
|---|---|
| `ANDROID_DEBUG_KEYSTORE_BASE64` | Base64-encoded debug signing keystore |
| `ANDROID_DEBUG_KEYSTORE_PASSWORD` | Debug keystore password |
| `ANDROID_DEBUG_KEY_ALIAS` | Debug key alias |
| `ANDROID_DEBUG_KEY_PASSWORD` | Debug key password |
| `ANDROID_RELEASE_KEYSTORE_BASE64` | Base64-encoded release signing keystore |
| `ANDROID_RELEASE_KEYSTORE_PASSWORD` | Release keystore password |
| `ANDROID_RELEASE_KEY_ALIAS` | Release key alias |
| `ANDROID_RELEASE_KEY_PASSWORD` | Release key password |

Debug and release keysets are separate. PR builds select the debug keyset. A `v*` tag selects the release keyset. A manual run lets the operator choose `debug` or `release`. The four secrets for the selected mode are all required; an incomplete set causes an explicit skip, not an unsigned or falsely successful APK.

To prepare a keystore secret value, base64-encode the keystore file locally and paste the resulting value into the corresponding repository secret. Never paste the binary or passwords into a tracked file. Preserve a protected backup of the release keystore: future application updates must be signed with the matching signing identity. Do not rotate or replace release signing keys without a deliberate migration/release plan.

Godot reads the key paths through its documented Android export environment variables: `GODOT_ANDROID_KEYSTORE_DEBUG_PATH`, `GODOT_ANDROID_KEYSTORE_DEBUG_USER`, `GODOT_ANDROID_KEYSTORE_DEBUG_PASSWORD`, and the corresponding `GODOT_ANDROID_KEYSTORE_RELEASE_*` variables. The workflow materializes the selected keystore only in the ephemeral runner directory and does not upload it.

## Release and merge gate

Before merging M5:

- [ ] M0 → M1 → M2 → M3 → M4 are merged in order and their expected files remain present.
- [ ] M4 Godot 4.8 CI passes on the M5 PR head.
- [ ] M5 preset-contract validation passes; package ID and both Android ABIs match this document.
- [ ] Desktop renderer remains Forward+ and mobile renderer remains Compatibility.
- [ ] No keystore, signing password, alias, or generated APK is committed.
- [ ] If signing secrets are absent, the workflow summary explicitly says APK BUILD: SKIPPED; do not describe this as an APK build pass.
- [ ] Before publishing a release tag, a release-mode run has completed with the release signing secrets and produced a downloadable APK artifact.
- [ ] Physical Redmi Note 7S-class smoke-test evidence is attached and reviewed; CI alone does not satisfy device sign-off.

## Redmi Note 7S-class physical smoke-test sign-off

Target baseline: Android 10, 4 GB RAM, Snapdragon 660-class hardware, Godot 4.8 Android Compatibility renderer. Use the APK produced by the release candidate under review. Record app version, commit SHA, APK SHA-256, device model/OS, date, tester and evidence for every row.

| Test | Required procedure | Expected result | Status / evidence |
|---|---|---|---|
| APK install and lifecycle | Install the signed APK; cold launch, background/resume, force-stop and relaunch | No install, startup, resume or missing-resource failure | NOT RUN |
| Save/load round-trip | Progress M01→M02→M03; save, close the app, relaunch and load | Mission state, clues, NPC memory, clock and branch choice restore consistently | NOT RUN |
| Custody branch A | In an isolated test save, complete M03 prerequisites and select `share_ira_meera`; restart and load | The selected option and its persistent flag/deltas survive restart | NOT RUN |
| Custody branch B | In a separate test save, complete M03 prerequisites and select `keep_babuji_aarav`; restart and load | The selected option and its persistent flag/deltas survive restart | NOT RUN |
| VNV rights gate | Test the deliberately unverified entry and any separately approved test entry | Missing, false or non-Boolean rights values never play; only Boolean true can pass the gate | NOT RUN |
| Audio buses | Exercise Radio, Phone and HUD independently at low/medium/high volume; test pause/stop and route changes | No bus cross-talk, stuck playback or audible clipping; independent controls work | NOT RUN |
| Thermals / FPS | Run the same district loop for at least 10 minutes; record frame-time/FPS samples and device temperature before/after | No crash or sustained thermal runaway; agreed minimum FPS/frame-pacing target is recorded before sign-off | NOT RUN |
| Visual / touch parity | Inspect wet asphalt, fog/cone effects, profile color grading, shadow/reflection fallbacks, joystick, Interact and dialogue controls | Compatibility fallbacks remain legible and touch targets remain usable on the device | NOT RUN |

**Sign-off record**

| Field | Value |
|---|---|
| Candidate commit SHA | NOT RECORDED |
| APK SHA-256 | NOT RECORDED |
| Device / Android build | NOT RECORDED |
| Tester / test date | NOT RECORDED |
| Overall device sign-off | NOT RUN |

No physical-device or APK-install test is represented as passed by this document or by GitHub-hosted headless CI.
