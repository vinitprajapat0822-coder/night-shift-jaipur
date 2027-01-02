import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface WheelVisualProps {
  radius: number;
  width: number;
}

const SPOKE_GEOMETRY = new THREE.BoxGeometry(0.042, 0.16, 0.045);

export function WheelVisual({ radius, width }: WheelVisualProps) {
  const spokesRef = useRef<THREE.InstancedMesh>(null);
  const spokeMatrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    for (let index = 0; index < 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2;
      dummy.position.set(0, Math.cos(angle) * radius * 0.36, Math.sin(angle) * radius * 0.36);
      dummy.rotation.set(angle, 0, 0);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
    return matrices;
  }, [radius]);

  useLayoutEffect(() => {
    const mesh = spokesRef.current;
    if (!mesh) return;
    spokeMatrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spokeMatrices]);

  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, width, 36, 1]} />
        <meshStandardMaterial color="#080b10" roughness={0.96} metalness={0.015} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.64, radius * 0.64, width * 0.76, 32]} />
        <meshStandardMaterial color="#6f7f91" roughness={0.26} metalness={0.88} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * width * 0.42, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[radius * 0.57, 0.012, 6, 32]} />
          <meshStandardMaterial color="#c0d0df" roughness={0.22} metalness={0.94} />
        </mesh>
      ))}
      <instancedMesh ref={spokesRef} args={[SPOKE_GEOMETRY, undefined, 5]}>
        <meshStandardMaterial color="#c4cfdb" roughness={0.24} metalness={0.92} />
      </instancedMesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.17, radius * 0.17, width + 0.014, 20]} />
        <meshStandardMaterial color="#263343" roughness={0.28} metalness={0.9} />
      </mesh>
      <mesh position={[width * 0.3, radius * 0.2, radius * 0.28]}>
        <boxGeometry args={[width * 0.28, radius * 0.38, radius * 0.28]} />
        <meshStandardMaterial color="#a43c4a" roughness={0.48} metalness={0.52} />
      </mesh>
    </group>
  );
}
