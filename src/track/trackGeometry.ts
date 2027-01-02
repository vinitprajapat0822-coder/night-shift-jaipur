import * as THREE from 'three';

export const CIRCUIT_CONFIG = {
  roadWidth: 10.5,
  wallThickness: 0.32,
  wallHeight: 1.12,
  sampleCount: 220,
  checkpointProgress: [0.25, 0.5, 0.75] as const,
  totalLaps: 3,
  gateLateralTolerance: 1.8,
} as const;

export type TrackGateKind = 'start' | 'checkpoint';

export interface TrackGate {
  index: number;
  kind: TrackGateKind;
  label: string;
  progress: number;
  center: { x: number; y: number; z: number };
  forward: { x: number; z: number };
}

const TRACK_CONTROL_POINTS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.035, -26],
  [0, 0.035, -11],
  [12, 0.035, -5],
  [20, 0.035, 7],
  [20, 0.035, 23],
  [12, 0.035, 36],
  [0, 0.035, 41],
  [-13, 0.035, 36],
  [-21, 0.035, 23],
  [-21, 0.035, 7],
  [-15, 0.035, -7],
  [-7, 0.035, -15],
  [0, 0.035, -42],
];

export function createTrackCurve(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(
    TRACK_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    true,
    'centripetal',
  );
}

function makeGate(index: number, kind: TrackGateKind, progress: number, label: string, curve: THREE.CatmullRomCurve3): TrackGate {
  const point = curve.getPointAt(progress);
  const tangent = curve.getTangentAt(progress).setY(0).normalize();
  return {
    index,
    kind,
    label,
    progress,
    center: { x: point.x, y: point.y, z: point.z },
    forward: { x: tangent.x, z: tangent.z },
  };
}

const gateCurve = createTrackCurve();

export const TRACK_GATES: readonly TrackGate[] = [
  makeGate(0, 'start', 0, 'START / FINISH', gateCurve),
  ...CIRCUIT_CONFIG.checkpointProgress.map((progress, index) =>
    makeGate(index + 1, 'checkpoint', progress, `CHECKPOINT ${index + 1}`, gateCurve),
  ),
];

export interface CircuitMeshData {
  roadGeometry: THREE.BufferGeometry;
  wallGeometry: THREE.BufferGeometry;
  kerbGeometry: THREE.BufferGeometry;
  colliderVertices: Float32Array;
  colliderIndices: Uint32Array;
  centerline: THREE.Vector3[];
  length: number;
}

