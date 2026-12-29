extends Node
class_name FitnessSystem

const SAVE_MEMORY_ID: String = "player_fitness"
const CORE_STATS: Array[StringName] = [&"strength", &"stamina", &"mobility", &"focus", &"recovery"]
const MAX_DAILY_LOAD: float = 3.0

var functional_stats: Dictionary = {
	"strength": 50.0,
	"stamina": 50.0,
	"mobility": 50.0,
	"focus": 50.0,
	"recovery": 50.0
}
var fatigue: float = 0.0
var nutrition_quality: float = 0.70
var daily_training_load: float = 0.0
var daily_action_counts: Dictionary = {}
var last_day_index: int = -1


func _ready() -> void:
	_restore_state()
	EventBus.fitness_stats_changed.connect(_on_fitness_event)
	TimeWeather.story_time_changed.connect(_on_story_time_changed)
	_apply_day_boundary(TimeWeather.current_day_index)


func get_stat(stat_id: StringName) -> float:
	if not functional_stats.has(String(stat_id)):
		return 0.0
	return float(functional_stats[String(stat_id)])


func get_snapshot() -> Dictionary:
	return {
		"functional_stats": functional_stats.duplicate(true),
		"fatigue": fatigue,
		"nutrition_quality": nutrition_quality,
		"daily_training_load": daily_training_load,
		"daily_action_counts": daily_action_counts.duplicate(true),
		"last_day_index": last_day_index
	}


func apply_training_session(stat_id: StringName, effort: float = 0.5) -> float:
	if not CORE_STATS.has(stat_id) or stat_id == &"recovery":
		return 0.0
	_apply_day_boundary(TimeWeather.current_day_index)

	var safe_effort: float = clampf(effort, 0.05, 1.0)
	if daily_training_load >= MAX_DAILY_LOAD:
		return 0.0
	var remaining_capacity: float = MAX_DAILY_LOAD - daily_training_load
	safe_effort = minf(safe_effort, remaining_capacity)

	var action_key: String = String(stat_id)
	var repeated_count: int = int(daily_action_counts.get(action_key, 0))
	var volume_factor: float = clampf(1.0 - daily_training_load / MAX_DAILY_LOAD, 0.12, 1.0)
	var repetition_factor: float = 1.0 / (1.0 + float(repeated_count) * 0.55)
	var recovery_factor: float = clampf(1.0 - fatigue * 0.65, 0.20, 1.0)
	var nutrition_factor: float = 0.55 + nutrition_quality * 0.45
	var gain: float = safe_effort * 3.2 * volume_factor * repetition_factor * recovery_factor * nutrition_factor
	var previous_value: float = get_stat(stat_id)
	var next_value: float = clampf(previous_value + gain, 0.0, 100.0)

	functional_stats[action_key] = next_value
	daily_training_load += safe_effort
	daily_action_counts[action_key] = repeated_count + 1
	fatigue = clampf(fatigue + safe_effort * 0.18, 0.0, 1.0)
	_persist_state()
	EventBus.fitness_stats_changed.emit(stat_id, next_value, "functional_points")
	return next_value - previous_value


func record_nutrition_quality(quality: float) -> void:
	nutrition_quality = lerpf(nutrition_quality, clampf(quality, 0.0, 1.0), 0.35)
	_persist_state()
	EventBus.fitness_stats_changed.emit(&"nutrition_quality", nutrition_quality, "normalized")


func record_rest(hours: float) -> void:
	var safe_hours: float = clampf(hours, 0.25, 12.0)
	var fatigue_reduction: float = safe_hours * 0.12
	fatigue = clampf(fatigue - fatigue_reduction, 0.0, 1.0)
	var recovery_gain: float = safe_hours * (0.75 + nutrition_quality * 0.5)
	var previous_recovery: float = get_stat(&"recovery")
	var next_recovery: float = clampf(previous_recovery + recovery_gain, 0.0, 100.0)
	functional_stats["recovery"] = next_recovery
	_persist_state()
	EventBus.fitness_stats_changed.emit(&"recovery", next_recovery, "functional_points")


func _on_fitness_event(stat_id: StringName, value: float, _unit: String) -> void:
	match stat_id:
		&"workout_session":
			apply_training_session(&"strength", value)
			apply_training_session(&"stamina", value * 0.85)
			apply_training_session(&"mobility", value * 0.50)
		&"recovery_session":
			record_rest(2.0)
		_:
			pass


func _on_story_time_changed(day_index: int, _minute_of_day: int, _fast_forward_enabled: bool) -> void:
	_apply_day_boundary(day_index)


func _apply_day_boundary(day_index: int) -> void:
	if last_day_index == day_index:
		return
	last_day_index = day_index
	daily_training_load = 0.0
	daily_action_counts.clear()
	fatigue = clampf(fatigue - 0.08, 0.0, 1.0)
	_persist_state()


func _restore_state() -> void:
	var saved: Dictionary = SaveManager.get_npc_memory(SAVE_MEMORY_ID)
	if saved.is_empty():
		return

	var stats_value: Variant = saved.get("functional_stats", {})
	if stats_value is Dictionary:
		var saved_stats: Dictionary = stats_value
		for stat_id: StringName in CORE_STATS:
			var stat_value: Variant = saved_stats.get(String(stat_id), functional_stats[String(stat_id)])
			if typeof(stat_value) == TYPE_INT or typeof(stat_value) == TYPE_FLOAT:
				functional_stats[String(stat_id)] = clampf(float(stat_value), 0.0, 100.0)

	fatigue = clampf(float(saved.get("fatigue", fatigue)), 0.0, 1.0)
	nutrition_quality = clampf(float(saved.get("nutrition_quality", nutrition_quality)), 0.0, 1.0)
	daily_training_load = clampf(float(saved.get("daily_training_load", 0.0)), 0.0, MAX_DAILY_LOAD)
	daily_action_counts = _dictionary_from(saved.get("daily_action_counts", {}))
	last_day_index = int(saved.get("last_day_index", -1))


func _persist_state() -> void:
	SaveManager.set_npc_memory(SAVE_MEMORY_ID, get_snapshot())


func _dictionary_from(value: Variant) -> Dictionary:
	if value is Dictionary:
		var source: Dictionary = value
		return source.duplicate(true)
	return {}
