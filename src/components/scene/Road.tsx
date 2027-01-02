import { useMemo } from 'react';
import { NIGHT_SHIFT_PINK_CITY } from '../../config/nightShiftTheme';

export function Road() {
  const markers = useMemo(() => Array.from({ length: 22 }, (_, index) => index), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, -5]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color={NIGHT_SHIFT_PINK_CITY.ground} roughness={0.94} metalness={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -5]} receiveShadow>
        <planeGeometry args={[8.2, 48]} />
        <meshPhysicalMaterial
          color="#22252b"
          roughness={NIGHT_SHIFT_PINK_CITY.wetRoad.dryRoughness * (1 - NIGHT_SHIFT_PINK_CITY.wetRoad.wetness) + NIGHT_SHIFT_PINK_CITY.wetRoad.puddleRoughness * NIGHT_SHIFT_PINK_CITY.wetRoad.wetness}
          metalness={0.08}
          clearcoat={NIGHT_SHIFT_PINK_CITY.wetRoad.clearcoat}
          clearcoatRoughness={NIGHT_SHIFT_PINK_CITY.wetRoad.clearcoatRoughness}
          envMapIntensity={0.9}
        />
      </mesh>
      <mesh position={[-4.05, 0.025, -5]}>
        <boxGeometry args={[0.035, 0.05, 48]} />
        <meshStandardMaterial color="#00d9ff" emissive="#00a8d9" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[4.05, 0.025, -5]}>
        <boxGeometry args={[0.035, 0.05, 48]} />
        <meshStandardMaterial color="#a34cff" emissive="#6c2dff" emissiveIntensity={1.4} />
      </mesh>
      {markers.map((index) => (
        <mesh key={index} position={[0, 0.012, 17 - index * 2.1]}>
          <boxGeometry args={[0.11, 0.018, 0.9]} />
          <meshBasicMaterial color="#5b6c8a" transparent opacity={0.62} />
        </mesh>
      ))}
      <mesh position={[0, -0.02, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 48]} />
        <meshStandardMaterial color="#353039" roughness={0.74} metalness={0.04} />
      </mesh>
      <gridHelper args={[90, 44, '#1b2941', '#101827']} position={[0, -0.015, -5]} />
      <group position={[0, 0.01, -1]}>
        <mesh position={[-3.72, 0, 0]}><boxGeometry args={[0.24, 0.08, 48]} /><meshStandardMaterial color="#d5d8e4" roughness={0.75} /></mesh>
        <mesh position={[3.72, 0, 0]}><boxGeometry args={[0.24, 0.08, 48]} /><meshStandardMaterial color="#d5d8e4" roughness={0.75} /></mesh>
      </group>
    </group>
  );
}
