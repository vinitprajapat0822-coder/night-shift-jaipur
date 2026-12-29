extends Node

const IST_OFFSET_SECONDS: int = 19800
const MINUTES_PER_DAY: int = 1440
const NORMAL_STORY_MINUTES_PER_SECOND: float = 1.0 / 60.0
const DEFAULT_FAST_FORWARD_MINUTES_PER_SECOND: float = 30.0
const COLOR_PROFILES: Dictionary = {
	"Pink City Night": {
		"tint": Color(0.34, 0.12, 0.26, 1.0),
		"exposure_ev": -0.25,
		"fog_density": 0.012
	},
	"Monsoon Slate": {
		"tint": Color(0.20, 0.29, 0.36, 1.0),
		"exposure_ev": -0.10,
		"fog_density": 0.025
	},
	"Winter Fog": {
		"tint": Color(0.55, 0.62, 0.69, 1.0),
		"exposure_ev": 0.05,
		"fog_density": 0.035
	},
	"Summer Gold": {
		"tint": Color(0.78, 0.49, 0.19, 1.0),
		"exposure_ev": 0.15,
		"fog_density": 0.008
	}
}

var ist_clock_sync_enabled: bool = true
var story_fast_forward_enabled: bool = false
var fast_forward_minutes_per_second: float = DEFAULT_FAST_FORWARD_MINUTES_PER_SECOND
var current_day_index: int = 0
var current_year: int = 2026
var current_month: int = 12
var current_day: int = 29
var minute_of_day: int = 22 * 60
var active_color_profile: StringName = &"Pink City Night"
var climate_state: Dictionary = {}

var _minute_accumulator: float = 0.0
var _ist_sync_accumulator: float = 0.0
var _auto_color_profile: bool = true
var _last_weather_hour: int = -1
var _last_weather_month: int = -1


func _ready() -> void:
	if ist_clock_sync_enabled:
		_sync_story_clock_to_ist()
	else:
		_refresh_environment(true)


func _process(delta: float) -> void:
	if ist_clock_sync_enabled and not story_fast_forward_enabled:
		_ist_sync_accumulator += delta
		if _ist_sync_accumulator >= 1.0:
			_ist_sync_accumulator = 0.0
			_sync_story_clock_to_ist()
		return

	var minutes_per_second: float = NORMAL_STORY_MINUTES_PER_SECOND
	if story_fast_forward_enabled:
		minutes_per_second = fast_forward_minutes_per_second
	_advance_story_minutes(delta * minutes_per_second)


func set_ist_clock_sync_enabled(enabled: bool) -> void:
	ist_clock_sync_enabled = enabled
	_ist_sync_accumulator = 0.0
	if enabled and not story_fast_forward_enabled:
		_sync_story_clock_to_ist()


func set_story_fast_forward(
	enabled: bool,
	minutes_per_second: float = DEFAULT_FAST_FORWARD_MINUTES_PER_SECOND
) -> void:
	story_fast_forward_enabled = enabled
	fast_forward_minutes_per_second = clampf(minutes_per_second, 1.0, 1440.0)
	_ist_sync_accumulator = 0.0
	if not enabled and ist_clock_sync_enabled:
		_sync_story_clock_to_ist()
	EventBus.story_time_changed.emit(current_day_index, minute_of_day, story_fast_forward_enabled)


func advance_story_by_minutes(minutes: int) -> void:
	if minutes <= 0:
		return
	_advance_story_minutes(float(minutes))


func get_story_clock() -> Dictionary:
	return {
		"day_index": current_day_index,
		"date": "%04d-%02d-%02d" % [current_year, current_month, current_day],
		"minute_of_day": minute_of_day,
		"hour": floori(float(minute_of_day) / 60.0),
		"minute": minute_of_day % 60,
		"fast_forward": story_fast_forward_enabled,
		"timezone": "Asia/Kolkata" if ist_clock_sync_enabled else "story"
	}


