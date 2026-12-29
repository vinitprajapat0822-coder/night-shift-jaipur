extends Node
class_name MissionDirector

signal mission_status_changed(mission_id: StringName, status: StringName, completed_objectives: int, objective_total: int)
signal branching_choice_committed(choice_id: StringName, option_id: StringName, persistent_flag: String)

const MISSION_DIRECTORY: String = "res://data/missions"
const PERSISTENCE_MEMORY_ID: String = "story_missions"
const PERSISTENCE_SCHEMA_VERSION: int = 1
const STORY_AXIS_IDS: Array[String] = ["trust", "heat", "exposure"]

var mission_definitions: Dictionary = {}
var objective_states: Dictionary = {}
var active_missions: Array[String] = []
var completed_missions: Array[String] = []
var catalog_ready: bool = false


func _ready() -> void:
	if load_mission_catalog():
		_restore_progress()
		_start_next_available_mission()


func load_mission_catalog() -> bool:
	mission_definitions.clear()
	var mission_files: PackedStringArray = DirAccess.get_files_at(MISSION_DIRECTORY)
	mission_files.sort()
	if mission_files.is_empty():
		push_error("[MissionDirector] No mission JSON files were found.")
		catalog_ready = false
		return false

	for file_name: String in mission_files:
		if not file_name.ends_with(".json"):
			continue
		var file_path: String = MISSION_DIRECTORY + "/" + file_name
		var file: FileAccess = FileAccess.open(file_path, FileAccess.READ)
		if file == null:
			push_error("[MissionDirector] Cannot open mission file: %s" % file_path)
			catalog_ready = false
			return false
		var source_text: String = file.get_as_text()
		file.close()

		var parser: JSON = JSON.new()
		if parser.parse(source_text) != OK:
			push_error("[MissionDirector] Invalid JSON in mission file: %s" % file_path)
			catalog_ready = false
			return false
		var parsed_value: Variant = parser.data
		if not (parsed_value is Dictionary):
			push_error("[MissionDirector] Mission root must be a JSON object: %s" % file_path)
			catalog_ready = false
			return false
		var mission_data: Dictionary = parsed_value
		var mission_id: String = str(mission_data.get("mission_id", ""))
		if mission_id.is_empty() or mission_definitions.has(mission_id):
			push_error("[MissionDirector] Mission ID is empty or duplicated: %s" % file_path)
			catalog_ready = false
			return false
		mission_definitions[mission_id] = mission_data.duplicate(true)

	catalog_ready = not mission_definitions.is_empty()
	return catalog_ready


func get_mission_definition(mission_id: StringName) -> Dictionary:
	var mission_value: Variant = mission_definitions.get(String(mission_id), {})
	if mission_value is Dictionary:
		var mission_data: Dictionary = mission_value
		return mission_data.duplicate(true)
	return {}


func get_mission_ids() -> Array[StringName]:
	var result: Array[StringName] = []
	for mission_key: Variant in mission_definitions.keys():
		result.append(StringName(str(mission_key)))
	result.sort()
	return result


func can_start_mission(mission_id: StringName) -> bool:
	var mission_key: String = String(mission_id)
	if not mission_definitions.has(mission_key) or completed_missions.has(mission_key):
		return false
	if active_missions.has(mission_key):
		return true

	var mission_data: Dictionary = mission_definitions[mission_key]
	var prerequisites_value: Variant = mission_data.get("prerequisites", [])
	if not (prerequisites_value is Array):
		return false
	for prerequisite_value: Variant in prerequisites_value:
		if not completed_missions.has(str(prerequisite_value)):
			return false

	var required_clues_value: Variant = mission_data.get("required_clues", [])
	if not (required_clues_value is Array):
		return false
	var save_snapshot: Dictionary = SaveManager.get_save_snapshot()
	var saved_clues_value: Variant = save_snapshot.get("clues", [])
	if not (saved_clues_value is Array):
		return false
	var saved_clues: Array = saved_clues_value
	for clue_value: Variant in required_clues_value:
		if not saved_clues.has(str(clue_value)):
			return false
	return true


