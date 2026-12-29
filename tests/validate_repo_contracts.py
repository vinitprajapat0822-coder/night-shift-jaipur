#!/usr/bin/env python3
"""Deterministic repository contracts for NIGHT SHIFT: JAIPUR M4 CI."""

from __future__ import annotations

import configparser
import json
import re
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
AXES = ("trust", "heat", "exposure")
EXPECTED_AUTOLOADS = {
    "EventBus": "*res://systems/event_bus.gd",
    "SaveManager": "*res://systems/save_manager.gd",
    "TimeWeather": "*res://systems/time_weather.gd",
    "RadioController": "*res://systems/radio_controller.gd",
}
MISSION_FILES = {
    "m01_static_midnight": "data/missions/m01_static_midnight.json",
    "m02_tape_zero_one": "data/missions/m02_tape_zero_one.json",
    "m03_missing_register": "data/missions/m03_missing_register.json",
}
RESOURCE_PREFIX = "res:" + "/" + "/"
RESOURCE_RE = re.compile(re.escape(RESOURCE_PREFIX) + r"([A-Za-z0-9_./-]+)")
EXT_RESOURCE_RE = re.compile(r"^\[ext_resource\b[^\]]*?\bpath\s*=\s*\"([^\"]+)\"", re.MULTILINE)
SCENE_HEADER_RE = re.compile(r"^\[gd_scene\b([^\]]*)\]$", re.MULTILINE)
LOAD_STEPS_RE = re.compile(r"\bload_steps\s*=\s*(\d+)\b")
FORMAT_RE = re.compile(r"\bformat\s*=\s*(\d+)\b")
AUTOLOAD_RE = re.compile(r"^([A-Za-z][A-Za-z0-9_]*)=\"([^\"]+)\"$", re.MULTILINE)
CLOCK_RE = re.compile(r"^(?:[01]\d|2[0-3]):[0-5]\d$")
MARKERS = ("TO" + "DO", "FIX" + "ME", "HA" + "CK", "PLACE" + "HOLDER")
MARKER_RE = re.compile(r"\b(?:" + "|".join(MARKERS) + r")\b", re.IGNORECASE)

errors: list[str] = []
checks = 0


def check(condition: bool, message: str) -> None:
    global checks
    checks += 1
    if not condition:
        errors.append(message)


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as exc:
        errors.append(f"{path.relative_to(ROOT)}: cannot read UTF-8 text ({exc})")
        return ""


def load_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        errors.append(f"{path.relative_to(ROOT)}: invalid or unreadable JSON ({exc})")
        return None


def minute_of_day(value: Any) -> int | None:
    if not isinstance(value, str) or not CLOCK_RE.fullmatch(value):
        return None
    hours, minutes = value.split(":")
    return int(hours) * 60 + int(minutes)


def verify_all_json() -> dict[str, Any]:
    json_paths = sorted((ROOT / "data").rglob("*.json"))
    check(bool(json_paths), "data/: at least one JSON file must exist")
    parsed: dict[str, Any] = {}
    for path in json_paths:
        item = load_json(path)
        if item is not None:
            parsed[path.relative_to(ROOT).as_posix()] = item
    check(len(parsed) == len(json_paths), "data/: every JSON file must parse")
    return parsed


def verify_mission_contracts(parsed: dict[str, Any]) -> None:
    missions: dict[str, dict[str, Any]] = {}
    for mission_id, relative_path in MISSION_FILES.items():
        value = parsed.get(relative_path)
        check(isinstance(value, dict), f"{relative_path}: mission root must be an object")
        if isinstance(value, dict):
            missions[mission_id] = value

    if len(missions) != 3:
        return

    check(
        missions["m01_static_midnight"].get("prerequisites") == [],
        "M01 must have no prerequisite",
    )
    check(
        missions["m02_tape_zero_one"].get("prerequisites") == ["m01_static_midnight"],
        "M02 must require M01",
    )
    check(
        missions["m03_missing_register"].get("prerequisites") == ["m02_tape_zero_one"],
        "M03 must require M02",
    )

    mission_ids = [item.get("mission_id") for item in missions.values()]
    check(len(set(mission_ids)) == 3, "M01–M03 mission_id values must be unique")

    for mission_id, mission in missions.items():
        speakers = mission.get("speakers")
        check(
            isinstance(speakers, list) and bool(speakers)
            and all(isinstance(s, dict) and s.get("speaker_id") for s in speakers),
            f"{mission_id}: speaker metadata must be present",
        )

    custody_choices = [
        choice
        for choice in missions["m03_missing_register"].get("persistent_choices", [])
        if isinstance(choice, dict) and choice.get("choice_id") == "c01_register_custody"
    ]
    check(len(custody_choices) == 1, "M03 must define exactly one c01_register_custody choice")
    if len(custody_choices) != 1:
        return

    choice = custody_choices[0]
    check(choice.get("persistent") is True, "c01_register_custody must be persistent")
    options = choice.get("options")
    expected_options = {"share_ira_meera", "keep_babuji_aarav"}
    check(
        isinstance(options, list)
        and len(options) == 2
        and {o.get("option_id") for o in options if isinstance(o, dict)} == expected_options,
        "c01_register_custody must contain exactly the two required option IDs",
    )
    if not isinstance(options, list):
        return
    for option in options:
        if not isinstance(option, dict):
            check(False, "Each custody option must be an object")
            continue
        delta = option.get("state_delta")
        valid_delta = isinstance(delta, dict) and all(
            type(delta.get(axis)) in (int, float) for axis in AXES
        )
        check(
            valid_delta,
            f"{option.get('option_id', 'unknown option')}: numeric trust/heat/exposure deltas required",
        )


