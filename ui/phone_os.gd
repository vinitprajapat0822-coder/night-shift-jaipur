extends CanvasLayer

signal call_requested(contact_id: StringName)
signal message_sent(contact_id: StringName, message_text: String)

const VEHICLE_LEDGER_PATH: String = "res://data/vehicles/starter_ledger.json"
const CONTACT_IDS: Array[StringName] = [&"ira_solanki", &"kabir_mehta", &"family_dhaba"]
const CONTACT_LABELS: Array[String] = ["इरा सोलंकी", "कबीर", "परिवार ढाबा"]

@onready var _phone_frame: PanelContainer = $ScreenRoot/PhoneFrame
@onready var _phone_toggle: Button = $ScreenRoot/PhoneToggle
@onready var _clock_label: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneHeader/ClockLabel
@onready var _tabs: TabContainer = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs
@onready var _calls_status: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/CallsPage/CallsContent/CallsStatus
@onready var _message_contact: OptionButton = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/MessagesPage/MessagesContent/MessageContact
@onready var _message_input: TextEdit = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/MessagesPage/MessagesContent/MessageInput
@onready var _message_log: ItemList = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/MessagesPage/MessagesContent/MessageLog
@onready var _map_summary: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/MapPage/MapContent/MapSummary
@onready var _vehicle_option: OptionButton = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/VehicleOption
@onready var _principal_input: SpinBox = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/PrincipalInput
@onready var _interest_input: SpinBox = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/InterestInput
@onready var _months_input: SpinBox = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/MonthsInput
@onready var _emi_result: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/EmiResult
@onready var _business_status: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/BusinessPage/BusinessContent/BusinessStatus
@onready var _radio_track_list: ItemList = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/RadioPage/RadioContent/RadioTrackList
@onready var _radio_status: Label = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/RadioPage/RadioContent/RadioStatus
@onready var _radio_volume: HSlider = $ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/RadioPage/RadioContent/RadioVolume
@onready var _radio_integration: RadioIntegration = $RadioIntegration
@onready var _screen_root: Control = $ScreenRoot

var _vehicle_records: Array[Dictionary] = []
var _last_emi_amount: int = 0
var _last_emi_months: int = 0
var _selected_down_payment: int = 0
var _selected_fees_total: int = 0
var _message_history: Array[String] = []
var _call_history: Array[String] = []


func _ready() -> void:
	_phone_frame.visible = false
	_phone_toggle.pressed.connect(_toggle_phone)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneHeader/CloseButton.pressed.connect(_toggle_phone)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/CallsPage/CallsContent/CallIraButton.pressed.connect(_on_call_ira)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/CallsPage/CallsContent/CallKabirButton.pressed.connect(_on_call_kabir)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/MessagesPage/MessagesContent/SendMessageButton.pressed.connect(_on_send_message)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/CalculateEmiButton.pressed.connect(_calculate_emi)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/FinancePage/FinanceContent/SaveEmiButton.pressed.connect(_save_emi_schedule)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/RadioPage/RadioContent/PlayTrackButton.pressed.connect(_play_selected_track)
	$ScreenRoot/PhoneFrame/PhoneContent/PhoneTabs/RadioPage/RadioContent/StopRadioButton.pressed.connect(_stop_radio)
	_radio_volume.value_changed.connect(_on_radio_volume_changed)
	_vehicle_option.item_selected.connect(_on_vehicle_selected)
	_radio_integration.track_blocked.connect(_on_track_blocked)
	TimeWeather.story_time_changed.connect(_on_story_time_changed)
	get_viewport().size_changed.connect(_refresh_responsive_layout)

	_tabs.set_tab_title(0, "कॉल")
	_tabs.set_tab_title(1, "संदेश")
	_tabs.set_tab_title(2, "मैप")
	_tabs.set_tab_title(3, "वित्त")
	_tabs.set_tab_title(4, "व्यवसाय")
	_tabs.set_tab_title(5, "VNV रेडियो")

	_message_contact.clear()
	for contact_label: String in CONTACT_LABELS:
		_message_contact.add_item(contact_label)
	_map_summary.text = "जयपुर जिला: 500 × 500 मीटर\n\nकबीर गैराज: (-76, -92)\nपरिवार ढाबा: (-48, -92)\nकबीर रूफटॉप होम: (96, -90)\nइरा ऑडियो स्टूडियो: (100, 60)\nजिम प्रोटोटाइप: (-90, 90)\n\nकोऑर्डिनेट स्थानीय जिला मूल-बिंदु से मीटर में हैं।"

	_load_vehicle_ledger()
	_populate_radio_tracks()
	_refresh_phone_state(TimeWeather.current_day_index, TimeWeather.minute_of_day, TimeWeather.story_fast_forward_enabled)
	_refresh_responsive_layout()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var key_event: InputEventKey = event as InputEventKey
		if key_event.pressed and not key_event.echo and key_event.physical_keycode == KEY_P:
			_toggle_phone()
			get_viewport().set_input_as_handled()


