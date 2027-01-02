import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  advanceRaceThroughGate,
  createInitialRaceState,
  getExpectedGateIndex,
  updateRaceClock,
  type RaceTimingState,
} from '../../track/raceTiming';
import { CIRCUIT_CONFIG, didCrossTrackGate, TRACK_GATES } from '../../track/trackGeometry';
import type { InputSnapshot } from '../../systems/input';

interface RaceProgressTrackerProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  controlsRef: MutableRefObject<InputSnapshot>;
  active: boolean;
  onUpdate: (state: RaceTimingState) => void;
  sessionId: number;
}

export function RaceProgressTracker({ bodyRef, controlsRef, active, onUpdate, sessionId }: RaceProgressTrackerProps) {
  const previousPosition = useRef(new THREE.Vector3());
  const currentPosition = useRef(new THREE.Vector3());
  const hasPreviousPosition = useRef(false);
  const state = useRef(createInitialRaceState());
  const lastClockUpdate = useRef(0);

  useEffect(() => {
    state.current = createInitialRaceState();
    hasPreviousPosition.current = false;
    lastClockUpdate.current = performance.now();
    onUpdate(state.current);
  }, [onUpdate, sessionId]);

  useFrame(() => {
    const chassis = bodyRef.current;
    if (!active || !chassis) {
      hasPreviousPosition.current = false;
      return;
    }

    const translation = chassis.translation();
    currentPosition.current.set(translation.x, translation.y, translation.z);
    const now = performance.now();

    if (controlsRef.current.reset) {
      state.current = createInitialRaceState();
      previousPosition.current.copy(currentPosition.current);
      hasPreviousPosition.current = true;
      lastClockUpdate.current = now;
      onUpdate(state.current);
      return;
    }

    if (!hasPreviousPosition.current) {
      previousPosition.current.copy(currentPosition.current);
      hasPreviousPosition.current = true;
      return;
    }

    // A large position discontinuity is a reset/teleport, not a valid gate crossing.
    if (previousPosition.current.distanceToSquared(currentPosition.current) > 900) {
      state.current = createInitialRaceState();
      previousPosition.current.copy(currentPosition.current);
      lastClockUpdate.current = now;
      onUpdate(state.current);
      return;
    }

    const expectedGateIndex = getExpectedGateIndex(state.current);
    const expectedGate = TRACK_GATES[expectedGateIndex];
    if (
      expectedGate &&
      didCrossTrackGate(
        { x: previousPosition.current.x, z: previousPosition.current.z },
        { x: currentPosition.current.x, z: currentPosition.current.z },
        expectedGate,
        CIRCUIT_CONFIG.roadWidth / 2 + CIRCUIT_CONFIG.gateLateralTolerance,
      )
    ) {
      state.current = advanceRaceThroughGate(state.current, expectedGate.index, now);
      onUpdate(state.current);
    }

    if (now - lastClockUpdate.current >= 100) {
      state.current = updateRaceClock(state.current, now);
      onUpdate(state.current);
      lastClockUpdate.current = now;
    }

    previousPosition.current.copy(currentPosition.current);
  });

  return null;
}