def verify_npc_schedule(parsed: dict[str, Any]) -> None:
    relative = "data/npcs/npc_state_model.json"
    npc = parsed.get(relative)
    check(isinstance(npc, dict), f"{relative}: NPC root must be an object")
    if not isinstance(npc, dict):
        return
    schedule = npc.get("schedule")
    check(isinstance(schedule, dict), f"{relative}: schedule object is required")
    if not isinstance(schedule, dict):
        return

    check(bool(schedule.get("schedule_id")), f"{relative}: schedule_id is required")
    days = schedule.get("days")
    check(
        isinstance(days, list) and bool(days)
        and all(isinstance(day, str) and day for day in days),
        f"{relative}: schedule days must be a non-empty string list",
    )
    blocks = schedule.get("blocks")
    check(isinstance(blocks, list) and bool(blocks), f"{relative}: schedule blocks are required")
    if isinstance(blocks, list):
        for index, block in enumerate(blocks):
            valid = isinstance(block, dict)
            if valid:
                start = minute_of_day(block.get("start"))
                end = minute_of_day(block.get("end"))
                valid = (
                    start is not None
                    and end is not None
                    and end > start
                    and all(bool(block.get(key)) for key in ("location_id", "activity", "availability"))
                )
            check(valid, f"{relative}: schedule block {index} needs valid bounds and location/activity/availability")
    sunday = schedule.get("sunday_override")
    check(
        isinstance(sunday, dict)
        and bool(sunday.get("availability"))
        and isinstance(sunday.get("exceptions"), list),
        f"{relative}: sunday_override must define availability and exceptions",
    )


def verify_radio_contracts(parsed: dict[str, Any]) -> None:
    relative = "data/radio/vnv_manifest.json"
    manifest = parsed.get(relative)
    check(isinstance(manifest, dict), f"{relative}: manifest root must be an object")
    if not isinstance(manifest, dict):
        return
    policy = manifest.get("rights_policy")
    policy_valid = (
        isinstance(policy, dict)
        and policy.get("required_field") == "rights_verified"
        and policy.get("allow_playback_only_when_boolean_true") is True
        and policy.get("missing_or_non_boolean_value") == "deny"
    )
    check(policy_valid, "VNV policy must deny playback unless rights_verified is Boolean true")
    tracks = manifest.get("tracks")
    check(isinstance(tracks, list), "VNV tracks must be a JSON array")
    if isinstance(tracks, list):
        for index, track in enumerate(tracks):
            check(
                isinstance(track, dict) and type(track.get("rights_verified")) is bool,
                f"VNV track {index}: rights_verified must be a JSON Boolean",
            )

    radio_source = ROOT / "systems" / "radio_integration.gd"
    radio_text = read_text(radio_source)
    strict_guard = "typeof(rights_value) == TYPE_BOOL and bool(rights_value)"
    check(strict_guard in radio_text, "RadioIntegration must keep its strict Boolean-true guard")
    qa_text = read_text(ROOT / "tests" / "qa_m3_schema_check.gd")
    check(strict_guard in qa_text, "M3 Godot QA must assert the strict VNV Boolean guard")


