extends SceneTree

# M3 schema QA is a static/data-driven self-check. It is not runtime evidence
# until this script is executed by the Godot 4.8 project on a configured target.
const MISSION_DIRECTORY: String = "res://data/missions"
const NPC_MODEL_PATH: String = "res://data/npcs/npc_state_model.json"
const RADIO_MANIFEST_PATH: String = "res://data/radio/vnv_manifest.json"
const RADIO_SCRIPT_PATH: String = "res://systems/radio_integration.gd"
const MISSION_DIRECTOR_SCRIPT: Script = preload("res://systems/mission_director.gd")

var _passed_checks: int = 0
var _failed_checks: int = 0


func _initialize() -> void:
	_check_mission_chain_and_choice()
	_check_npc_schedule_bounds()
	_check_vnv_boolean_rights_gate()
	_check_save_payload_round_trip()
	print("[M3 QA] Static checks passed: %d; failed: %d." % [_passed_checks, _failed_checks])
	quit(0 if _failed_checks == 0 else 1)


func _check_mission_chain_and_choice() -> void:
	var mission_one: Dictionary = _load_json(MISSION_DIRECTORY + "/m01_static_midnight.json")
	var mission_two: Dictionary = _load_json(MISSION_DIRECTORY + "/m02_tape_zero_one.json")
	var mission_three: Dictionary = _load_json(MISSION_DIRECTORY + "/m03_missing_register.json")
	_check(str(mission_one.get("mission_id", "")) == "m01_static_midnight", "M01 mission identity")
	_check(_string_array(mission_one.get("prerequisites", [])).is_empty(), "M01 has no prerequisite mission")
	_check(_string_array(mission_two.get("prerequisites", [])).has("m01_static_midnight"), "M02 requires M01")
	_check(_string_array(mission_three.get("prerequisites", [])).has("m02_tape_zero_one"), "M03 requires M02")
	_check(_string_array(mission_two.get("required_clues", [])).has("clue_static_frequency_07"), "M02 clue dependency")
	_check(_string_array(mission_three.get("required_clues", [])).has("clue_tape_zero_one_label"), "M03 tape clue dependency")
	_check(_has_speaker_metadata(mission_one) and _has_speaker_metadata(mission_two) and _has_speaker_metadata(mission_three), "All missions expose speaker metadata")

	var choices_value: Variant = mission_three.get("persistent_choices", [])
	var custody_choice: Dictionary = {}
	if choices_value is Array:
		for choice_value: Variant in choices_value:
			if choice_value is Dictionary:
				var choice_data: Dictionary = choice_value
				if str(choice_data.get("choice_id", "")) == "c01_register_custody":
					custody_choice = choice_data
	var option_ids: Array[String] = []
	var options_value: Variant = custody_choice.get("options", [])
	if options_value is Array:
		for option_value: Variant in options_value:
			if option_value is Dictionary:
				var option_data: Dictionary = option_value
				option_ids.append(str(option_data.get("option_id", "")))
	_check(bool(custody_choice.get("persistent", false)), "Custody choice is persistent")
	_check(option_ids.has("share_ira_meera") and option_ids.has("keep_babuji_aarav") and option_ids.size() == 2, "Custody choice exposes the two required branches")
	_check(_string_array(custody_choice.get("requires_objectives", [])).size() == 2, "Custody choice requires both investigation objectives")
	_check(_choice_has_three_numeric_axes(custody_choice), "Custody choice defines numeric trust, heat and exposure deltas")


func _choice_has_three_numeric_axes(choice: Dictionary) -> bool:
	var options_value: Variant = choice.get("options", [])
	if not (options_value is Array):
		return false
	var axes: Array[String] = ["trust", "heat", "exposure"]
	var option_count: int = 0
	for option_value: Variant in options_value:
		if not (option_value is Dictionary):
			return false
		var option_data: Dictionary = option_value
		var delta_value: Variant = option_data.get("state_delta", {})
		if not (delta_value is Dictionary):
			return false
		var delta: Dictionary = delta_value
		for axis_id: String in axes:
			var axis_value: Variant = delta.get(axis_id, null)
			if typeof(axis_value) != TYPE_INT and typeof(axis_value) != TYPE_FLOAT:
				return false
		option_count += 1
	return option_count == 2


func _check_npc_schedule_bounds() -> void:
	var npc_model: Dictionary = _load_json(NPC_MODEL_PATH)
	var schedule_value: Variant = npc_model.get("schedule", {})
	var blocks_checked: int = 0
	var all_valid: bool = schedule_value is Dictionary
	if schedule_value is Dictionary:
		var schedule: Dictionary = schedule_value
		var blocks_value: Variant = schedule.get("blocks", [])
		if blocks_value is Array:
			for block_value: Variant in blocks_value:
				if not (block_value is Dictionary):
					all_valid = false
					continue
				var block: Dictionary = block_value
				var start_minute: int = _minute_from_clock(str(block.get("start", "")))
				var end_minute: int = _minute_from_clock(str(block.get("end", "")))
				if start_minute < 0 or end_minute < 0 or start_minute == end_minute:
					all_valid = false
				blocks_checked += 1
		else:
			all_valid = false
	_check(blocks_checked > 0 and all_valid, "NPC schedule blocks have valid 00:00–23:59 bounds")


