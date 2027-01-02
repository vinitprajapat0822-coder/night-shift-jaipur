import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NIGHT_SHIFT_PINK_CITY } from '../../config/nightShiftTheme';
import { CIRCUIT_CONFIG, createTrackCurve } from '../../track/trackGeometry';

interface CityBlocksProps { count: number }

interface LampPlacement {
  x: number;
  z: number;
  accent: string;
}

interface CityScenery {
  buildings: THREE.Matrix4[];
  buildingColors: THREE.Color[];
  windows: THREE.Matrix4[];
  windowColors: THREE.Color[];
  windowFrames: THREE.Matrix4[];
  facadeTrim: THREE.Matrix4[];
  facadeTrimColors: THREE.Color[];
  arches: THREE.Matrix4[];
  balconies: THREE.Matrix4[];
  domes: THREE.Matrix4[];
  domeColors: THREE.Color[];
  domeColumns: THREE.Matrix4[];
  lamps: LampPlacement[];
}

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function compose(position: THREE.Vector3, rotation: THREE.Quaternion, scale: THREE.Vector3): THREE.Matrix4 {
  return new THREE.Matrix4().compose(position, rotation, scale);
}

export function CityBlocks({ count }: CityBlocksProps) {
  const buildingsRef = useRef<THREE.InstancedMesh>(null);
  const windowsRef = useRef<THREE.InstancedMesh>(null);
  const framesRef = useRef<THREE.InstancedMesh>(null);
  const trimRef = useRef<THREE.InstancedMesh>(null);
  const archesRef = useRef<THREE.InstancedMesh>(null);
  const balconiesRef = useRef<THREE.InstancedMesh>(null);
  const domesRef = useRef<THREE.InstancedMesh>(null);
  const domeColumnsRef = useRef<THREE.InstancedMesh>(null);

  const scenery = useMemo<CityScenery>(() => {
    const curve = createTrackCurve();
    const dummy = new THREE.Object3D();
    const buildings: THREE.Matrix4[] = [];
    const buildingColors: THREE.Color[] = [];
    const windows: THREE.Matrix4[] = [];
    const windowColors: THREE.Color[] = [];
    const windowFrames: THREE.Matrix4[] = [];
    const facadeTrim: THREE.Matrix4[] = [];
    const facadeTrimColors: THREE.Color[] = [];
    const arches: THREE.Matrix4[] = [];
    const balconies: THREE.Matrix4[] = [];
    const domes: THREE.Matrix4[] = [];
    const domeColors: THREE.Color[] = [];
    const domeColumns: THREE.Matrix4[] = [];
    const palette = ['#80635d', '#8b6c62', '#74564f', '#96756a', '#70534f', '#9a796e'];
    const lamps: LampPlacement[] = [];

    for (let index = 0; index < count; index += 1) {
      const progress = seeded(index, 1);
      const center = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).setY(0).normalize();
      const side = index % 2 === 0 ? -1 : 1;
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const offset = CIRCUIT_CONFIG.roadWidth / 2 + 8 + seeded(index, 2) * 11;
      const height = 5 + seeded(index, 3) * 13;
      const width = 3.2 + seeded(index, 4) * 4.8;
      const depth = 2.8 + seeded(index, 5) * 4.2;
      const buildingPosition = new THREE.Vector3(
        center.x + lateral.x * side * offset,
        height / 2 - 0.16,
        center.z + lateral.z * side * offset,
      );
      const towardRoad = new THREE.Vector3(center.x - buildingPosition.x, 0, center.z - buildingPosition.z).normalize();
      const facadeYaw = Math.atan2(towardRoad.x, towardRoad.z);
      const rotation = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0, facadeYaw + (seeded(index, 6) - 0.5) * 0.06, 0),
      );
      const facadeRight = new THREE.Vector3(1, 0, 0).applyQuaternion(rotation);
      const facadeNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(rotation);

      dummy.position.copy(buildingPosition);
      dummy.scale.set(width, height, depth);
      dummy.quaternion.copy(rotation);
      dummy.updateMatrix();
      buildings.push(dummy.matrix.clone());
      buildingColors.push(new THREE.Color(palette[Math.floor(seeded(index, 8) * palette.length)]!));

      const rows = Math.max(1, Math.min(5, Math.floor((height - 1.4) / 2.35)));
      const columns = width >= 5.3 ? 3 : 2;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const horizontal = (column - (columns - 1) / 2) * Math.min(1.12, width / (columns + 0.8));
          const windowPosition = buildingPosition.clone()
            .addScaledVector(facadeRight, horizontal)
            .addScaledVector(facadeNormal, depth / 2 + 0.035);
          windowPosition.y = -0.16 + 1.15 + row * Math.min(2.45, (height - 2.2) / Math.max(1, rows - 1));

          windows.push(compose(windowPosition, rotation, new THREE.Vector3(1, 1, 1)));
          windowColors.push(seeded(index + row * 19 + column * 37, 9) > 0.73
            ? new THREE.Color('#86cde7')
            : new THREE.Color('#ffd19b'));

          const framePieces = [
            { x: -0.27, y: 0, sx: 0.055, sy: 0.82, sz: 0.11 },
            { x: 0.27, y: 0, sx: 0.055, sy: 0.82, sz: 0.11 },
            { x: 0, y: 0.38, sx: 0.58, sy: 0.055, sz: 0.12 },
            { x: 0, y: -0.38, sx: 0.58, sy: 0.055, sz: 0.12 },
          ];
          for (const piece of framePieces) {
            const position = windowPosition.clone()
              .addScaledVector(facadeRight, piece.x)
              .add(new THREE.Vector3(0, piece.y, 0))
              .addScaledVector(facadeNormal, 0.045);
            windowFrames.push(compose(
              position,
              rotation,
              new THREE.Vector3(piece.sx, piece.sy, piece.sz),
            ));
          }

          if (row === 0 && index % 3 === 0) {
            const railPosition = windowPosition.clone()
              .addScaledVector(facadeNormal, 0.18)
              .add(new THREE.Vector3(0, -0.47, 0));
            balconies.push(compose(railPosition, rotation, new THREE.Vector3(0.76, 0.06, 0.2)));
          }
          if ((row + column + index) % 4 === 0) {
            const archPosition = windowPosition.clone().addScaledVector(facadeNormal, 0.07);
            archPosition.y += 0.43;
            arches.push(compose(archPosition, rotation, new THREE.Vector3(1, 1, 1)));
          }
        }
      }

      const trimDepth = depth / 2 + 0.09;
      for (const edge of [-1, 1]) {
        const pierPosition = buildingPosition.clone()
          .addScaledVector(facadeRight, edge * (width / 2 - 0.13))
          .addScaledVector(facadeNormal, trimDepth);
        facadeTrim.push(compose(
          pierPosition,
          rotation,
          new THREE.Vector3(0.16, height * 0.94, 0.2),
        ));
        facadeTrimColors.push(new THREE.Color('#b28a76'));
      }
      const cornicePosition = buildingPosition.clone()
        .addScaledVector(facadeNormal, trimDepth)
        .add(new THREE.Vector3(0, height / 2 - 0.14, 0));
      facadeTrim.push(compose(
        cornicePosition,
        rotation,
        new THREE.Vector3(width + 0.34, 0.2, 0.24),
      ));
      facadeTrimColors.push(new THREE.Color('#c49b82'));

      if (index % 7 === 0) {
        const roofPosition = buildingPosition.clone();
        roofPosition.y = height - 0.16;
        const domePosition = roofPosition.clone().addScaledVector(facadeNormal, 0.05);
        domes.push(compose(domePosition, rotation, new THREE.Vector3(1, 1, 1)));
        domeColors.push(new THREE.Color(index % 2 === 0 ? '#bd8b70' : '#b6a08b'));
        for (const x of [-0.2, 0.2]) {
          for (const z of [-0.2, 0.2]) {
            const columnPosition = roofPosition.clone()
              .addScaledVector(facadeRight, x)
              .addScaledVector(facadeNormal, z)
              .add(new THREE.Vector3(0, 0.15, 0));
            domeColumns.push(compose(
              columnPosition,
              rotation,
              new THREE.Vector3(0.04, 0.3, 0.04),
            ));
          }
        }
      }
    }

    for (let index = 0; index < 8; index += 1) {
      const center = curve.getPointAt((index + 0.5) / 8);
      const tangent = curve.getTangentAt((index + 0.5) / 8).setY(0).normalize();
      const side = index % 2 === 0 ? -1 : 1;
      const lateral = new THREE.Vector3(tangent.z, 0, -tangent.x);
      const offset = CIRCUIT_CONFIG.roadWidth / 2 + 2.3;
      lamps.push({
        x: center.x + lateral.x * side * offset,
        z: center.z + lateral.z * side * offset,
        accent: side < 0 ? NIGHT_SHIFT_PINK_CITY.cyanAccent : NIGHT_SHIFT_PINK_CITY.warmPractical,
      });
    }

    return {
      buildings, buildingColors, windows, windowColors, windowFrames,
      facadeTrim, facadeTrimColors, arches, balconies, domes, domeColors,
      domeColumns, lamps,
    };
  }, [count]);

  useLayoutEffect(() => {
    const setInstances = (mesh: THREE.InstancedMesh | null, matrices: THREE.Matrix4[], colors?: THREE.Color[]) => {
      if (!mesh) return;
      matrices.forEach((matrix, index) => {
        mesh.setMatrixAt(index, matrix);
        if (colors?.[index]) mesh.setColorAt(index, colors[index]!);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    setInstances(buildingsRef.current, scenery.buildings, scenery.buildingColors);
    setInstances(windowsRef.current, scenery.windows, scenery.windowColors);
    setInstances(framesRef.current, scenery.windowFrames);
    setInstances(trimRef.current, scenery.facadeTrim, scenery.facadeTrimColors);
    setInstances(archesRef.current, scenery.arches);
    setInstances(balconiesRef.current, scenery.balconies);
    setInstances(domesRef.current, scenery.domes, scenery.domeColors);
    setInstances(domeColumnsRef.current, scenery.domeColumns);
  }, [scenery]);

  const domeGeometry = useMemo(() => new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0.02),
    new THREE.Vector2(0.18, 0.11),
    new THREE.Vector2(0.11, 0.21),
    new THREE.Vector2(0, 0.27),
  ], 12), []);
  useEffect(() => () => domeGeometry.dispose(), [domeGeometry]);

  return (
    <group>
      <instancedMesh ref={buildingsRef} args={[undefined, undefined, count]} castShadow receiveShadow frustumCulled>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} metalness={0.03} />
      </instancedMesh>
      <instancedMesh ref={windowsRef} args={[undefined, undefined, scenery.windows.length]}>
        <planeGeometry args={[0.46, 0.68]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffd19b" emissiveIntensity={0.8} roughness={0.52} />
      </instancedMesh>
      <instancedMesh ref={framesRef} args={[undefined, undefined, scenery.windowFrames.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#d1a78d" roughness={0.8} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={trimRef} args={[undefined, undefined, scenery.facadeTrim.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.82} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={archesRef} args={[undefined, undefined, scenery.arches.length]}>
        <torusGeometry args={[0.27, 0.035, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#d7ad91" roughness={0.82} metalness={0.02} />
      </instancedMesh>
      <instancedMesh ref={balconiesRef} args={[undefined, undefined, scenery.balconies.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#4a3532" roughness={0.62} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={domesRef} args={[domeGeometry, undefined, scenery.domes.length]} castShadow>
        <meshStandardMaterial color="#ffffff" roughness={0.76} metalness={0.03} />
      </instancedMesh>
      <instancedMesh ref={domeColumnsRef} args={[undefined, undefined, scenery.domeColumns.length]} castShadow>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial color="#c8a187" roughness={0.82} />
      </instancedMesh>

      {scenery.lamps.map((lamp, index) => (
        <group key={index} position={[lamp.x, 0, lamp.z]}>
          <mesh position={[0, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.085, 4, 8]} />
            <meshStandardMaterial color="#30394b" metalness={0.72} roughness={0.34} />
          </mesh>
          <mesh position={[0, 4.05, 0]}>
            <boxGeometry args={[0.34, 0.13, 0.56]} />
            <meshStandardMaterial color={lamp.accent} emissive={lamp.accent} emissiveIntensity={1.2} />
          </mesh>
          <pointLight position={[0, 3.95, 0]} color={lamp.accent} intensity={5.5} distance={14} />
        </group>
      ))}
    </group>
  );
}
