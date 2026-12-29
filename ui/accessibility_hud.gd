extends CanvasLayer

signal interact_requested

const ColorProfileCatalog = preload("res://render/profiles/color_profiles.gd")

@onready var _status_panel: PanelContainer = $HudRoot/StatusPanel
@onready var _subtitle_size_slider: HSlider = $HudRoot/StatusPanel/StatusContent/SubtitleSize
@onready var _graphics_preset_option: OptionButton = $HudRoot/StatusPanel/StatusContent/GraphicsPreset
@onready var _color_profile_option: OptionButton = $HudRoot/StatusPanel/StatusContent/ColorProfile
@onready var _speaker_badge: Label = $HudRoot/StatusPanel/StatusContent/SpeakerBadge
@onready var _subtitle_label: Label = $HudRoot/StatusPanel/StatusContent/SubtitleLine
@onready var _camera_shake_toggle: CheckButton = $HudRoot/StatusPanel/StatusContent/CameraShakeToggle
@onready var _touch_controls: Control = $HudRoot/TouchControls
@onready var _virtual_joystick: Control = $HudRoot/TouchControls/VirtualJoystick
@onready var _joystick_knob: Control = $HudRoot/TouchControls/VirtualJoystick/Knob
@onready var _interact_button: Button = $HudRoot/TouchControls/InteractButton

var _joystick_touch_index: int = -1
var _joystick_direction: Vector2 = Vector2.ZERO


func _ready() -> void:
	_subtitle_size_slider.value_changed.connect(_on_subtitle_size_changed)
	_camera_shake_toggle.toggled.connect(_on_camera_shake_toggled)
	_graphics_preset_option.item_selected.connect(_on_graphics_preset_selected)
	_color_profile_option.item_selected.connect(_on_color_profile_selected)
	_interact_button.pressed.connect(_on_interact_pressed)
	get_viewport().size_changed.connect(_refresh_responsive_layout)
	_refresh_responsive_layout()

	_graphics_preset_option.clear()
	_graphics_preset_option.add_item("Low")
	_graphics_preset_option.add_item("Med")
	_graphics_preset_option.add_item("High")
	_graphics_preset_option.select(1)

	_color_profile_option.clear()
	var profile_ids: Array[StringName] = ColorProfileCatalog.get_profile_ids()
	for profile_id: StringName in profile_ids:
		_color_profile_option.add_item(String(profile_id))
	var selected_profile: int = profile_ids.find(TimeWeather.active_color_profile)
	if selected_profile >= 0:
		_color_profile_option.select(selected_profile)

	var reduced_motion: bool = SaveManager.get_accessibility("reduced_motion")
	_camera_shake_toggle.button_pressed = not reduced_motion
	_touch_controls.visible = DisplayServer.is_touchscreen_available() or OS.has_feature("mobile")
	_set_subtitle_size(_subtitle_size_slider.value)
	set_subtitle("IRA-02", "जयपुर नाइट शिफ्ट — जिला परीक्षण क्षेत्र।", Color(1.0, 0.78, 0.61))


func _exit_tree() -> void:
	_release_joystick_actions()


func set_subtitle(speaker_id: String, subtitle_text: String, speaker_color: Color) -> void:
	_speaker_badge.text = "वक्ता पहचान  •  %s" % speaker_id
	_speaker_badge.add_theme_color_override("font_color", speaker_color)
	_subtitle_label.text = subtitle_text