func get_climate_snapshot() -> Dictionary:
	return climate_state.duplicate(true)


func set_color_profile(profile_id: StringName) -> bool:
	var profile_key: String = String(profile_id)
	if not COLOR_PROFILES.has(profile_key):
		return false
	_auto_color_profile = false
	_apply_color_profile(profile_id)
	return true


func enable_automatic_color_profiles(enabled: bool) -> void:
	_auto_color_profile = enabled
	if enabled:
		_refresh_environment(true)


func _sync_story_clock_to_ist() -> void:
	var previous_day_index: int = current_day_index
	var previous_minute_of_day: int = minute_of_day
	var previous_year: int = current_year
	var previous_month: int = current_month
	var previous_day: int = current_day
	var utc_datetime: Dictionary = Time.get_datetime_dict_from_system(true)
	var utc_year: int = int(utc_datetime.get("year", 1970))
	var utc_month: int = int(utc_datetime.get("month", 1))
	var utc_day: int = int(utc_datetime.get("day", 1))
	var utc_hour: int = int(utc_datetime.get("hour", 0))
	var utc_minute: int = int(utc_datetime.get("minute", 0))
	var utc_second: int = int(utc_datetime.get("second", 0))
	var ist_seconds_of_day: int = utc_hour * 3600 + utc_minute * 60 + utc_second + IST_OFFSET_SECONDS
	var day_rollover: int = floori(float(ist_seconds_of_day) / 86400.0)
	ist_seconds_of_day = posmod(ist_seconds_of_day, 86400)
	var ist_day: int = utc_day + day_rollover
	var ist_month: int = utc_month
	var ist_year: int = utc_year
	while ist_day > _days_in_month(ist_year, ist_month):
		ist_day -= _days_in_month(ist_year, ist_month)
		ist_month += 1
		if ist_month > 12:
			ist_month = 1
			ist_year += 1

	current_year = ist_year
	current_month = ist_month
	current_day = ist_day
	minute_of_day = floori(float(ist_seconds_of_day) / 60.0)
	var ist_datetime: Dictionary = {
		"year": current_year,
		"month": current_month,
		"day": current_day,
		"hour": floori(float(minute_of_day) / 60.0),
		"minute": minute_of_day % 60,
		"second": ist_seconds_of_day % 60
	}
	current_day_index = floori(float(Time.get_unix_time_from_datetime_dict(ist_datetime)) / 86400.0)
	var current_hour: int = floori(float(minute_of_day) / 60.0)
	if current_hour != _last_weather_hour or current_month != _last_weather_month:
		_refresh_environment(false)
	if previous_day_index != current_day_index or previous_minute_of_day != minute_of_day or previous_year != current_year or previous_month != current_month or previous_day != current_day:
		EventBus.story_time_changed.emit(current_day_index, minute_of_day, story_fast_forward_enabled)


func _advance_story_minutes(minutes_to_advance: float) -> void:
	if minutes_to_advance <= 0.0:
		return
	_minute_accumulator += minutes_to_advance
	var whole_minutes: int = floori(_minute_accumulator)
	if whole_minutes <= 0:
		return
	_minute_accumulator -= float(whole_minutes)

	var remaining_minutes: int = whole_minutes
	while remaining_minutes > 0:
		var minutes_until_midnight: int = MINUTES_PER_DAY - minute_of_day
		if remaining_minutes < minutes_until_midnight:
			minute_of_day += remaining_minutes
			remaining_minutes = 0
		else:
			remaining_minutes -= minutes_until_midnight
			minute_of_day = 0
			current_day_index += 1
			_advance_calendar_day()

	EventBus.story_time_changed.emit(current_day_index, minute_of_day, story_fast_forward_enabled)
	var current_hour: int = floori(float(minute_of_day) / 60.0)
	if current_hour != _last_weather_hour or current_month != _last_weather_month:
		_refresh_environment(false)


