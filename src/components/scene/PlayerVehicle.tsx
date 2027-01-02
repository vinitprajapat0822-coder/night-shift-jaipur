import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { VehicleVisual } from './VehicleVisual';
import * as THREE from 'three';
import { computeVehicleCommand, VEHICLE_TUNING, WHEEL_LAYOUT, type VehicleDynamicsModifiers, type VehicleTelemetry } from '../../physics/vehicleDynamics';
import { EMPTY_INPUT_SNAPSHOT, type InputController, type InputSnapshot } from '../../systems/input';

interface PlayerVehicleProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  controlsRef: MutableRefObject<InputSnapshot>;
  inputController: InputController | null;
  active: boolean;
  onTelemetry: (telemetry: VehicleTelemetry) => void;
  sessionId: number;
  performance: VehicleDynamicsModifiers;
  carColor: string;
}

export function PlayerVehicle({
  bodyRef,
  controlsRef,
  inputController,
  active,
  onTelemetry,
  sessionId,
  performance,
  carColor,
}: PlayerVehicleProps) {
  const { world, rapier } = useRapier();
  const vehicleRef = useRef<ReturnType<typeof world.createVehicleController> | null>(null);
  const steeringGroups = useRef<Array<THREE.Group | null>>([]);
  const spinningGroups = useRef<Array<THREE.Group | null>>([]);
  const telemetryClock = useRef(0);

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
      vehicle.setWheelFrictionSlip(index, VEHICLE_TUNING.tireFrictionSlip * performance.gripScale);
      vehicle.setWheelSideFrictionStiffness(index, VEHICLE_TUNING.sideFrictionStiffness * performance.gripScale);
    }

    vehicleRef.current = vehicle;
    return () => {
      vehicle.free();
      vehicleRef.current = null;
    };
  }, [bodyRef, performance.gripScale, world]);

  useEffect(() => {
    const chassis = bodyRef.current;
    if (!chassis) return;
    const [x, y, z] = VEHICLE_TUNING.spawnPosition;
    chassis.setTranslation({ x, y, z }, true);
    chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
    chassis.wakeUp();
  }, [bodyRef, sessionId]);

  useBeforePhysicsStep(() => {
    const vehicle = vehicleRef.current;
    const chassis = bodyRef.current;
    if (!vehicle || !chassis) return;

    const input = active ? (inputController?.read() ?? EMPTY_INPUT_SNAPSHOT) : EMPTY_INPUT_SNAPSHOT;
    controlsRef.current = input;

    if (input.reset) {
      const [x, y, z] = VEHICLE_TUNING.spawnPosition;
      chassis.setTranslation({ x, y, z }, true);
      chassis.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
      chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
      chassis.wakeUp();
    }

    const command = computeVehicleCommand(input, vehicle.currentVehicleSpeed(), performance);
    for (let index = 0; index < vehicle.numWheels(); index += 1) {
      const isFront = index < 2;
      const isRear = !isFront;
      vehicle.setWheelSteering(index, isFront ? command.steeringAngle : 0);
      vehicle.setWheelEngineForce(index, isRear ? command.engineForcePerWheel : 0);

      const serviceBrake = active ? command.brakeForcePerWheel : 4200;
      const handbrake = active && isRear ? command.handbrakeForcePerRearWheel : 0;
      vehicle.setWheelBrake(index, Math.max(serviceBrake, handbrake));
    }

    vehicle.updateVehicle(world.integrationParameters.dt, rapier.QueryFilterFlags.EXCLUDE_DYNAMIC);
  });

  useFrame((_, delta) => {
    const vehicle = vehicleRef.current;
    if (!vehicle) return;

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

    telemetryClock.current += delta;
    if (telemetryClock.current >= VEHICLE_TUNING.telemetryIntervalSeconds) {
      telemetryClock.current = 0;
      const speed = vehicle.currentVehicleSpeed();
      const command = computeVehicleCommand(controlsRef.current, speed, performance);
      let groundedWheels = 0;
      for (let index = 0; index < vehicle.numWheels(); index += 1) {
        if (vehicle.wheelIsInContact(index)) groundedWheels += 1;
      }
      onTelemetry({
        speedKmh: Math.round(command.speedKmh),
        gear: command.gear,
        rpm: command.rpm,
        groundedWheels,
        steeringAngle: command.steeringAngle,
      });
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      position={VEHICLE_TUNING.spawnPosition}
      type="dynamic"
      colliders={false}
      mass={VEHICLE_TUNING.massKg * performance.massScale}
      linearDamping={0.035}
      angularDamping={0.9}
      canSleep={false}
      ccd
    >
      <CuboidCollider args={[...VEHICLE_TUNING.chassisHalfExtents]} friction={0.8} restitution={0.02} />

      <group>
        <VehicleVisual color={carColor} accent="#72e9ff" />

        {WHEEL_LAYOUT.map((wheel, index) => (
          <group
            key={wheel.name}
            ref={(node) => { steeringGroups.current[index] = node; }}
            position={[wheel.x, wheel.y - VEHICLE_TUNING.suspensionRestLength, wheel.z]}
          >
            <group ref={(node) => { spinningGroups.current[index] = node; }}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[VEHICLE_TUNING.wheelRadius, VEHICLE_TUNING.wheelRadius, VEHICLE_TUNING.wheelWidth, 28]} />
                <meshStandardMaterial color="#07090d" roughness={0.94} metalness={0.03} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.15, 0.15, VEHICLE_TUNING.wheelWidth + 0.012, 20]} />
                <meshStandardMaterial color="#73849a" roughness={0.32} metalness={0.86} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </RigidBody>
  );
}
