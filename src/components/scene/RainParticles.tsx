import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';

interface RainParticlesProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  count: number;
  active: boolean;
  reducedMotion: boolean;
}

interface RainBuffers {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  fallSpeeds: Float32Array;
}

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function RainParticles({ bodyRef, count, active, reducedMotion }: RainParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const buffers = useMemo<RainBuffers>(() => {
    const positions = new Float32Array(count * 3);
    const fallSpeeds = new Float32Array(count);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (seeded(index, 1) - 0.5) * 34;
      positions[index * 3 + 1] = seeded(index, 2) * 18;
      positions[index * 3 + 2] = (seeded(index, 3) - 0.5) * 34;
      fallSpeeds[index] = 8 + seeded(index, 4) * 7;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.computeBoundingSphere();
    return { geometry, positions, fallSpeeds };
  }, [count]);

  useEffect(() => () => buffers.geometry.dispose(), [buffers]);

  useFrame((_, delta) => {
    if (!active || reducedMotion) return;
    const points = pointsRef.current;
    if (!points) return;
    const translation = bodyRef.current?.translation();
    if (translation) points.position.set(translation.x, Math.max(1, translation.y), translation.z);

    const step = Math.min(delta, 0.05);
    const timeBucket = Math.floor(performance.now() / 1500);
    for (let index = 0; index < count; index += 1) {
      const offset = index * 3;
      buffers.positions[offset + 1] = (buffers.positions[offset + 1] ?? 0) - (buffers.fallSpeeds[index] ?? 10) * step;
      buffers.positions[offset] = (buffers.positions[offset] ?? 0) + step * 1.1;
      if ((buffers.positions[offset + 1] ?? 0) < -1) {
        buffers.positions[offset + 1] = 12 + seeded(index, timeBucket + 6) * 8;
        buffers.positions[offset] = (seeded(index, timeBucket + 8) - 0.5) * 34;
        buffers.positions[offset + 2] = (seeded(index, timeBucket + 9) - 0.5) * 34;
      }
    }
    const attribute = buffers.geometry.getAttribute('position') as THREE.BufferAttribute;
    attribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={buffers.geometry} frustumCulled={false} visible={!reducedMotion}>
      <pointsMaterial
        color="#b9eaff"
        size={0.045}
        sizeAttenuation
        transparent
        opacity={0.28}
        depthWrite={false}
      />
    </points>
  );
}
