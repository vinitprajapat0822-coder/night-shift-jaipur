import { useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { InputSnapshot } from '../../systems/input';

interface VehicleFollowCameraProps {
  bodyRef: RefObject<RapierRigidBody | null>;
  controlsRef: MutableRefObject<InputSnapshot>;
  reducedMotion: boolean;
  active: boolean;
}

const CAMERA_LOOK_OFFSET = new THREE.Vector3(0, 0.8, 0);

export function VehicleFollowCamera({ bodyRef, controlsRef, reducedMotion, active }: VehicleFollowCameraProps) {
  const camera = useThree((state) => state.camera);
  const desiredPosition = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());
  const chassisPosition = useRef(new THREE.Vector3());
  const chassisRotation = useRef(new THREE.Quaternion());
  const forward = useRef(new THREE.Vector3(0, 0, 1));
  const offset = useRef(new THREE.Vector3());
  const cameraMode = useRef(0);

  useFrame((_, delta) => {
    const chassis = bodyRef.current;
    if (!chassis) return;

    if (controlsRef.current.cameraNext) {
      cameraMode.current = cameraMode.current === 0 ? 1 : 0;
    }

    const translation = chassis.translation();
    const rotation = chassis.rotation();
    chassisPosition.current.set(translation.x, translation.y, translation.z);
    chassisRotation.current.set(rotation.x, rotation.y, rotation.z, rotation.w);
    forward.current.set(0, 0, 1).applyQuaternion(chassisRotation.current).normalize();

    if (cameraMode.current === 0) {
      offset.current.set(0, 3.25, -7.8).applyQuaternion(chassisRotation.current);
    } else {
      offset.current.set(0, 1.9, -4.7).applyQuaternion(chassisRotation.current);
    }

    desiredPosition.current.copy(chassisPosition.current).add(offset.current);
    lookTarget.current
      .copy(chassisPosition.current)
      .addScaledVector(forward.current, cameraMode.current === 0 ? 4.2 : 6.2)
      .add(CAMERA_LOOK_OFFSET);

    const followSpeed = reducedMotion ? 4.5 : 7.5;
    const interpolation = 1 - Math.exp(-followSpeed * Math.max(0, delta));
    if (active) camera.position.lerp(desiredPosition.current, interpolation);
    else camera.position.copy(desiredPosition.current);
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
