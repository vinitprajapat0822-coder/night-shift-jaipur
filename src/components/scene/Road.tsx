import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createAsphaltTextures, disposeAsphaltTextures } from '../../materials/asphaltTextures';

export function Road() {
  const textures = useMemo(() => createAsphaltTextures(128), []);
  useEffect(() => () => disposeAsphaltTextures(textures), [textures]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshPhysicalMaterial
          color="#ffffff"
          map={textures.albedo}
          roughnessMap={textures.roughness}
          normalMap={textures.normal}
          normalScale={new THREE.Vector2(0.24, 0.24)}
          roughness={0.88}
          metalness={0.08}
          clearcoat={0.12}
          clearcoatRoughness={0.72}
        />
      </mesh>
      <gridHelper args={[180, 90, '#25324a', '#172234']} position={[0, -0.205, 0]} />
    </group>
  );
}
