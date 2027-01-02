import { create } from 'zustand';
import type { QualityLevel } from '../config/quality';

export type GameScreen = 'home' | 'garage' | 'race';

interface GameStore {
  screen: GameScreen;
  quality: QualityLevel;
  reducedMotion: boolean;
  physicsReady: boolean;
  setScreen: (screen: GameScreen) => void;
  setQuality: (quality: QualityLevel) => void;
  setReducedMotion: (enabled: boolean) => void;
  setPhysicsReady: (ready: boolean) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  screen: 'home',
  quality: 'medium',
  reducedMotion: typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  physicsReady: false,
  setScreen: (screen) => set({ screen }),
  setQuality: (quality) => set({ quality }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setPhysicsReady: (physicsReady) => set({ physicsReady }),
}));
