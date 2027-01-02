import { CIRCUIT } from './circuit';

export type RaceStatus = 'ready' | 'racing' | 'finished';
export interface RaceProgress {
  status: RaceStatus;
  completedLaps: number;
  currentLap: number;
  nextGateIndex: number;
  raceStartedAtMs: number | null;
  lapStartedAtMs: number | null;
  elapsedSeconds: number;
  currentLapSeconds: number;
  lastLapSeconds: number | null;
  bestLapSeconds: number | null;
  statusText: string;
}

export function createInitialRaceProgress(): RaceProgress {
  return {
    status: 'ready', completedLaps: 0, currentLap: 0, nextGateIndex: 0,
    raceStartedAtMs: null, lapStartedAtMs: null, elapsedSeconds: 0,
    currentLapSeconds: 0, lastLapSeconds: null, bestLapSeconds: null,
    statusText: 'CROSS THE START LINE',
  };
}

export function advanceRaceAtGate(
  progress: RaceProgress,
  gateIndex: number,
  nowMs: number,
  totalLaps = CIRCUIT.totalLaps,
): RaceProgress {
  if (progress.status === 'finished' || gateIndex !== progress.nextGateIndex) return progress;

  if (progress.status === 'ready') {
    if (gateIndex !== 0 || !Number.isFinite(nowMs)) return progress;
    return {
      ...progress, status: 'racing', currentLap: 1, nextGateIndex: 1,
      raceStartedAtMs: nowMs, lapStartedAtMs: nowMs,
      elapsedSeconds: 0, currentLapSeconds: 0, statusText: 'LAP 1 — GO',
    };
  }

  if (progress.status !== 'racing' || progress.lapStartedAtMs === null || progress.raceStartedAtMs === null) {
    return progress;
  }
  if (gateIndex >= 1 && gateIndex <= 3) {
    return { ...progress, nextGateIndex: gateIndex + 1, statusText: 'CHECKPOINT ' + gateIndex + '/3 CLEARED' };
  }
  if (gateIndex !== 4 || !Number.isFinite(nowMs)) return progress;

  const lapSeconds = Math.max(0, (nowMs - progress.lapStartedAtMs) / 1000);
  const completedLaps = progress.completedLaps + 1;
  const bestLapSeconds = progress.bestLapSeconds === null
    ? lapSeconds
    : Math.min(progress.bestLapSeconds, lapSeconds);
  const elapsedSeconds = Math.max(0, (nowMs - progress.raceStartedAtMs) / 1000);

  if (completedLaps >= totalLaps) {
    return {
      ...progress, status: 'finished', completedLaps, currentLap: totalLaps,
      nextGateIndex: 4, elapsedSeconds, currentLapSeconds: lapSeconds,
      lastLapSeconds: lapSeconds, bestLapSeconds, statusText: 'RACE COMPLETE',
    };
  }

  const nextLap = completedLaps + 1;
  return {
    ...progress, completedLaps, currentLap: nextLap, nextGateIndex: 1,
    lapStartedAtMs: nowMs, elapsedSeconds, currentLapSeconds: 0,
    lastLapSeconds: lapSeconds, bestLapSeconds, statusText: 'LAP ' + nextLap + ' — GO',
  };
}

export function tickRaceProgress(progress: RaceProgress, nowMs: number): RaceProgress {
  if (progress.status !== 'racing' || progress.raceStartedAtMs === null ||
      progress.lapStartedAtMs === null || !Number.isFinite(nowMs)) return progress;
  return {
    ...progress,
    elapsedSeconds: Math.max(0, (nowMs - progress.raceStartedAtMs) / 1000),
    currentLapSeconds: Math.max(0, (nowMs - progress.lapStartedAtMs) / 1000),
  };
}

export function getNextGateLabel(progress: RaceProgress): string {
  if (progress.status === 'finished') return 'FINISH';
  if (progress.status === 'ready') return 'START LINE';
  if (progress.nextGateIndex === 4) return 'FINISH LINE';
  return 'CHECKPOINT ' + progress.nextGateIndex + '/3';
}

export function formatRaceTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '--:--.---';
  const totalMilliseconds = Math.floor(seconds * 1000);
  const minutes = Math.floor(totalMilliseconds / 60_000);
  const remainingSeconds = Math.floor((totalMilliseconds % 60_000) / 1000);
  const milliseconds = totalMilliseconds % 1000;
  return String(minutes).padStart(2, '0') + ':' +
    String(remainingSeconds).padStart(2, '0') + '.' +
    String(milliseconds).padStart(3, '0');
}
