import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import { CIRCUIT_GATES, crossesTrackGate } from '../../racing/circuit';
import { advanceRaceAtGate, createInitialRaceProgress, tickRaceProgress, type RaceProgress } from '../../racing/raceProgress';

interface TrackRaceControllerProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  sessionId: number;
  onProgress: (progress: RaceProgress) => void;
}

export function TrackRaceController({ bodyRef, sessionId, onProgress }: TrackRaceControllerProps) {
  const progressRef = useRef<RaceProgress>(createInitialRaceProgress());
  const previousPosition = useRef<{ x: number; z: number } | null>(null);
  const sessionRef = useRef(sessionId);
  const lastPublishAt = useRef(0);

  useEffect(() => {
    if (sessionRef.current === sessionId) return;
    sessionRef.current = sessionId;
    progressRef.current = createInitialRaceProgress();
    previousPosition.current = null;
    lastPublishAt.current = 0;
    onProgress(progressRef.current);
  }, [onProgress, sessionId]);

  useFrame(() => {
    const chassis = bodyRef.current;
    if (!chassis) return;
    const translation = chassis.translation();
    const current = { x: translation.x, z: translation.z };
    const previous = previousPosition.current;
    const now = performance.now();

    if (previous) {
      const progress = progressRef.current;
      const gate = CIRCUIT_GATES[progress.nextGateIndex];
      if (gate && progress.status !== 'finished' && crossesTrackGate(previous, current, gate)) {
        const next = advanceRaceAtGate(progress, progress.nextGateIndex, now);
        if (next !== progress) {
          progressRef.current = next;
          onProgress(next);
          lastPublishAt.current = now;
        }
      }
    }
    previousPosition.current = current;

    if (now - lastPublishAt.current >= 100) {
      const updated = tickRaceProgress(progressRef.current, now);
      if (updated !== progressRef.current) {
        progressRef.current = updated;
        onProgress(updated);
      }
      lastPublishAt.current = now;
    }
  });

  return null;
}
