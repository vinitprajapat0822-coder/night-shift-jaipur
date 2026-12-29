shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;

uniform vec4 shaft_color : source_color = vec4(1.0, 0.68, 0.38, 0.20);
uniform float shaft_energy : hint_range(0.0, 4.0) = 0.7;
uniform float radial_softness : hint_range(0.1, 5.0) = 1.5;
uniform float depth_fade_distance : hint_range(0.1, 20.0) = 3.0;
uniform sampler2D scene_depth_texture : hint_depth_texture, filter_nearest;

varying vec3 view_position;

void vertex() {
	view_position = (MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 centered_uv = (UV - vec2(0.5)) * vec2(2.0, 1.0);
	float radial_distance = length(centered_uv);
	float radial_falloff = 1.0 - smoothstep(0.0, 1.0, radial_distance * radial_softness);
	float axial_falloff = smoothstep(0.0, 0.10, UV.y) * (1.0 - smoothstep(0.78, 1.0, UV.y));
	float depth_fade = 1.0;

#if CURRENT_RENDERER == RENDERER_FORWARD_PLUS
	float scene_depth = texture(scene_depth_texture, SCREEN_UV).r;
	vec4 scene_view_position = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2.0 - 1.0, scene_depth, 1.0);
	scene_view_position.xyz /= max(scene_view_position.w, 0.0001);
	float scene_linear_depth = -scene_view_position.z;
	float cone_linear_depth = max(-view_position.z, 0.0);
	float depth_delta = scene_linear_depth - cone_linear_depth;
	depth_fade = clamp(depth_delta / max(depth_fade_distance, 0.001), 0.0, 1.0);
#endif

	float final_alpha = radial_falloff * axial_falloff * depth_fade * shaft_color.a;
	ALBEDO = shaft_color.rgb;
	EMISSION = shaft_color.rgb * shaft_energy;
	ALPHA = final_alpha;
}
