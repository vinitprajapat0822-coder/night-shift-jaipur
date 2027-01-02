import { useEffect, useMemo } from 'react';
import { RigidBody, TrimeshCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { CIRCUIT_CONFIG, createCircuitMeshData, TRACK_GATES, type TrackGate } from '../../track/trackGeometry';
import { createAsphaltTextures, disposeAsphaltTextures } from '../../materials/asphaltTextures';

function GateVisual({ gate }: { gate: TrackGate }) {
  const heading = Math.atan2(gate.forward.x, gate.forward.z);
  const isStart = gate.kind === 'start';
  const accent = isStart ? '#69eaff' : gate.index % 2 === 0 ? '#b58cff' : '#ffb66b';
  const tiles = 14;

  return (
    <group position={[gate.center.x, 0, gate.center.z]} rotation={[0, heading, 0]}>
      <mesh position={[-CIRCUIT_CONFIG.roadWidth / 2 - 0.5, 1.35, 0]} castShadow>
        <boxGeometry args={[0.22, 2.7, 0.34]} />
        <meshPhysicalMaterial color="#202c40" metalness={0.72} roughness={0.26} clearcoat={0.7} emissive={accent} emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[CIRCUIT_CONFIG.roadWidth / 2 + 0.5, 1.35, 0]} castShadow>
        <boxGeometry args={[0.22, 2.7, 0.34]} />
        <meshPhysicalMaterial color="#202c40" metalness={0.72} roughness={0.26} clearcoat={0.7} emissive={accent} emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 2.72, 0]} castShadow>
        <boxGeometry args={[CIRCUIT_CONFIG.roadWidth + 1.25, 0.2, 0.38]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={isStart ? 1.5 : 0.75} metalness={0.35} roughness={0.3} />
      </mesh>
      {isStart ? (
        <group position={[0, 0.055, 0]}>
          {Array.from({ length: tiles }, (_, index) => (
            <mesh key={index} position={[-CIRCUIT_CONFIG.roadWidth / 2 + (index + 0.5) * CIRCUIT_CONFIG.roadWidth / tiles, 0, 0]}>
              <boxGeometry args={[CIRCUIT_CONFIG.roadWidth / tiles, 0.025, 0.48]} />
              <meshBasicMaterial color={index % 2 === 0 ? '#f0f4ff' : '#101522'} />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh position={[0, 0.055, 0]}>
          <boxGeometry args={[CIRCUIT_CONFIG.roadWidth, 0.025, 0.16]} />
          <meshBasicMaterial color={accent} transparent opacity={0.8} />
        </mesh>
      )}
    </group>
  );
}

export function CircuitTrack() {
  const data = useMemo(() => createCircuitMeshData(), []);
  const textures = useMemo(() => createAsphaltTextures(256), []);
  useEffect(() => {
    textures.albedo.repeat.set(1.4, 10);
    textures.roughness.repeat.set(1.4, 10);
    textures.normal.repeat.set(1.4, 10);
    return () => {
      data.roadGeometry.dispose();
      data.wallGeometry.dispose();
      data.kerbGeometry.dispose();
      disposeAsphaltTextures(textures);
    };
  }, [data, textures]);

  return (
    <>
      <mesh geometry={data.roadGeometry} receiveShadow>
        <meshPhysicalMaterial
          color="#ffffff"
          map={textures.albedo}
          roughnessMap={textures.roughness}
          normalMap={textures.normal}
          normalScale={[0.18, 0.18]}
          roughness={0.78}
          metalness={0.1}
          clearcoat={0.2}
          clearcoatRoughness={0.56}
          side={THREE.DoubleSide}
          envMapIntensity={0.95}
        />
      </mesh>
      <mesh geometry={data.kerbGeometry} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.72} metalness={0.02} />
      </mesh>
      <mesh geometry={data.wallGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#414b5c"
          roughness={0.38}
          metalness={0.54}
          clearcoat={0.6}
          clearcoatRoughness={0.24}
          side={THREE.DoubleSide}
        />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider args={[data.colliderVertices, data.colliderIndices]} friction={1.05} restitution={0.02} />
      </RigidBody>

      {TRACK_GATES.map((gate) => <GateVisual key={gate.index} gate={gate} />)}
    </>
  );
}