func _toggle_phone() -> void:
	_phone_frame.visible = not _phone_frame.visible
	_phone_toggle.text = "फोन बंद करें" if _phone_frame.visible else "फोन"
	if _phone_frame.visible:
		_refresh_responsive_layout()
		_refresh_phone_state(TimeWeather.current_day_index, TimeWeather.minute_of_day, TimeWeather.story_fast_forward_enabled)


func _on_call_ira() -> void:
	_register_call(&"ira_solanki", "इरा सोलंकी")


func _on_call_kabir() -> void:
	_register_call(&"kabir_mehta", "कबीर")


func _register_call(contact_id: StringName, display_name: String) -> void:
	var entry: String = "%02d:%02d  •  %s" % [
		floori(float(TimeWeather.minute_of_day) / 60.0),
		TimeWeather.minute_of_day % 60,
		display_name
	]
	_call_history.push_front(entry)
	while _call_history.size() > 12:
		_call_history.pop_back()
	_calls_status.text = "इन-गेम कॉल लॉग\n" + "\n".join(_call_history)
	call_requested.emit(contact_id)


func _on_send_message() -> void:
	var message_text: String = _message_input.text.strip_edges()
	if message_text.is_empty():
		_message_log.add_item("पहले संदेश लिखें।")
		return
	var contact_index: int = clampi(_message_contact.selected, 0, CONTACT_IDS.size() - 1)
	var contact_id: StringName = CONTACT_IDS[contact_index]
	var contact_label: String = CONTACT_LABELS[contact_index]
	var message_entry: String = "%s: %s" % [contact_label, message_text]
	_message_history.push_front(message_entry)
	while _message_history.size() > 30:
		_message_history.pop_back()
	_message_log.clear()
	for entry: String in _message_history:
		_message_log.add_item(entry)
	_message_input.clear()
	message_sent.emit(contact_id, message_text)


func _load_vehicle_ledger() -> void:
	_vehicle_records.clear()
	if not FileAccess.file_exists(VEHICLE_LEDGER_PATH):
		_emi_result.text = "वाहन सूची उपलब्ध नहीं है।"
		return
	var file: FileAccess = FileAccess.open(VEHICLE_LEDGER_PATH, FileAccess.READ)
	if file == null:
		_emi_result.text = "वाहन सूची पढ़ी नहीं जा सकी।"
		return
	var source_text: String = file.get_as_text()
	file.close()
	var parser: JSON = JSON.new()
	if parser.parse(source_text) != OK:
		_emi_result.text = "वाहन सूची में JSON त्रुटि है।"
		return
	var parsed_value: Variant = parser.data
	if not (parsed_value is Dictionary):
		_emi_result.text = "वाहन सूची का प्रारूप अमान्य है।"
		return
	var ledger: Dictionary = parsed_value
	var vehicles_value: Variant = ledger.get("vehicles", [])
	if not (vehicles_value is Array):
		return
	_vehicle_option.clear()
	var vehicles: Array = vehicles_value
	for vehicle_value: Variant in vehicles:
		if not (vehicle_value is Dictionary):
			continue
		var vehicle: Dictionary = vehicle_value
		_vehicle_records.append(vehicle.duplicate(true))
		var display_name_value: Variant = vehicle.get("display_name", {})
		var display_name: Dictionary = {}
		if display_name_value is Dictionary:
			display_name = display_name_value
		_vehicle_option.add_item(str(display_name.get("hi", vehicle.get("vehicle_id", "वाहन"))))
	if not _vehicle_records.is_empty():
		_vehicle_option.select(0)
		_on_vehicle_selected(0)


