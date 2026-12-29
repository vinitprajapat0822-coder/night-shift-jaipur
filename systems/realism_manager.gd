extends Node

const ColorProfileCatalog = preload("res://render/profiles/color_profiles.gd")
const WET_ASPHALT_SHADER_PATH: String = "res://render/shaders/wet_asphalt.gdshader"
const VOLUMETRIC_CONE_SHADER_PATH: String = "res://render/shaders/volumetric_cone.gdshader"

const PRESET_LOW: StringName = &"Low"
const PRESET_MEDIUM: StringName = &"Medium"
const PRESET_HIGH: StringName = &"High"

@export var world_environment_path: NodePath = NodePath("../WorldEnvironment")
@export var key_light_path: NodePath = NodePath("../Lighting/KeyLight")
@export var road_surface_path: NodePath = NodePath("../DistrictMeshes/RoadSurface")
@export var light_shaft_path: NodePath = NodePath("../DistrictMeshes/StreetLampShaft")

var active_graphics_preset: StringName = PRESET_MEDIUM
var active_color_profile: StringName = &"Pink City Night"
var wetness: float = 0.0
var planar_reflections_active: bool = false
var volumetric_fog_active: bool = false

var _world_environment: WorldEnvironment
var _key_light: DirectionalLight3D
var _road_surface: MeshInstance3D
var _light_shaft: MeshInstance3D
var _road_material: ShaderMaterial
var _shaft_material: ShaderMaterial
var _rain_particles: GPUParticles3D
var _dust_particles: GPUParticles3D
var _reflection_viewport: SubViewport
var _reflection_camera: Camera3D
var _supports_forward_plus: bool = false


func _ready() -> void:
	add_to_group("realism_manager")
	_world_environment = get_node_or_null(world_environment_path) as WorldEnvironment
	_key_light = get_node_or_null(key_light_path) as DirectionalLight3D
	_road_surface = get_node_or_null(road_surface_path) as MeshInstance3D
	_light_shaft = get_node_or_null(light_shaft_path) as MeshInstance3D
	_supports_forward_plus = RenderingServer.get_current_rendering_method() == "forward_plus"

	_setup_materials()
	_setup_particle_systems()
	if _supports_forward_plus:
		_setup_planar_reflection_hook()

	TimeWeather.color_profile_changed.connect(_on_color_profile_changed)
	TimeWeather.weather_changed.connect(_on_weather_changed)
	TimeWeather.story_time_changed.connect(_on_story_time_changed)
	_apply_color_profile(TimeWeather.active_color_profile, Color.WHITE, 0.0, 0.0)
	_on_weather_changed(
		&"Winter",
		float(TimeWeather.get_climate_snapshot().get("temperature_c", 12.0)),
		float(TimeWeather.get_climate_snapshot().get("humidity_percent", 45.0)),
		float(TimeWeather.get_climate_snapshot().get("rain_intensity", 0.0))
	)
	set_graphics_preset(PRESET_MEDIUM)


func _process(_delta: float) -> void:
	_sync_reflection_camera()


func set_graphics_preset(preset_id: StringName) -> void:
	if preset_id != PRESET_LOW and preset_id != PRESET_MEDIUM and preset_id != PRESET_HIGH:
		return
	active_graphics_preset = preset_id

	var shadow_mode: int = DirectionalLight3D.SHADOW_ORTHOGONAL
	var shadow_distance: float = 65.0
	var rain_count: int = 128
	var dust_count: int = 64
	var fog_slices: int = 32
	var fog_range: float = 48.0
	match preset_id:
		PRESET_LOW:
			shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
			shadow_distance = 55.0
			rain_count = 96
			dust_count = 48
			fog_slices = 32
			fog_range = 40.0
		PRESET_MEDIUM:
			shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
			shadow_distance = 110.0
			rain_count = 360
			dust_count = 180
			fog_slices = 64
			fog_range = 72.0
		PRESET_HIGH:
			shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
			shadow_distance = 180.0
			rain_count = 720
			dust_count = 320
			fog_slices = 96
			fog_range = 110.0

	if not _supports_forward_plus:
		rain_count = mini(rain_count, 220)
		dust_count = mini(dust_count, 96)
		fog_range = minf(fog_range, 64.0)

	if _key_light != null:
		_key_light.shadow_enabled = preset_id != PRESET_LOW
		_key_light.directional_shadow_mode = shadow_mode
		_key_light.directional_shadow_max_distance = shadow_distance
		_key_light.light_angular_distance = (0.50 if preset_id == PRESET_HIGH else 0.25) if _supports_forward_plus else 0.0
		_key_light.shadow_blur = 1.0 if preset_id == PRESET_LOW else (1.15 if preset_id == PRESET_MEDIUM else 1.2)
		_key_light.directional_shadow_blend_splits = preset_id == PRESET_HIGH

	ProjectSettings.set_setting("rendering/environment/volumetric_fog/volume_depth", fog_slices)
	if _world_environment != null and _world_environment.environment != null:
		var environment: Environment = _world_environment.environment
		volumetric_fog_active = _supports_forward_plus and preset_id != PRESET_LOW
		environment.volumetric_fog_enabled = volumetric_fog_active
		environment.volumetric_fog_density = 0.008 if preset_id == PRESET_HIGH else 0.004
		environment.volumetric_fog_length = fog_range
		environment.volumetric_fog_detail_spread = 1.7 if preset_id == PRESET_HIGH else 2.0
		environment.fog_enabled = not volumetric_fog_active
		environment.fog_density = 0.0025 if preset_id == PRESET_HIGH else 0.0015

	if _rain_particles != null:
		_rain_particles.amount = rain_count
	if _dust_particles != null:
		_dust_particles.amount = dust_count

	planar_reflections_active = _supports_forward_plus and preset_id == PRESET_HIGH
	_refresh_reflection_state()
	if _road_material != null:
		_road_material.set_shader_parameter("reflection_strength", 0.55 if planar_reflections_active else 0.0)