func start_mission(mission_id: StringName) -> bool:
	var mission_key: String = String(mission_id)
	if active_missions.has(mission_key):
		return true
	if not can_start_mission(mission_id):
		return false

	active_missions.append(mission_key)
	var objective_map: Dictionary = _get_objective_map(mission_key)
	var mission_data: Dictionary = mission_definitions[mission_key]
	var objectives_value: Variant = mission_data.get("objectives", [])
	if objectives_value is Array:
		for objective_value: Variant in objectives_value:
			if objective_value is Dictionary:
				var objective: Dictionary = objective_value
				var objective_id: String = str(objective.get("objective_id", ""))
				if not objective_id.is_empty() and not objective_map.has(objective_id):
					objective_map[objective_id] = false
	objective_states[mission_key] = objective_map
	if not _persist_progress():
		active_missions.erase(mission_key)
		return false
	_publish_mission_state(mission_key, &"active")
	return true


func mark_objective_complete(mission_id: StringName, objective_id: String) -> bool:
	var mission_key: String = String(mission_id)
	if not mission_definitions.has(mission_key) or objective_id.is_empty():
		return false
	if completed_missions.has(mission_key):
		return true
	if not active_missions.has(mission_key) and not start_mission(mission_id):
		return false

	var mission_data: Dictionary = mission_definitions[mission_key]
	var objectives_value: Variant = mission_data.get("objectives", [])
	if not (objectives_value is Array):
		return false

	var completion_flag: String = ""
	var objective_exists: bool = false
	for objective_value: Variant in objectives_value:
		if objective_value is Dictionary:
			var objective: Dictionary = objective_value
			if str(objective.get("objective_id", "")) == objective_id:
				objective_exists = true
				completion_flag = str(objective.get("completion_flag", ""))
				break
	if not objective_exists or completion_flag.is_empty():
		return false
	if not SaveManager.add_canon_flag(completion_flag):
		return false

	var objective_map: Dictionary = _get_objective_map(mission_key)
	objective_map[objective_id] = true
	objective_states[mission_key] = objective_map
	if _are_objectives_complete(mission_key):
		return _complete_mission(mission_key)
	if not _persist_progress():
		return false
	_publish_mission_state(mission_key, &"active")
	return true


func apply_choice(choice_id: StringName, option_id: StringName) -> bool:
	if choice_id == &"" or option_id == &"":
		return false
	var lookup: Dictionary = _find_choice(choice_id, option_id)
	if lookup.is_empty():
		return false

	var mission_id: String = str(lookup.get("mission_id", ""))
	var mission_value: Variant = lookup.get("mission", {})
	var choice_value: Variant = lookup.get("choice", {})
	var option_value: Variant = lookup.get("option", {})
	if not (mission_value is Dictionary) or not (choice_value is Dictionary) or not (option_value is Dictionary):
		return false
	var choice_data: Dictionary = choice_value
	var option_data: Dictionary = option_value

	var persistent_value: Variant = choice_data.get("persistent", false)
	if typeof(persistent_value) != TYPE_BOOL or not bool(persistent_value):
		return false
	var stored_option: String = SaveManager.get_branching_choice(String(choice_id))
	if not stored_option.is_empty():
		return stored_option == String(option_id)
	if not start_mission(StringName(mission_id)) and not active_missions.has(mission_id):
		return false

	var required_objectives_value: Variant = choice_data.get("requires_objectives", [])
	if not (required_objectives_value is Array):
		return false
	var objective_map: Dictionary = _get_objective_map(mission_id)
	for required_objective_value: Variant in required_objectives_value:
		if not bool(objective_map.get(str(required_objective_value), false)):
			return false

	var persistent_flag: String = str(option_data.get("persistent_flag", ""))
	var state_delta_value: Variant = option_data.get("state_delta", {})
	if persistent_flag.is_empty() or not (state_delta_value is Dictionary):
		return false
	var raw_delta: Dictionary = state_delta_value
	var normalized_delta: Dictionary = {}
	for axis_id: String in STORY_AXIS_IDS:
		var axis_delta: Variant = raw_delta.get(axis_id, null)
		if typeof(axis_delta) != TYPE_INT and typeof(axis_delta) != TYPE_FLOAT:
			return false
		normalized_delta[axis_id] = float(axis_delta)

	if not SaveManager.record_branching_choice(String(choice_id), String(option_id), persistent_flag, normalized_delta):
		return false

	var objective_to_complete: String = str(choice_data.get("completes_objective", ""))
	if objective_to_complete.is_empty() or not mark_objective_complete(StringName(mission_id), objective_to_complete):
		return false

	branching_choice_committed.emit(choice_id, option_id, persistent_flag)
	return true


