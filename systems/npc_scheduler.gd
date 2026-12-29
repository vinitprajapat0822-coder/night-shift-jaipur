extends Node
class_name NpcScheduler

signal npc_schedule_updated(npc_id: StringName, zone_id: StringName, activity_id: StringName, available: bool)
signal npc_memory_updated(npc_id: StringName, trust: float, mood: StringName)

const NPC_MODEL_PATH: String = "res://data/npcs/npc_state_model.json"
const TEST_NPC_COUNT: int = 24
const PERSIST_INTERVAL_SECONDS: float = 15.0
const WEEKDAY_NAMES: Array[String] = [
	"sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"
]
const TEST_ZONE_IDS: Array[String] = [
	"old_city_records_annex",
	"bapu_bazaar_cafe_lane",
	"kabir_garage_service_bay",
	"family_dhaba_counter",
	"ira_solanki_audio_studio",
	"gym_prototype"
]

var npc_states: Dictionary = {}
var primary_npc_id: StringName = &"ira_solanki"

var _dirty_npc_ids: Dictionary = {}
var _persist_elapsed: float = 0.0


func _ready() -> void:
	_load_npc_model()
	TimeWeather.story_time_changed.connect(_on_story_time_changed)
	tree_exiting.connect(_flush_persistence)
	_on_story_time_changed(TimeWeather.current_day_index, TimeWeather.minute_of_day, TimeWeather.story_fast_forward_enabled)


func _process(delta: float) -> void:
	if _dirty_npc_ids.is_empty():
		return
	_persist_elapsed += delta
	if _persist_elapsed >= PERSIST_INTERVAL_SECONDS:
		_persist_elapsed = 0.0
		_flush_persistence()


func get_npc_ids() -> Array[StringName]:
	var ids: Array[StringName] = []
	for key: Variant in npc_states.keys():
		ids.append(StringName(str(key)))
	ids.sort()
	return ids


func get_npc_state(npc_id: StringName) -> Dictionary:
	var state_value: Variant = npc_states.get(String(npc_id), {})
	if state_value is Dictionary:
		var state: Dictionary = state_value
		return state.duplicate(true)
	return {}


func get_npc_at_zone(zone_id: StringName) -> Array[StringName]:
	var result: Array[StringName] = []
	for npc_id: StringName in get_npc_ids():
		var state: Dictionary = get_npc_state(npc_id)
		if StringName(str(state.get("current_zone", ""))) == zone_id:
			result.append(npc_id)
	return result


func record_interaction(
	npc_id: StringName,
	event_id: String,
	trust_delta: float,
	new_mood: StringName,
	awareness_tag: String = ""
) -> bool:
	var key: String = String(npc_id)
	if not npc_states.has(key) or event_id.is_empty():
		return false

	var state: Dictionary = npc_states[key]
	var relationship: Dictionary = _dictionary_from(state.get("relationship", {}))
	var previous_trust: float = float(relationship.get("trust", 0.0))
	var next_trust: float = clampf(previous_trust + trust_delta, 0.0, 100.0)
	relationship["trust"] = next_trust
	state["relationship"] = relationship

	var mood: Dictionary = _dictionary_from(state.get("mood", {}))
	var previous_mood: StringName = StringName(str(mood.get("current", "neutral")))
	mood["current"] = String(new_mood)
	state["mood"] = mood

	var memory: Dictionary = _dictionary_from(state.get("memory", {}))
	var remembered_events: Array[String] = _string_array(memory.get("remembered_events", []))
	if not remembered_events.has(event_id):
		remembered_events.append(event_id)
	var capacity: int = clampi(int(memory.get("memory_capacity", 64)), 8, 256)
	while remembered_events.size() > capacity:
		remembered_events.pop_front()
	memory["remembered_events"] = remembered_events
	memory["last_interaction_id"] = event_id
	state["memory"] = memory

	var awareness: Dictionary = _dictionary_from(state.get("awareness", {}))
	if not awareness_tag.is_empty():
		var suspicion_tags: Array[String] = _string_array(awareness.get("active_suspicion_tags", []))
		if not suspicion_tags.has(awareness_tag):
			suspicion_tags.append(awareness_tag)
		awareness["active_suspicion_tags"] = suspicion_tags
		awareness["alertness"] = clampf(float(awareness.get("alertness", 0.5)) + 0.08, 0.0, 1.0)
	state["awareness"] = awareness

	npc_states[key] = state
	_dirty_npc_ids[key] = true
	EventBus.npc_trust_changed.emit(npc_id, previous_trust, next_trust)
	EventBus.npc_mood_changed.emit(npc_id, previous_mood, new_mood)
	npc_memory_updated.emit(npc_id, next_trust, new_mood)
	_persist_elapsed = PERSIST_INTERVAL_SECONDS
	return true