func get_graphics_preset() -> StringName:
	return active_graphics_preset


func get_realism_status() -> Dictionary:
	return {
		"pbr_materials": _road_material != null,
		"soft_shadows": _key_light != null and _key_light.shadow_enabled,
		"hdri_lighting": _world_environment != null and _world_environment.environment != null and _world_environment.environment.sky != null,
		"planar_reflections": planar_reflections_active,
		"volumetric_fog": volumetric_fog_active,
		"gpu_particles": _rain_particles != null and _dust_particles != null,
		"color_grading": _world_environment != null and _world_environment.environment != null,
		"graphics_preset": String(active_graphics_preset),
		"renderer": RenderingServer.get_current_rendering_method()
	}


func emit_dust_plume(world_position: Vector3) -> void:
	if _dust_particles == null:
		return
	_dust_particles.global_position = world_position
	_dust_particles.emitting = true
	_dust_particles.restart()


func _setup_materials() -> void:
	var wet_shader_resource: Resource = load(WET_ASPHALT_SHADER_PATH)
	if wet_shader_resource is Shader and _road_surface != null:
		_road_material = ShaderMaterial.new()
		_road_material.shader = wet_shader_resource as Shader
		_road_material.set_shader_parameter("wetness", wetness)
		_road_material.set_shader_parameter("planar_reflection_enabled", false)
		_road_surface.material_override = _road_material
	else:
		push_warning("[RealismManager] Wet asphalt shader or road surface is unavailable.")

	var cone_shader_resource: Resource = load(VOLUMETRIC_CONE_SHADER_PATH)
	if cone_shader_resource is Shader and _light_shaft != null:
		_shaft_material = ShaderMaterial.new()
		_shaft_material.shader = cone_shader_resource as Shader
		_light_shaft.material_override = _shaft_material


func _setup_particle_systems() -> void:
	_rain_particles = _create_particle_emitter(
		"RainStreaks",
		420,
		2.0,
		Vector3(0.0, 34.0, 0.0),
		Vector3(0.0, -1.0, 0.0),
		14.0,
		22.0,
		Color(0.70, 0.82, 0.94, 0.46),
		Vector3(0.025, 0.75, 0.0)
	)
	_dust_particles = _create_particle_emitter(
		"DustPlumes",
		180,
		1.8,
		Vector3.ZERO,
		Vector3(0.0, 1.0, 0.0),
		0.8,
		2.8,
		Color(0.78, 0.60, 0.38, 0.28),
		Vector3(0.24, 0.24, 0.24)
	)
	_dust_particles.one_shot = true
	_dust_particles.emitting = false


