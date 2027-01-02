import * as THREE from 'three';
import { CIRCUIT_CONFIG, createTrackCurve } from '../track/trackGeometry';

export interface RivalConfig {
  id: string;
  name: string;
  color: string;
  startProgress: number;
  laneOffsetMeters: number;
  cruiseSpeedMps: number;
  lookAheadMeters: number;
  steeringGain: number;
}

export interface RivalInput {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: false;
}

export interface RivalSpawnPose {
  position: { x: number; y: number; z: number };
  yaw: number;
}

export const RIVAL_CONFIGS: readonly RivalConfig[] = [
  {
    id: 'nova',
    name: 'NOVA',
    color: '#ff875f',
    startProgress: 0.975,
    laneOffsetMeters: 2.35,
    cruiseSpeedMps: 23,
    lookAheadMeters: 10,
    steeringGain: 1.85,
  },
  {
    id: 'pulse',
    name: 'PULSE',
    color: '#a98cff',
    startProgress: 0.945,
    laneOffsetMeters: -2.35,
    cruiseSpeedMps: 21.5,
    lookAheadMeters: 12,
    steeringGain: 1.7,
  },
  {
    id: 'apex',
    name: 'APEX',
    color: '#72e6b6',
    startProgress: 0.915,
    laneOffsetMeters: 2.35,
    cruiseSpeedMps: 24.5,
    lookAheadMeters: 9,
    steeringGain: 1.95,
  },
];

const trackCurve = createTrackCurve();
const trackLength = trackCurve.getLength();
const projectionSamples = 440;
const candidatePoint = new THREE.Vector3();
const targetPoint = new THREE.Vector3();
const targetTangent = new THREE.Vector3();
const currentTangent = new THREE.Vector3();
const futureTangent = new THREE.Vector3();
const lateral = new THREE.Vector3();

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function wrapTrackProgress(progress: number): number {
  return ((progress % 1) + 1) % 1;
}

export function getRivalSpawnPose(config: RivalConfig): RivalSpawnPose {
  const progress = wrapTrackProgress(config.startProgress);
  const point = trackCurve.getPointAt(progress);
  const tangent = trackCurve.getTangentAt(progress).setY(0).normalize();
  const side = new THREE.Vector3(tangent.z, 0, -tangent.x);
  point.addScaledVector(side, config.laneOffsetMeters);

  return {
    position: { x: point.x, y: 0.72, z: point.z },
    yaw: Math.atan2(tangent.x, tangent.z),
  };
}

/**
 * Projects a vehicle onto a bounded window around its previous spline progress.
 * The returned value is unwrapped, so crossing progress 1.0 continues above 1.0.
 */
export function advanceTrackProgress(
  position: { x: number; z: number },
  previousProgress: number,
): number {
  const baseIndex = Math.round(wrapTrackProgress(previousProgress) * projectionSamples) % projectionSamples;
  let bestOffset = 0;
  let bestDistanceSquared = Number.POSITIVE_INFINITY;

  for (let offset = -8; offset <= 30; offset += 1) {
    const index = (baseIndex + offset + projectionSamples) % projectionSamples;
    trackCurve.getPointAt(index / projectionSamples, candidatePoint);
    const dx = position.x - candidatePoint.x;
    const dz = position.z - candidatePoint.z;
    const distanceSquared = dx * dx + dz * dz;

    if (distanceSquared < bestDistanceSquared) {
      bestDistanceSquared = distanceSquared;
      bestOffset = offset;
    }
  }

  // Permit small corrections for drift while preventing noisy reverse progress.
  const stableOffset = clamp(bestOffset, -3, 28);
  return previousProgress + stableOffset / projectionSamples;
}

export function findNearestTrackProgress(position: { x: number; z: number }): number {
  let bestProgress = 0;
  let bestDistanceSquared = Number.POSITIVE_INFINITY;

  for (let index = 0; index < projectionSamples; index += 1) {
    const progress = index / projectionSamples;
    trackCurve.getPointAt(progress, candidatePoint);
    const dx = position.x - candidatePoint.x;
    const dz = position.z - candidatePoint.z;
    const distanceSquared = dx * dx + dz * dz;

    if (distanceSquared < bestDistanceSquared) {
      bestDistanceSquared = distanceSquared;
      bestProgress = progress;
    }
  }

  return bestProgress;
}

export function computeRivalInput(
  position: { x: number; z: number },
  forward: { x: number; z: number },
  signedSpeedMps: number,
  progress: number,
  config: RivalConfig,
): RivalInput {
  const normalizedProgress = wrapTrackProgress(progress);
  const lookAheadProgress = wrapTrackProgress(normalizedProgress + config.lookAheadMeters / trackLength);

  trackCurve.getPointAt(lookAheadProgress, targetPoint);
  trackCurve.getTangentAt(lookAheadProgress, targetTangent).setY(0).normalize();
  lateral.set(targetTangent.z, 0, -targetTangent.x).normalize();
  targetPoint.addScaledVector(lateral, config.laneOffsetMeters);

  const desiredHeading = Math.atan2(targetPoint.x - position.x, targetPoint.z - position.z);
  const currentHeading = Math.atan2(forward.x, forward.z);
  const headingError = normalizeAngle(desiredHeading - currentHeading);
  const steer = clamp(headingError * config.steeringGain, -1, 1);

  trackCurve.getTangentAt(normalizedProgress, currentTangent).setY(0).normalize();
  const futureProgress = wrapTrackProgress(normalizedProgress + (config.lookAheadMeters * 1.8) / trackLength);
  trackCurve.getTangentAt(futureProgress, futureTangent).setY(0).normalize();

  const currentPathHeading = Math.atan2(currentTangent.x, currentTangent.z);
  const futurePathHeading = Math.atan2(futureTangent.x, futureTangent.z);
  const cornerDemand = clamp(Math.abs(normalizeAngle(futurePathHeading - currentPathHeading)) / 0.9, 0, 1);
  const targetSpeed = Math.max(11, config.cruiseSpeedMps - cornerDemand * 8 - Math.max(0, Math.abs(headingError) - 0.45) * 2.2);
  const speedError = targetSpeed - Math.max(0, Number.isFinite(signedSpeedMps) ? signedSpeedMps : 0);

  return {
    throttle: clamp(speedError * 0.28, 0, 1),
    brake: clamp(-speedError * 0.3, 0, 0.9),
    steer,
    handbrake: false,
  };
}