func add_known_player_flag(npc_id: StringName, flag_id: String) -> bool:
	var key: String = String(npc_id)
	if not npc_states.has(key) or flag_id.is_empty():
		return false
	var state: Dictionary = npc_states[key]
	var memory: Dictionary = _dictionary_from(state.get("memory", {}))
	var flags: Array[String] = _string_array(memory.get("known_player_flags", []))
	if not flags.has(flag_id):
		flags.append(flag_id)
		memory["known_player_flags"] = flags
		state["memory"] = memory
		npc_states[key] = state
		_dirty_npc_ids[key] = true
		return true
	return false


func flush_memory() -> bool:
	return _flush_persistence()


func _load_npc_model() -> void:
	if not FileAccess.file_exists(NPC_MODEL_PATH):
		push_error("[NpcScheduler] NPC state model is missing: %s" % NPC_MODEL_PATH)
		return

	var file: FileAccess = FileAccess.open(NPC_MODEL_PATH, FileAccess.READ)
	if file == null:
		push_error("[NpcScheduler] NPC state model could not be opened.")
		return
	var source_text: String = file.get_as_text()
	file.close()

	var parser: JSON = JSON.new()
	if parser.parse(source_text) != OK:
		push_error("[NpcScheduler] NPC state model contains invalid JSON.")
		return
	var parsed_value: Variant = parser.data
	if not (parsed_value is Dictionary):
		push_error("[NpcScheduler] NPC state model root must be an object.")
		return
	var template: Dictionary = parsed_value
	var model_npc_id: String = str(template.get("npc_id", "ira_solanki"))
	primary_npc_id = StringName(model_npc_id)
	npc_states[model_npc_id] = _restore_npc_memory(model_npc_id, template.duplicate(true))

	for test_index: int in range(1, TEST_NPC_COUNT + 1):
		var test_id: String = "district_test_%02d" % test_index
		var test_state: Dictionary = _build_test_npc(template, test_index)
		npc_states[test_id] = _restore_npc_memory(test_id, test_state)


func _build_test_npc(template: Dictionary, test_index: int) -> Dictionary:
	var state: Dictionary = template.duplicate(true)
	var npc_id: String = "district_test_%02d" % test_index
	state["npc_id"] = npc_id
	state["is_test_npc"] = true
	state["display_name"] = {
		"en": "District Resident %02d" % test_index,
		"hi": "स्थानीय निवासी %02d" % test_index
	}

	var schedule: Dictionary = _dictionary_from(state.get("schedule", {}))
	var blocks_value: Variant = schedule.get("blocks", [])
	var blocks: Array = []
	if blocks_value is Array:
		blocks = blocks_value.duplicate(true)
	for block_index: int in range(blocks.size()):
		var block_value: Variant = blocks[block_index]
		if block_value is Dictionary:
			var block: Dictionary = block_value
			block["location_id"] = TEST_ZONE_IDS[posmod(test_index + block_index, TEST_ZONE_IDS.size())]
			blocks[block_index] = block
	schedule["blocks"] = blocks
	state["schedule"] = schedule

	var relationship: Dictionary = _dictionary_from(state.get("relationship", {}))
	relationship["trust"] = float(30 + (test_index % 51))
	relationship["heat"] = float(test_index % 18)
	relationship["exposure"] = float(test_index % 12)
	state["relationship"] = relationship
	return state


