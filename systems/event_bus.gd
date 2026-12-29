extends Node

signal mission_updated(mission_id: StringName, status: StringName, progress: int, total: int)
signal branching_choice_made(choice_id: StringName, option_id: StringName, persistent: bool)
signal npc_trust_changed(npc_id: StringName, previous_value: float, new_value: float)
signal npc_mood_changed(npc_id: StringName, previous_mood: StringName, new_mood: StringName)
signal npc_state_axis_changed(npc_id: StringName, axis_id: StringName, previous_value: float, new_value: float)
signal story_axis_changed(axis_id: StringName, previous_value: float, new_value: float)
signal weather_changed(season_id: StringName, temperature_c: float, humidity_percent: float, rain_intensity: float)
signal story_time_changed(day_index: int, minute_of_day: int, fast_forward_enabled: bool)
signal color_profile_changed(profile_id: StringName, tint: Color, exposure_ev: float, fog_density: float)
signal radio_track_changed(track_id: StringName, track_title: String, rights_verified: bool)
signal radio_mystery_triggered(trigger_id: StringName, payload: Dictionary)
signal fitness_stats_changed(stat_id: StringName, value: float, unit: String)
signal cash_transaction_recorded(transaction_id: StringName, amount: int, balance: int, reason: String)
signal emi_transaction_recorded(ledger_entry_id: StringName, amount: int, outstanding_balance: int, due_day: int, status: StringName)
signal accessibility_toggled(setting_id: StringName, enabled: bool)


func publish_mission_update(
	mission_id: StringName,
	status: StringName,
	progress: int,
	total: int
) -> void:
	mission_updated.emit(mission_id, status, maxi(progress, 0), maxi(total, 0))


func publish_branching_choice(choice_id: StringName, option_id: StringName, persistent: bool) -> void:
	branching_choice_made.emit(choice_id, option_id, persistent)


func publish_npc_trust_change(
	npc_id: StringName,
	previous_value: float,
	new_value: float
) -> void:
	npc_trust_changed.emit(npc_id, previous_value, new_value)


func publish_npc_mood_change(
	npc_id: StringName,
	previous_mood: StringName,
	new_mood: StringName
) -> void:
	npc_mood_changed.emit(npc_id, previous_mood, new_mood)


func publish_fitness_stat(stat_id: StringName, value: float, unit: String) -> void:
	fitness_stats_changed.emit(stat_id, value, unit)


func publish_accessibility_toggle(setting_id: StringName, enabled: bool) -> void:
	accessibility_toggled.emit(setting_id, enabled)
