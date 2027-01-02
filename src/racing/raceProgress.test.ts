import { describe, expect, it } from 'vitest';
import { CIRCUIT_GATES, createTrackCollisionSegments, crossesTrackGate, sampleCircuit } from './circuit';
import {
  advanceRaceAtGate, createInitialRaceProgress, formatRaceTime,
  getNextGateLabel, tickRaceProgress,
} from './raceProgress';

describe('circuit geometry', () => {
  it('starts with a forward tangent aligned to the vehicle approach', () => {
    const start = sampleCircuit(0);
    expect(start.x).toBe(16);
    expect(start.z).toBe(-14);
    expect(start.tx).toBeCloseTo(0, 6);
    expect(start.tz).toBeCloseTo(1, 6);
  });

  it('creates finite collision segments around the full loop', () => {
    const segments = createTrackCollisionSegments(96);
    expect(segments).toHaveLength(96);
    expect(segments.every((segment) =>
      Number.isFinite(segment.x) &&
      Number.isFinite(segment.z) &&
      Number.isFinite(segment.yaw) &&
      segment.halfLength > 0
    )).toBe(true);
  });
});

describe('circuit gate crossing', () => {
  const start = CIRCUIT_GATES[0]!;
  it('counts a forward crossing through the start gate', () => {
    expect(crossesTrackGate({ x: start.x, z: start.z - 2 }, { x: start.x, z: start.z + 2 }, start)).toBe(true);
  });
  it('does not count a reverse crossing', () => {
    expect(crossesTrackGate({ x: start.x, z: start.z + 2 }, { x: start.x, z: start.z - 2 }, start)).toBe(false);
  });
  it('does not count a crossing outside legal road width', () => {
    expect(crossesTrackGate({ x: start.x + 5.2, z: start.z - 2 }, { x: start.x + 5.2, z: start.z + 2 }, start)).toBe(false);
  });
  it('supports an angled checkpoint tangent', () => {
    const checkpoint = CIRCUIT_GATES[1]!;
    expect(crossesTrackGate({ x: checkpoint.x + 2, z: checkpoint.z }, { x: checkpoint.x - 2, z: checkpoint.z }, checkpoint)).toBe(true);
  });
});

describe('three-lap race progress', () => {
  it('waits for the start line before starting the clock', () => {
    const initial = createInitialRaceProgress();
    expect(advanceRaceAtGate(initial, 1, 1000)).toBe(initial);
    const started = advanceRaceAtGate(initial, 0, 1000);
    expect(started.status).toBe('racing');
    expect(started.currentLap).toBe(1);
    expect(started.nextGateIndex).toBe(1);
  });
  it('rejects skipped checkpoints and accepts the ordered sequence', () => {
    let progress = advanceRaceAtGate(createInitialRaceProgress(), 0, 1000);
    expect(advanceRaceAtGate(progress, 2, 2000)).toBe(progress);
    progress = advanceRaceAtGate(progress, 1, 2000);
    progress = advanceRaceAtGate(progress, 2, 3000);
    progress = advanceRaceAtGate(progress, 3, 4000);
    expect(progress.nextGateIndex).toBe(4);
    expect(getNextGateLabel(progress)).toBe('FINISH LINE');
  });
  it('records lap duration and advances to the next lap', () => {
    let progress = advanceRaceAtGate(createInitialRaceProgress(), 0, 1000);
    progress = advanceRaceAtGate(progress, 1, 5000);
    progress = advanceRaceAtGate(progress, 2, 9000);
    progress = advanceRaceAtGate(progress, 3, 13000);
    progress = advanceRaceAtGate(progress, 4, 21000);
    expect(progress.completedLaps).toBe(1);
    expect(progress.currentLap).toBe(2);
    expect(progress.lastLapSeconds).toBe(20);
    expect(progress.bestLapSeconds).toBe(20);
    expect(progress.nextGateIndex).toBe(1);
  });
  it('finishes after three complete laps', () => {
    let progress = createInitialRaceProgress();
    let now = 1000;
    for (let lap = 0; lap < 3; lap += 1) {
      progress = advanceRaceAtGate(progress, lap === 0 ? 0 : 1, now);
      now += 7000; progress = advanceRaceAtGate(progress, 1, now);
      now += 7000; progress = advanceRaceAtGate(progress, 2, now);
      now += 7000; progress = advanceRaceAtGate(progress, 3, now);
      now += 7000; progress = advanceRaceAtGate(progress, 4, now);
      now += 1000;
    }
    expect(progress.status).toBe('finished');
    expect(progress.completedLaps).toBe(3);
    expect(progress.currentLap).toBe(3);
    expect(progress.statusText).toBe('RACE COMPLETE');
  });
  it('updates elapsed and current-lap time without changing gate order', () => {
    let progress = advanceRaceAtGate(createInitialRaceProgress(), 0, 1000);
    progress = tickRaceProgress(progress, 3750);
    expect(progress.elapsedSeconds).toBe(2.75);
    expect(progress.currentLapSeconds).toBe(2.75);
    expect(progress.nextGateIndex).toBe(1);
  });
  it('formats lap time', () => {
    expect(formatRaceTime(65.432)).toBe('01:05.432');
    expect(formatRaceTime(null)).toBe('--:--.---');
  });
});
