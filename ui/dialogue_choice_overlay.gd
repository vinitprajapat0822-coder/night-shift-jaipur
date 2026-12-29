extends CanvasLayer
class_name DialogueChoiceOverlay

signal choice_selected(choice_id: StringName, option_id: StringName)
signal overlay_closed

const BASE_SPEAKER_FONT_SIZE: int = 19
const BASE_SUBTITLE_FONT_SIZE: int = 25
const BASE_PROMPT_FONT_SIZE: int = 20
const BASE_OPTION_FONT_SIZE: int = 18

@onready var _root_control: Control = $RootControl
@onready var _speaker_label: Label = $RootControl/BottomPanel/ContentMargin/DialogueColumn/SpeakerLabel
@onready var _subtitle_label: Label = $RootControl/BottomPanel/ContentMargin/DialogueColumn/SubtitleLabel
@onready var _prompt_label: Label = $RootControl/BottomPanel/ContentMargin/DialogueColumn/ChoicePrompt
@onready var _choices_container: VBoxContainer = $RootControl/BottomPanel/ContentMargin/DialogueColumn/Choices
@onready var _subtitle_scale_slider: HSlider = $RootControl/BottomPanel/ContentMargin/DialogueColumn/SubtitleScaleRow/SubtitleScaleSlider

var _active_choice_id: StringName = &""
var _choice_buttons: Array[Button] = []
var _subtitle_scale: float = 1.0


func _ready() -> void:
	layer = 90
	_root_control.visible = false
	_subtitle_scale_slider.value_changed.connect(_on_subtitle_scale_changed)
	_subtitle_scale_slider.value = _subtitle_scale
	_apply_subtitle_scale()


func present_dialogue(
	speaker_id: StringName,
	speaker_name: String,
	speaker_color_id: StringName,
	dialogue_text: String
) -> void:
	_active_choice_id = &""
	_clear_choice_buttons()
	_speaker_label.text = speaker_name
	_speaker_label.add_theme_color_override("font_color", _speaker_color(speaker_id, speaker_color_id))
	_subtitle_label.text = dialogue_text
	_subtitle_label.visible = not dialogue_text.is_empty() and SaveManager.get_accessibility("subtitles_enabled")
	_prompt_label.text = ""
	_prompt_label.visible = false
	_root_control.visible = true
	_apply_subtitle_scale()


func present_choice(
	choice_id: StringName,
	speaker_id: StringName,
	speaker_name: String,
	speaker_color_id: StringName,
	dialogue_text: String,
	prompt_text: String,
	options: Array[Dictionary]
) -> bool:
	if choice_id == &"" or options.is_empty():
		return false
	present_dialogue(speaker_id, speaker_name, speaker_color_id, dialogue_text)
	_active_choice_id = choice_id
	_prompt_label.text = prompt_text
	_prompt_label.visible = true

	for option_data: Dictionary in options:
		var option_id_text: String = str(option_data.get("option_id", ""))
		if option_id_text.is_empty():
			continue
		var option_label: String = _localized_hindi_first(option_data.get("label", {}))
		var button: Button = Button.new()
		button.text = option_label
		button.tooltip_text = option_label
		button.custom_minimum_size = Vector2(0.0, 54.0)
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.focus_mode = Control.FOCUS_ALL
		button.pressed.connect(_on_option_pressed.bind(StringName(option_id_text)))
		_choices_container.add_child(button)
		_choice_buttons.append(button)

	if _choice_buttons.is_empty():
		_active_choice_id = &""
		_root_control.visible = false
		return false
	_choice_buttons[0].grab_focus()
	_apply_subtitle_scale()
	return true


func set_subtitle_scale(scale_value: float) -> void:
	_subtitle_scale = clampf(scale_value, 0.85, 1.60)
	_subtitle_scale_slider.value = _subtitle_scale
	_apply_subtitle_scale()


func set_camera_shake_enabled(enabled: bool) -> bool:
	var saved: bool = SaveManager.set_accessibility("reduced_motion", not enabled)
	return saved


func is_camera_shake_allowed() -> bool:
	return not SaveManager.get_accessibility("reduced_motion")


func should_apply_camera_shake(requested: bool) -> bool:
	return requested and is_camera_shake_allowed()


func close_overlay() -> void:
	if not _root_control.visible:
		return
	_active_choice_id = &""
	_clear_choice_buttons()
	_root_control.visible = false
	overlay_closed.emit()


func _unhandled_input(event: InputEvent) -> void:
	if not _root_control.visible:
		return
	if event.is_action_pressed("ui_cancel"):
		close_overlay()
		get_viewport().set_input_as_handled()


func _on_option_pressed(option_id: StringName) -> void:
	if _active_choice_id == &"" or option_id == &"":
		return
	choice_selected.emit(_active_choice_id, option_id)
	close_overlay()


func _on_subtitle_scale_changed(value: float) -> void:
	_subtitle_scale = clampf(value, 0.85, 1.60)
	_apply_subtitle_scale()


func _apply_subtitle_scale() -> void:
	_speaker_label.add_theme_font_size_override("font_size", roundi(float(BASE_SPEAKER_FONT_SIZE) * _subtitle_scale))
	_subtitle_label.add_theme_font_size_override("font_size", roundi(float(BASE_SUBTITLE_FONT_SIZE) * _subtitle_scale))
	_prompt_label.add_theme_font_size_override("font_size", roundi(float(BASE_PROMPT_FONT_SIZE) * _subtitle_scale))
	for button: Button in _choice_buttons:
		button.add_theme_font_size_override("font_size", roundi(float(BASE_OPTION_FONT_SIZE) * _subtitle_scale))


func _clear_choice_buttons() -> void:
	for button: Button in _choice_buttons:
		if is_instance_valid(button):
			_choices_container.remove_child(button)
			button.queue_free()
	_choice_buttons.clear()


func _speaker_color(speaker_id: StringName, color_id: StringName) -> Color:
	match color_id:
		&"ira_copper":
			return Color(0.98, 0.66, 0.43, 1.0)
		&"meera_teal":
			return Color(0.42, 0.84, 0.79, 1.0)
		&"babuji_saffron":
			return Color(0.96, 0.75, 0.38, 1.0)
		&"aarav_blue":
			return Color(0.54, 0.72, 1.0, 1.0)
		&"kabir_terracotta":
			return Color(0.88, 0.51, 0.38, 1.0)
		_:
			if speaker_id == &"ira_solanki":
				return Color(0.98, 0.66, 0.43, 1.0)
			return Color(0.88, 0.89, 0.93, 1.0)


func _localized_hindi_first(value: Variant) -> String:
	if value is Dictionary:
		var localized: Dictionary = value
		return str(localized.get("hi", localized.get("en", "")))
	return str(value)
