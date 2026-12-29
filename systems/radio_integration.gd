extends Node
class_name RadioIntegration

signal verified_tracks_changed(track_ids: Array[StringName])
signal track_blocked(track_id: StringName)

const MANIFEST_PATH: String = "res://data/radio/vnv_manifest.json"
const RADIO_BUS: StringName = &"Radio"
const PHONE_BUS: StringName = &"Phone"
const HUD_BUS: StringName = &"HUD"

var tracks: Array[Dictionary] = []
var station_name: String = "Vinit Night Vibes"
var _warned_track_ids: Dictionary = {}
var _phone_player: AudioStreamPlayer
var _hud_player: AudioStreamPlayer


func _ready() -> void:
	_ensure_audio_bus(RADIO_BUS)
	_ensure_audio_bus(PHONE_BUS)
	_ensure_audio_bus(HUD_BUS)
	_phone_player = _create_bus_player("PhoneAudioPlayer", PHONE_BUS)
	_hud_player = _create_bus_player("HudAudioPlayer", HUD_BUS)
	load_manifest()


func load_manifest() -> bool:
	tracks.clear()
	_warned_track_ids.clear()
	if not FileAccess.file_exists(MANIFEST_PATH):
		push_warning("[RadioIntegration] VNV manifest is missing.")
		return false

	var file: FileAccess = FileAccess.open(MANIFEST_PATH, FileAccess.READ)
	if file == null:
		push_warning("[RadioIntegration] VNV manifest could not be opened.")
		return false
	var source_text: String = file.get_as_text()
	file.close()

	var parser: JSON = JSON.new()
	if parser.parse(source_text) != OK:
		push_warning("[RadioIntegration] VNV manifest contains invalid JSON.")
		return false
	var parsed_value: Variant = parser.data
	if not (parsed_value is Dictionary):
		push_warning("[RadioIntegration] VNV manifest root must be an object.")
		return false
	var manifest: Dictionary = parsed_value
	station_name = str(manifest.get("station_name", station_name))
	var track_values: Variant = manifest.get("tracks", [])
	if not (track_values is Array):
		push_warning("[RadioIntegration] VNV tracks field must be an array.")
		return false

	var source_tracks: Array = track_values
	for track_value: Variant in source_tracks:
		if track_value is Dictionary:
			var track: Dictionary = track_value
			tracks.append(track.duplicate(true))
			if not _rights_are_verified(track):
				_log_blocked_track(str(track.get("track_id", "unknown")))
	verified_tracks_changed.emit(get_verified_track_ids())
	return true


func get_track_entries() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for track: Dictionary in tracks:
		result.append(track.duplicate(true))
	return result


func get_verified_track_ids() -> Array[StringName]:
	var result: Array[StringName] = []
	for track: Dictionary in tracks:
		if _rights_are_verified(track):
			var track_id: String = str(track.get("track_id", ""))
			if not track_id.is_empty():
				result.append(StringName(track_id))
	return result


func get_blocked_track_count() -> int:
	var blocked_count: int = 0
	for track: Dictionary in tracks:
		if not _rights_are_verified(track):
			blocked_count += 1
	return blocked_count


func play_track(track_id: StringName) -> bool:
	var selected_track: Dictionary = {}
	for track: Dictionary in tracks:
		if str(track.get("track_id", "")) == String(track_id):
			selected_track = track
			break
	if selected_track.is_empty():
		return false
	if not _rights_are_verified(selected_track):
		_log_blocked_track(String(track_id))
		track_blocked.emit(track_id)
		return false
	return RadioController.play_track(track_id)


func stop_radio() -> void:
	RadioController.stop_radio()


func play_phone_audio(stream: AudioStream, volume_linear: float = 1.0) -> bool:
	if stream == null or _phone_player == null:
		return false
	_phone_player.stream = stream
	_phone_player.volume_linear = clampf(volume_linear, 0.0, 1.0)
	_phone_player.play()
	return true


func play_hud_audio(stream: AudioStream, volume_linear: float = 1.0) -> bool:
	if stream == null or _hud_player == null:
		return false
	_hud_player.stream = stream
	_hud_player.volume_linear = clampf(volume_linear, 0.0, 1.0)
	_hud_player.play()
	return true


func set_radio_volume(volume: float) -> void:
	RadioController.set_radio_volume(clampf(volume, 0.0, 1.0))


func set_phone_volume(volume: float) -> void:
	_set_bus_volume(PHONE_BUS, volume)


func set_hud_volume(volume: float) -> void:
	_set_bus_volume(HUD_BUS, volume)


func _rights_are_verified(track: Dictionary) -> bool:
	var rights_value: Variant = track.get("rights_verified", false)
	return typeof(rights_value) == TYPE_BOOL and bool(rights_value)


func _log_blocked_track(track_id: String) -> void:
	if _warned_track_ids.has(track_id):
		return
	_warned_track_ids[track_id] = true
	push_warning("[RadioIntegration] Track skipped: rights_verified is not true (track_id='%s')." % track_id)


func _ensure_audio_bus(bus_name: StringName) -> int:
	var bus_index: int = AudioServer.get_bus_index(bus_name)
	if bus_index >= 0:
		return bus_index
	AudioServer.add_bus()
	bus_index = AudioServer.get_bus_count() - 1
	if bus_index < 0:
		push_warning("[RadioIntegration] Unable to create audio bus '%s'." % String(bus_name))
		return -1
	AudioServer.set_bus_name(bus_index, bus_name)
	AudioServer.set_bus_send(bus_index, &"Master")
	return bus_index


func _create_bus_player(player_name: String, bus_name: StringName) -> AudioStreamPlayer:
	var player: AudioStreamPlayer = AudioStreamPlayer.new()
	player.name = player_name
	player.bus = bus_name
	add_child(player)
	return player


func _set_bus_volume(bus_name: StringName, volume: float) -> void:
	var bus_index: int = _ensure_audio_bus(bus_name)
	if bus_index >= 0:
		AudioServer.set_bus_volume_linear(bus_index, clampf(volume, 0.0, 1.0))