func _restore_npc_memory(npc_id: String, definition: Dictionary) -> Dictionary:
	var saved_memory: Dictionary = SaveManager.get_npc_memory(npc_id)
	if saved_memory.is_empty():
		definition["current_zone"] = "old_city_records_annex"
		definition["current_activity"] = "idle"
		definition["current_available"] = false
		return definition

	for key: String in ["memory", "relationship", "mood", "awareness", "current_zone", "current_activity", "current_available"]:
		if saved_memory.has(key):
			definition[key] = saved_memory[key]
	return definition


func _on_story_time_changed(day_index: int, minute_of_day: int, _fast_forward_enabled: bool) -> void:
	var day_datetime: Dictionary = Time.get_datetime_dict_from_unix_time(day_index * 86400)
	var weekday_index: int = clampi(int(day_datetime.get("weekday", 0)), 0, 6)
	var weekday_name: String = WEEKDAY_NAMES[weekday_index]

	for npc_key: Variant in npc_states.keys():
		var npc_id: String = str(npc_key)
		var state: Dictionary = npc_states[npc_id]
		_update_one_npc(npc_id, state, weekday_name, minute_of_day)


func _update_one_npc(npc_id: String, state: Dictionary, weekday_name: String, minute_of_day: int) -> void:
	var old_zone: StringName = StringName(str(state.get("current_zone", "")))
	var old_activity: StringName = StringName(str(state.get("current_activity", "")))
	var old_available: bool = bool(state.get("current_available", false))

	var schedule: Dictionary = _dictionary_from(state.get("schedule", {}))
	var active_zone: StringName = &""
	var active_activity: StringName = &"off_duty"
	var available: bool = false
	var day_names: Array[String] = _string_array(schedule.get("days", []))
	var day_enabled: bool = day_names.has(weekday_name)
	if weekday_name == "sunday":
		var sunday_override: Dictionary = _dictionary_from(schedule.get("sunday_override", {}))
		day_enabled = false
		var exception_values: Array[String] = _string_array(sunday_override.get("exceptions", []))
		if exception_values.has("story_mission_required"):
			day_enabled = _has_story_mission_flag(npc_id)

	var blocks_value: Variant = schedule.get("blocks", [])
	if day_enabled and blocks_value is Array:
		var blocks: Array = blocks_value
		for block_value: Variant in blocks:
			if not (block_value is Dictionary):
				continue
			var block: Dictionary = block_value
			var start_minute: int = _minutes_from_clock(str(block.get("start", "00:00")))
			var end_minute: int = _minutes_from_clock(str(block.get("end", "00:00")))
			var is_inside_block: bool = false
			if end_minute >= start_minute:
				is_inside_block = minute_of_day >= start_minute and minute_of_day < end_minute
			else:
				is_inside_block = minute_of_day >= start_minute or minute_of_day < end_minute
			if is_inside_block:
				active_zone = StringName(str(block.get("location_id", "")))
				active_activity = StringName(str(block.get("activity", "idle")))
				available = str(block.get("availability", "available")) == "available"
				break

	state["current_zone"] = String(active_zone)
	state["current_activity"] = String(active_activity)
	state["current_available"] = available
	var old_mood_data: Dictionary = _dictionary_from(state.get("mood", {}))
	var old_mood: StringName = StringName(str(old_mood_data.get("current", "neutral")))
	_update_awareness_and_mood(state, active_activity, available)

	var zone_changed: bool = old_zone != active_zone
	var activity_changed: bool = old_activity != active_activity
	var availability_changed: bool = old_available != available
	if zone_changed or activity_changed or availability_changed:
		var mood: Dictionary = _dictionary_from(state.get("mood", {}))
		var mood_id: StringName = StringName(str(mood.get("current", "neutral")))
		npc_states[npc_id] = state
		_dirty_npc_ids[npc_id] = true
		npc_schedule_updated.emit(StringName(npc_id), active_zone, active_activity, available)
		EventBus.npc_state_axis_changed.emit(StringName(npc_id), &"schedule", float(old_available), float(available))
		if old_mood != mood_id:
			EventBus.npc_mood_changed.emit(StringName(npc_id), old_mood, mood_id)
	else:
		npc_states[npc_id] = state


