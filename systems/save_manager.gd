extends Node

const SAVE_PATH: String = "user://save_v1.json"
const TEMP_PATH: String = "user://save_v1.tmp"
const BACKUP_PATH: String = "user://save_v1.bak"
const CURRENT_SCHEMA_VERSION: int = 1
const STATE_AXIS_IDS: Array[String] = ["trust", "heat", "exposure"]
const ACCESSIBILITY_DEFAULTS: Dictionary = {
	"subtitles_enabled": true,
	"high_contrast": false,
	"reduced_motion": false,
	"screen_reader_hints": false
}

var _save_data: Dictionary = {}
var last_load_source: StringName = &"defaults"
var _primary_save_is_invalid: bool = false


func _ready() -> void:
	load_game()


func load_game() -> bool:
	var primary_exists: bool = FileAccess.file_exists(SAVE_PATH)
	var primary_data: Dictionary = _read_and_validate(SAVE_PATH)
	if not primary_data.is_empty():
		_save_data = primary_data
		last_load_source = &"primary"
		_primary_save_is_invalid = false
		return true

	_primary_save_is_invalid = primary_exists
	var backup_data: Dictionary = _read_and_validate(BACKUP_PATH)
	if not backup_data.is_empty():
		_save_data = backup_data
		last_load_source = &"backup"
		push_warning("[SaveManager] Primary save unavailable or invalid; recovered from backup.")
		return true

	_save_data = _build_default_save_data()
	last_load_source = &"defaults"
	return false


func save_game() -> bool:
	_save_data["saved_at_unix"] = int(Time.get_unix_time_from_system())
	var normalized_data: Dictionary = _normalize_save_data(_save_data)
	if normalized_data.is_empty():
		push_error("[SaveManager] Refusing to write invalid save data.")
		return false

	var temp_file: FileAccess = FileAccess.open(TEMP_PATH, FileAccess.WRITE)
	if temp_file == null:
		push_error("[SaveManager] Cannot open temporary save file: %s" % FileAccess.get_open_error())
		return false

	var serialized_data: String = JSON.stringify(normalized_data, "\t", true)
	temp_file.store_string(serialized_data)
	temp_file.flush()
	var write_error: Error = temp_file.get_error()
	temp_file.close()
	if write_error != OK:
		push_error("[SaveManager] Temporary save write failed with error %d." % write_error)
		return false

	var save_absolute_path: String = ProjectSettings.globalize_path(SAVE_PATH)
	var temp_absolute_path: String = ProjectSettings.globalize_path(TEMP_PATH)
	var backup_absolute_path: String = ProjectSettings.globalize_path(BACKUP_PATH)
	var moved_primary_to_backup: bool = false

	if last_load_source == &"backup" or _primary_save_is_invalid:
		if FileAccess.file_exists(SAVE_PATH):
			var remove_corrupt_primary_error: Error = DirAccess.remove_absolute(save_absolute_path)
			if remove_corrupt_primary_error != OK:
				push_error("[SaveManager] Cannot remove the rejected primary save; backup preserved.")
				return false
	else:
		if FileAccess.file_exists(SAVE_PATH):
			if FileAccess.file_exists(BACKUP_PATH):
				var remove_backup_error: Error = DirAccess.remove_absolute(backup_absolute_path)
				if remove_backup_error != OK:
					push_error("[SaveManager] Cannot rotate the previous backup; save aborted.")
					return false
			var rotate_error: Error = DirAccess.rename_absolute(save_absolute_path, backup_absolute_path)
			if rotate_error != OK:
				push_error("[SaveManager] Cannot rotate the current save; save aborted.")
				return false
			moved_primary_to_backup = true

	var promote_error: Error = DirAccess.rename_absolute(temp_absolute_path, save_absolute_path)
	if promote_error != OK:
		if moved_primary_to_backup:
			var restore_error: Error = DirAccess.rename_absolute(backup_absolute_path, save_absolute_path)
			if restore_error != OK:
				push_error("[SaveManager] Save promotion and backup restoration both failed.")
		push_error("[SaveManager] Atomic save promotion failed with error %d." % promote_error)
		return false

	_save_data = normalized_data
	last_load_source = &"primary"
	_primary_save_is_invalid = false
	return true


func get_save_snapshot() -> Dictionary:
	return _save_data.duplicate(true)


func add_canon_flag(flag_id: String) -> bool:
	if flag_id.is_empty():
		return false
	var flags: Array[String] = _string_array_from_variant(_save_data.get("canon_flags", []))
	if flags.has(flag_id):
		return true
	var original_data: Dictionary = _save_data.duplicate(true)
	flags.append(flag_id)
	_save_data["canon_flags"] = flags
	if not save_game():
		_save_data = original_data
		return false
	return true


