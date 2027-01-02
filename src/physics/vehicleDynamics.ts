import type { InputSnapshot } from '../systems/input';

export const VEHICLE_TUNING = {
  massKg: 1180,
  chassisHalfExtents: [0.78, 0.18, 1.5] as const,
  spawnPosition: [0, 0.7, -32] as const,
  wheelRadius: 0.34,
  wheelWidth: 0.24,
  suspensionRestLength: 0.24,
  suspensionStiffness: 110,
  suspensionCompression: 12,
  suspensionRelaxation: 14,
  maxSuspensionForce: 18000,
  maxSuspensionTravel: 0.28,
  tireFrictionSlip: 4.2,
  sideFrictionStiffness: 1.8,
  engineForcePerDrivenWheel: 4800,
  reverseForcePerDrivenWheel: 2100,
  serviceBrakeForcePerWheel: 2600,
  handbrakeForcePerRearWheel: 3400,
  maximumSpeedMps: 48,
  maximumReverseSpeedMps: 11,
  steeringAngleAtLowSpeed: 0.44,
  steeringAngleAtHighSpeed: 0.13,
  steeringFadeSpeedMps: 38,
  telemetryIntervalSeconds: 0.1,
} as const;

export const WHEEL_LAYOUT = [
  { name: 'front-left', x: -0.74, y: -0.12, z: 1.02, axle: 'front' },
  { name: 'front-right', x: 0.74, y: -0.12, z: 1.02, axle: 'front' },
  { name: 'rear-left', x: -0.74, y: -0.12, z: -1.02, axle: 'rear' },
  { name: 'rear-right', x: 0.74, y: -0.12, z: -1.02, axle: 'rear' },
] as const;


export interface VehicleDynamicsModifiers {
  engineScale: number;
  maximumSpeedScale: number;
  gripScale: number;
  steeringScale: number;
  massScale: number;
}

export const DEFAULT_VEHICLE_MODIFIERS: VehicleDynamicsModifiers = {
  engineScale: 1,
  maximumSpeedScale: 1,
  gripScale: 1,
  steeringScale: 1,
  massScale: 1,
};

function safeScale(value: number): number {
  return clamp(Number.isFinite(value) ? value : 1, 0.65, 1.55);
}

export interface VehicleCommand {
  engineForcePerWheel: number;
  brakeForcePerWheel: number;
  steeringAngle: number;
  handbrakeForcePerRearWheel: number;
  gear: string;
  rpm: number;
  speedKmh: number;
}

export interface VehicleTelemetry {
  speedKmh: number;
  gear: string;
  rpm: number;
  groundedWheels: number;
  steeringAngle: number;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function clampUnit(value: number): number {
  return clamp(Number.isFinite(value) ? value : 0, 0, 1);
}

export function getGearAndRpm(speedKmh: number, throttle = 0): { gear: string; rpm: number } {
  const speed = Math.max(0, Number.isFinite(speedKmh) ? speedKmh : 0);
  const ranges = [
    { gear: '1', low: 0, high: 28 },
    { gear: '2', low: 28, high: 54 },
    { gear: '3', low: 54, high: 88 },
    { gear: '4', low: 88, high: 128 },
    { gear: '5', low: 128, high: 172 },
  ];
  const selected = ranges.find((range) => speed < range.high) ?? { gear: '5', low: 128, high: 172 };
  const progress = clamp((speed - selected.low) / (selected.high - selected.low), 0, 1);
  const rpm = Math.round(clamp(900 + progress * 5600 + clampUnit(throttle) * 250, 900, 7200));
  return { gear: selected.gear, rpm };
}

export function computeVehicleCommand(
  input: Pick<InputSnapshot, 'throttle' | 'brake' | 'steer' | 'handbrake'>,
  signedForwardSpeedMps: number,
  modifiers: VehicleDynamicsModifiers = DEFAULT_VEHICLE_MODIFIERS,
): VehicleCommand {
  const throttle = clampUnit(input.throttle);
  const brake = clampUnit(input.brake);
  const steer = clamp(input.steer, -1, 1);
  const speed = Number.isFinite(signedForwardSpeedMps) ? signedForwardSpeedMps : 0;
  const speedKmh = Math.abs(speed) * 3.6;
  const engineScale = safeScale(modifiers.engineScale);
  const maximumSpeedScale = safeScale(modifiers.maximumSpeedScale);
  const steeringScale = safeScale(modifiers.steeringScale);
  const speedLimit = VEHICLE_TUNING.maximumSpeedMps * maximumSpeedScale;
  const speedRatio = clamp(Math.abs(speed) / VEHICLE_TUNING.steeringFadeSpeedMps, 0, 1);
  const steeringRange = (
    VEHICLE_TUNING.steeringAngleAtLowSpeed -
    (VEHICLE_TUNING.steeringAngleAtLowSpeed - VEHICLE_TUNING.steeringAngleAtHighSpeed) * speedRatio
  ) * steeringScale;
  const steeringAngle = steer * steeringRange;

  let engineForcePerWheel = 0;
  let brakeForcePerWheel = 0;

  if (brake > 0.01) {
    if (speed > 0.75) {
      brakeForcePerWheel = brake * VEHICLE_TUNING.serviceBrakeForcePerWheel;
    } else {
      const reverseLimiter = clamp(
        1 - Math.max(0, Math.abs(speed) - 0.75) / VEHICLE_TUNING.maximumReverseSpeedMps,
        0,
        1,
      );
      const reverseForce = brake * VEHICLE_TUNING.reverseForcePerDrivenWheel * engineScale * reverseLimiter;
      engineForcePerWheel = reverseForce === 0 ? 0 : -reverseForce;
    }
  } else if (throttle > 0.01) {
    if (speed < -0.75) {
      brakeForcePerWheel = throttle * VEHICLE_TUNING.serviceBrakeForcePerWheel;
    } else {
      const speedLimiter = clamp(1 - Math.max(0, speed) / speedLimit, 0, 1);
      engineForcePerWheel = throttle * VEHICLE_TUNING.engineForcePerDrivenWheel * engineScale * speedLimiter;
    }
  }

  const { gear, rpm } = getGearAndRpm(speedKmh, throttle);
  return {
    engineForcePerWheel,
    brakeForcePerWheel,
    steeringAngle,
    handbrakeForcePerRearWheel: input.handbrake ? VEHICLE_TUNING.handbrakeForcePerRearWheel : 0,
    gear: speed < -0.75 ? 'R' : gear,
    rpm: speed < -0.75 ? Math.max(900, Math.round(900 + Math.abs(speed) * 280)) : rpm,
    speedKmh,
  };
}

export function createEmptyTelemetry(): VehicleTelemetry {
  return { speedKmh: 0, gear: '1', rpm: 900, groundedWheels: 0, steeringAngle: 0 };
}
