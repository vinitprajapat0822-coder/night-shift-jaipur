shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

uniform sampler2D albedo_texture : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform sampler2D orm_texture : hint_default_white, filter_linear_mipmap, repeat_enable;
uniform sampler2D planar_reflection_texture : filter_linear_mipmap, repeat_disable;
uniform vec4 base_tint : source_color = vec4(0.115, 0.125, 0.145, 1.0);
uniform float wetness : hint_range(0.0, 1.0) = 0.0;
uniform float dry_roughness : hint_range(0.2, 1.0) = 0.82;
uniform float puddle_roughness : hint_range(0.04, 0.3) = 0.10;
uniform float reflection_strength : hint_range(0.0, 1.0) = 0.55;
uniform bool planar_reflection_enabled = false;
uniform bool orm_texture_enabled = false;

void fragment() {
	vec4 albedo_sample = texture(albedo_texture, UV) * base_tint;
	vec3 orm_sample = texture(orm_texture, UV).rgb;
	float ao_value = orm_texture_enabled ? clamp(orm_sample.r, 0.0, 1.0) : 1.0;
	float packed_roughness = orm_texture_enabled ? orm_sample.g : dry_roughness;
	float roughness_value = mix(max(dry_roughness, packed_roughness), puddle_roughness, clamp(wetness, 0.0, 1.0));
	float metallic_value = orm_texture_enabled ? clamp(orm_sample.b, 0.0, 1.0) : 0.0;
	ALBEDO = albedo_sample.rgb;
	ROUGHNESS = clamp(roughness_value, 0.04, 1.0);
	METALLIC = metallic_value;
	AO = ao_value;
	AO_LIGHT_AFFECT = 0.85;
	SPECULAR = mix(0.48, 0.88, clamp(wetness, 0.0, 1.0));

#if CURRENT_RENDERER == RENDERER_FORWARD_PLUS
	if (planar_reflection_enabled && wetness > 0.02) {
		float lod_value = roughness_value * 5.0;
		vec3 reflection_sample = textureLod(planar_reflection_texture, SCREEN_UV, lod_value).rgb;
		float reflection_weight = clamp(wetness * reflection_strength * (1.0 - roughness_value), 0.0, 0.55);
		ALBEDO = mix(ALBEDO, reflection_sample, reflection_weight);
	}
#endif
}
