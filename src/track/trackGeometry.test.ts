import { describe, expect, it } from 'vitest';
import { CIRCUIT_CONFIG, createCircuitMeshData, createTrackCurve, TRACK_GATES } from './trackGeometry';

describe('generated circuit geometry', () => {
  it('builds a closed, measurable centerline from the authored spline', () => {
    const curve = createTrackCurve();
    const mesh = createCircuitMeshData();
    const first = mesh.centerline[0]!;
    const last = mesh.centerline[mesh.centerline.length - 1]!;

    expect(mesh.centerline).toHaveLength(CIRCUIT_CONFIG.sampleCount);
    expect(mesh.length).toBeGreaterThan(160);
    expect(first.distanceTo(last)).toBeLessThan(2);
    expect(curve.closed).toBe(true);

    mesh.roadGeometry.dispose();
    mesh.wallGeometry.dispose();
    mesh.kerbGeometry.dispose();
  });

  it('creates finite road and barrier vertices with non-empty collision buffers', () => {
    const mesh = createCircuitMeshData();
    expect(mesh.roadGeometry.getAttribute('position').count).toBe((CIRCUIT_CONFIG.sampleCount + 1) * 2);
    expect(mesh.wallGeometry.getAttribute('position').count).toBe((CIRCUIT_CONFIG.sampleCount + 1) * 8);
    expect(mesh.colliderVertices.length).toBeGreaterThan(0);
    expect(mesh.colliderIndices.length).toBeGreaterThan(0);
    expect(mesh.kerbGeometry.getAttribute('position').count).toBeGreaterThan(0);
    expect(mesh.kerbGeometry.getAttribute('color').count).toBe(mesh.kerbGeometry.getAttribute('position').count);
    expect(Array.from(mesh.colliderVertices).every(Number.isFinite)).toBe(true);

    mesh.roadGeometry.dispose();
    mesh.wallGeometry.dispose();
    mesh.kerbGeometry.dispose();
  });

  it('keeps every collider index within the merged vertex buffer', () => {
    const mesh = createCircuitMeshData();
    const vertexCount = mesh.colliderVertices.length / 3;
    const largestIndex = mesh.colliderIndices.reduce((maximum, value) => Math.max(maximum, value), 0);

    expect(mesh.colliderIndices.length % 3).toBe(0);
    expect(largestIndex).toBeLessThan(vertexCount);

    mesh.roadGeometry.dispose();
    mesh.wallGeometry.dispose();
    mesh.kerbGeometry.dispose();
  });

  it('starts aligned with the vehicle spawn direction and defines three ordered checkpoints', () => {
    expect(TRACK_GATES).toHaveLength(4);
    expect(TRACK_GATES[0]?.forward.z).toBeGreaterThan(0.8);
    expect(TRACK_GATES.slice(1).map((gate) => gate.index)).toEqual([1, 2, 3]);
    expect(TRACK_GATES.every((gate) => Number.isFinite(gate.center.x) && Number.isFinite(gate.center.z))).toBe(true);
  });
});
