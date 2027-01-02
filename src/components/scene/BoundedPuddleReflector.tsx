import { useEffect, useMemo, useRef } from 'react';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as THREE from 'three';

interface BoundedPuddleReflectorProps {
  resolution: number;
  active: boolean;
  updateIntervalMs: number;
}

export function BoundedPuddleReflector({ resolution, updateIntervalMs, active }: BoundedPuddleReflectorProps) {
  const activeRef = useRef(active);
  activeRef.current = active;
  const reflector = useMemo(() => {
    const instance = new Reflector(
    new THREE.PlaneGeometry(5.2, 2.4),
    {
      clipBias: 0.002,
      textureWidth: resolution,
      textureHeight: resolution,
      color: 0x61798e,
    },
    );
    const renderReflection = instance.onBeforeRender.bind(instance);
    let lastUpdateAt = 0;
    instance.onBeforeRender = (...args) => {
      if (!activeRef.current) return;
      const now = performance.now();
      if (now - lastUpdateAt < updateIntervalMs) return;
      lastUpdateAt = now;
      renderReflection(...args);
    };
    return instance;
  }, [resolution, updateIntervalMs]);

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
