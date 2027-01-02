import { RigidBody, CuboidCollider } from '@react-three/rapier';

function Wheel({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.19, 0.19, 0.16, 20]} />
      <meshStandardMaterial color="#080a10" roughness={0.92} metalness={0.05} />
    </mesh>
  );
}

export function ShowcaseCar() {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[30, 0.2, 35]} position={[0, -0.2, -4]} friction={1.25} />
      </RigidBody>
      <RigidBody position={[0, 0.39, 3.4]} colliders="cuboid" mass={1180} friction={1.2} restitution={0.02} linearDamping={0.35} angularDamping={1.7} canSleep={false}>
        <group>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.62, 0.32, 3.12]} />
            <meshPhysicalMaterial color="#13b9db" metalness={0.82} roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={1.15} />
          </mesh>
          <mesh position={[0, 0.39, -0.18]} castShadow>
            <boxGeometry args={[1.31, 0.48, 1.55]} />
            <meshPhysicalMaterial color="#111c31" metalness={0.66} roughness={0.16} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, 0.4, -0.18]}>
            <boxGeometry args={[1.22, 0.34, 1.38]} />
            <meshPhysicalMaterial color="#06101b" metalness={0.24} roughness={0.08} transmission={0.08} transparent opacity={0.82} />
          </mesh>
          {[-0.83, 0.83].flatMap((x) => [-0.99, 0.99].map((z) => <Wheel key={`${x}-${z}`} position={[x, -0.16, z]} />))}
          {[-0.52, 0.52].map((x) => <mesh key={x} position={[x, 0.12, 1.575]}><boxGeometry args={[0.38, 0.1, 0.035]} /><meshBasicMaterial color="#dffaff" /></mesh>)}
          <mesh position={[0, 0.09, -1.58]}><boxGeometry args={[0.9, 0.08, 0.035]} /><meshBasicMaterial color="#ff315d" /></mesh>
          <mesh position={[0, 0.02, 1.18]}><boxGeometry args={[1.45, 0.035, 0.28]} /><meshBasicMaterial color="#00d9ff" /></mesh>
        </group>
      </RigidBody>
    </>
  );
}