func has_canon_flag(flag_id: String) -> bool:
	var flags: Array[String] = _string_array_from_variant(_save_data.get("canon_flags", []))
	return flags.has(flag_id)


func add_clue(clue_id: String) -> bool:
	if clue_id.is_empty():
		return false
	var clues: Array[String] = _string_array_from_variant(_save_data.get("clues", []))
	if clues.has(clue_id):
		return true
	var original_data: Dictionary = _save_data.duplicate(true)
	clues.append(clue_id)
	_save_data["clues"] = clues
	if not save_game():
		_save_data = original_data
		return false
	return true


func set_npc_memory(npc_id: String, memory: Dictionary) -> bool:
	if npc_id.is_empty():
		return false
	var original_data: Dictionary = _save_data.duplicate(true)
	var npc_memory: Dictionary = _dictionary_from_variant(_save_data.get("npc_memory", {}))
	npc_memory[npc_id] = memory.duplicate(true)
	_save_data["npc_memory"] = npc_memory
	if not save_game():
		_save_data = original_data
		return false
	return true


func get_npc_memory(npc_id: String) -> Dictionary:
	var npc_memory: Dictionary = _dictionary_from_variant(_save_data.get("npc_memory", {}))
	return _dictionary_from_variant(npc_memory.get(npc_id, {})).duplicate(true)


func set_state_axis(axis_id: String, value: float) -> bool:
	if not STATE_AXIS_IDS.has(axis_id):
		return false
	var state: Dictionary = _dictionary_from_variant(_save_data.get("state", {}))
	var original_data: Dictionary = _save_data.duplicate(true)
	var previous_value: float = float(state.get(axis_id, 0.0))
	var new_value: float = clampf(value, 0.0, 100.0)
	state[axis_id] = new_value
	_save_data["state"] = state
	if not save_game():
		_save_data = original_data
		return false
	EventBus.story_axis_changed.emit(StringName(axis_id), previous_value, new_value)
	return true


func record_branching_choice(
	choice_id: String,
	option_id: String,
	persistent_flag: String,
	state_delta: Dictionary
) -> bool:
	if choice_id.is_empty() or option_id.is_empty() or persistent_flag.is_empty():
		return false
	var branching_choices: Dictionary = _dictionary_from_variant(_save_data.get("branching_choices", {}))
	if branching_choices.has(choice_id):
		return str(branching_choices[choice_id]) == option_id
	var original_data: Dictionary = _save_data.duplicate(true)
	var flags: Array[String] = _string_array_from_variant(_save_data.get("canon_flags", []))
	if not flags.has(persistent_flag):
		flags.append(persistent_flag)
	_save_data["canon_flags"] = flags
	branching_choices[choice_id] = option_id
	_save_data["branching_choices"] = branching_choices
	var state: Dictionary = _dictionary_from_variant(_save_data.get("state", {}))
	var axis_changes: Array[Dictionary] = []
	for axis_id: String in STATE_AXIS_IDS:
		var delta_value: Variant = state_delta.get(axis_id, 0.0)
		if typeof(delta_value) != TYPE_INT and typeof(delta_value) != TYPE_FLOAT:
			_save_data = original_data
			return false
		var previous_value: float = float(state.get(axis_id, 0.0))
		var next_value: float = clampf(previous_value + float(delta_value), 0.0, 100.0)
		state[axis_id] = next_value
		if not is_equal_approx(previous_value, next_value):
			axis_changes.append({
				"axis_id": axis_id,
				"previous_value": previous_value,
				"new_value": next_value
			})
	_save_data["state"] = state
	if not save_game():
		_save_data = original_data
		return false
	for axis_change: Dictionary in axis_changes:
		EventBus.story_axis_changed.emit(
			StringName(str(axis_change.get("axis_id", ""))),
			float(axis_change.get("previous_value", 0.0)),
			float(axis_change.get("new_value", 0.0))
		)
	EventBus.branching_choice_made.emit(StringName(choice_id), StringName(option_id), true)
	return true


func get_branching_choice(choice_id: String) -> String:
	var branching_choices: Dictionary = _dictionary_from_variant(_save_data.get("branching_choices", {}))
	return str(branching_choices.get(choice_id, ""))


