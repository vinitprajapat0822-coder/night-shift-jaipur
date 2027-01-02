import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import { findNearestTrackProgress, RIVAL_CONFIGS } from '../../ai/rivalDriver';
import { isResetPulse } from '../../ai/rivalRace';
import type { InputSnapshot } from '../../systems/input';
import {
  buildLeaderboard,
  createInitialRivalSnapshots,
  type CompetitorSnapshot,
  type LeaderboardRow,
} from '../../ai/rivalRace';
import type { RaceTimingState } from '../../track/raceTiming';
import { RivalVehicle } from './RivalVehicle';

interface RivalFleetProps {
  playerBodyRef: RefObject<RapierRigidBody | null>;
  playerRaceStateRef: MutableRefObject<RaceTimingState>;
  controlsRef: MutableRefObject<InputSnapshot>;
  active: boolean;
  sessionId: number;
  onLeaderboardUpdate: (rows: LeaderboardRow[]) => void;
  rivalPaceMultiplier: number;
}

export function RivalFleet({
  playerBodyRef,
  playerRaceStateRef,
  controlsRef,
  active,
  sessionId,
  onLeaderboardUpdate,
  rivalPaceMultiplier,
}: RivalFleetProps) {
  const snapshots = useRef<CompetitorSnapshot[]>(createInitialRivalSnapshots());
  const previousPlayerStatus = useRef(playerRaceStateRef.current.status);
  const previousReset = useRef(false);
  const leaderboardClock = useRef(0);
  const [resetSequence, setResetSequence] = useState(0);

  useEffect(() => {
    snapshots.current = createInitialRivalSnapshots();
    previousPlayerStatus.current = playerRaceStateRef.current.status;
    previousReset.current = false;
    leaderboardClock.current = 0;
  }, [sessionId]);

  const handleRivalSnapshot = useCallback((snapshot: CompetitorSnapshot) => {
    const current = snapshots.current;
    const index = current.findIndex((entry) => entry.id === snapshot.id);
    if (index < 0) {
      current.push(snapshot);
    } else {
      current[index] = snapshot;
    }
  }, []);

  useFrame((_, delta) => {
    const playerRace = playerRaceStateRef.current;
    const previousStatus = previousPlayerStatus.current;

    const resetRequested = isResetPulse(controlsRef.current.reset, previousReset.current);
    previousReset.current = controlsRef.current.reset;
    if (active && (resetRequested || (playerRace.status === 'ready' && previousStatus !== 'ready'))) {
      snapshots.current = createInitialRivalSnapshots();
      setResetSequence((value) => value + 1);
    }
    previousPlayerStatus.current = playerRace.status;

    if (!active) return;

    leaderboardClock.current += delta;
    if (leaderboardClock.current < 0.12) return;
    leaderboardClock.current = 0;

    const playerBody = playerBodyRef.current;
    const translation = playerBody?.translation();
    const playerProgress = translation && playerRace.status === 'racing'
      ? findNearestTrackProgress({ x: translation.x, z: translation.z })
      : 0;

    const playerSnapshot: CompetitorSnapshot = {
      id: 'player',
      name: 'YOU',
      color: '#6ceaff',
      status: playerRace.status,
      lap: playerRace.lap,
      progress: playerProgress,
      elapsedMs: playerRace.elapsedMs,
    };

    onLeaderboardUpdate(buildLeaderboard(playerSnapshot, snapshots.current));
  });

  const childSessionId = sessionId * 1000 + resetSequence;
  const rivalConfigs = useMemo(
    () => RIVAL_CONFIGS.map((config) => ({ ...config, cruiseSpeedMps: config.cruiseSpeedMps * rivalPaceMultiplier })),
    [rivalPaceMultiplier],
  );

  return (
    <>
      {rivalConfigs.map((config) => (
        <RivalVehicle
          key={config.id}
          config={config}
          active={active}
          sessionId={childSessionId}
          onSnapshot={handleRivalSnapshot}
        />
      ))}
    </>
  );
}
