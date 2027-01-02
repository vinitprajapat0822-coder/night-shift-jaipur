import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';

interface TireSprayParticlesProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  count: number;
  active: boolean;
  reducedMotion: boolean;
}

interface SprayBuffers {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
}

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const VERTEX_SHADER = `
uniform float uTime;
uniform float uSpeed;
attribute float aSide;
attribute float aPhase;
attribute float aJitter;
varying float vOpacity;

void main() {
  float age = fract(aPhase + uTime * 1.45) * 0.48;
  float speedGate = smoothstep(1.8, 8.0, uSpeed);
  vec3 localPosition = position;
  localPosition.x += aSide * (age * 0.72) + aJitter * age * 0.24;
  localPosition.y += age * (0.82 + aJitter * 0.18) - 2.0 * age * age;
  localPosition.z -= age * (1.1 + uSpeed * 0.1);

  vec4 viewPosition = modelViewMatrix * vec4(localPosition, 1.0);
  float viewDepth = max(0.1, -viewPosition.z);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = clamp(3.1 * (15.0 / viewDepth), 1.0, 4.2);
  float fadeIn = smoothstep(0.0, 0.07, age);
  float fadeOut = 1.0 - smoothstep(0.31, 0.48, age);
  vOpacity = speedGate * fadeIn * fadeOut * 0.34;
}
`;

const FRAGMENT_SHADER = `
varying float vOpacity;
void main() {
  float edge = length((gl_PointCoord - 0.5) * vec2(2.0, 1.25));
  float alpha = (1.0 - smoothstep(0.32, 0.52, edge)) * vOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(0.42, 0.64, 0.78, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function TireSprayParticles({ bodyRef, count, active, reducedMotion }: TireSprayParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const buffers = useMemo<SprayBuffers>(() => {
    const positions = new Float32Array(count * 3);
    const sides = new Float32Array(count);
    const phases = new Float32Array(count);
    const jitters = new Float32Array(count);

    for (let index = 0; index < count; index += 1) {
      const side = index % 2 === 0 ? -1 : 1;
      positions[index * 3] = side * (0.76 + seeded(index, 1) * 0.08);
      positions[index * 3 + 1] = -0.12 + seeded(index, 2) * 0.1;
      positions[index * 3 + 2] = -1.02 - seeded(index, 3) * 0.12;
      sides[index] = side;
      phases[index] = seeded(index, 4);
      jitters[index] = seeded(index, 5) * 2 - 1;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('aSide', new THREE.BufferAttribute(sides, 1).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1).setUsage(THREE.StaticDrawUsage));
    geometry.setAttribute('aJitter', new THREE.BufferAttribute(jitters, 1).setUsage(THREE.StaticDrawUsage));
    geometry.computeBoundingSphere();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 0 },
      },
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
    const body = bodyRef.current;
    if (!points || !body) return;

    const translation = body.translation();
    const rotation = body.rotation();
    const velocity = body.linvel();
    points.position.set(translation.x, translation.y, translation.z);
    points.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
    buffers.material.uniforms.uTime!.value = Number(buffers.material.uniforms.uTime!.value) + Math.min(delta, 0.05);
    buffers.material.uniforms.uSpeed!.value = Math.sqrt(
      velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z,
    );
  });

  return (
    <points
      ref={pointsRef}
      geometry={buffers.geometry}
      material={buffers.material}
      frustumCulled={false}
      visible={!reducedMotion}
    />
  );
}
