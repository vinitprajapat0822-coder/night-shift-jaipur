export function Road() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial color="#111823" roughness={0.96} metalness={0.03} />
      </mesh>
      <gridHelper args={[180, 90, '#25324a', '#172234']} position={[0, -0.205, 0]} />
    </group>
  );
}
