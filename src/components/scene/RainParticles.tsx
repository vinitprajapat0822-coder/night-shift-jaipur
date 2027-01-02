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
  material: THREE.ShaderMaterial;
}

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const VERTEX_SHADER = `
uniform float uTime;
attribute float aFallSpeed;
varying float vDepthFade;
void main() {
  vec3 localPosition = position;
  localPosition.y = mod(position.y - uTime * aFallSpeed + 22.0, 22.0) - 2.0;
  localPosition.x = mod(position.x + uTime * 0.24 + 34.0, 34.0) - 17.0;
  vec4 viewPosition = modelViewMatrix * vec4(localPosition, 1.0);
  float viewDepth = max(0.1, -viewPosition.z);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = clamp(2.4 * (16.0 / viewDepth), 1.0, 3.6);
  vDepthFade = 1.0 - smoothstep(19.0, 36.0, viewDepth);
}
`;

const FRAGMENT_SHADER = `
varying float vDepthFade;
void main() {
  vec2 droplet = (gl_PointCoord - 0.5) * vec2(2.7, 0.62);
  float edge = length(droplet);
  float alpha = (1.0 - smoothstep(0.36, 0.5, edge)) * 0.26 * vDepthFade;
  if (alpha < 0.008) discard;
  gl_FragColor = vec4(0.46, 0.72, 0.94, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function RainParticles({ bodyRef, count, active, reducedMotion }: RainParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const buffers = useMemo<RainBuffers>(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (seeded(index, 1) - 0.5) * 34;
      positions[index * 3 + 1] = seeded(index, 2) * 20;
      positions[index * 3 + 2] = (seeded(index, 3) - 0.5) * 34;
      speeds[index] = 7 + seeded(index, 4) * 8;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('aFallSpeed', new THREE.BufferAttribute(speeds, 1).setUsage(THREE.StaticDrawUsage));
    geometry.computeBoundingSphere();
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      toneMapped: true,
    });
    return { geometry, material };
  }, [count]);

  useEffect(() => () => {
    buffers.geometry.dispose();
    buffers.material.dispose();
  }, [buffers]);

  useFrame((_, delta) => {
    if (!active || reducedMotion) return;
    const points = pointsRef.current;
    if (!points) return;
    const translation = bodyRef.current?.translation();
    if (translation) points.position.set(translation.x, Math.max(1, translation.y), translation.z);
    const timeUniform = buffers.material.uniforms.uTime;
    if (timeUniform) timeUniform.value = Number(timeUniform.value) + Math.min(delta, 0.05);
  });

  return (
    <points ref={pointsRef} geometry={buffers.geometry} material={buffers.material} frustumCulled={false} visible={!reducedMotion} />
  );
}
