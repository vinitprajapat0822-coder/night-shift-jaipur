import { describe, expect, it } from 'vitest';
import {
  advanceTrackProgress,
  computeRivalInput,
  getRivalSpawnPose,
  RIVAL_CONFIGS,
} from './rivalDriver';
import { createTrackCurve } from '../track/trackGeometry';

describe('AI rival driving', () => {
  it('creates deterministic spawn poses inside the circuit width', () => {
    const curve = createTrackCurve();

    for (const config of RIVAL_CONFIGS) {
      const first = getRivalSpawnPose(config);
      const second = getRivalSpawnPose(config);
      const center = curve.getPointAt(config.startProgress);

      expect(first).toEqual(second);
      expect(Number.isFinite(first.yaw)).toBe(true);
      expect(Math.hypot(first.position.x - center.x, first.position.z - center.z)).toBeLessThan(3);
      expect(Math.abs(config.laneOffsetMeters)).toBeLessThan(5.25);
    }
  });

  it('accelerates toward its cruise target when below target speed', () => {
    const config = RIVAL_CONFIGS[0]!;
    const input = computeRivalInput(
      { x: 0, z: -20 },
      { x: 0, z: 1 },
      0,
      config.startProgress,
      config,
    );

    expect(input.throttle).toBeGreaterThan(0);
    expect(input.brake).toBe(0);
    expect(Number.isFinite(input.steer)).toBe(true);
  });

  it('uses service braking when travelling faster than its target speed', () => {
    const config = { ...RIVAL_CONFIGS[0]!, cruiseSpeedMps: 12 };
    const input = computeRivalInput(
      { x: 0, z: -20 },
      { x: 0, z: 1 },
      35,
      config.startProgress,
      config,
    );

    expect(input.brake).toBeGreaterThan(0);
    expect(input.throttle).toBe(0);
  });

  it('unwraps forward progress when a rival crosses the start/finish seam', () => {
    const curve = createTrackCurve();
    const point = curve.getPointAt(0.004);
    const next = advanceTrackProgress({ x: point.x, z: point.z }, 0.998);

    expect(next).toBeGreaterThan(1);
    expect(next).toBeLessThan(1.03);
  });
});
