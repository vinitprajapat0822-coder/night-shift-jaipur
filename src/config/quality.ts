export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualityProfile {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  softShadowSamples: number;
  buildingCount: number;
  reflections: boolean;
  reflectionResolution: number;
  reflectionUpdateIntervalMs: number;
  rainParticleCount: number;
  tireSprayParticleCount: number;
}

export const QUALITY_PROFILES: Record<QualityLevel, QualityProfile> = {
  low: {
    dpr: [0.75, 1],
    shadows: false,
    shadowMapSize: 0,
    softShadowSamples: 0,
    buildingCount: 28,
    reflections: false,
    reflectionResolution: 0,
    reflectionUpdateIntervalMs: 0,
    rainParticleCount: 0,
    tireSprayParticleCount: 0,
  },
  medium: {
    dpr: [1, 1.25],
    shadows: true,
    shadowMapSize: 1024,
    softShadowSamples: 4,
    buildingCount: 44,
    reflections: true,
    reflectionResolution: 256,
    reflectionUpdateIntervalMs: 150,
    rainParticleCount: 220,
    tireSprayParticleCount: 64,
  },
  high: {
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 2048,
    softShadowSamples: 8,
    buildingCount: 64,
    reflections: true,
    reflectionResolution: 384,
    reflectionUpdateIntervalMs: 75,
    rainParticleCount: 420,
    tireSprayParticleCount: 128,
  },
};