func _update_awareness_and_mood(state: Dictionary, activity: StringName, available: bool) -> void:
	var awareness: Dictionary = _dictionary_from(state.get("awareness", {}))
	var mood: Dictionary = _dictionary_from(state.get("mood", {}))
	var current_mood: StringName = StringName(str(mood.get("current", "neutral")))
	var suspicion_tags: Array[String] = _string_array(awareness.get("active_suspicion_tags", []))
	var alertness: float = float(awareness.get("alertness", 0.5))
	var desired_mood: StringName = current_mood

	if not suspicion_tags.is_empty() and alertness >= 0.5:
		desired_mood = &"guarded"
	elif activity == &"break":
		desired_mood = &"relieved"
	elif activity == &"records_review":
		desired_mood = &"curious"
	elif not available:
		desired_mood = &"calm"
	elif activity == &"personal_errand":
		desired_mood = &"calm"

	mood["current"] = String(desired_mood)
	mood["mood_intensity"] = clampf(float(mood.get("mood_intensity", 0.4)), 0.0, 1.0)
	state["mood"] = mood
	awareness["alertness"] = clampf(alertness, 0.0, 1.0)
	state["awareness"] = awareness


func _has_story_mission_flag(npc_id: String) -> bool:
	if npc_id != String(primary_npc_id):
		return false
	return SaveManager.has_canon_flag("canon_m03_missing_register_complete")


func _flush_persistence() -> bool:
	var all_saved: bool = true
	for npc_key: Variant in _dirty_npc_ids.keys():
		var npc_id: String = str(npc_key)
		if not npc_states.has(npc_id):
			continue
		var state: Dictionary = npc_states[npc_id]
		var snapshot: Dictionary = {
			"memory": _dictionary_from(state.get("memory", {})).duplicate(true),
			"relationship": _dictionary_from(state.get("relationship", {})).duplicate(true),
			"mood": _dictionary_from(state.get("mood", {})).duplicate(true),
			"awareness": _dictionary_from(state.get("awareness", {})).duplicate(true),
			"current_zone": str(state.get("current_zone", "")),
			"current_activity": str(state.get("current_activity", "")),
			"current_available": bool(state.get("current_available", false))
		}
		if not SaveManager.set_npc_memory(npc_id, snapshot):
			all_saved = false
		else:
			_dirty_npc_ids.erase(npc_id)
	_persist_elapsed = 0.0
	return all_saved


func _minutes_from_clock(clock_text: String) -> int:
	var parts: PackedStringArray = clock_text.split(":")
	if parts.size() != 2:
		return 0
	var hour: int = clampi(parts[0].to_int(), 0, 23)
	var minute: int = clampi(parts[1].to_int(), 0, 59)
	return hour * 60 + minute


func _dictionary_from(value: Variant) -> Dictionary:
	if value is Dictionary:
		var dictionary_value: Dictionary = value
		return dictionary_value.duplicate(true)
	return {}


func _string_array(value: Variant) -> Array[String]:
	var result: Array[String] = []
	if value is Array:
		var values: Array = value
		for item: Variant in values:
			if typeof(item) == TYPE_STRING and not result.has(str(item)):
				result.append(str(item))
	return result
