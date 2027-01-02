export const CIRCUIT = {
  centerX: 0,
  centerZ: -14,
  radiusX: 16,
  radiusZ: 24,
  roadWidth: 11.4,
  roadHalfWidth: 5.7,
  curbWidth: 0.62,
  collisionSegments: 128,
  renderSegments: 256,
  barrierThickness: 0.34,
  barrierHeight: 0.95,
  barrierOffset: 6.05,
  totalLaps: 3,
  spawnPosition: [15.78, 0.7, -18] as const,
} as const;

export interface TrackPoint {
  x: number; z: number; tx: number; tz: number; nx: number; nz: number;
}
export interface TrackGate {
  id: 'start' | 'checkpoint-1' | 'checkpoint-2' | 'checkpoint-3' | 'finish';
  label: string; x: number; z: number; tx: number; tz: number; nx: number; nz: number;
}
export interface TrackCollisionSegment {
  x: number; z: number; yaw: number; halfLength: number; nx: number; nz: number;
}

export function sampleCircuit(angle: number): TrackPoint {
  const a = Number.isFinite(angle) ? angle : 0;
  const x = CIRCUIT.centerX + CIRCUIT.radiusX * Math.cos(a);
  const z = CIRCUIT.centerZ + CIRCUIT.radiusZ * Math.sin(a);
  const length = Math.hypot(-CIRCUIT.radiusX * Math.sin(a), CIRCUIT.radiusZ * Math.cos(a)) || 1;
  const tx = (-CIRCUIT.radiusX * Math.sin(a)) / length;
  const tz = (CIRCUIT.radiusZ * Math.cos(a)) / length;
  return { x, z, tx, tz, nx: tz, nz: -tx };
}

function createGate(id: TrackGate['id'], label: string, angle: number): TrackGate {
  return { id, label, ...sampleCircuit(angle) };
}

export const CIRCUIT_GATES: readonly TrackGate[] = [
  createGate('start', 'START / FINISH', 0),
  createGate('checkpoint-1', 'CHECKPOINT 01', Math.PI / 2),
  createGate('checkpoint-2', 'CHECKPOINT 02', Math.PI),
  createGate('checkpoint-3', 'CHECKPOINT 03', (Math.PI * 3) / 2),
  createGate('finish', 'FINISH', Math.PI * 2),
];

export function createTrackCollisionSegments(segmentCount: number = CIRCUIT.collisionSegments): TrackCollisionSegment[] {
  const count = Math.max(8, Math.floor(segmentCount));
  const segments: TrackCollisionSegment[] = [];
  for (let index = 0; index < count; index += 1) {
    const p0 = sampleCircuit((index / count) * Math.PI * 2);
    const p1 = sampleCircuit(((index + 1) / count) * Math.PI * 2);
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const length = Math.hypot(dx, dz);
    segments.push({
      x: (p0.x + p1.x) / 2,
      z: (p0.z + p1.z) / 2,
      yaw: Math.atan2(dx, dz),
      halfLength: length / 2 + 0.12,
      nx: (p0.nx + p1.nx) / 2,
      nz: (p0.nz + p1.nz) / 2,
    });
  }
  return segments;
}

export interface Point2D { x: number; z: number; }

export function crossesTrackGate(
  previous: Point2D,
  current: Point2D,
  gate: TrackGate,
  allowedHalfWidth = CIRCUIT.roadHalfWidth - 0.55,
): boolean {
  const previousDistance = (previous.x - gate.x) * gate.tx + (previous.z - gate.z) * gate.tz;
  const currentDistance = (current.x - gate.x) * gate.tx + (current.z - gate.z) * gate.tz;
  if (!(previousDistance < 0 && currentDistance >= 0)) return false;
  const distanceDelta = currentDistance - previousDistance;
  if (distanceDelta <= 0) return false;
  const amount = -previousDistance / distanceDelta;
  const crossingX = previous.x + (current.x - previous.x) * amount;
  const crossingZ = previous.z + (current.z - previous.z) * amount;
  const lateralDistance = (crossingX - gate.x) * gate.nx + (crossingZ - gate.z) * gate.nz;
  return Math.abs(lateralDistance) <= allowedHalfWidth;
}
