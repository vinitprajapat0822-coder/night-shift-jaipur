import { beforeEach, describe, expect, it } from 'vitest';
import { useCareerStore } from './careerStore';

describe('careerStore actions', () => {
  beforeEach(() => {
    useCareerStore.getState().resetCareer();
  });

  it('starts with a single starter vehicle and rookie event selected', () => {
    const { save } = useCareerStore.getState();
    expect(save.ownedVehicleIds).toEqual(['neon-s1']);
    expect(save.selectedVehicleId).toBe('neon-s1');
    expect(save.selectedEventId).toBe('rookie-night-run');
  });

  it('does not change save state when a locked vehicle purchase is rejected', () => {
    const before = useCareerStore.getState().save;
    const result = useCareerStore.getState().buyVehicle('apex-rs');
    expect(result).toMatchObject({ ok: false, reason: 'insufficient-credits' });
    expect(useCareerStore.getState().save).toEqual(before);
  });

  it('selects an owned vehicle and ignores an unowned vehicle', () => {
    useCareerStore.getState().selectVehicle('volt-gt');
    expect(useCareerStore.getState().save.selectedVehicleId).toBe('neon-s1');
    useCareerStore.setState((state) => ({ save: { ...state.save, credits: 2000 } }));
    expect(useCareerStore.getState().buyVehicle('volt-gt').ok).toBe(true);
    useCareerStore.getState().selectVehicle('volt-gt');
    expect(useCareerStore.getState().save.selectedVehicleId).toBe('volt-gt');
  });

  it('does not allow selection of a locked event until its win threshold is met', () => {
    useCareerStore.getState().selectEvent('midnight-sprint');
    expect(useCareerStore.getState().save.selectedEventId).toBe('rookie-night-run');
    useCareerStore.setState((state) => ({
      save: { ...state.save, wins: 1 },
    }));
    useCareerStore.getState().selectEvent('midnight-sprint');
    expect(useCareerStore.getState().save.selectedEventId).toBe('midnight-sprint');
  });

  it('settles a race through one store action and rejects duplicates', () => {
    const store = useCareerStore.getState();
    expect(store.completeRace('idempotent-1', 'rookie-night-run', 1)).toBe(400);
    expect(useCareerStore.getState().completeRace('idempotent-1', 'rookie-night-run', 1)).toBe(0);
    expect(useCareerStore.getState().save.completedRaces).toBe(1);
  });
});
