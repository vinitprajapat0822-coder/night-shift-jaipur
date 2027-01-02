import { describe, expect, it } from 'vitest';
import { advanceRaceThroughGate, createInitialRaceState, formatRaceTime, getExpectedGateIndex, updateRaceClock } from './raceTiming';
import { CIRCUIT_CONFIG, didCrossTrackGate, TRACK_GATES } from './trackGeometry';

describe('race timing state machine', () => {
  it('waits for the forward start-line crossing before starting the timer', () => {
    const initial = createInitialRaceState();
    expect(advanceRaceThroughGate(initial, 2, 1000)).toBe(initial);
    const started = advanceRaceThroughGate(initial, 0, 1500);
    expect(started.status).toBe('racing');
    expect(started.lap).toBe(1);
    expect(started.startedAtMs).toBe(1500);
    expect(getExpectedGateIndex(started)).toBe(1);
  });

  it('requires checkpoints in order before accepting the finish line', () => {
    let state = advanceRaceThroughGate(createInitialRaceState(), 0, 1000);
    const unchanged = advanceRaceThroughGate(state, 2, 2000);
    expect(unchanged.checkpointsPassed).toBe(0);
    expect(advanceRaceThroughGate(state, 0, 2500).lap).toBe(1);

    state = advanceRaceThroughGate(state, 1, 3000);
    state = advanceRaceThroughGate(state, 2, 5000);
    state = advanceRaceThroughGate(state, 3, 7000);
    expect(state.checkpointsPassed).toBe(3);
    expect(getExpectedGateIndex(state)).toBe(0);
    state = advanceRaceThroughGate(state, 0, 12_000);
    expect(state.lap).toBe(2);
    expect(state.lastLapMs).toBe(11_000);
    expect(state.bestLapMs).toBe(11_000);
    expect(state.checkpointsPassed).toBe(0);
  });

  it('finishes after the configured number of valid laps and preserves best lap', () => {
    let state = createInitialRaceState(2);
    state = advanceRaceThroughGate(state, 0, 0);
    state = advanceRaceThroughGate(state, 1, 1000);
    state = advanceRaceThroughGate(state, 2, 2000);
    state = advanceRaceThroughGate(state, 3, 3000);
    state = advanceRaceThroughGate(state, 0, 6000);
    state = advanceRaceThroughGate(state, 1, 7000);
    state = advanceRaceThroughGate(state, 2, 8000);
    state = advanceRaceThroughGate(state, 3, 9000);
    state = advanceRaceThroughGate(state, 0, 14_000);
    expect(state.status).toBe('finished');
    expect(state.lap).toBe(2);
    expect(state.lastLapMs).toBe(8000);
    expect(state.bestLapMs).toBe(6000);
    expect(advanceRaceThroughGate(state, 0, 20_000)).toBe(state);
  });

  it('updates elapsed time only during an active race', () => {
    const ready = createInitialRaceState();
    expect(updateRaceClock(ready, 5000)).toBe(ready);
    const racing = advanceRaceThroughGate(ready, 0, 1000);
    expect(updateRaceClock(racing, 4500).elapsedMs).toBe(3500);
  });

  it('formats race time with stable millisecond precision', () => {
    expect(formatRaceTime(null)).toBe('--:--.---');
    expect(formatRaceTime(65_432)).toBe('01:05.432');
    expect(formatRaceTime(-20)).toBe('00:00.000');
  });
});

describe('circuit gate crossing', () => {
  const start = TRACK_GATES[0]!;

  it('crosses the start line in the configured forward direction', () => {
    const previous = { x: start.center.x, z: start.center.z - 2 };
    const current = { x: start.center.x, z: start.center.z + 2 };
    expect(didCrossTrackGate(previous, current, start)).toBe(true);
  });

  it('rejects reverse crossings and misses outside the gate width', () => {
    const forwardPrevious = { x: start.center.x, z: start.center.z + 2 };
    const forwardCurrent = { x: start.center.x, z: start.center.z - 2 };
    expect(didCrossTrackGate(forwardPrevious, forwardCurrent, start)).toBe(false);

    const side = { x: start.forward.z, z: -start.forward.x };
    const previous = { x: start.center.x - side.x * 12 - start.forward.x * 2, z: start.center.z - side.z * 12 - start.forward.z * 2 };
    const current = { x: start.center.x - side.x * 12 + start.forward.x * 2, z: start.center.z - side.z * 12 + start.forward.z * 2 };
    expect(didCrossTrackGate(previous, current, start)).toBe(false);
  });

  it('defines one start line and three checkpoints', () => {
    expect(TRACK_GATES).toHaveLength(1 + CIRCUIT_CONFIG.checkpointProgress.length);
    expect(TRACK_GATES[0]?.kind).toBe('start');
    expect(TRACK_GATES.slice(1).every((gate) => gate.kind === 'checkpoint')).toBe(true);
  });

  it('measures lateral position at the actual gate-plane intersection', () => {
    const gate = {
      index: 99,
      kind: 'start' as const,
      label: 'TEST GATE',
      progress: 0,
      center: { x: 0, y: 0, z: 0 },
      forward: { x: 0, z: 1 },
    };
    // The frame endpoint is outside the gate, but the segment crosses inside it.
    expect(didCrossTrackGate({ x: 0, z: -2 }, { x: 5, z: 2 }, gate, 3)).toBe(true);
    expect(didCrossTrackGate({ x: 5, z: -2 }, { x: 9, z: 2 }, gate, 3)).toBe(false);
  });
});