func _check_vnv_boolean_rights_gate() -> void:
	var manifest: Dictionary = _load_json(RADIO_MANIFEST_PATH)
	var policy_value: Variant = manifest.get("rights_policy", {})
	var policy_valid: bool = false
	if policy_value is Dictionary:
		var policy: Dictionary = policy_value
		var policy_switch: Variant = policy.get("allow_playback_only_when_boolean_true", false)
		policy_valid = typeof(policy_switch) == TYPE_BOOL and bool(policy_switch)
	_check(policy_valid, "VNV manifest requires boolean-true rights approval")

	var tracks_value: Variant = manifest.get("tracks", [])
	var tracks_valid: bool = tracks_value is Array
	if tracks_value is Array:
		for track_value: Variant in tracks_value:
			if track_value is Dictionary:
				var track: Dictionary = track_value
				var rights_value: Variant = track.get("rights_verified", false)
				if typeof(rights_value) != TYPE_BOOL:
					tracks_valid = false
	_check(tracks_valid, "VNV track rights fields are boolean values")

	_check(_rights_gate_is_open({"rights_verified": true}), "VNV gate accepts boolean true")
	_check(not _rights_gate_is_open({"rights_verified": false}), "VNV gate rejects boolean false")
	_check(not _rights_gate_is_open({"rights_verified": "true"}), "VNV gate rejects string true")
	_check(not _rights_gate_is_open({}), "VNV gate rejects missing rights field")

	var radio_file: FileAccess = FileAccess.open(RADIO_SCRIPT_PATH, FileAccess.READ)
	var strict_guard_found: bool = false
	if radio_file != null:
		var radio_source: String = radio_file.get_as_text()
		radio_file.close()
		strict_guard_found = radio_source.contains("typeof(rights_value) == TYPE_BOOL and bool(rights_value)")
	_check(strict_guard_found, "Existing RadioIntegration keeps its strict boolean rights guard")


func _check_save_payload_round_trip() -> void:
	var sample_objectives: Dictionary = {
		"m01_static_midnight": {"m01_obj_01": true, "m01_obj_02": true},
		"m02_tape_zero_one": {"m02_obj_01": false}
	}
	var sample_active: Array[String] = ["m02_tape_zero_one"]
	var sample_completed: Array[String] = ["m01_static_midnight"]
	var payload: Dictionary = MISSION_DIRECTOR_SCRIPT.build_persistence_payload(
		sample_objectives,
		sample_active,
		sample_completed
	)
	var encoded_payload: String = JSON.stringify(payload)
	var decoded_value: Variant = JSON.parse_string(encoded_payload)
	var structure_valid: bool = false
	if decoded_value is Dictionary:
		var decoded: Dictionary = decoded_value
		var objective_value: Variant = decoded.get("objective_states", null)
		var active_value: Variant = decoded.get("active_missions", null)
		var completed_value: Variant = decoded.get("completed_missions", null)
		var schema_version_value: Variant = decoded.get("schema_version", null)
		structure_valid = (
			(typeof(schema_version_value) == TYPE_INT or typeof(schema_version_value) == TYPE_FLOAT)
			and objective_value is Dictionary
			and active_value is Array
			and completed_value is Array
		)
	_check(structure_valid, "Mission persistence payload survives JSON encode/decode shape round-trip")
	_check(_save_manager_round_trip_contract_present(), "MissionDirector uses SaveManager NPC-memory get/set contract")


func _save_manager_round_trip_contract_present() -> bool:
	var mission_file: FileAccess = FileAccess.open("res://systems/mission_director.gd", FileAccess.READ)
	if mission_file == null:
		return false
	var source: String = mission_file.get_as_text()
	mission_file.close()
	return source.contains("SaveManager.get_npc_memory(PERSISTENCE_MEMORY_ID)") and source.contains("SaveManager.set_npc_memory(PERSISTENCE_MEMORY_ID, payload)")


func _rights_gate_is_open(track: Dictionary) -> bool:
	var rights_value: Variant = track.get("rights_verified", false)
	return typeof(rights_value) == TYPE_BOOL and bool(rights_value)


func _has_speaker_metadata(mission: Dictionary) -> bool:
	var speakers_value: Variant = mission.get("speakers", [])
	if not (speakers_value is Array):
		return false
	var speakers: Array = speakers_value
	return not speakers.is_empty()


func _minute_from_clock(clock_text: String) -> int:
	var pieces: PackedStringArray = clock_text.split(":")
	if pieces.size() != 2 or not pieces[0].is_valid_int() or not pieces[1].is_valid_int():
		return -1
	var hour: int = int(pieces[0])
	var minute: int = int(pieces[1])
	if hour < 0 or hour > 23 or minute < 0 or minute > 59:
		return -1
	return hour * 60 + minute


func _string_array(value: Variant) -> Array[String]:
	var result: Array[String] = []
	if value is Array:
		var source: Array = value
		for item: Variant in source:
			if typeof(item) == TYPE_STRING:
				result.append(str(item))
	return result


func _load_json(path: String) -> Dictionary:
	var file: FileAccess = FileAccess.open(path, FileAccess.READ)
	if file == null:
		return {}
	var source: String = file.get_as_text()
	file.close()
	var parser: JSON = JSON.new()
	if parser.parse(source) != OK:
		return {}
	var parsed_value: Variant = parser.data
	if parsed_value is Dictionary:
		var result: Dictionary = parsed_value
		return result
	return {}


func _check(condition: bool, label: String) -> void:
	if condition:
		_passed_checks += 1
		print("[M3 QA][PASS] %s" % label)
	else:
		_failed_checks += 1
		push_error("[M3 QA][FAIL] %s" % label)
