/**
 * Web-native visual port of Night Shift: Jaipur's Pink City Night profile.
 * Source references: render/profiles/pink_city_night.tres,
 * render/shaders/wet_asphalt.gdshader and render/shaders/volumetric_cone.gdshader
 * in the original night-shift-jaipur repository. Godot resources/shaders are
 * not copied into the browser build; their palette and material behavior are
 * adapted to Three.js materials and scene configuration.
 */
export const NIGHT_SHIFT_PINK_CITY = {
  name: 'Pink City Night',
  skyTop: '#1b2738',
  horizon: '#c87d55',
  ground: '#0a0c10',
  ambient: '#c87d55',
  ambientIntensity: 0.42,
  coolFill: '#8ea8cb',
  warmPractical: '#ffb36b',
  cyanAccent: '#00c9ed',
  violetAccent: '#9d5cff',
  fog: '#211c22',
  fogNear: 18,
  fogFar: 92,
  wetRoad: {
    wetness: 0.58,
    dryRoughness: 0.82,
    puddleRoughness: 0.10,
    clearcoat: 0.62,
    clearcoatRoughness: 0.12,
    reflectionStrength: 0.55,
  },
  lightShaft: {
    color: '#ffad72',
    energy: 0.7,
    opacity: 0.18,
  },
} as const;

export type NightShiftTheme = typeof NIGHT_SHIFT_PINK_CITY;
