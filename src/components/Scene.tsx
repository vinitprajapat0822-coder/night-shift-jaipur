import { memo, Suspense, useCallback, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { Environment, Lightformer, SoftShadows } from '@react-three/drei';
import * as THREE from 'three';
import { CityBlocks } from './scene/CityBlocks';
import { BoundedPuddleReflector } from './scene/BoundedPuddleReflector';
import { RainParticles } from './scene/RainParticles';
import { TireSprayParticles } from './scene/TireSprayParticles';
import { Road } from './scene/Road';
import { CircuitTrack } from './scene/CircuitTrack';
import { RaceProgressTracker } from './scene/RaceProgressTracker';
import { PhysicsReady } from './scene/PhysicsReady';
import { PlayerVehicle } from './scene/PlayerVehicle';
import { RivalFleet } from './scene/RivalFleet';
import { VehicleFollowCamera } from './scene/VehicleFollowCamera';
import { PerformanceProbe } from './scene/PerformanceProbe';
import { ProceduralNightEnvironment } from './scene/ProceduralNightEnvironment';
import { QUALITY_PROFILES, type QualityLevel } from '../config/quality';
import { NIGHT_SHIFT_PINK_CITY } from '../config/nightShiftTheme';
import type { InputController, InputSnapshot } from '../systems/input';
import type { VehicleDynamicsModifiers, VehicleTelemetry } from '../physics/vehicleDynamics';
import { createInitialRaceState, type RaceTimingState } from '../track/raceTiming';
import type { LeaderboardRow } from '../ai/rivalRace';

interface SceneProps {
  quality: QualityLevel;
  inputController: InputController | null;
  active: boolean;
  reducedMotion: boolean;
  onTelemetry: (telemetry: VehicleTelemetry) => void;
  onRaceUpdate: (state: RaceTimingState) => void;
  onLeaderboardUpdate: (rows: LeaderboardRow[]) => void;
  onResetRaceSession: () => void;
  raceSessionId: number;
  vehicleId: string;
  carColor: string;
  performance: VehicleDynamicsModifiers;
  rivalPaceMultiplier: number;
}

interface RaceResetBridgeProps {
  controlsRef: MutableRefObject<InputSnapshot>;
  active: boolean;
  onResetRaceSession: () => void;
}

function RaceResetBridge({ controlsRef, active, onResetRaceSession }: RaceResetBridgeProps) {
  const lastResetSequence = useRef(controlsRef.current.resetSequence);

  useFrame(() => {
    if (!active) return;
    const nextSequence = controlsRef.current.resetSequence;
    if (nextSequence === lastResetSequence.current) return;
    lastResetSequence.current = nextSequence;
    onResetRaceSession();
  });

  return null;
}

function SceneComponent({ quality, inputController, active, reducedMotion, onTelemetry, onRaceUpdate, onLeaderboardUpdate, onResetRaceSession, raceSessionId, vehicleId, carColor, performance, rivalPaceMultiplier }: SceneProps) {
  const profile = QUALITY_PROFILES[quality];
  const performanceProbeEnabled = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debugPerf') === '1';
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const playerRaceStateRef = useRef(createInitialRaceState());
  const handleRaceUpdate = useCallback((state: RaceTimingState) => {
    playerRaceStateRef.current = state;
    onRaceUpdate(state);
  }, [onRaceUpdate]);
  const controlsRef: MutableRefObject<InputSnapshot> = useRef({
    throttle: 0, brake: 0, steer: 0, handbrake: false, cameraNext: false, reset: false, resetSequence: 0,
  });

  return (
    <Canvas
      frameloop={active ? 'always' : 'demand'}
      shadows={profile.shadows}
      dpr={profile.dpr}
      camera={{ position: [0, 3.8, -3.8], fov: 54, near: 0.1, far: 220 }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl, scene }) => {
        gl.shadowMap.enabled = profile.shadows;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
        scene.background = new THREE.Color(NIGHT_SHIFT_PINK_CITY.skyTop);
      }}
    >
      <Suspense fallback={null}>
        <PerformanceProbe enabled={performanceProbeEnabled && active} />
        <RaceResetBridge
          controlsRef={controlsRef}
          active={active}
          onResetRaceSession={onResetRaceSession}
        />
        <color attach="background" args={[NIGHT_SHIFT_PINK_CITY.skyTop]} />
        <fog attach="fog" args={[NIGHT_SHIFT_PINK_CITY.fog, 30, 125]} />
        <ambientLight intensity={NIGHT_SHIFT_PINK_CITY.ambientIntensity} color={NIGHT_SHIFT_PINK_CITY.ambient} />
        <hemisphereLight args={[NIGHT_SHIFT_PINK_CITY.coolFill, NIGHT_SHIFT_PINK_CITY.ground, 0.55]} />
        <directionalLight
          position={[7, 12, 5]}
          intensity={2.15}
          color={NIGHT_SHIFT_PINK_CITY.coolFill}
          castShadow={profile.shadows}
          shadow-mapSize-width={profile.shadowMapSize}
          shadow-mapSize-height={profile.shadowMapSize}
          shadow-camera-left={-42}
          shadow-camera-right={42}
          shadow-camera-top={52}
          shadow-camera-bottom={-52}
          shadow-bias={-0.0001}
        />
        <pointLight position={[-5, 3, -4]} intensity={18} color={NIGHT_SHIFT_PINK_CITY.violetAccent} distance={24} />
        <pointLight position={[5, 2, -8]} intensity={12} color={NIGHT_SHIFT_PINK_CITY.cyanAccent} distance={22} />
        <Environment resolution={128} background={false}>
          <ProceduralNightEnvironment />
          <Lightformer form="rect" intensity={2.1} color={NIGHT_SHIFT_PINK_CITY.coolFill} position={[0, 6, -12]} scale={[16, 5, 1]} />
          <Lightformer form="rect" intensity={1.5} color={NIGHT_SHIFT_PINK_CITY.cyanAccent} position={[-8, 2, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={1.2} color={NIGHT_SHIFT_PINK_CITY.violetAccent} position={[8, 3, -3]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 3, 1]} />
        </Environment>
        {profile.shadows && <SoftShadows size={18} samples={profile.softShadowSamples} focus={0.25} />}

        <Road />
        <CityBlocks count={profile.buildingCount} />
        {profile.reflections && (
          <BoundedPuddleReflector
            resolution={profile.reflectionResolution}
            updateIntervalMs={profile.reflectionUpdateIntervalMs}
            active={active}
          />
        )}
        {profile.rainParticleCount > 0 && (
          <RainParticles
            bodyRef={bodyRef}
            count={profile.rainParticleCount}
            active={active}
            reducedMotion={reducedMotion}
          />
        )}
        {profile.tireSprayParticleCount > 0 && (
          <TireSprayParticles
            bodyRef={bodyRef}
            count={profile.tireSprayParticleCount}
            active={active}
            reducedMotion={reducedMotion}
          />
        )}

        <Physics gravity={[0, -9.81, 0]} timeStep={1 / 60} paused={!active}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[100, 0.2, 100]} position={[0, -0.42, 0]} friction={0.9} />
          </RigidBody>
          <CircuitTrack />
          <PhysicsReady />
          <PlayerVehicle
            key={vehicleId}
            bodyRef={bodyRef}
            controlsRef={controlsRef}
            inputController={inputController}
            active={active}
            onTelemetry={onTelemetry}
            sessionId={raceSessionId}
            performance={performance}
            carColor={carColor}
          />
          <RaceProgressTracker
            bodyRef={bodyRef}
            controlsRef={controlsRef}
            active={active}
            onUpdate={handleRaceUpdate}
            sessionId={raceSessionId}
          />
          <RivalFleet
            playerBodyRef={bodyRef}
            playerRaceStateRef={playerRaceStateRef}
            controlsRef={controlsRef}
            active={active}
            sessionId={raceSessionId}
            onLeaderboardUpdate={onLeaderboardUpdate}
            rivalPaceMultiplier={rivalPaceMultiplier}
          />
        </Physics>
        <VehicleFollowCamera bodyRef={bodyRef} controlsRef={controlsRef} reducedMotion={reducedMotion} active={active} />
      </Suspense>
    </Canvas>
  );
}

export const Scene = memo(SceneComponent);