func _create_particle_emitter(
	emitter_name: String,
	particle_count: int,
	lifetime_seconds: float,
	emitter_position: Vector3,
	direction: Vector3,
	minimum_velocity: float,
	maximum_velocity: float,
	particle_color: Color,
	particle_size: Vector3
) -> GPUParticles3D:
	var emitter: GPUParticles3D = GPUParticles3D.new()
	emitter.name = emitter_name
	emitter.amount = particle_count
	emitter.lifetime = lifetime_seconds
	emitter.position = emitter_position
	emitter.emitting = false
	emitter.visibility_aabb = AABB(Vector3(-220.0, -50.0, -220.0), Vector3(440.0, 100.0, 440.0))

	var process_material: ParticleProcessMaterial = ParticleProcessMaterial.new()
	process_material.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	process_material.emission_box_extents = Vector3(190.0, 4.0, 190.0)
	process_material.direction = direction
	process_material.spread = 7.0
	process_material.initial_velocity_min = minimum_velocity
	process_material.initial_velocity_max = maximum_velocity
	process_material.gravity = Vector3(0.0, -9.8 if direction.y < 0.0 else 0.0, 0.0)
	process_material.scale_min = particle_size.x
	process_material.scale_max = maxf(particle_size.x, particle_size.y)
	process_material.color = particle_color
	emitter.process_material = process_material

	var particle_mesh: QuadMesh = QuadMesh.new()
	particle_mesh.size = Vector2(maxf(particle_size.x, 0.015), maxf(particle_size.y, 0.015))
	emitter.draw_pass_1 = particle_mesh
	add_child(emitter)
	return emitter


func _setup_planar_reflection_hook() -> void:
	var root_viewport: Viewport = get_viewport()
	var visible_size: Vector2 = root_viewport.get_visible_rect().size
	var target_size: Vector2i = Vector2i(int(visible_size.x), int(visible_size.y))
	_reflection_viewport = SubViewport.new()
	_reflection_viewport.name = "HalfResolutionPlanarReflection"
	_reflection_viewport.size = Vector2i(maxi(int(target_size.x / 2), 2), maxi(int(target_size.y / 2), 2))
	_reflection_viewport.transparent_bg = false
	_reflection_viewport.own_world_3d = false
	_reflection_viewport.world_3d = root_viewport.find_world_3d()
	_reflection_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(_reflection_viewport)

	_reflection_camera = Camera3D.new()
	_reflection_camera.name = "PlanarReflectionCamera"
	_reflection_camera.current = true
	_reflection_viewport.add_child(_reflection_camera)
	if _road_material != null:
		_road_material.set_shader_parameter("planar_reflection_texture", _reflection_viewport.get_texture())


func _sync_reflection_camera() -> void:
	if _reflection_camera == null or not planar_reflections_active:
		return
	var source_camera: Camera3D = get_viewport().get_camera_3d()
	if source_camera == null:
		return

	var source_transform: Transform3D = source_camera.global_transform
	var source_basis: Basis = source_transform.basis
	var reflected_position: Vector3 = source_transform.origin
	reflected_position.y = 0.16 - (reflected_position.y - 0.16)
	var reflected_basis: Basis = Basis(source_basis.x, -source_basis.y, -source_basis.z)
	_reflection_camera.global_transform = Transform3D(reflected_basis, reflected_position)


func _refresh_reflection_state() -> void:
	planar_reflections_active = _supports_forward_plus and active_graphics_preset == PRESET_HIGH and wetness > 0.05
	if _reflection_viewport != null:
		_reflection_viewport.render_target_update_mode = (
			SubViewport.UPDATE_ALWAYS if planar_reflections_active else SubViewport.UPDATE_DISABLED
		)
	if _road_material != null:
		_road_material.set_shader_parameter("planar_reflection_enabled", planar_reflections_active)


func _on_story_time_changed(_day_index: int, minute_of_day: int, _fast_forward_enabled: bool) -> void:
	if _key_light == null:
		return
	var hour: int = floori(float(minute_of_day) / 60.0)
	var is_night: bool = hour >= 19 or hour < 6
	_key_light.light_energy = 0.18 if is_night else 0.62
	_key_light.light_color = Color(0.34, 0.43, 0.62, 1.0) if is_night else Color(0.72, 0.78, 0.90, 1.0)


func _on_color_profile_changed(
	profile_id: StringName,
	tint: Color,
	exposure_ev: float,
	fog_density: float
) -> void:
	_apply_color_profile(profile_id, tint, exposure_ev, fog_density)


func _apply_color_profile(
	profile_id: StringName,
	tint: Color,
	exposure_ev: float,
	fog_density: float
) -> void:
	active_color_profile = profile_id
	if _world_environment == null:
		return
	var profile_environment: Environment = ColorProfileCatalog.get_environment(profile_id)
	_world_environment.environment = profile_environment.duplicate(true) as Environment
	var environment: Environment = _world_environment.environment
	environment.ambient_light_energy = maxf(environment.ambient_light_energy, 0.35)
	environment.adjustment_enabled = true
	environment.adjustment_brightness = clampf(1.0 + exposure_ev * 0.12, 0.85, 1.15)
	environment.fog_density = maxf(fog_density, 0.001)
	environment.sky = _build_generated_hdri_sky(profile_id, tint)
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	_apply_color_grade(profile_id, environment)
	set_graphics_preset(active_graphics_preset)


