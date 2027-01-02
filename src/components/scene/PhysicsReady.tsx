import { useEffect } from 'react';
import { useRapier } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';

export function PhysicsReady() {
  const { world, rapier } = useRapier();
  const setPhysicsReady = useGameStore((state) => state.setPhysicsReady);

  useEffect(() => {
    const ready = Boolean(world && rapier);
    setPhysicsReady(ready);
    return () => setPhysicsReady(false);
  }, [rapier, setPhysicsReady, world]);

  return null;
}
