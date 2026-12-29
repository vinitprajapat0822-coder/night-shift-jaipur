extends Node

const MANIFEST_PATH: String = "res://data/radio/vnv_manifest.json"
const RADIO_BUS_NAME: StringName = &"Radio"

var station_name: String = "Vinit Night Vibes"
var station_manifest_version: int = 1
var tracks: Array[Dictionary] = []
var mystery_triggers: Array[Dictionary] = []
var currently_playing_track: StringName = &""
var radio_volume_linear: float = 0.75

var _audio_player: AudioStreamPlayer
var _radio_bus_index: int = -1
var _warned_blocked_track_ids: Dictionary = {}


func _ready() -> void:
	_ensure_radio_bus()
	_audio_player = AudioStreamPlayer.new()
	_audio_player.name = "RadioAudioPlayer"
	_audio_player.bus = RADIO_BUS_NAME
	add_child(_audio_player)
	set_radio_volume(radio_volume_linear)
	load_manifest()


func _exit_tree() -> void:
	if _audio_player != null:
		_audio_player.stop()


func load_manifest() -> bool:
	tracks.clear()
	mystery_triggers.clear()
	_warned_blocked_track_ids.clear()
	if not FileAccess.file_exists(MANIFEST_PATH):
		push_warning("[RadioController] Station manifest not found: %s" % MANIFEST_PATH)
		return false
	var manifest_file: FileAccess = FileAccess.open(MANIFEST_PATH, FileAccess.READ)
	if manifest_file == null:
		push_warning("[RadioController] Station manifest could not be opened.")
		return false
	var manifest_text: String = manifest_file.get_as_text()
	manifest_file.close()

	var parser: JSON = JSON.new()
	var parse_error: Error = parser.parse(manifest_text)
	if parse_error != OK:
		push_warning("[RadioController] Station manifest contains invalid JSON.")
		return false
	var manifest_value: Variant = parser.data
	if not (manifest_value is Dictionary):
		push_warning("[RadioController] Station manifest root must be a JSON object.")
		return false
	var manifest: Dictionary = manifest_value
	station_name = str(manifest.get("station_name", station_name))
	station_manifest_version = int(manifest.get("manifest_version", 1))
	var tracks_value: Variant = manifest.get("tracks", [])
	if not (tracks_value is Array):
		push_warning("[RadioController] Station manifest 'tracks' field must be an array.")
		return false
	var source_tracks: Array = tracks_value
	for track_value: Variant in source_tracks:
		if not (track_value is Dictionary):
			continue
		var track: Dictionary = track_value
		tracks.append(track.duplicate(true))
		var verified_value: Variant = track.get("rights_verified", false)
		if typeof(verified_value) != TYPE_BOOL or not bool(verified_value):
			_warn_unverified_track(str(track.get("track_id", "unknown")))
	var triggers_value: Variant = manifest.get("mystery_triggers", [])
	if triggers_value is Array:
		var source_triggers: Array = triggers_value
		for trigger_value: Variant in source_triggers:
			if trigger_value is Dictionary:
				var trigger_dictionary: Dictionary = trigger_value
				mystery_triggers.append(trigger_dictionary.duplicate(true))
	return true


func get_verified_track_ids() -> Array[String]:
	var verified_ids: Array[String] = []
	for track: Dictionary in tracks:
		var rights_value: Variant = track.get("rights_verified", false)
		if typeof(rights_value) == TYPE_BOOL and bool(rights_value):
			var track_id: String = str(track.get("track_id", ""))
			if not track_id.is_empty():
				verified_ids.append(track_id)
	return verified_ids


func play_track(track_id: StringName) -> bool:
	var selected_track: Dictionary = {}
	for track: Dictionary in tracks:
		if str(track.get("track_id", "")) == String(track_id):
			selected_track = track
			break
	if selected_track.is_empty():
		return false

	var rights_value: Variant = selected_track.get("rights_verified", false)
	if typeof(rights_value) != TYPE_BOOL or not bool(rights_value):
		_warn_unverified_track(String(track_id))
		return false

	var resource_path: String = str(selected_track.get("resource_path", ""))
	if resource_path.is_empty() or not ResourceLoader.exists(resource_path):
		push_warning("[RadioController] Verified track has no loadable audio resource (track_id='%s')." % String(track_id))
		return false
	var loaded_resource: Resource = ResourceLoader.load(resource_path)
	if not (loaded_resource is AudioStream):
		push_warning("[RadioController] Track resource is not an AudioStream (track_id='%s')." % String(track_id))
		return false
	if _audio_player == null:
		push_warning("[RadioController] Audio player is unavailable; playback was not started.")
		return false

	_audio_player.stream = loaded_resource as AudioStream
	_audio_player.play()
	currently_playing_track = track_id
	EventBus.radio_track_changed.emit(
		track_id,
		str(selected_track.get("title", "Untitled")),
		true
	)
	return true


func stop_radio() -> void:
	if _audio_player != null:
		_audio_player.stop()
	currently_playing_track = &""


func set_radio_volume(volume_linear: float) -> void:
	radio_volume_linear = clampf(volume_linear, 0.0, 1.0)
	if _radio_bus_index < 0:
		_ensure_radio_bus()
	if _radio_bus_index >= 0:
		AudioServer.set_bus_volume_linear(_radio_bus_index, radio_volume_linear)


func trigger_mystery(trigger_id: StringName, payload: Dictionary = {}) -> bool:
	if String(trigger_id).is_empty():
		return false
	var trigger_definition: Dictionary = {}
	for trigger: Dictionary in mystery_triggers:
		if str(trigger.get("trigger_id", "")) == String(trigger_id):
			trigger_definition = trigger
			break
	if trigger_definition.is_empty():
		return false
	var condition_required: bool = bool(trigger_definition.get("requires_explicit_story_condition", false))
	if condition_required:
		var condition_value: Variant = payload.get("story_condition_met", false)
		if typeof(condition_value) != TYPE_BOOL or not bool(condition_value):
			return false
	var event_payload: Dictionary = payload.duplicate(true)
	event_payload.erase("story_condition_met")
	EventBus.radio_mystery_triggered.emit(trigger_id, event_payload)
	return true


func _warn_unverified_track(track_id: String) -> void:
	if _warned_blocked_track_ids.has(track_id):
		return
	_warned_blocked_track_ids[track_id] = true
	push_warning(
		"[RadioController] Track blocked: rights_verified is not true (track_id='%s')." % track_id
	)


func _ensure_radio_bus() -> void:
	_radio_bus_index = AudioServer.get_bus_index(String(RADIO_BUS_NAME))
	if _radio_bus_index >= 0:
		return
	AudioServer.add_bus()
	_radio_bus_index = AudioServer.get_bus_count() - 1
	if _radio_bus_index < 0:
		push_warning("[RadioController] Dedicated radio audio bus could not be created.")
		return
	AudioServer.set_bus_name(_radio_bus_index, RADIO_BUS_NAME)
	AudioServer.set_bus_send(_radio_bus_index, &"Master")
