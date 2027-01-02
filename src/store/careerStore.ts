import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_CAREER_SAVE,
  isCareerEventUnlocked,
  purchaseUpgrade,
  purchaseVehicle,
  sanitizeCareerSave,
  settleCareerRace,
  type CareerEventId,
  type CareerSave,
  type CareerActionResult,
  type UpgradeType,
  type VehicleId,
} from '../career/careerProgression';

interface CareerStore {
  save: CareerSave;
  selectVehicle: (vehicleId: VehicleId) => void;
  selectEvent: (eventId: CareerEventId) => void;
  buyVehicle: (vehicleId: VehicleId) => CareerActionResult;
  buyUpgrade: (vehicleId: VehicleId, type: UpgradeType) => CareerActionResult;
  completeRace: (raceId: string, eventId: CareerEventId, place: number) => number;
  resetCareer: () => void;
}

export const useCareerStore = create<CareerStore>()(
  persist(
    (set, get) => ({
      save: DEFAULT_CAREER_SAVE,
      selectVehicle: (vehicleId) => {
        const save = get().save;
        if (!save.ownedVehicleIds.includes(vehicleId)) return;
        set({ save: sanitizeCareerSave({ ...save, selectedVehicleId: vehicleId }) });
      },
      selectEvent: (eventId) => {
        const { save } = get();
        if (!isCareerEventUnlocked(eventId, save)) return;
        set({ save: sanitizeCareerSave({ ...save, selectedEventId: eventId }) });
      },
      buyVehicle: (vehicleId) => {
        const result = purchaseVehicle(get().save, vehicleId);
        if (result.ok) set({ save: result.save });
        return result;
      },
      buyUpgrade: (vehicleId, type) => {
        const result = purchaseUpgrade(get().save, vehicleId, type);
        if (result.ok) set({ save: result.save });
        return result;
      },
      completeRace: (raceId, eventId, place) => {
        const result = settleCareerRace(get().save, raceId, eventId, place);
        if (!result.alreadySettled && !result.blockedByLock) set({ save: result.save });
        return result.creditsAwarded;
      },
      resetCareer: () => set({ save: DEFAULT_CAREER_SAVE }),
    }),
    {
      name: 'neon-drive-career-save',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ save: state.save }),
      merge: (persisted, current) => {
        const restored = persisted as Partial<{ save: unknown }> | undefined;
        return { ...current, save: sanitizeCareerSave(restored?.save ?? DEFAULT_CAREER_SAVE) };
      },
    },
  ),
);