func _on_vehicle_selected(index: int) -> void:
	if index < 0 or index >= _vehicle_records.size():
		return
	var vehicle: Dictionary = _vehicle_records[index]
	var purchase: Dictionary = _dictionary_from(vehicle.get("purchase", {}))
	_principal_input.value = float(purchase.get("principal", 0))
	_selected_down_payment = int(purchase.get("down_payment", 0))
	_selected_fees_total = (
		int(purchase.get("processing_fee", 0))
		+ int(purchase.get("registration_fee", 0))
		+ int(purchase.get("transfer_fee", 0))
		+ int(purchase.get("inspection_fee", 0))
		+ int(purchase.get("mandatory_add_on_fee", 0))
	)
	_interest_input.value = float(purchase.get("interest_rate_annual_percent", 0.0))
	_months_input.value = float(purchase.get("tenure_months", 12))
	_calculate_emi()


func _calculate_emi() -> void:
	var principal: float = maxf(_principal_input.value, 0.0)
	var annual_rate: float = maxf(_interest_input.value, 0.0)
	var months: int = maxi(roundi(_months_input.value), 1)
	if principal <= 0.0:
		_emi_result.text = "मूल राशि शून्य से अधिक होनी चाहिए।"
		_last_emi_amount = 0
		return

	var monthly_rate: float = annual_rate / 1200.0
	var emi: float = principal / float(months)
	if monthly_rate > 0.0:
		var growth_factor: float = pow(1.0 + monthly_rate, float(months))
		emi = principal * monthly_rate * growth_factor / (growth_factor - 1.0)
	var installment: int = roundi(emi)
	var total_payment: int = installment * months
	var interest_total: int = maxi(total_payment - roundi(principal), 0)
	var upfront_total: int = _selected_down_payment + _selected_fees_total
	var overall_purchase_total: int = upfront_total + total_payment
	_last_emi_amount = installment
	_last_emi_months = months

	var opening_principal: float = principal
	var schedule_rows: Array[String] = ["किस्त | ब्याज | मूलधन | शेष राशि"]
	for month_index: int in range(1, months + 1):
		var interest_component: float = opening_principal * monthly_rate
		var principal_component: float = minf(maxf(emi - interest_component, 0.0), opening_principal)
		var closing_principal: float = maxf(opening_principal - principal_component, 0.0)
		schedule_rows.append("%02d | ₹%s | ₹%s | ₹%s" % [
			month_index,
			_format_integer(roundi(interest_component)),
			_format_integer(roundi(principal_component)),
			_format_integer(roundi(closing_principal))
		])
		opening_principal = closing_principal
	_emi_result.text = "मासिक EMI: ₹%s\nकुल ब्याज: लगभग ₹%s\nकुल भुगतान: लगभग ₹%s\nअवधि: %d महीने\n\n%s\n\nकेवल गेम सिमुलेशन; कोई वास्तविक भुगतान नहीं।" % [
		_format_integer(installment),
		_format_integer(interest_total),
		_format_integer(total_payment),
		months,
		"\n".join(schedule_rows)
	]


func _save_emi_schedule() -> void:
	if _last_emi_amount <= 0 or _last_emi_months <= 0:
		_calculate_emi()
		if _last_emi_amount <= 0:
			return
	var transaction_id: String = "phone_emi_%d" % Time.get_ticks_msec()
	var saved: bool = SaveManager.record_emi_transaction(transaction_id, _last_emi_amount, 5, &"scheduled")
	if saved:
		_emi_result.text += "\nमासिक किस्त गेम खाते में सेव हुई।"
	else:
		_emi_result.text += "\nमासिक किस्त गेम खाते में सेव नहीं हुई।"