def verify_project_autoloads() -> None:
    project_path = ROOT / "project.godot"
    project = read_text(project_path)
    autoload_section = re.search(r"^\[autoload\]\s*$([\s\S]*?)(?=^\[|\Z)", project, re.MULTILINE)
    check(autoload_section is not None, "project.godot must contain an [autoload] section")
    if autoload_section is None:
        return
    actual = dict(AUTOLOAD_RE.findall(autoload_section.group(1)))
    check(actual == EXPECTED_AUTOLOADS, "M0 autoload names and res:// signatures must remain unchanged")
    mobile_renderer = re.search(
        r'^renderer/rendering_method\.mobile="([^"]+)"$',
        project,
        re.MULTILINE,
    )
    check(
        mobile_renderer is not None and mobile_renderer.group(1) == "gl_compatibility",
        "project.godot mobile renderer must remain Compatibility",
    )


def repo_files_under(*directory_names: str):
    for directory_name in directory_names:
        directory = ROOT / directory_name
        if directory.exists():
            yield from sorted(path for path in directory.rglob("*") if path.is_file())


def verify_markers_and_resource_paths() -> None:
    roots = ("systems", "ui", "world", "tests")
    checked_files = 0
    for path in repo_files_under(*roots):
        checked_files += 1
        try:
            source = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            continue
        for match in MARKER_RE.finditer(source):
            line = source.count("\n", 0, match.start()) + 1
            errors.append(
                f"{path.relative_to(ROOT)}:{line}: prohibited marker token {match.group(0)!r}"
            )
        for match in RESOURCE_RE.finditer(source):
            relative = match.group(1).rstrip("/")
            if not relative:
                continue
            target = (ROOT / relative).resolve()
            try:
                target.relative_to(ROOT.resolve())
            except ValueError:
                errors.append(f"{path.relative_to(ROOT)}: resource path escapes project root: {relative}")
                continue
            if not target.exists():
                errors.append(f"{path.relative_to(ROOT)}: broken {RESOURCE_PREFIX}{relative} reference")
    check(checked_files > 0, "systems/, ui/, world/, and tests/ must contain source files")


def verify_scene_contracts() -> None:
    scene_paths = sorted(
        path for path in repo_files_under("systems", "ui", "world", "tests")
        if path.suffix == ".tscn"
    )
    check(bool(scene_paths), "at least one Godot scene must exist under the scanned project folders")
    for path in scene_paths:
        source = read_text(path)
        header = SCENE_HEADER_RE.search(source)
        check(header is not None, f"{path.relative_to(ROOT)}: gd_scene header is required")
        if header is None:
            continue

        load_steps_match = LOAD_STEPS_RE.search(header.group(1))
        load_steps = int(load_steps_match.group(1)) if load_steps_match else 0
        check(
            load_steps_match is not None and load_steps > 0,
            f"{path.relative_to(ROOT)}: load_steps must be a positive integer in the scene header",
        )

        format_match = FORMAT_RE.search(header.group(1))
        scene_format = int(format_match.group(1)) if format_match else 0
        check(scene_format > 0, f"{path.relative_to(ROOT)}: scene format must be a positive integer")
        if scene_format < 3 and load_steps_match is not None:
            expected_steps = (
                len(re.findall(r"^\[ext_resource\b", source, re.MULTILINE))
                + len(re.findall(r"^\[sub_resource\b", source, re.MULTILINE))
                + 1
            )
            check(
                load_steps == expected_steps,
                f"{path.relative_to(ROOT)}: legacy load_steps must equal ext_resource + sub_resource + 1 ({expected_steps})",
            )

        for resource_path in EXT_RESOURCE_RE.findall(source):
            if not resource_path.startswith(RESOURCE_PREFIX):
                continue
            relative = resource_path[len(RESOURCE_PREFIX):]
            target = ROOT / relative
            check(
                target.exists(),
                f"{path.relative_to(ROOT)}: missing ext_resource {resource_path}",
            )