func get_state_axis(axis_id: String) -> float:
	if not STATE_AXIS_IDS.has(axis_id):
		return 0.0
	var state: Dictionary = _dictionary_from_variant(_save_data.get("state", {}))
	return float(state.get(axis_id, 0.0))


func record_cash_transaction(transaction_id: String, amount: int, reason: String) -> bool:
	if transaction_id.is_empty():
		return false
	var current_balance: int = int(_save_data.get("cash", 0))
	var next_balance: int = current_balance + amount
	if next_balance < 0:
		return false
	var original_data: Dictionary = _save_data.duplicate(true)
	_save_data["cash"] = next_balance
	if not save_game():
		_save_data = original_data
		return false
	EventBus.cash_transaction_recorded.emit(StringName(transaction_id), amount, next_balance, reason)
	return true


func record_emi_transaction(
	ledger_entry_id: String,
	amount: int,
	due_day: int,
	status: StringName
) -> bool:
	if ledger_entry_id.is_empty() or amount <= 0 or due_day < 1 or due_day > 31:
		return false
	var original_data: Dictionary = _save_data.duplicate(true)
	var ledger: Array[Dictionary] = _dictionary_array_from_variant(_save_data.get("emi_ledger", []))
	for existing_entry: Dictionary in ledger:
		if str(existing_entry.get("ledger_entry_id", "")) == ledger_entry_id:
			return false
	var entry: Dictionary = {
		"ledger_entry_id": ledger_entry_id,
		"amount": amount,
		"due_day": due_day,
		"status": String(status),
		"recorded_at_unix": int(Time.get_unix_time_from_system())
	}
	ledger.append(entry)
	_save_data["emi_ledger"] = ledger
	var outstanding_balance: int = _calculate_emi_outstanding(ledger)
	if not save_game():
		_save_data = original_data
		return false
	EventBus.emi_transaction_recorded.emit(
		StringName(ledger_entry_id), amount, outstanding_balance, due_day, status
	)
	return true


func set_accessibility(setting_id: String, enabled: bool) -> bool:
	if not ACCESSIBILITY_DEFAULTS.has(setting_id):
		return false
	var original_data: Dictionary = _save_data.duplicate(true)
	var settings: Dictionary = _dictionary_from_variant(_save_data.get("accessibility", {}))
	settings[setting_id] = enabled
	_save_data["accessibility"] = settings
	if not save_game():
		_save_data = original_data
		return false
	EventBus.accessibility_toggled.emit(StringName(setting_id), enabled)
	return true


func get_accessibility(setting_id: String) -> bool:
	if not ACCESSIBILITY_DEFAULTS.has(setting_id):
		return false
	var settings: Dictionary = _dictionary_from_variant(_save_data.get("accessibility", {}))
	return bool(settings.get(setting_id, ACCESSIBILITY_DEFAULTS[setting_id]))


