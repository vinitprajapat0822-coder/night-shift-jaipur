import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  computeVehicleCommand,
  VEHICLE_TUNING,
  WHEEL_LAYOUT,
} from '../../physics/vehicleDynamics';
import {
  advanceTrackProgress,
  computeRivalInput,
  getRivalSpawnPose,
  type RivalConfig,
  wrapTrackProgress,
} from '../../ai/rivalDriver';
import {
  advanceRaceThroughGate,
  createInitialRaceState,
  getExpectedGateIndex,
  updateRaceClock,
} from '../../track/raceTiming';
import { didCrossTrackGate, TRACK_GATES } from '../../track/trackGeometry';
import type { CompetitorSnapshot } from '../../ai/rivalRace';

interface RivalVehicleProps {
  config: RivalConfig;
  active: boolean;
  sessionId: number;
  onSnapshot: (snapshot: CompetitorSnapshot) => void;
}

export function RivalVehicle({ config, active, sessionId, onSnapshot }: RivalVehicleProps) {
  const { world, rapier } = useRapier();
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const vehicleRef = useRef<ReturnType<typeof world.createVehicleController> | null>(null);
  const steeringGroups = useRef<Array<THREE.Group | null>>([]);
  const spinningGroups = useRef<Array<THREE.Group | null>>([]);
  const raceState = useRef(createInitialRaceState());
  const progress = useRef(config.startProgress);
  const previousPosition = useRef(new THREE.Vector3());
  const currentPosition = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3(0, 0, 1));
  const rotation = useRef(new THREE.Quaternion());
  const hasPreviousPosition = useRef(false);
  const updateClock = useRef(0);
  const lastClockUpdate = useRef(0);

  useEffect(() => {
    const chassis = bodyRef.current;
    if (!chassis) return;

    const vehicle = world.createVehicleController(chassis);
    vehicle.indexUpAxis = 1;
    vehicle.setIndexForwardAxis = 2;

    WHEEL_LAYOUT.forEach((wheel) => {
      vehicle.addWheel(
        { x: wheel.x, y: wheel.y, z: wheel.z },
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },
        VEHICLE_TUNING.suspensionRestLength,
        VEHICLE_TUNING.wheelRadius,
      );
    });

    for (let index = 0; index < vehicle.numWheels(); index += 1) {
      vehicle.setWheelSuspensionStiffness(index, VEHICLE_TUNING.suspensionStiffness);
      vehicle.setWheelSuspensionCompression(index, VEHICLE_TUNING.suspensionCompression);
      vehicle.setWheelSuspensionRelaxation(index, VEHICLE_TUNING.suspensionRelaxation);
      vehicle.setWheelMaxSuspensionForce(index, VEHICLE_TUNING.maxSuspensionForce);
      vehicle.setWheelMaxSuspensionTravel(index, VEHICLE_TUNING.maxSuspensionTravel);
      vehicle.setWheelFrictionSlip(index, VEHICLE_TUNING.tireFrictionSlip);
      vehicle.setWheelSideFrictionStiffness(index, VEHICLE_TUNING.sideFrictionStiffness);
    }

    vehicleRef.current = vehicle;
    return () => {
      vehicle.free();
      vehicleRef.current = null;
    };
  }, [world]);

  useEffect(() => {
    const chassis = bodyRef.current;
    if (!chassis) return;

    const spawn = getRivalSpawnPose(config);
    chassis.setTranslation(spawn.position, true);
    chassis.setRotation({
      x: 0,
      y: Math.sin(spawn.yaw / 2),
      z: 0,
      w: Math.cos(spawn.yaw / 2),
    }, true);
    chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
    chassis.wakeUp();

    raceState.current = createInitialRaceState();
    progress.current = config.startProgress;
    previousPosition.current.set(spawn.position.x, spawn.position.y, spawn.position.z);
    hasPreviousPosition.current = true;
    updateClock.current = 0;
    lastClockUpdate.current = performance.now();
  }, [config, sessionId]);

  useBeforePhysicsStep(() => {
    const vehicle = vehicleRef.current;
    const chassis = bodyRef.current;
    if (!vehicle || !chassis) return;

    const signedSpeed = vehicle.currentVehicleSpeed();
    let steering = 0;
    let engineForce = 0;
    let brakeForce: number = VEHICLE_TUNING.serviceBrakeForcePerWheel;

    if (active) {
      const translation = chassis.translation();
      const rotationValue = chassis.rotation();
      rotation.current.set(rotationValue.x, rotationValue.y, rotationValue.z, rotationValue.w);
      forward.current.set(0, 0, 1).applyQuaternion(rotation.current).normalize();

      const input = computeRivalInput(
        { x: translation.x, z: translation.z },
        { x: forward.current.x, z: forward.current.z },
        signedSpeed,
        progress.current,
        config,
      );
      const command = computeVehicleCommand(input, signedSpeed);
      steering = command.steeringAngle;
      engineForce = command.engineForcePerWheel;
      brakeForce = command.brakeForcePerWheel;
    }

    for (let index = 0; index < vehicle.numWheels(); index += 1) {
      const isFront = index < 2;
      const isRear = !isFront;
      vehicle.setWheelSteering(index, isFront ? steering : 0);
      vehicle.setWheelEngineForce(index, isRear ? engineForce : 0);
      vehicle.setWheelBrake(index, brakeForce);
    }

    vehicle.updateVehicle(world.integrationParameters.dt, rapier.QueryFilterFlags.EXCLUDE_DYNAMIC);
  });

  useFrame((_, delta) => {
    const vehicle = vehicleRef.current;

    if (vehicle) {
      for (let index = 0; index < vehicle.numWheels(); index += 1) {
        const wheel = WHEEL_LAYOUT[index];
        const steeringGroup = steeringGroups.current[index];
        const spinningGroup = spinningGroups.current[index];
        if (!wheel || !steeringGroup || !spinningGroup) continue;

        steeringGroup.position.set(
          wheel.x,
          wheel.y - (vehicle.wheelSuspensionLength(index) ?? VEHICLE_TUNING.suspensionRestLength),
          wheel.z,
        );
        steeringGroup.rotation.y = vehicle.wheelSteering(index) ?? 0;
        spinningGroup.rotation.x = vehicle.wheelRotation(index) ?? 0;
      }
    }

    const chassis = bodyRef.current;
    if (!active || !chassis) {
      hasPreviousPosition.current = false;
      return;
    }

    const translation = chassis.translation();
    currentPosition.current.set(translation.x, translation.y, translation.z);
    const now = performance.now();

    if (!hasPreviousPosition.current) {
      previousPosition.current.copy(currentPosition.current);
      hasPreviousPosition.current = true;
      return;
    }

    if (previousPosition.current.distanceToSquared(currentPosition.current) > 900) {
      raceState.current = createInitialRaceState();
      previousPosition.current.copy(currentPosition.current);
      progress.current = config.startProgress;
      lastClockUpdate.current = now;
      return;
    }

    const expectedGate = TRACK_GATES[getExpectedGateIndex(raceState.current)];
    if (
      expectedGate &&
      didCrossTrackGate(
        { x: previousPosition.current.x, z: previousPosition.current.z },
        { x: currentPosition.current.x, z: currentPosition.current.z },
        expectedGate,
      )
    ) {
      raceState.current = advanceRaceThroughGate(raceState.current, expectedGate.index, now);
    }

    progress.current = advanceTrackProgress(
      { x: currentPosition.current.x, z: currentPosition.current.z },
      progress.current,
    );

    updateClock.current += delta;
    if (updateClock.current >= 0.1 || now - lastClockUpdate.current >= 100) {
      raceState.current = updateRaceClock(raceState.current, now);
      onSnapshot({
        id: config.id,
        name: config.name,
        color: config.color,
        status: raceState.current.status,
        lap: raceState.current.lap,
        progress: wrapTrackProgress(progress.current),
        elapsedMs: raceState.current.elapsedMs,
      });
      updateClock.current = 0;
      lastClockUpdate.current = now;
    }

    previousPosition.current.copy(currentPosition.current);
  });

  const spawn = getRivalSpawnPose(config);

  return (
    <RigidBody
      ref={bodyRef}
      position={[spawn.position.x, spawn.position.y, spawn.position.z]}
      rotation={[0, spawn.yaw, 0]}
      type="dynamic"
      colliders={false}
      mass={VEHICLE_TUNING.massKg}
      linearDamping={0.035}
      angularDamping={0.9}
      canSleep={false}
      ccd
    >
      <CuboidCollider
        args={[...VEHICLE_TUNING.chassisHalfExtents]}
        friction={0.8}
        restitution={0.02}
      />
      <group>
        <RoundedBox
          args={[1.62, 0.32, 3.12]}
          radius={0.13}
          smoothness={4}
          position={[0, 0.01, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color={config.color}
            metalness={0.68}
            roughness={0.24}
            clearcoat={0.92}
            clearcoatRoughness={0.12}
            envMapIntensity={1.15}
          />
        </RoundedBox>
        <RoundedBox
          args={[1.28, 0.46, 1.48]}
          radius={0.15}
          smoothness={4}
          position={[0, 0.3, -0.12]}
          castShadow
        >
          <meshPhysicalMaterial color="#101b30" metalness={0.46} roughness={0.19} clearcoat={0.8} />
        </RoundedBox>
        <mesh position={[0, 0.12, 1.58]}>
          <boxGeometry args={[1.18, 0.075, 0.035]} />
          <meshStandardMaterial color="#e9fbff" emissive={config.color} emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 0.08, -1.58]}>
          <boxGeometry args={[0.98, 0.075, 0.035]} />
          <meshStandardMaterial color="#ff315d" emissive="#ff174d" emissiveIntensity={1.9} />
        </mesh>
        {WHEEL_LAYOUT.map((wheel, index) => (
          <group
            key={wheel.name}
            ref={(node) => { steeringGroups.current[index] = node; }}
            position={[wheel.x, wheel.y - VEHICLE_TUNING.suspensionRestLength, wheel.z]}
          >
            <group ref={(node) => { spinningGroups.current[index] = node; }}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[VEHICLE_TUNING.wheelRadius, VEHICLE_TUNING.wheelRadius, VEHICLE_TUNING.wheelWidth, 20]} />
                <meshStandardMaterial color="#07090d" roughness={0.94} metalness={0.03} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.15, 0.15, VEHICLE_TUNING.wheelWidth + 0.012, 16]} />
                <meshStandardMaterial color="#73849a" roughness={0.32} metalness={0.86} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </RigidBody>
  );
}
