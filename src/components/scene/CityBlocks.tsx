import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NIGHT_SHIFT_PINK_CITY } from '../../config/nightShiftTheme';
import { CIRCUIT_CONFIG, createTrackCurve } from '../../track/trackGeometry';

interface CityBlocksProps { count: number }

interface LampPlacement {
  x: number;
  z: number;
  accent: string;
}

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function CityBlocks({ count }: CityBlocksProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const scenery = useMemo(() => {
    const curve = createTrackCurve();
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];

    for (let index = 0; index < count; index += 1) {
      const progress = seeded(index, 1);
      const center = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).setY(0).normalize();
      const side = index % 2 === 0 ? -1 : 1;
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const offset = CIRCUIT_CONFIG.roadWidth / 2 + 8 + seeded(index, 2) * 11;
      const height = 4 + seeded(index, 3) * 15;
      const width = 2.4 + seeded(index, 4) * 4.8;
      const depth = 2.4 + seeded(index, 5) * 4.4;

      dummy.position.set(
        center.x + lateral.x * side * offset,
        height / 2 - 0.16,
        center.z + lateral.z * side * offset,
      );
      dummy.scale.set(width, height, depth);
      dummy.rotation.y = Math.atan2(tangent.x, tangent.z) + (seeded(index, 6) - 0.5) * 0.2;
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }

    const lamps: LampPlacement[] = [];
    for (let index = 0; index < 8; index += 1) {
      const center = curve.getPointAt((index + 0.5) / 8);
      const tangent = curve.getTangentAt((index + 0.5) / 8).setY(0).normalize();
      const side = index % 2 === 0 ? -1 : 1;
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const offset = CIRCUIT_CONFIG.roadWidth / 2 + 2.3;
      lamps.push({
        x: center.x + lateral.x * side * offset,
        z: center.z + lateral.z * side * offset,
        accent: side < 0 ? NIGHT_SHIFT_PINK_CITY.cyanAccent : NIGHT_SHIFT_PINK_CITY.warmPractical,
      });
    }

    return { matrices, lamps };
  }, [count]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    scenery.matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [scenery]);

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow frustumCulled>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={NIGHT_SHIFT_PINK_CITY.skyTop} roughness={0.74} metalness={0.28} />
      </instancedMesh>

      {scenery.lamps.map((lamp, index) => (
        <group key={index} position={[lamp.x, 0, lamp.z]}>
          <mesh position={[0, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.085, 4, 8]} />
            <meshStandardMaterial color="#30394b" metalness={0.72} roughness={0.34} />
          </mesh>
          <mesh position={[0, 4.05, 0]}>
            <boxGeometry args={[0.34, 0.13, 0.56]} />
            <meshStandardMaterial color={lamp.accent} emissive={lamp.accent} emissiveIntensity={1.2} />
          </mesh>
          <pointLight position={[0, 3.95, 0]} color={lamp.accent} intensity={5.5} distance={14} />
        </group>
      ))}
    </group>
  );
}
