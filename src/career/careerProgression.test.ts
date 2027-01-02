import { describe, expect, it } from 'vitest';
import {
  CAREER_EVENTS,
  DEFAULT_CAREER_SAVE,
  getUpgradeCost,
  getUpgradeLevels,
  getVehiclePerformance,
  isCareerEventUnlocked,
  purchaseUpgrade,
  purchaseVehicle,
  sanitizeCareerSave,
  settleCareerRace,
} from './careerProgression';

describe('career progression', () => {
  it('sanitizes unknown, corrupted and out-of-range save values', () => {
    const save = sanitizeCareerSave({
      credits: -900,
      wins: 5.8,
      podiums: 1,
      ownedVehicleIds: ['unknown', 'volt-gt'],
      selectedVehicleId: 'apex-rs',
      selectedEventId: 'invalid-event',
      upgrades: { 'volt-gt': { engine: 99, tyres: -2, handling: 1.4 } },
      settledRaceIds: ['a', 2, 'b'],
    });

    expect(save.credits).toBe(0);
    expect(save.wins).toBe(5);
    expect(save.podiums).toBe(5);
    expect(save.ownedVehicleIds).toEqual(['neon-s1', 'volt-gt']);
    expect(save.selectedVehicleId).toBe('neon-s1');
    expect(save.selectedEventId).toBe('pink-city-grand-prix');
    const migrated = sanitizeCareerSave({
      ...DEFAULT_CAREER_SAVE,
      wins: 2,
      selectedEventId: 'pink-city-grand-prix',
    });
    expect(migrated.selectedEventId).toBe('midnight-sprint');
    expect(getUpgradeLevels(save, 'volt-gt')).toEqual({ engine: 3, tyres: 0, handling: 1 });
    expect(save.settledRaceIds).toEqual(['a', 'b']);
  });

  it('sells no vehicle unless it is affordable and auto-selects successful purchases', () => {
    const poor = purchaseVehicle(DEFAULT_CAREER_SAVE, 'volt-gt');
    expect(poor).toMatchObject({ ok: false, reason: 'insufficient-credits' });

    const funded = sanitizeCareerSave({ ...DEFAULT_CAREER_SAVE, credits: 1000 });
    const bought = purchaseVehicle(funded, 'volt-gt');
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.save.credits).toBe(150);
    expect(bought.save.selectedVehicleId).toBe('volt-gt');
    expect(bought.save.ownedVehicleIds).toContain('volt-gt');
  });

  it('rejects unaffordable and max-level upgrades and increases performance within bounded levels', () => {
    const funded = sanitizeCareerSave({ ...DEFAULT_CAREER_SAVE, credits: 5000 });
    const first = purchaseUpgrade(funded, 'neon-s1', 'engine');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.save.credits).toBe(5000 - getUpgradeCost('engine', 0));
    const levels = getUpgradeLevels(first.save, 'neon-s1');
    expect(levels.engine).toBe(1);
    const performance = getVehiclePerformance('neon-s1', levels);
    expect(performance.engineScale).toBeGreaterThan(1);
    expect(performance.maximumSpeedScale).toBeGreaterThan(1);
    const maxed = sanitizeCareerSave({
      ...first.save,
      upgrades: { ...first.save.upgrades, 'neon-s1': { engine: 3, tyres: 3, handling: 3 } },
    });
    expect(purchaseUpgrade(maxed, 'neon-s1', 'engine')).toMatchObject({ ok: false, reason: 'max-level' });
  });

  it('gates events behind career wins', () => {
    expect(CAREER_EVENTS.every((event, index) => isCareerEventUnlocked(event.id, DEFAULT_CAREER_SAVE) === (index === 0))).toBe(true);
    expect(isCareerEventUnlocked('midnight-sprint', sanitizeCareerSave({ ...DEFAULT_CAREER_SAVE, wins: 1 }))).toBe(true);
    expect(isCareerEventUnlocked('pink-city-grand-prix', sanitizeCareerSave({ ...DEFAULT_CAREER_SAVE, wins: 3 }))).toBe(true);
  });

  it('pays the race result once and updates career stats and event unlock progress', () => {
    const first = settleCareerRace(DEFAULT_CAREER_SAVE, 'race-001', 'rookie-night-run', 1);
    expect(first.creditsAwarded).toBe(400);
    expect(first.save.wins).toBe(1);
    expect(first.save.podiums).toBe(1);
    expect(first.save.completedRaces).toBe(1);
    expect(isCareerEventUnlocked('midnight-sprint', first.save)).toBe(true);

    const duplicate = settleCareerRace(first.save, 'race-001', 'rookie-night-run', 1);
    expect(duplicate.alreadySettled).toBe(true);
    expect(duplicate.save.credits).toBe(first.save.credits);
  });

  it('rewards non-winners and records their best result without granting a win', () => {
    const second = settleCareerRace(DEFAULT_CAREER_SAVE, 'race-002', 'rookie-night-run', 2);
    expect(second.creditsAwarded).toBe(310);
    expect(second.save.wins).toBe(0);
    expect(second.save.podiums).toBe(1);
    expect(second.save.bestPlace).toBe(2);
  });

  it('refuses payouts for career events that are still locked', () => {
    const locked = settleCareerRace(DEFAULT_CAREER_SAVE, 'race-003', 'pink-city-grand-prix', 1);
    expect(locked.creditsAwarded).toBe(0);
    expect(locked.blockedByLock).toBe(true);
    expect(locked.save.completedRaces).toBe(0);
  });
});
