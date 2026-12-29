extends RefCounted
class_name ColorProfileCatalog

const PROFILE_PATHS: Dictionary = {
	&"Pink City Night": "res://render/profiles/pink_city_night.tres",
	&"Monsoon Slate": "res://render/profiles/monsoon_slate.tres",
	&"Winter Fog": "res://render/profiles/winter_fog.tres",
	&"Summer Gold": "res://render/profiles/summer_gold.tres"
}


static func get_profile_ids() -> Array[StringName]:
	var profile_ids: Array[StringName] = []
	for profile_key: Variant in PROFILE_PATHS.keys():
		profile_ids.append(StringName(str(profile_key)))
	return profile_ids


static func get_environment(profile_id: StringName) -> Environment:
	var profile_path: String = str(PROFILE_PATHS.get(profile_id, PROFILE_PATHS[&"Pink City Night"]))
	var loaded_resource: Resource = load(profile_path)
	if loaded_resource is Environment:
		return loaded_resource as Environment
	push_error("[ColorProfileCatalog] Environment resource failed to load: %s" % profile_path)
	return Environment.new()