func _build_generated_hdri_sky(profile_id: StringName, tint: Color) -> Sky:
	var top_color: Color = Color(0.10, 0.15, 0.22, 1.0)
	var horizon_color: Color = tint
	match profile_id:
		&"Pink City Night":
			top_color = Color(0.1059, 0.1529, 0.2196, 1.0)
			horizon_color = Color(0.78, 0.49, 0.33, 1.0)
		&"Monsoon Slate":
			top_color = Color(0.10, 0.16, 0.22, 1.0)
			horizon_color = Color(0.34, 0.43, 0.49, 1.0)
		&"Winter Fog":
			top_color = Color(0.31, 0.38, 0.45, 1.0)
			horizon_color = Color(0.63, 0.68, 0.71, 1.0)
		&"Summer Gold":
			top_color = Color(0.31, 0.20, 0.09, 1.0)
			horizon_color = Color(0.95, 0.59, 0.27, 1.0)

	var sky_image: Image = Image.create(512, 256, false, Image.FORMAT_RGBAF)
	for y: int in range(256):
		var vertical_amount: float = float(y) / 255.0
		var gradient_amount: float = clampf(pow(vertical_amount, 1.65), 0.0, 1.0)
		for x: int in range(512):
			var sky_pixel: Color = top_color.lerp(horizon_color, gradient_amount)
			var sun_distance: float = Vector2(float(x) - 392.0, float(y) - 128.0).length()
			if sun_distance < 2.6 and profile_id != &"Pink City Night":
				sky_pixel += Color(2.5, 1.35, 0.48, 0.0)
			sky_image.set_pixel(x, y, sky_pixel)

	var panorama_texture: ImageTexture = ImageTexture.create_from_image(sky_image)
	var panorama_material: PanoramaSkyMaterial = PanoramaSkyMaterial.new()
	panorama_material.panorama = panorama_texture
	panorama_material.energy_multiplier = 1.0
	var generated_sky: Sky = Sky.new()
	generated_sky.sky_material = panorama_material
	return generated_sky


func _apply_color_grade(profile_id: StringName, environment: Environment) -> void:
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	environment.adjustment_saturation = 1.0
	environment.adjustment_contrast = 1.04
	match profile_id:
		&"Pink City Night":
			environment.adjustment_saturation = 1.03
			environment.adjustment_contrast = 1.10
			environment.glow_enabled = true
			environment.glow_hdr_threshold = 1.15
			environment.glow_intensity = 0.24
			environment.glow_bloom = 0.035
		&"Monsoon Slate":
			environment.adjustment_saturation = 0.90
			environment.adjustment_contrast = 1.06
			environment.glow_enabled = true
			environment.glow_hdr_threshold = 1.35
			environment.glow_intensity = 0.16
		&"Winter Fog":
			environment.adjustment_saturation = 0.82
			environment.adjustment_contrast = 0.96
			environment.glow_enabled = false
		&"Summer Gold":
			environment.adjustment_saturation = 1.08
			environment.adjustment_contrast = 1.10
			environment.glow_enabled = true
			environment.glow_hdr_threshold = 1.55
			environment.glow_intensity = 0.18


func _on_weather_changed(
	_season_id: StringName,
	_temperature_c: float,
	_humidity_percent: float,
	rain_intensity: float
) -> void:
	wetness = clampf(rain_intensity * 2.8, 0.0, 1.0)
	if _road_material != null:
		_road_material.set_shader_parameter("wetness", wetness)
	if _rain_particles != null:
		_rain_particles.emitting = rain_intensity > 0.06
		_rain_particles.amount_ratio = clampf(rain_intensity * 1.8, 0.0, 1.0)
	if _world_environment != null and _world_environment.environment != null:
		var environment: Environment = _world_environment.environment
		if _supports_forward_plus and active_graphics_preset != PRESET_LOW:
			volumetric_fog_active = true
			environment.volumetric_fog_enabled = true
			environment.volumetric_fog_density = 0.0025 + rain_intensity * 0.018 + _humidity_fog_component(_humidity_percent)
		else:
			volumetric_fog_active = false
			environment.volumetric_fog_enabled = false
			environment.fog_enabled = true
			environment.fog_density = 0.001 + rain_intensity * 0.004 + _humidity_fog_component(_humidity_percent) * 0.35
	_refresh_reflection_state()


func _humidity_fog_component(humidity_percent: float) -> float:
	return clampf((humidity_percent - 55.0) / 10000.0, 0.0, 0.006)