func _read_and_validate(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var source_file: FileAccess = FileAccess.open(path, FileAccess.READ)
	if source_file == null:
		push_warning("[SaveManager] Save file cannot be opened: %s" % path)
		return {}
	var source_text: String = source_file.get_as_text()
	source_file.close()

	var parser: JSON = JSON.new()
	var parse_error: Error = parser.parse(source_text)
	if parse_error != OK:
		push_warning("[SaveManager] Corrupted JSON ignored: %s (line %d)." % [path, parser.get_error_line()])
		return {}
	if not (parser.data is Dictionary):
		push_warning("[SaveManager] Save root is not a JSON object: %s" % path)
		return {}
	var parsed_dictionary: Dictionary = parser.data
	return _normalize_save_data(parsed_dictionary)


func _normalize_save_data(source: Dictionary) -> Dictionary:
	var schema_value: Variant = source.get("schema_version", -1)
	if typeof(schema_value) != TYPE_INT or int(schema_value) != CURRENT_SCHEMA_VERSION:
		push_warning("[SaveManager] Unsupported save schema; expected version %d." % CURRENT_SCHEMA_VERSION)
		return {}

	var state_value: Variant = source.get("state", {})
	var npc_memory_value: Variant = source.get("npc_memory", {})
	var emi_ledger_value: Variant = source.get("emi_ledger", [])
	var accessibility_value: Variant = source.get("accessibility", {})
	var branching_choices_value: Variant = source.get("branching_choices", {})
	if not (state_value is Dictionary):
		return {}
	if not (npc_memory_value is Dictionary):
		return {}
	if not (emi_ledger_value is Array):
		return {}
	if not (accessibility_value is Dictionary):
		return {}
	if not (branching_choices_value is Dictionary):
		return {}

	var state_source: Dictionary = state_value
	var npc_memory_source: Dictionary = npc_memory_value
	var emi_ledger_source: Array = emi_ledger_value
	var accessibility_source: Dictionary = accessibility_value
	var branching_choices_source: Dictionary = branching_choices_value
	var normalized_state: Dictionary = {}
	for axis_id: String in STATE_AXIS_IDS:
		var axis_value: Variant = state_source.get(axis_id, 0.0)
		if typeof(axis_value) != TYPE_INT and typeof(axis_value) != TYPE_FLOAT:
			return {}
		normalized_state[axis_id] = clampf(float(axis_value), 0.0, 100.0)

	var normalized_memory: Dictionary = {}
	for npc_key: Variant in npc_memory_source.keys():
		var memory_value: Variant = npc_memory_source[npc_key]
		if memory_value is Dictionary:
			var memory_dictionary: Dictionary = memory_value
			normalized_memory[str(npc_key)] = memory_dictionary.duplicate(true)

	var normalized_branching_choices: Dictionary = {}
	for choice_key: Variant in branching_choices_source.keys():
		var option_value: Variant = branching_choices_source[choice_key]
		if typeof(option_value) != TYPE_STRING:
			return {}
		normalized_branching_choices[str(choice_key)] = str(option_value)

	var normalized_ledger: Array[Dictionary] = []
	for ledger_value: Variant in emi_ledger_source:
		if ledger_value is Dictionary:
			var ledger_dictionary: Dictionary = ledger_value
			normalized_ledger.append(ledger_dictionary.duplicate(true))

	var normalized_accessibility: Dictionary = ACCESSIBILITY_DEFAULTS.duplicate(true)
	for setting_key: Variant in ACCESSIBILITY_DEFAULTS.keys():
		var setting_id: String = str(setting_key)
		var setting_value: Variant = accessibility_source.get(setting_id, ACCESSIBILITY_DEFAULTS[setting_id])
		if typeof(setting_value) != TYPE_BOOL:
			return {}
		normalized_accessibility[setting_id] = bool(setting_value)

	var cash_value: Variant = source.get("cash", 0)
	if typeof(cash_value) != TYPE_INT or int(cash_value) < 0:
		return {}

	var flags_value: Variant = source.get("canon_flags", [])
	var clues_value: Variant = source.get("clues", [])
	if not (flags_value is Array) or not (clues_value is Array):
		return {}

	var normalized_data: Dictionary = {
		"schema_version": CURRENT_SCHEMA_VERSION,
		"saved_at_unix": int(source.get("saved_at_unix", 0)),
		"canon_flags": _string_array_from_variant(flags_value),
		"branching_choices": normalized_branching_choices,
		"state": normalized_state,
		"npc_memory": normalized_memory,
		"cash": int(cash_value),
		"emi_ledger": normalized_ledger,
		"clues": _string_array_from_variant(clues_value),
		"accessibility": normalized_accessibility
	}
	return normalized_data


func _build_default_save_data() -> Dictionary:
	return {
		"schema_version": CURRENT_SCHEMA_VERSION,
		"saved_at_unix": int(Time.get_unix_time_from_system()),
		"canon_flags": [],
		"branching_choices": {},
		"state": {"trust": 0.0, "heat": 0.0, "exposure": 0.0},
		"npc_memory": {},
		"cash": 0,
		"emi_ledger": [],
		"clues": [],
		"accessibility": ACCESSIBILITY_DEFAULTS.duplicate(true)
	}


func _string_array_from_variant(value: Variant) -> Array[String]:
	var result: Array[String] = []
	if not (value is Array):
		return result
	var source_array: Array = value
	for item: Variant in source_array:
		if typeof(item) == TYPE_STRING:
			var string_item: String = str(item)
			if not result.has(string_item):
				result.append(string_item)
	return result


func _dictionary_from_variant(value: Variant) -> Dictionary:
	if value is Dictionary:
		var dictionary_value: Dictionary = value
		return dictionary_value.duplicate(true)
	return {}


func _dictionary_array_from_variant(value: Variant) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	if not (value is Array):
		return result
	var source_array: Array = value
	for item: Variant in source_array:
		if item is Dictionary:
			var dictionary_item: Dictionary = item
			result.append(dictionary_item.duplicate(true))
	return result


func _calculate_emi_outstanding(ledger: Array[Dictionary]) -> int:
	var outstanding: int = 0
	for entry: Dictionary in ledger:
		if str(entry.get("status", "scheduled")) != "paid":
			outstanding += maxi(int(entry.get("amount", 0)), 0)
	return outstanding
