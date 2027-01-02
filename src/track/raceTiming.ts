import { CIRCUIT_CONFIG } from './trackGeometry';

export type RaceStatus = 'ready' | 'racing' | 'finished';

export interface RaceTimingState {
  status: RaceStatus;
  lap: number;
  totalLaps: number;
  checkpointsPassed: number;
  startedAtMs: number | null;
  lapStartedAtMs: number | null;
  elapsedMs: number;
  lastLapMs: number | null;
  bestLapMs: number | null;
  message: string;
}

export function createInitialRaceState(totalLaps: number = CIRCUIT_CONFIG.totalLaps): RaceTimingState {
  return {
    status: 'ready',
    lap: 0,
    totalLaps,
    checkpointsPassed: 0,
    startedAtMs: null,
    lapStartedAtMs: null,
    elapsedMs: 0,
    lastLapMs: null,
    bestLapMs: null,
    message: 'CROSS THE START LINE TO BEGIN',
  };
}

export function getExpectedGateIndex(state: RaceTimingState): number {
  if (state.status === 'finished') return -1;
  if (state.status === 'ready') return 0;
  return state.checkpointsPassed < CIRCUIT_CONFIG.checkpointProgress.length
    ? state.checkpointsPassed + 1
    : 0;
}

export function advanceRaceThroughGate(
  state: RaceTimingState,
  gateIndex: number,
  nowMs: number,
): RaceTimingState {
  if (!Number.isFinite(nowMs) || state.status === 'finished') return state;

  if (state.status === 'ready') {
    if (gateIndex !== 0) return state;
    return {
      ...state,
      status: 'racing',
      lap: 1,
      checkpointsPassed: 0,
      startedAtMs: nowMs,
      lapStartedAtMs: nowMs,
      elapsedMs: 0,
      message: 'CHECKPOINT 1 AHEAD',
    };
  }

  if (gateIndex >= 1 && gateIndex <= CIRCUIT_CONFIG.checkpointProgress.length) {
    if (gateIndex !== state.checkpointsPassed + 1) return state;
    const checkpointsPassed = state.checkpointsPassed + 1;
    return {
      ...state,
      checkpointsPassed,
      message: checkpointsPassed === CIRCUIT_CONFIG.checkpointProgress.length
        ? 'RETURN TO START / FINISH'
        : `CHECKPOINT ${checkpointsPassed + 1} AHEAD`,
    };
  }

  if (gateIndex !== 0 || state.checkpointsPassed !== CIRCUIT_CONFIG.checkpointProgress.length) {
    return state;
  }

  const lapStartedAtMs = state.lapStartedAtMs ?? nowMs;
  const lastLapMs = Math.max(0, nowMs - lapStartedAtMs);
  const bestLapMs = state.bestLapMs === null ? lastLapMs : Math.min(state.bestLapMs, lastLapMs);
  const completedLastLap = state.lap >= state.totalLaps;

  return {
    ...state,
    status: completedLastLap ? 'finished' : 'racing',
    lap: completedLastLap ? state.lap : state.lap + 1,
    checkpointsPassed: completedLastLap ? state.checkpointsPassed : 0,
    lastLapMs,
    bestLapMs,
    elapsedMs: state.startedAtMs === null ? 0 : Math.max(0, nowMs - state.startedAtMs),
    lapStartedAtMs: completedLastLap ? state.lapStartedAtMs : nowMs,
    message: completedLastLap ? 'RACE COMPLETE' : 'LAP COMPLETE · NEXT LAP',
  };
}

export function updateRaceClock(state: RaceTimingState, nowMs: number): RaceTimingState {
  if (state.status !== 'racing' || state.startedAtMs === null) return state;
  return {
    ...state,
    elapsedMs: Math.max(0, nowMs - state.startedAtMs),
  };
}

export function formatRaceTime(milliseconds: number | null): string {
  if (milliseconds === null || !Number.isFinite(milliseconds)) return '--:--.---';
  const totalMs = Math.max(0, Math.floor(milliseconds));
  const minutes = Math.floor(totalMs / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const fraction = totalMs % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(fraction).padStart(3, '0')}`;
}