function createRoadGeometry(curve: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfWidth = CIRCUIT_CONFIG.roadWidth / 2;

  for (let index = 0; index <= CIRCUIT_CONFIG.sampleCount; index += 1) {
    const progress = index / CIRCUIT_CONFIG.sampleCount;
    const center = curve.getPointAt(progress);
    const tangent = curve.getTangentAt(progress).setY(0).normalize();
    const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
    const left = center.clone().addScaledVector(lateral, -halfWidth);
    const right = center.clone().addScaledVector(lateral, halfWidth);

    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, progress * 12, 1, progress * 12);
  }

  for (let index = 0; index < CIRCUIT_CONFIG.sampleCount; index += 1) {
    const left = index * 2;
    const right = left + 1;
    const nextLeft = left + 2;
    const nextRight = left + 3;
    // Winding is upward-facing for a horizontal road surface.
    indices.push(left, nextLeft, right, right, nextLeft, nextRight);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function createWallGeometry(curve: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const halfWidth = CIRCUIT_CONFIG.roadWidth / 2;
  const innerOffset = halfWidth - 0.04;
  const outerOffset = halfWidth + CIRCUIT_CONFIG.wallThickness;

  for (const side of [-1, 1]) {
    const baseVertex = positions.length / 3;

    for (let index = 0; index <= CIRCUIT_CONFIG.sampleCount; index += 1) {
      const progress = index / CIRCUIT_CONFIG.sampleCount;
      const center = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).setY(0).normalize();
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const inner = center.clone().addScaledVector(lateral, side * innerOffset);
      const outer = center.clone().addScaledVector(lateral, side * outerOffset);

      positions.push(
        inner.x, 0.045, inner.z,
        outer.x, 0.045, outer.z,
        inner.x, CIRCUIT_CONFIG.wallHeight, inner.z,
        outer.x, CIRCUIT_CONFIG.wallHeight, outer.z,
      );
    }

    for (let index = 0; index < CIRCUIT_CONFIG.sampleCount; index += 1) {
      const current = baseVertex + index * 4;
      const next = current + 4;
      const innerBottom = current;
      const outerBottom = current + 1;
      const innerTop = current + 2;
      const outerTop = current + 3;
      const nextInnerBottom = next;
      const nextOuterBottom = next + 1;
      const nextInnerTop = next + 2;
      const nextOuterTop = next + 3;

      // Inner face, outer face and wall top. Double-sided rendering handles both approach directions.
      indices.push(
        innerBottom, nextInnerBottom, innerTop,
        innerTop, nextInnerBottom, nextInnerTop,
        outerBottom, outerTop, nextOuterBottom,
        outerTop, nextOuterTop, nextOuterBottom,
        innerTop, nextInnerTop, outerTop,
        outerTop, nextInnerTop, nextOuterTop,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}


function createKerbGeometry(curve: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const halfWidth = CIRCUIT_CONFIG.roadWidth / 2;
  const stripeColors = [new THREE.Color('#d8d0c2'), new THREE.Color('#c95366')];

  for (const side of [-1, 1]) {
    const baseVertex = positions.length / 3;
    for (let index = 0; index <= CIRCUIT_CONFIG.sampleCount; index += 1) {
      const progress = index / CIRCUIT_CONFIG.sampleCount;
      const center = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).setY(0).normalize();
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const inner = center.clone().addScaledVector(lateral, side * (halfWidth - 0.82));
      const outer = center.clone().addScaledVector(lateral, side * (halfWidth - 0.18));
      const stripe = stripeColors[Math.floor(index / 5) % 2]!;
      positions.push(
        inner.x, 0.045, inner.z,
        outer.x, 0.045, outer.z,
        inner.x, 0.115, inner.z,
        outer.x, 0.075, outer.z,
      );
      for (let vertex = 0; vertex < 4; vertex += 1) colors.push(stripe.r, stripe.g, stripe.b);
    }

    for (let index = 0; index < CIRCUIT_CONFIG.sampleCount; index += 1) {
      const current = baseVertex + index * 4;
      const next = current + 4;
      const innerTop = current + 2;
      const outerTop = current + 3;
      const nextInnerTop = next + 2;
      const nextOuterTop = next + 3;
      const outerBottom = current + 1;
      const nextOuterBottom = next + 1;
      indices.push(
        innerTop, nextInnerTop, outerTop,
        outerTop, nextInnerTop, nextOuterTop,
        outerBottom, outerTop, nextOuterBottom,
        outerTop, nextOuterTop, nextOuterBottom,
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createCircuitMeshData(): CircuitMeshData {
  const curve = createTrackCurve();
  const roadGeometry = createRoadGeometry(curve);
  const wallGeometry = createWallGeometry(curve);
  const kerbGeometry = createKerbGeometry(curve);
  const roadPositions = roadGeometry.getAttribute('position').array as Float32Array;
  const wallPositions = wallGeometry.getAttribute('position').array as Float32Array;
  const kerbPositions = kerbGeometry.getAttribute('position').array as Float32Array;
  const roadIndices = roadGeometry.index?.array as Uint32Array | Uint16Array;
  const wallIndices = wallGeometry.index?.array as Uint32Array | Uint16Array;
  const kerbIndices = kerbGeometry.index?.array as Uint32Array | Uint16Array;
  const roadVertexCount = roadPositions.length / 3;
  const wallVertexCount = wallPositions.length / 3;

  const colliderVertices = new Float32Array(roadPositions.length + wallPositions.length + kerbPositions.length);
  colliderVertices.set(roadPositions, 0);
  colliderVertices.set(wallPositions, roadPositions.length);
  colliderVertices.set(kerbPositions, roadPositions.length + wallPositions.length);

  const colliderIndices = new Uint32Array(roadIndices.length + wallIndices.length + kerbIndices.length);
  colliderIndices.set(roadIndices, 0);
  for (let index = 0; index < wallIndices.length; index += 1) {
    colliderIndices[roadIndices.length + index] = (wallIndices[index] ?? 0) + roadVertexCount;
  }
  for (let index = 0; index < kerbIndices.length; index += 1) {
    colliderIndices[roadIndices.length + wallIndices.length + index] =
      (kerbIndices[index] ?? 0) + roadVertexCount + wallVertexCount;
  }

  return {
    roadGeometry,
    wallGeometry,
    kerbGeometry,
    colliderVertices,
    colliderIndices,
    centerline: curve.getSpacedPoints(CIRCUIT_CONFIG.sampleCount).slice(0, CIRCUIT_CONFIG.sampleCount),
    length: curve.getLength(),
  };
}

export function didCrossTrackGate(
  previous: { x: number; z: number },
  current: { x: number; z: number },
  gate: TrackGate,
  maximumLateralDistance = CIRCUIT_CONFIG.roadWidth / 2 + CIRCUIT_CONFIG.gateLateralTolerance,
): boolean {
  const previousOffsetX = previous.x - gate.center.x;
  const previousOffsetZ = previous.z - gate.center.z;
  const currentOffsetX = current.x - gate.center.x;
  const currentOffsetZ = current.z - gate.center.z;

  const previousDistance = previousOffsetX * gate.forward.x + previousOffsetZ * gate.forward.z;
  const currentDistance = currentOffsetX * gate.forward.x + currentOffsetZ * gate.forward.z;

  if (!(previousDistance <= 0 && currentDistance > 0)) return false;

  const distanceDelta = previousDistance - currentDistance;
  if (Math.abs(distanceDelta) <= Number.EPSILON) return false;

  // Evaluate the actual crossing point so fast frame movement does not distort lateral validation.
  const crossingAlpha = Math.min(1, Math.max(0, previousDistance / distanceDelta));
  const crossingX = previous.x + (current.x - previous.x) * crossingAlpha;
  const crossingZ = previous.z + (current.z - previous.z) * crossingAlpha;
  const crossingOffsetX = crossingX - gate.center.x;
  const crossingOffsetZ = crossingZ - gate.center.z;

  const lateralX = gate.forward.z;
  const lateralZ = -gate.forward.x;
  const lateralDistance = Math.abs(crossingOffsetX * lateralX + crossingOffsetZ * lateralZ);
  return lateralDistance <= maximumLateralDistance;
}