func get_choice_prompt(choice_id: StringName) -> String:
	var lookup: Dictionary = _find_choice(choice_id)
	var choice_value: Variant = lookup.get("choice", {})
	if not (choice_value is Dictionary):
		return ""
	var choice_data: Dictionary = choice_value
	return _localized_hindi_first(choice_data.get("prompt", {}))


func get_choice_options(choice_id: StringName) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	var lookup: Dictionary = _find_choice(choice_id)
	var choice_value: Variant = lookup.get("choice", {})
	if not (choice_value is Dictionary):
		return result
	var choice_data: Dictionary = choice_value
	var options_value: Variant = choice_data.get("options", [])
	if not (options_value is Array):
		return result
	for option_value: Variant in options_value:
		if option_value is Dictionary:
			var option_data: Dictionary = option_value
			result.append(option_data.duplicate(true))
	return result


static func build_persistence_payload(
	saved_objective_states: Dictionary,
	saved_active_missions: Array[String],
	saved_completed_missions: Array[String]
) -> Dictionary:
	return {
		"schema_version": PERSISTENCE_SCHEMA_VERSION,
		"objective_states": saved_objective_states.duplicate(true),
		"active_missions": saved_active_missions.duplicate(),
		"completed_missions": saved_completed_missions.duplicate()
	}


func _find_choice(choice_id: StringName, option_id: StringName = &"") -> Dictionary:
	for mission_key: Variant in mission_definitions.keys():
		var mission_data: Dictionary = mission_definitions[str(mission_key)]
		var choices_value: Variant = mission_data.get("persistent_choices", [])
		if not (choices_value is Array):
			continue
		for choice_value: Variant in choices_value:
			if not (choice_value is Dictionary):
				continue
			var choice_data: Dictionary = choice_value
			if str(choice_data.get("choice_id", "")) != String(choice_id):
				continue
			var options_value: Variant = choice_data.get("options", [])
			if not (options_value is Array):
				return {}
			for option_value: Variant in options_value:
				if option_value is Dictionary:
					var option_data: Dictionary = option_value
					if str(option_data.get("option_id", "")) == String(option_id):
						return {
							"mission_id": str(mission_key),
							"mission": mission_data,
							"choice": choice_data,
							"option": option_data
						}
	return {}


func _restore_progress() -> void:
	var saved: Dictionary = SaveManager.get_npc_memory(PERSISTENCE_MEMORY_ID)
	if not saved.is_empty():
		var objective_value: Variant = saved.get("objective_states", {})
		if objective_value is Dictionary:
			var saved_objectives: Dictionary = objective_value
			objective_states = saved_objectives.duplicate(true)
		active_missions = _string_array_from_variant(saved.get("active_missions", []))
		completed_missions = _string_array_from_variant(saved.get("completed_missions", []))

	for mission_key: Variant in mission_definitions.keys():
		var mission_id: String = str(mission_key)
		var mission_data: Dictionary = mission_definitions[mission_id]
		var objective_map: Dictionary = _get_objective_map(mission_id)
		var objectives_value: Variant = mission_data.get("objectives", [])
		if objectives_value is Array:
			for objective_value_item: Variant in objectives_value:
				if objective_value_item is Dictionary:
					var objective: Dictionary = objective_value_item
					var objective_id: String = str(objective.get("objective_id", ""))
					var completion_flag: String = str(objective.get("completion_flag", ""))
					if not objective_id.is_empty() and not completion_flag.is_empty() and SaveManager.has_canon_flag(completion_flag):
						objective_map[objective_id] = true

		var choices_value: Variant = mission_data.get("persistent_choices", [])
		if choices_value is Array:
			for choice_value: Variant in choices_value:
				if choice_value is Dictionary:
					var choice_data: Dictionary = choice_value
					var stored_option: String = SaveManager.get_branching_choice(str(choice_data.get("choice_id", "")))
					if not stored_option.is_empty():
						var objective_to_complete: String = str(choice_data.get("completes_objective", ""))
						if not objective_to_complete.is_empty():
							objective_map[objective_to_complete] = true
		objective_states[mission_id] = objective_map

		var completion_value: Variant = mission_data.get("completion", {})
		if completion_value is Dictionary:
			var completion_data: Dictionary = completion_value
			var mission_completion_flag: String = str(completion_data.get("completion_flag", ""))
			if not mission_completion_flag.is_empty() and SaveManager.has_canon_flag(mission_completion_flag):
				if not completed_missions.has(mission_id):
					completed_missions.append(mission_id)
				active_missions.erase(mission_id)

	_persist_progress()
	for mission_key: Variant in mission_definitions.keys():
		var restored_mission_id: String = str(mission_key)
		if _are_objectives_complete(restored_mission_id) and not completed_missions.has(restored_mission_id):
			_complete_mission(restored_mission_id)


