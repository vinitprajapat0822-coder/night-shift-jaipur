import { describe, expect, it } from 'vitest';
import { buildLeaderboard, createInitialLeaderboard, getPlayerPlace } from './rivalRace';
import type { CompetitorSnapshot } from './rivalRace';

function competitor(overrides: Partial<CompetitorSnapshot>): CompetitorSnapshot {
  return {
    id: 'driver',
    name: 'DRIVER',
    color: '#ffffff',
    status: 'ready',
    lap: 0,
    progress: 0,
    elapsedMs: 0,
    ...overrides,
  };
}

describe('race leaderboard', () => {
  it('starts with the player and three deterministic rivals on the grid', () => {
    const rows = createInitialLeaderboard();

    expect(rows).toHaveLength(4);
    expect(rows[0]?.id).toBe('player');
    expect(rows.map((row) => row.place)).toEqual([1, 2, 3, 4]);
  });

  it('ranks active competitors by completed laps and spline progress', () => {
    const rows = buildLeaderboard(
      competitor({ id: 'player', status: 'racing', lap: 1, progress: 0.4 }),
      [
        competitor({ id: 'rival-a', status: 'racing', lap: 2, progress: 0.1 }),
        competitor({ id: 'rival-b', status: 'racing', lap: 1, progress: 0.8 }),
      ],
    );

    expect(rows.map((row) => row.id)).toEqual(['rival-a', 'rival-b', 'player']);
  });

  it('ranks finishers ahead of active cars and resolves finish ties by time', () => {
    const rows = buildLeaderboard(
      competitor({ id: 'player', status: 'racing', lap: 3, progress: 0.8 }),
      [
        competitor({ id: 'slow-finish', status: 'finished', lap: 3, elapsedMs: 90000 }),
        competitor({ id: 'fast-finish', status: 'finished', lap: 3, elapsedMs: 85000 }),
      ],
    );

    expect(rows.map((row) => row.id)).toEqual(['fast-finish', 'slow-finish', 'player']);
  });

  it('does not award grid position from pre-start spline progress', () => {
    const rows = buildLeaderboard(
      competitor({ id: 'player', status: 'ready', progress: 0 }),
      [competitor({ id: 'rival', status: 'ready', progress: 0.99 })],
    );

    expect(rows[0]?.id).toBe('player');
    expect(rows[1]?.id).toBe('rival');
  });
});


describe('race reset pulse', () => {
  it('detects a reset request once and does not repeat while held', async () => {
    const { isResetPulse } = await import('./rivalRace');
    expect(isResetPulse(true, false)).toBe(true);
    expect(isResetPulse(true, true)).toBe(false);
    expect(isResetPulse(false, true)).toBe(false);
    expect(isResetPulse(true, false)).toBe(true);
  });
});


describe('player leaderboard position', () => {
  it('returns the player rank rather than the leader rank', () => {
    const rows = buildLeaderboard(
      competitor({ id: 'player', status: 'racing', lap: 1, progress: 0.2 }),
      [competitor({ id: 'rival', status: 'racing', lap: 1, progress: 0.7 })],
    );
    expect(getPlayerPlace(rows)).toBe(2);
  });

  it('returns null when the player row is absent', () => {
    expect(getPlayerPlace([])).toBeNull();
  });
});
