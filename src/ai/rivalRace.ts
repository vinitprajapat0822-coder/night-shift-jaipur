import { RIVAL_CONFIGS, wrapTrackProgress } from './rivalDriver';
import type { RaceStatus } from '../track/raceTiming';

export interface CompetitorSnapshot {
  id: string;
  name: string;
  color: string;
  status: RaceStatus;
  lap: number;
  progress: number;
  elapsedMs: number;
}

export interface LeaderboardRow extends CompetitorSnapshot {
  place: number;
}

export function createInitialRivalSnapshots(): CompetitorSnapshot[] {
  return RIVAL_CONFIGS.map((rival) => ({
    id: rival.id,
    name: rival.name,
    color: rival.color,
    status: 'ready',
    lap: 0,
    progress: wrapTrackProgress(rival.startProgress),
    elapsedMs: 0,
  }));
}

export function createInitialLeaderboard(): LeaderboardRow[] {
  return buildLeaderboard({
    id: 'player',
    name: 'YOU',
    color: '#6ceaff',
    status: 'ready',
    lap: 0,
    progress: 0,
    elapsedMs: 0,
  }, createInitialRivalSnapshots());
}

function raceDistance(snapshot: CompetitorSnapshot): number {
  if (snapshot.status === 'finished') return Number.POSITIVE_INFINITY;
  if (snapshot.status === 'ready') return 0;
  return Math.max(0, snapshot.lap - 1 + wrapTrackProgress(snapshot.progress));
}

export function buildLeaderboard(
  player: CompetitorSnapshot,
  rivals: readonly CompetitorSnapshot[],
): LeaderboardRow[] {
  return [player, ...rivals]
    .map((competitor, index) => ({ competitor, index }))
    .sort((left, right) => {
      const a = left.competitor;
      const b = right.competitor;

      if (a.status === 'finished' && b.status === 'finished') {
        return a.elapsedMs - b.elapsedMs || left.index - right.index;
      }
      if (a.status === 'finished') return -1;
      if (b.status === 'finished') return 1;

      const distanceDifference = raceDistance(b) - raceDistance(a);
      if (Math.abs(distanceDifference) > 0.0001) return distanceDifference;
      return a.elapsedMs - b.elapsedMs || left.index - right.index;
    })
    .map(({ competitor }, index) => ({ ...competitor, place: index + 1 }));
}

/** Returns true only on the rising edge of a one-frame reset request. */
export function isResetPulse(currentReset: boolean, previousReset: boolean): boolean {
  return currentReset && !previousReset;
}

export function getPlayerPlace(rows: readonly LeaderboardRow[]): number | null {
  return rows.find((row) => row.id === 'player')?.place ?? null;
}
