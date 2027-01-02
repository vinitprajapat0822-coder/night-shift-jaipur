import { useMemo } from 'react';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { CIRCUIT, CIRCUIT_GATES, createTrackCollisionSegments, sampleCircuit } from '../../racing/circuit';

function createRoadGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const count = CIRCUIT.renderSegments;
  for (let index = 0; index < count; index += 1) {
    const point = sampleCircuit((index / count) * Math.PI * 2);
    positions.push(
      point.x - point.nx * CIRCUIT.roadHalfWidth, 0.012, point.z - point.nz * CIRCUIT.roadHalfWidth,
      point.x + point.nx * CIRCUIT.roadHalfWidth, 0.012, point.z + point.nz * CIRCUIT.roadHalfWidth,
    );
    const v = (index / count) * 7;
    uvs.push(0, v, 1, v);
  }
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count;
    const a = index * 2;
    const b = a + 1;
    const c = next * 2;
    const d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createCurbGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const count = CIRCUIT.renderSegments;
  const inner = side * (CIRCUIT.roadHalfWidth - CIRCUIT.curbWidth);
  const outer = side * CIRCUIT.roadHalfWidth;
  const white = new THREE.Color('#e8edf5');
  const pink = new THREE.Color('#e43d72');
  for (let index = 0; index < count; index += 1) {
    const point = sampleCircuit((index / count) * Math.PI * 2);
    const color = index % 8 < 4 ? white : pink;
    positions.push(
      point.x + point.nx * inner, 0.035, point.z + point.nz * inner,
      point.x + point.nx * outer, 0.035, point.z + point.nz * outer,
    );
    for (let vertex = 0; vertex < 2; vertex += 1) colors.push(color.r, color.g, color.b);
  }
  for (let index = 0; index < count; index += 1) {
    const next = (index + 1) % count;
    const a = index * 2;
    const b = a + 1;
    const c = next * 2;
    const d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createBarrierGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [];
  const indices: number[] = [];
  const count = CIRCUIT.renderSegments;
  for (const side of [-1, 1] as const) {
    const base = positions.length / 3;
    for (let index = 0; index < count; index += 1) {
      const point = sampleCircuit((index / count) * Math.PI * 2);
      const offset = side * CIRCUIT.barrierOffset;
      const x = point.x + point.nx * offset;
      const z = point.z + point.nz * offset;
      positions.push(x, 0.02, z, x, CIRCUIT.barrierHeight, z);
    }
    for (let index = 0; index < count; index += 1) {
      const next = (index + 1) % count;
      const a = base + index * 2;
      const b = a + 1;
      const c = base + next * 2;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const GATE_COLORS = ['#00d9ff', '#a34cff', '#ffad72', '#53f5be'] as const;

function GateMarkers() {
  return (
    <group>
      {CIRCUIT_GATES.slice(0, 4).map((gate, index) => {
        const color = GATE_COLORS[index] ?? '#00d9ff';
        return (
          <group key={gate.id} position={[gate.x, 0, gate.z]} rotation={[0, Math.atan2(gate.tx, gate.tz), 0]}>
            <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[CIRCUIT.roadWidth, 0.28]} />
              <meshBasicMaterial color={color} transparent opacity={index === 0 ? 0.9 : 0.48} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * (CIRCUIT.roadHalfWidth - 0.2), 0.72, 0]} castShadow>
                <boxGeometry args={[0.22, 1.44, 0.22]} />
                <meshStandardMaterial color="#111a2a" metalness={0.72} roughness={0.28} emissive={color} emissiveIntensity={0.5} />
              </mesh>
            ))}
            <mesh position={[0, 1.43, 0]} castShadow>
              <boxGeometry args={[CIRCUIT.roadWidth - 0.25, 0.16, 0.18]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={index === 0 ? 1.6 : 0.9} metalness={0.45} roughness={0.22} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function CircuitTrack() {
  const roadGeometry = useMemo(createRoadGeometry, []);
  const leftCurb = useMemo(() => createCurbGeometry(-1), []);
  const rightCurb = useMemo(() => createCurbGeometry(1), []);
  const barrierGeometry = useMemo(createBarrierGeometry, []);
  const collisionSegments = useMemo(() => createTrackCollisionSegments(CIRCUIT.collisionSegments), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, CIRCUIT.centerZ]} receiveShadow>
        <planeGeometry args={[116, 126]} />
        <meshStandardMaterial color="#161e25" roughness={0.97} metalness={0.02} />
      </mesh>
      <mesh geometry={roadGeometry} receiveShadow>
        <meshPhysicalMaterial color="#222831" roughness={0.3} metalness={0.1} clearcoat={0.78} clearcoatRoughness={0.14} envMapIntensity={1.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={leftCurb} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.06} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rightCurb} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} metalness={0.06} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={barrierGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#273447" metalness={0.68} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <GateMarkers />
      <RigidBody type="fixed" colliders={false}>
        {collisionSegments.map((segment, index) => (
          <group key={index}>
            <CuboidCollider
              args={[CIRCUIT.roadHalfWidth, 0.18, segment.halfLength]}
              position={[segment.x, -0.18, segment.z]}
              rotation={[0, segment.yaw, 0]}
              friction={1.45}
              restitution={0}
            />
            {([-1, 1] as const).map((side) => (
              <CuboidCollider
                key={side}
                args={[CIRCUIT.barrierThickness / 2, CIRCUIT.barrierHeight / 2, segment.halfLength]}
                position={[
                  segment.x + segment.nx * CIRCUIT.barrierOffset * side,
                  CIRCUIT.barrierHeight / 2,
                  segment.z + segment.nz * CIRCUIT.barrierOffset * side,
                ]}
                rotation={[0, segment.yaw, 0]}
                friction={0.8}
                restitution={0.05}
              />
            ))}
          </group>
        ))}
      </RigidBody>
    </group>
  );
}
