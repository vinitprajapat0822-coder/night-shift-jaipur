export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualityProfile {
  dpr: [number, number];
  shadows: boolean;
  buildingCount: number;
  reflections: boolean;
  reflectionResolution: number;
  rainParticleCount: number;
}

export const QUALITY_PROFILES: Record<QualityLevel, QualityProfile> = {
  low: { dpr: [0.75, 1], shadows: false, buildingCount: 28, reflections: false, reflectionResolution: 0, rainParticleCount: 0 },
  medium: { dpr: [1, 1.25], shadows: true, buildingCount: 44, reflections: true, reflectionResolution: 256, rainParticleCount: 220 },
  high: { dpr: [1, 1.5], shadows: true, buildingCount: 64, reflections: true, reflectionResolution: 384, rainParticleCount: 360 },
};
