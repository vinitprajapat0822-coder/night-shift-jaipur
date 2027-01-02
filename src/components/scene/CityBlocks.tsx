import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NIGHT_SHIFT_PINK_CITY } from '../../config/nightShiftTheme';

interface CityBlocksProps { count: number }

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function CityBlocks({ count }: CityBlocksProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const values: THREE.Matrix4[] = [];
    const perSide = Math.max(1, Math.ceil(count / 4));

    for (let index = 0; index < count; index += 1) {
      const side = index % 4;
      const sequence = Math.floor(index / 4);
      const progress = sequence / Math.max(1, perSide - 1);
      const jitter = seeded(index, 1) * 7;
      let x = 0;
      let z = 0;

      if (side === 0) {
        x = -25 - jitter;
        z = -39 + progress * 50;
      } else if (side === 1) {
        x = 25 + jitter;
        z = -39 + progress * 50;
      } else if (side === 2) {
        x = -21 + progress * 42;
        z = 15 + jitter;
      } else {
        x = -21 + progress * 42;
        z = -43 - jitter;
      }

      const height = 3 + seeded(index, 2) * 13;
      const width = 2.2 + seeded(index, 3) * 4.2;
      const depthSize = 2.2 + seeded(index, 4) * 3.2;
      dummy.position.set(x, height / 2 - 0.05, z);
      dummy.scale.set(width, height, depthSize);
      dummy.rotation.y = (seeded(index, 5) - 0.5) * 0.12;
      dummy.updateMatrix();
      values.push(dummy.matrix.clone());
    }
    return values;
  }, [count]);

  useLayoutEffect(() => {
    if (!meshRef.current) return;
    matrices.forEach((matrix, index) => meshRef.current?.setMatrixAt(index, matrix));
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [matrices]);

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow frustumCulled>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={NIGHT_SHIFT_PINK_CITY.skyTop} roughness={0.74} metalness={0.28} />
      </instancedMesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 5.6, 0, -8]}>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 5, 8]} />
            <meshStandardMaterial color="#252b3b" metalness={0.72} roughness={0.34} />
          </mesh>
          <mesh position={[0, 4.9, 0]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <meshBasicMaterial color={side < 0 ? NIGHT_SHIFT_PINK_CITY.cyanAccent : NIGHT_SHIFT_PINK_CITY.warmPractical} />
          </mesh>
          <pointLight position={[0, 4.8, 0]} color={side < 0 ? NIGHT_SHIFT_PINK_CITY.cyanAccent : NIGHT_SHIFT_PINK_CITY.warmPractical} intensity={7} distance={10} />
        </group>
      ))}
    </group>
  );
}
