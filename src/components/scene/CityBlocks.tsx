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
  const windowsRef = useRef<THREE.InstancedMesh>(null);
  const scenery = useMemo(() => {
    const curve = createTrackCurve();
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    const windowMatrices: THREE.Matrix4[] = [];
    const windowColors: THREE.Color[] = [];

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

      const buildingPosition = new THREE.Vector3(
        center.x + lateral.x * side * offset,
        height / 2 - 0.16,
        center.z + lateral.z * side * offset,
      );
      const towardRoad = new THREE.Vector3(center.x - buildingPosition.x, 0, center.z - buildingPosition.z).normalize();
      const facadeYaw = Math.atan2(towardRoad.x, towardRoad.z);
      dummy.position.copy(buildingPosition);
      dummy.scale.set(width, height, depth);
      dummy.rotation.y = facadeYaw + (seeded(index, 6) - 0.5) * 0.08;
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      const facadeRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dummy.rotation.y, 0));
      const facadeRight = new THREE.Vector3(1, 0, 0).applyQuaternion(facadeRotation);
      const facadeNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(facadeRotation);
      const columns = width >= 4.6 ? 3 : 2;
      const rows = Math.max(1, Math.min(5, Math.floor((height - 1.2) / 2.8)));
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const horizontal = (column - (columns - 1) / 2) * Math.min(0.78, width / (columns + 1));
          const windowPosition = buildingPosition.clone()
            .addScaledVector(facadeRight, horizontal)
            .addScaledVector(facadeNormal, depth / 2 + 0.018);
          windowPosition.y = -0.16 + 1.15 + row * Math.min(2.55, (height - 2.2) / Math.max(1, rows - 1));
          const windowScale = new THREE.Vector3(1, 1, 1);
          const matrix = new THREE.Matrix4().compose(windowPosition, facadeRotation, windowScale);
          windowMatrices.push(matrix);
          windowColors.push(seeded(index + row * 13 + column * 31, 7) > 0.78
            ? new THREE.Color('#91dfff')
            : new THREE.Color('#ffd09a'));
        }
      }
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

    return { matrices, windowMatrices, windowColors, lamps };
  }, [count]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (mesh) {
      scenery.matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    const windows = windowsRef.current;
    if (!windows) return;
    scenery.windowMatrices.forEach((matrix, index) => {
      windows.setMatrixAt(index, matrix);
      windows.setColorAt(index, scenery.windowColors[index]!);
    });
    windows.instanceMatrix.needsUpdate = true;
    if (windows.instanceColor) windows.instanceColor.needsUpdate = true;
    windows.computeBoundingSphere();
  }, [scenery]);

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow frustumCulled>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={NIGHT_SHIFT_PINK_CITY.skyTop} roughness={0.74} metalness={0.28} />
      </instancedMesh>

      <instancedMesh
        ref={windowsRef}
        args={[undefined, undefined, scenery.windowMatrices.length]}
        frustumCulled
      >
        <planeGeometry args={[0.42, 0.62]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ffad68"
          emissiveIntensity={0.72}
          roughness={0.48}
          metalness={0}
        />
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