func _populate_radio_tracks() -> void:
	_radio_track_list.clear()
	var entries: Array[Dictionary] = _radio_integration.get_track_entries()
	for track: Dictionary in entries:
		var track_id: String = str(track.get("track_id", "unknown"))
		var title: String = str(track.get("title", "बिना नाम"))
		var rights_value: Variant = track.get("rights_verified", false)
		var verified: bool = typeof(rights_value) == TYPE_BOOL and bool(rights_value)
		var suffix: String = "प्रमाणित" if verified else "अवरुद्ध — अधिकार सत्यापित नहीं"
		_radio_track_list.add_item("%s  •  %s" % [title, suffix])
		_radio_track_list.set_item_metadata(_radio_track_list.item_count - 1, track_id)
	_radio_status.text = "%s  •  उपलब्ध सत्यापित ट्रैक: %d  •  अवरुद्ध: %d" % [
		_radio_integration.station_name,
		_radio_integration.get_verified_track_ids().size(),
		_radio_integration.get_blocked_track_count()
	]


func _play_selected_track() -> void:
	var selected_items: PackedInt32Array = _radio_track_list.get_selected_items()
	var selected_index: int = selected_items[0] if not selected_items.is_empty() else -1
	if selected_index < 0:
		_radio_status.text = "पहले एक ट्रैक चुनें।"
		return
	var track_id: StringName = StringName(str(_radio_track_list.get_item_metadata(selected_index)))
	if _radio_integration.play_track(track_id):
		_radio_status.text = "VNV ट्रैक चल रहा है।"
	else:
		_radio_status.text = "ट्रैक नहीं चला: अधिकार सत्यापित होना आवश्यक है।"


func _stop_radio() -> void:
	_radio_integration.stop_radio()
	_radio_status.text = "रेडियो बंद है।"


func _on_track_blocked(track_id: StringName) -> void:
	_radio_status.text = "अवरुद्ध ट्रैक: %s — rights_verified true नहीं है।" % String(track_id)


func _on_radio_volume_changed(value: float) -> void:
	_radio_integration.set_radio_volume(value)


func _on_story_time_changed(day_index: int, minute_of_day: int, fast_forward_enabled: bool) -> void:
	_refresh_phone_state(day_index, minute_of_day, fast_forward_enabled)


func _refresh_phone_state(_day_index: int, minute_of_day: int, fast_forward_enabled: bool) -> void:
	var hour: int = floori(float(minute_of_day) / 60.0)
	var minute: int = minute_of_day % 60
	_clock_label.text = "%02d:%02d IST%s" % [hour, minute, "  •  तेज़ समय" if fast_forward_enabled else ""]
	var garage_open: bool = _is_time_in_window(minute_of_day, 8 * 60, 22 * 60)
	var dhaba_open: bool = _is_time_in_window(minute_of_day, 17 * 60, 2 * 60)
	_business_status.text = "कबीर गैराज: %s\nपरिवार ढाबा: %s\nसमय: इन-गेम जयपुर घड़ी\nस्थिति स्थानीय गेम शेड्यूल से बनती है।" % [
		"खुला" if garage_open else "बंद",
		"खुला" if dhaba_open else "बंद"
	]


func _is_time_in_window(minute_of_day: int, start_minute: int, end_minute: int) -> bool:
	if end_minute >= start_minute:
		return minute_of_day >= start_minute and minute_of_day < end_minute
	return minute_of_day >= start_minute or minute_of_day < end_minute


func _refresh_responsive_layout() -> void:
	var viewport_size: Vector2 = get_viewport().get_visible_rect().size
	var frame_width: float = minf(460.0, maxf(viewport_size.x - 28.0, 300.0))
	var frame_height: float = minf(760.0, maxf(viewport_size.y - 36.0, 420.0))
	_phone_frame.offset_left = -frame_width * 0.5
	_phone_frame.offset_right = frame_width * 0.5
	_phone_frame.offset_top = -frame_height * 0.5
	_phone_frame.offset_bottom = frame_height * 0.5
	_screen_root.mouse_filter = Control.MOUSE_FILTER_PASS


func _format_integer(value: int) -> String:
	var raw: String = str(maxi(value, 0))
	var result: String = ""
	var count: int = 0
	for index: int in range(raw.length() - 1, -1, -1):
		result = raw.substr(index, 1) + result
		count += 1
		if count % 3 == 0 and index > 0:
			result = "," + result
	return result


func _dictionary_from(value: Variant) -> Dictionary:
	if value is Dictionary:
		var dictionary_value: Dictionary = value
		return dictionary_value.duplicate(true)
	return {}
