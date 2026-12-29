# NIGHT SHIFT: JAIPUR

Godot 4.8 project with **Forward+** for desktop and **Compatibility** for Android.

## Download & Test Builds

### Build and download

- **Manual Android export:** [Open the Android Export workflow](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/workflows/android_export.yml). Use **Run workflow** and choose `debug` or `release`. This workflow currently lives on `m5-android-export-ci`; GitHub exposes the manual trigger only after the workflow file is present on the default branch. Merge the M5 branch into the default branch before expecting the Run workflow control to appear. See [GitHub's manual workflow instructions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- **Latest signed release APK:** [Download NIGHT_SHIFT_JAIPUR-release.apk](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/releases/latest/download/NIGHT_SHIFT_JAIPUR-release.apk) · [Browse GitHub Releases](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/releases). The direct APK link becomes available only after a `v*` tag build exports and publishes the signed release asset. The three release-keystore secrets documented in [the M5 release gate](docs/RELEASE_GATE_M5.md#github-actions-signing-secrets) must be configured. No published APK release asset exists yet.
- **Debug / CI APK artifacts:** Download the artifact from a successful Android Export workflow run and extract the ZIP. These artifacts are temporary and expire after **14 days**. Manual dispatch uploads an Actions artifact; only a successful signed `v*` tag build publishes the persistent GitHub Release asset.

### CI branches

[![M4 CI](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/workflows/godot_ci.yml/badge.svg?branch=m4-ci-runtime-gate)](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/tree/m4-ci-runtime-gate)  
[M4 branch](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/tree/m4-ci-runtime-gate) · [M4 CI run #10](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52478586201)

[![M5 CI](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/workflows/godot_ci.yml/badge.svg?branch=m5-android-export-ci)](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/tree/m5-android-export-ci)  
[M5 branch](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/tree/m5-android-export-ci) · [M5 CI run #19](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52481728305)

### Redmi Note 7S — Android Compatibility smoke test

1. Obtain a signed test APK from a successful Android Export run. For an Actions artifact, download and extract its ZIP first.
2. On the Redmi Note 7S, allow **Install unknown apps** for the browser or file manager opening the APK, install it, then revoke that install permission.
3. Launch the app and verify the touch HUD: joystick movement, Interact control, dialogue choices, and readable/tappable controls.
4. Progress through a test session, save, fully close the app, relaunch, and load. Verify mission progress, clues, NPC memory, clock, and selected branch are restored.
5. Test `c01_register_custody` in separate test saves: select `share_ira_meera` in one save and `keep_babuji_aarav` in another. Restart and reload each save; verify the matching choice, persistent flags, and deltas remain intact.

### Verification status

| Check | Evidence | Status |
|---|---|---|
| M4 baseline CI | [Run #10](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52478586201) on `fa7770de1d59cdb535778269f1cd725fc348849b` | **PASS** |
| M5 finalization CI | [Run #19](https://github.com/vinitprajapat0822-coder/night-shift-jaipur/actions/runs/52481728305) on `454da50398911d369916e1860c57c5783ea4fa23`: 79 deterministic contracts, Godot 4.8 headless import, 14 project-context scripts with 0 load failures, and 21/21 M3 QA checks | **PASS** |
| Android APK export and signature verification | Android Export workflow has not been run; no APK artifact or published release is verified | **NOT RUN** |
| Redmi Note 7S install, launch, and touch HUD | Requires a physical device and exported APK | **NOT RUN** |
| Android save/load and `c01_register_custody` persistence | Requires install, app restart, and separate-save device checks | **NOT RUN** |

A green Godot CI run validates repository contracts and headless project checks; it does **not** prove Android export, APK installation, or physical-device behavior. Record the APK SHA-256, commit, Android build, and test evidence in the M5 release gate after the device run.
