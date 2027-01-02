import { useEffect, useMemo } from 'react';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as THREE from 'three';

interface BoundedPuddleReflectorProps {
  resolution: number;
  active: boolean;
}

export function BoundedPuddleReflector({ resolution, active }: BoundedPuddleReflectorProps) {
  const reflector = useMemo(() => new Reflector(
    new THREE.PlaneGeometry(5.2, 2.4),
    {
      clipBias: 0.002,
      textureWidth: resolution,
      textureHeight: resolution,
      color: 0x61798e,
    },
  ), [resolution]);

  useEffect(() => () => reflector.dispose(), [reflector]);

  return (
    <primitive
      object={reflector}
      visible={active}
      position={[16.1, 0.064, 20.4]}
      rotation={[-Math.PI / 2, 0, -0.18]}
    />
  );
}
