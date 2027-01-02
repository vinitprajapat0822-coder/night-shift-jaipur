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
    for (let index = 0; index < count; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      const depth = -25 + (index % Math.ceil(count / 2)) * 3.1;
      const x = side * (7.5 + seeded(index, 1) * 10);
      const height = 3 + seeded(index, 2) * 13;
      const width = 1.8 + seeded(index, 3) * 3.8;
      const depthSize = 1.8 + seeded(index, 4) * 3;
      dummy.position.set(x, height / 2 - 0.05, depth);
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