def verify_export_preset_contracts() -> None:
    relative = "export_presets.cfg"
    source = read_text(ROOT / relative)
    parser = configparser.ConfigParser(interpolation=None, strict=True)
    try:
        parser.read_string(source)
    except configparser.Error as exc:
        errors.append(f"{relative}: invalid Godot export preset configuration ({exc})")
        return

    def value(section: str, key: str) -> str | None:
        if not parser.has_section(section) or not parser.has_option(section, key):
            return None
        return parser.get(section, key).strip().strip('"')

    check(
        set(parser.sections()) == {"preset.0", "preset.0.options", "preset.1", "preset.1.options"},
        f"{relative}: exactly two complete export presets are required",
    )

    android = "preset.0"
    android_options = "preset.0.options"
    check(value(android, "name") == "Android (Compatibility)", "Android export preset name must be Android (Compatibility)")
    check(value(android, "platform") == "Android", "Android export preset platform must be Android")
    check(
        value(android, "export_path") == "build/android/NIGHT_SHIFT_JAIPUR.apk",
        "Android export preset must target the documented APK path",
    )
    check(
        value(android_options, "package/unique_name") == "com.vinitnightvibes.nightshiftjaipur",
        "Android package ID must remain com.vinitnightvibes.nightshiftjaipur",
    )
    check(
        value(android_options, "architectures/arm64-v8a") == "true"
        and value(android_options, "architectures/armeabi-v7a") == "true",
        "Android export must enable both ARM64-v8a and armeabi-v7a",
    )
    check(
        value(android_options, "architectures/x86") == "false"
        and value(android_options, "architectures/x86_64") == "false",
        "Android export must not enable unsupported x86 architectures",
    )
    check(
        value(android_options, "gradle_build/use_gradle_build") == "false",
        "Android export must use the Godot prebuilt APK templates",
    )
    check(
        value(android_options, "package/signed") == "true",
        "Android export preset must require signed APK output",
    )
    check(
        value(android_options, "keystore/debug") == ""
        and value(android_options, "keystore/release") == ""
        and value(android_options, "keystore/debug_user") == ""
        and value(android_options, "keystore/release_user") == ""
        and value(android_options, "keystore/debug_password") == ""
        and value(android_options, "keystore/release_password") == "",
        "Android export preset must not contain checked-in signing credentials",
    )
    check(
        value(android_options, "gradle_build/min_sdk") == "24"
        and value(android_options, "gradle_build/target_sdk") == "36",
        "Android export SDK bounds must match the M5 baseline",
    )

    desktop = "preset.1"
    desktop_options = "preset.1.options"
    check(
        value(desktop, "name") == "Desktop Linux/X11 (Forward+)"
        and value(desktop, "platform") == "Linux/X11",
        "Desktop export preset must be Linux/X11 Forward+",
    )
    check(
        value(desktop, "export_path") == "build/desktop/NIGHT_SHIFT_JAIPUR.x86_64",
        "Desktop export preset must target the x86_64 build path",
    )
    check(
        value(desktop_options, "binary_format/architecture") == "x86_64",
        "Desktop export architecture must be x86_64",
    )

    project = read_text(ROOT / "project.godot")
    desktop_renderer = re.search(
        r'^renderer/rendering_method="([^"]+)"    parsed = verify_all_json()
    verify_mission_contracts(parsed)
    verify_npc_schedule(parsed)
    verify_radio_contracts(parsed)
    verify_project_autoloads()
    verify_markers_and_resource_paths()
    verify_scene_contracts()
    verify_export_preset_contracts()

    if errors:
        print(f"[M4 CONTRACTS] FAIL: {len(errors)} error(s) across {checks} checks.")
        for issue in errors:
            print(f"::error::{issue}")
        return 1

    print(f"[M4 CONTRACTS] PASS: {checks} deterministic checks; all data JSON, missions, NPC, VNV, autoload, scene and resource contracts hold.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
,
        project,
        re.MULTILINE,
    )
    mobile_renderer = re.search(
        r'^renderer/rendering_method\.mobile="([^"]+)"    parsed = verify_all_json()
    verify_mission_contracts(parsed)
    verify_npc_schedule(parsed)
    verify_radio_contracts(parsed)
    verify_project_autoloads()
    verify_markers_and_resource_paths()
    verify_scene_contracts()

    if errors:
        print(f"[M4 CONTRACTS] FAIL: {len(errors)} error(s) across {checks} checks.")
        for issue in errors:
            print(f"::error::{issue}")
        return 1

    print(f"[M4 CONTRACTS] PASS: {checks} deterministic checks; all data JSON, missions, NPC, VNV, autoload, scene and resource contracts hold.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
,
        project,
        re.MULTILINE,
    )
    check(
        desktop_renderer is not None and desktop_renderer.group(1) == "forward_plus",
        "Desktop export must retain the Forward+ project renderer",
    )
    check(
        mobile_renderer is not None and mobile_renderer.group(1) == "gl_compatibility",
        "Android export must retain the Compatibility mobile renderer",
    )

def main() -> int:
    parsed = verify_all_json()
    verify_mission_contracts(parsed)
    verify_npc_schedule(parsed)
    verify_radio_contracts(parsed)
    verify_project_autoloads()
    verify_markers_and_resource_paths()
    verify_scene_contracts()

    if errors:
        print(f"[M4 CONTRACTS] FAIL: {len(errors)} error(s) across {checks} checks.")
        for issue in errors:
            print(f"::error::{issue}")
        return 1

    print(f"[M4 CONTRACTS] PASS: {checks} deterministic checks; all data JSON, missions, NPC, VNV, autoload, scene and resource contracts hold.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
