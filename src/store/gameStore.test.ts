import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from './gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.setState({
      screen: 'home', quality: 'medium', reducedMotion: false, physicsReady: false,
    });
  });

  it('starts with safe foundation defaults', () => {
    const state = useGameStore.getState();
    expect(state.screen).toBe('home');
    expect(state.quality).toBe('medium');
    expect(state.reducedMotion).toBe(false);
    expect(state.physicsReady).toBe(false);
  });

  it('updates quality without touching simulation state', () => {
    useGameStore.getState().setQuality('low');
    expect(useGameStore.getState().quality).toBe('low');
    expect(useGameStore.getState().physicsReady).toBe(false);
  });

  it('stores reduced-motion preference', () => {
    useGameStore.getState().setReducedMotion(true);
    expect(useGameStore.getState().reducedMotion).toBe(true);
  });
});