func _input(event: InputEvent) -> void:
	if not _touch_controls.visible:
		return

	if event is InputEventScreenTouch:
		var screen_touch: InputEventScreenTouch = event as InputEventScreenTouch
		if screen_touch.pressed:
			if _virtual_joystick.get_global_rect().has_point(screen_touch.position) and _joystick_touch_index == -1:
				_joystick_touch_index = screen_touch.index
				_update_joystick(screen_touch.position)
				get_viewport().set_input_as_handled()
		elif screen_touch.index == _joystick_touch_index:
			_joystick_touch_index = -1
			_joystick_direction = Vector2.ZERO
			_joystick_knob.position = (_virtual_joystick.size - _joystick_knob.size) * 0.5
			_release_joystick_actions()
			get_viewport().set_input_as_handled()
	elif event is InputEventScreenDrag:
		var screen_drag: InputEventScreenDrag = event as InputEventScreenDrag
		if screen_drag.index == _joystick_touch_index:
			_update_joystick(screen_drag.position)
			get_viewport().set_input_as_handled()


func _update_joystick(screen_position: Vector2) -> void:
	var joystick_rect: Rect2 = _virtual_joystick.get_global_rect()
	var center: Vector2 = _virtual_joystick.size * 0.5
	var local_position: Vector2 = screen_position - joystick_rect.position
	var displacement: Vector2 = local_position - center
	var maximum_radius: float = minf(_virtual_joystick.size.x, _virtual_joystick.size.y) * 0.36
	if displacement.length() > maximum_radius:
		displacement = displacement.normalized() * maximum_radius
	_joystick_knob.position = center + displacement - (_joystick_knob.size * 0.5)
	_joystick_direction = displacement / maxf(maximum_radius, 1.0)
	_release_joystick_actions()

	var forward_strength: float = maxf(-_joystick_direction.y, 0.0)
	var backward_strength: float = maxf(_joystick_direction.y, 0.0)
	var left_strength: float = maxf(-_joystick_direction.x, 0.0)
	var right_strength: float = maxf(_joystick_direction.x, 0.0)
	if forward_strength > 0.12:
		Input.action_press(&"move_forward", forward_strength)
	if backward_strength > 0.12:
		Input.action_press(&"move_back", backward_strength)
	if left_strength > 0.12:
		Input.action_press(&"move_left", left_strength)
	if right_strength > 0.12:
		Input.action_press(&"move_right", right_strength)


func _release_joystick_actions() -> void:
	Input.action_release(&"move_forward")
	Input.action_release(&"move_back")
	Input.action_release(&"move_left")
	Input.action_release(&"move_right")


func _refresh_responsive_layout() -> void:
	var viewport_size: Vector2 = get_viewport().get_visible_rect().size
	var panel_width: float = minf(420.0, maxf(viewport_size.x - 24.0, 260.0))
	var control_width: float = maxf(panel_width - 56.0, 196.0)
	_status_panel.offset_right = _status_panel.offset_left + panel_width
	_subtitle_size_slider.custom_minimum_size = Vector2(control_width, 24.0)
	_graphics_preset_option.custom_minimum_size = Vector2(control_width, 32.0)
	_color_profile_option.custom_minimum_size = Vector2(control_width, 32.0)


func _on_subtitle_size_changed(value: float) -> void:
	_set_subtitle_size(value)


func _set_subtitle_size(value: float) -> void:
	_subtitle_label.add_theme_font_size_override("font_size", roundi(value))
	_speaker_badge.add_theme_font_size_override("font_size", roundi(clampf(value - 3.0, 14.0, 30.0)))


func _on_camera_shake_toggled(enabled: bool) -> void:
	SaveManager.set_accessibility("reduced_motion", not enabled)


func _on_graphics_preset_selected(index: int) -> void:
	var preset_label: String = _graphics_preset_option.get_item_text(index)
	var preset_name: StringName = &"Medium" if preset_label == "Med" else StringName(preset_label)
	var realism_manager: Node = get_tree().get_first_node_in_group("realism_manager")
	if realism_manager != null:
		realism_manager.call("set_graphics_preset", preset_name)


func _on_color_profile_selected(index: int) -> void:
	var profile_name: StringName = StringName(_color_profile_option.get_item_text(index))
	TimeWeather.set_color_profile(profile_name)


func _on_interact_pressed() -> void:
	interact_requested.emit()