func _complete_mission(mission_id: String) -> bool:
	var mission_data: Dictionary = mission_definitions[mission_id]
	var completion_value: Variant = mission_data.get("completion", {})
	if not (completion_value is Dictionary):
		return false
	var completion_data: Dictionary = completion_value

	var unlocked_clues_value: Variant = completion_data.get("unlocked_clues", [])
	if unlocked_clues_value is Array:
		for clue_value: Variant in unlocked_clues_value:
			if not SaveManager.add_clue(str(clue_value)):
				return false

	var completion_flag: String = str(completion_data.get("completion_flag", ""))
	if completion_flag.is_empty() or not SaveManager.add_canon_flag(completion_flag):
		return false
	if not completed_missions.has(mission_id):
		completed_missions.append(mission_id)
	active_missions.erase(mission_id)
	if not _persist_progress():
		return false
	_publish_mission_state(mission_id, &"completed")
	_start_next_available_mission()
	return true


func _start_next_available_mission() -> void:
	if not active_missions.is_empty():
		return
	for mission_id: StringName in get_mission_ids():
		if can_start_mission(mission_id):
			start_mission(mission_id)
			return


func _are_objectives_complete(mission_id: String) -> bool:
	var mission_data: Dictionary = mission_definitions[mission_id]
	var objectives_value: Variant = mission_data.get("objectives", [])
	if not (objectives_value is Array):
		return false
	var objectives: Array = objectives_value
	if objectives.is_empty():
		return false
	var objective_map: Dictionary = _get_objective_map(mission_id)
	for objective_value: Variant in objectives:
		if not (objective_value is Dictionary):
			return false
		var objective: Dictionary = objective_value
		if not bool(objective_map.get(str(objective.get("objective_id", "")), false)):
			return false
	return true


func _get_objective_map(mission_id: String) -> Dictionary:
	var map_value: Variant = objective_states.get(mission_id, {})
	if map_value is Dictionary:
		var objective_map: Dictionary = map_value
		return objective_map.duplicate(true)
	return {}


func _persist_progress() -> bool:
	var payload: Dictionary = build_persistence_payload(objective_states, active_missions, completed_missions)
	var saved: bool = SaveManager.set_npc_memory(PERSISTENCE_MEMORY_ID, payload)
	if not saved:
		push_error("[MissionDirector] Story progress could not be persisted.")
	return saved


func _publish_mission_state(mission_id: String, status: StringName) -> void:
	var mission_data: Dictionary = mission_definitions.get(mission_id, {})
	var objectives_value: Variant = mission_data.get("objectives", [])
	var total: int = 0
	var completed_count: int = 0
	if objectives_value is Array:
		total = objectives_value.size()
		var objective_map: Dictionary = _get_objective_map(mission_id)
		for objective_value: Variant in objectives_value:
			if objective_value is Dictionary:
				var objective: Dictionary = objective_value
				if bool(objective_map.get(str(objective.get("objective_id", "")), false)):
					completed_count += 1
	mission_status_changed.emit(StringName(mission_id), status, completed_count, total)
	EventBus.publish_mission_update(StringName(mission_id), status, completed_count, total)


func _localized_hindi_first(value: Variant) -> String:
	if value is Dictionary:
		var localized: Dictionary = value
		return str(localized.get("hi", localized.get("en", "")))
	return str(value)


func _string_array_from_variant(value: Variant) -> Array[String]:
	var result: Array[String] = []
	if value is Array:
		var source: Array = value
		for item: Variant in source:
			if typeof(item) == TYPE_STRING:
				result.append(str(item))
	return result