func _advance_calendar_day() -> void:
	current_day += 1
	if current_day > _days_in_month(current_year, current_month):
		current_day = 1
		current_month += 1
		if current_month > 12:
			current_month = 1
			current_year += 1


func _refresh_environment(force: bool) -> void:
	var current_hour: int = floori(float(minute_of_day) / 60.0)
	var season_id: StringName = _get_season_for_month(current_month)
	climate_state = _calculate_climate(String(season_id), float(current_hour))
	_last_weather_hour = current_hour
	_last_weather_month = current_month
	EventBus.weather_changed.emit(
		season_id,
		float(climate_state.get("temperature_c", 0.0)),
		float(climate_state.get("humidity_percent", 0.0)),
		float(climate_state.get("rain_intensity", 0.0))
	)
	if _auto_color_profile or force:
		_apply_color_profile(_recommended_profile(season_id, current_hour))


func _get_season_for_month(month: int) -> StringName:
	if month == 11 or month == 12 or month == 1 or month == 2:
		return &"Winter"
	if month >= 3 and month <= 6:
		return &"Summer"
	return &"Monsoon"


func _calculate_climate(season_id: String, hour: float) -> Dictionary:
	var base_temperature: float = 0.0
	var daily_range: float = 0.0
	var base_humidity: float = 0.0
	var rain_potential: float = 0.0
	match season_id:
		"Winter":
			base_temperature = 13.0
			daily_range = 10.0
			base_humidity = 48.0
			rain_potential = 0.025
		"Summer":
			base_temperature = 28.0
			daily_range = 15.0
			base_humidity = 27.0
			rain_potential = 0.005
		_:
			base_temperature = 27.0
			daily_range = 7.0
			base_humidity = 78.0
			rain_potential = 0.32

	var solar_curve: float = sin(((hour - 9.0) / 24.0) * TAU)
	var temperature_c: float = base_temperature + solar_curve * daily_range
	var humidity_curve: float = cos(((hour - 5.0) / 24.0) * TAU)
	var humidity_percent: float = clampf(base_humidity + humidity_curve * 9.0, 10.0, 100.0)
	var rain_curve: float = maxf(0.0, sin(((hour - 10.0) / 24.0) * TAU))
	var rain_intensity: float = clampf(rain_potential * rain_curve, 0.0, 1.0)
	return {
		"season": season_id,
		"temperature_c": temperature_c,
		"humidity_percent": humidity_percent,
		"rain_intensity": rain_intensity
	}


func _recommended_profile(season_id: StringName, hour: int) -> StringName:
	if hour >= 20 or hour < 5:
		return &"Pink City Night"
	if season_id == &"Winter":
		return &"Winter Fog"
	if season_id == &"Monsoon":
		return &"Monsoon Slate"
	return &"Summer Gold"


func _apply_color_profile(profile_id: StringName) -> void:
	var profile_key: String = String(profile_id)
	if not COLOR_PROFILES.has(profile_key):
		return
	var profile_value: Variant = COLOR_PROFILES.get(profile_key, {})
	if not (profile_value is Dictionary):
		return
	var profile: Dictionary = profile_value
	var tint_value: Variant = profile.get("tint", Color.WHITE)
	var tint: Color = Color.WHITE
	if tint_value is Color:
		tint = tint_value
	var exposure_ev: float = float(profile.get("exposure_ev", 0.0))
	var fog_density: float = float(profile.get("fog_density", 0.0))
	active_color_profile = profile_id
	EventBus.color_profile_changed.emit(profile_id, tint, exposure_ev, fog_density)


func _days_in_month(year: int, month: int) -> int:
	match month:
		1, 3, 5, 7, 8, 10, 12:
			return 31
		4, 6, 9, 11:
			return 30
		2:
			var is_leap_year: bool = (year % 400 == 0) or (year % 4 == 0 and year % 100 != 0)
			return 29 if is_leap_year else 28
	return 30
