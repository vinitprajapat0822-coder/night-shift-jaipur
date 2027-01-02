export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualityProfile {
  dpr: [number, number];
  shadows: boolean;
  buildingCount: number;
}

export const QUALITY_PROFILES: Record<QualityLevel, QualityProfile> = {
  low: { dpr: [0.75, 1], shadows: false, buildingCount: 28 },
  medium: { dpr: [1, 1.25], shadows: true, buildingCount: 44 },
  high: { dpr: [1, 1.5], shadows: true, buildingCount: 64 },
};
