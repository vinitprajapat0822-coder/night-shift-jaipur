import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

interface VehicleVisualProps {
  color: string;
  accent: string;
}

function createVehicleShell(): THREE.ExtrudeGeometry {
  const outline = new THREE.Shape();
  outline.moveTo(0, 1.76);
  outline.bezierCurveTo(0.28, 1.76, 0.58, 1.62, 0.7, 1.28);
  outline.lineTo(0.82, 0.62);
  outline.quadraticCurveTo(0.88, 0.22, 0.84, -0.34);
  outline.lineTo(0.77, -1.28);
  outline.quadraticCurveTo(0.72, -1.64, 0.43, -1.72);
  outline.lineTo(-0.43, -1.72);
  outline.quadraticCurveTo(-0.72, -1.64, -0.77, -1.28);
  outline.lineTo(-0.84, -0.34);
  outline.quadraticCurveTo(-0.88, 0.22, -0.82, 0.62);
  outline.lineTo(-0.7, 1.28);
  outline.bezierCurveTo(-0.58, 1.62, -0.28, 1.76, 0, 1.76);
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.25,
    steps: 1,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.055,
    bevelThickness: 0.035,
    curveSegments: 10,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function VehicleVisual({ color, accent }: VehicleVisualProps) {
  const shell = useMemo(createVehicleShell, []);

  return (
    <group>
      <mesh geometry={shell} position={[0, 0.31, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={color}
          metalness={0.76}
          roughness={0.22}
          clearcoat={1}
          clearcoatRoughness={0.075}
          envMapIntensity={1.4}
        />
      </mesh>

      <RoundedBox args={[1.1, 0.045, 0.78]} radius={0.075} smoothness={4} position={[0, 0.322, 0.98]} castShadow>
        <meshPhysicalMaterial color={color} metalness={0.72} roughness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
      </RoundedBox>
      <RoundedBox args={[1.05, 0.04, 0.42]} radius={0.07} smoothness={4} position={[0, 0.318, -1.31]}>
        <meshPhysicalMaterial color={color} metalness={0.72} roughness={0.23} clearcoat={1} />
      </RoundedBox>

      <RoundedBox args={[1.2, 0.43, 1.24]} radius={0.19} smoothness={6} position={[0, 0.57, -0.16]} castShadow>
        <meshPhysicalMaterial
          color="#101a2a"
          metalness={0.42}
          roughness={0.16}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
        />
      </RoundedBox>
      <RoundedBox args={[0.92, 0.035, 0.62]} radius={0.08} smoothness={5} position={[0, 0.795, -0.16]}>
        <meshPhysicalMaterial color={color} metalness={0.78} roughness={0.18} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[1.08, 0.035, 0.42]} radius={0.055} smoothness={4} position={[0, 0.65, 0.53]} rotation={[0.38, 0, 0]}>
        <meshPhysicalMaterial color="#071521" metalness={0.18} roughness={0.08} transmission={0.16} thickness={0.08} clearcoat={1} />
      </RoundedBox>
      <RoundedBox args={[1.02, 0.03, 0.36]} radius={0.05} smoothness={4} position={[0, 0.64, -0.82]} rotation={[-0.34, 0, 0]}>
        <meshPhysicalMaterial color="#071521" metalness={0.18} roughness={0.08} transmission={0.12} thickness={0.06} clearcoat={1} />
      </RoundedBox>

      {[-1, 1].map((side) => (
        <group key={side}>
          <RoundedBox args={[0.035, 0.2, 0.56]} radius={0.018} smoothness={3} position={[side * 0.61, 0.59, -0.15]}>
            <meshPhysicalMaterial color="#081421" roughness={0.12} metalness={0.08} transmission={0.1} />
          </RoundedBox>
          <RoundedBox args={[0.19, 0.09, 0.2]} radius={0.04} smoothness={4} position={[side * 0.84, 0.48, 0.42]} rotation={[0, 0, side * -0.12]}>
            <meshPhysicalMaterial color={color} metalness={0.68} roughness={0.2} clearcoat={1} />
          </RoundedBox>
          <mesh position={[side * 0.81, 0.22, -0.12]} castShadow>
            <boxGeometry args={[0.12, 0.1, 2.15]} />
            <meshStandardMaterial color="#111b27" metalness={0.72} roughness={0.3} />
          </mesh>
          <mesh position={[side * 0.48, 0.345, 1.48]}>
            <boxGeometry args={[0.39, 0.055, 0.045]} />
            <meshStandardMaterial color="#e7f7ff" emissive={accent} emissiveIntensity={2.5} />
          </mesh>
          <mesh position={[side * 0.42, 0.3, -1.57]}>
            <boxGeometry args={[0.48, 0.065, 0.045]} />
            <meshStandardMaterial color="#ff365f" emissive="#ff174d" emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}

      <RoundedBox args={[0.88, 0.13, 0.045]} radius={0.035} smoothness={3} position={[0, 0.17, 1.62]}>
        <meshStandardMaterial color="#070c13" metalness={0.35} roughness={0.42} />
      </RoundedBox>
      <mesh position={[0, 0.045, 1.66]}>
        <boxGeometry args={[1.62, 0.055, 0.24]} />
        <meshPhysicalMaterial color="#0c1520" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.04, -1.56]}>
        <boxGeometry args={[1.3, 0.09, 0.28]} />
        <meshPhysicalMaterial color="#0b111b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.59, -1.55]} castShadow>
        <boxGeometry args={[0.075, 0.25, 0.075]} />
        <meshStandardMaterial color="#202b3c" metalness={0.78} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.75, -1.58]} castShadow>
        <boxGeometry args={[1.14, 0.07, 0.23]} />
        <meshPhysicalMaterial color={color} metalness={0.7} roughness={0.22} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.34, 0.18]}>
        <boxGeometry args={[0.12, 0.018, 0.76]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
}
