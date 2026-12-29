extends Node3D

signal district_zone_triggered(zone_id: StringName, trigger_type: StringName, actor: Node3D)

const DISTRICT_SIZE_METERS: Vector2 = Vector2(500.0, 500.0)
const DISTRICT_ORIGIN: Vector3 = Vector3.ZERO
const MISSION_ID: StringName = &"m03_missing_register"

@onready var _interaction_areas: Array[Area3D] = [
	$Triggers/GarageServiceBay as Area3D,
	$Triggers/DhabaCounter as Area3D,
	$Triggers/RooftopRest as Area3D,
	$Triggers/IraAudioStudio as Area3D,
	$Triggers/GymPrototype as Area3D
]


func _ready() -> void:
	for area: Area3D in _interaction_areas:
		area.body_entered.connect(_on_zone_body_entered.bind(area))


func get_district_bounds() -> AABB:
	return AABB(Vector3(-250.0, -20.0, -250.0), Vector3(500.0, 100.0, 500.0))


func get_district_size_meters() -> Vector2:
	return DISTRICT_SIZE_METERS


func get_zone_ids() -> Array[StringName]:
	return [
		&"kabir_garage_service_bay",
		&"family_dhaba_counter",
		&"kabir_rooftop_home",
		&"ira_solanki_audio_studio",
		&"gym_prototype"
	]


func _on_zone_body_entered(body: Node3D, area: Area3D) -> void:
	if not body.is_in_group("player"):
		return

	var zone_id: StringName = StringName(str(area.get_meta("zone_id", "")))
	var trigger_type: StringName = StringName(str(area.get_meta("trigger_type", "interaction")))
	if String(zone_id).is_empty():
		return

	district_zone_triggered.emit(zone_id, trigger_type, body)
	match trigger_type:
		&"rest_recovery":
			EventBus.fitness_stats_changed.emit(&"recovery_session", 1.0, "session")
		&"fitness_stat":
			EventBus.fitness_stats_changed.emit(&"workout_session", 1.0, "session")
		&"mission_dialogue":
			EventBus.mission_updated.emit(MISSION_ID, &"anchor_reached", 0, 1)
		_:
			pass
