import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const ENV_WIDTH = 256;
const ENV_HEIGHT = 128;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createNightRadianceTexture(): THREE.DataTexture {
  const data = new Float32Array(ENV_WIDTH * ENV_HEIGHT * 4);
  const lights = [
    { direction: new THREE.Vector3(-0.68, 0.26, -0.68).normalize(), radius: 0.035, power: 24, color: [1, 0.63, 0.34] as const },
    { direction: new THREE.Vector3(0.58, 0.2, -0.78).normalize(), radius: 0.045, power: 18, color: [0.72, 0.84, 1] as const },
    { direction: new THREE.Vector3(0.08, 0.16, 0.98).normalize(), radius: 0.055, power: 11, color: [0.22, 0.68, 0.92] as const },
  ];

  for (let y = 0; y < ENV_HEIGHT; y += 1) {
    const theta = ((y + 0.5) / ENV_HEIGHT) * Math.PI;
    const sinTheta = Math.sin(theta);
    const directionY = Math.cos(theta);
    const horizon = Math.exp(-Math.pow((directionY - 0.055) / 0.16, 2));
    const upperSky = smoothstep(-0.12, 0.86, directionY);
    const lowerGround = smoothstep(-0.38, 0.04, -directionY);

    for (let x = 0; x < ENV_WIDTH; x += 1) {
      const phi = ((x + 0.5) / ENV_WIDTH) * Math.PI * 2;
      const direction = new THREE.Vector3(
        sinTheta * Math.cos(phi),
        directionY,
        sinTheta * Math.sin(phi),
      );
      const offset = (y * ENV_WIDTH + x) * 4;
      let red = 0.008 + upperSky * 0.018 + horizon * 0.12 + lowerGround * 0.008;
      let green = 0.012 + upperSky * 0.026 + horizon * 0.052 + lowerGround * 0.009;
      let blue = 0.025 + upperSky * 0.06 + horizon * 0.035 + lowerGround * 0.014;

      const skylineBand = Math.exp(-Math.pow((directionY + 0.025) / 0.055, 2));
      const skylineVariation = 0.5 + 0.5 * Math.sin(phi * 29 + Math.sin(phi * 7) * 2.2);
      red += skylineBand * skylineVariation * 0.025;
      green += skylineBand * skylineVariation * 0.018;
      blue += skylineBand * skylineVariation * 0.014;

      for (const light of lights) {
        const angle = Math.acos(Math.min(1, Math.max(-1, direction.dot(light.direction))));
        const lobe = Math.exp(-0.5 * Math.pow(angle / light.radius, 2)) * light.power;
        red += lobe * light.color[0];
        green += lobe * light.color[1];
        blue += lobe * light.color[2];
      }

      data[offset] = red;
      data[offset + 1] = green;
      data[offset + 2] = blue;
      data[offset + 3] = 1;
    }
  }

  const texture = new THREE.DataTexture(data, ENV_WIDTH, ENV_HEIGHT, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  texture.name = 'NEON DRIVE · Procedural Night HDR Radiance';
  return texture;
}

export function ProceduralNightEnvironment() {
  const { scene } = useThree();
  const texture = useMemo(createNightRadianceTexture, []);

  useEffect(() => {
    const previousEnvironment = scene.environment;
    scene.environment = texture;
    return () => {
      if (scene.environment === texture) scene.environment = previousEnvironment;
      texture.dispose();
    };
  }, [scene, texture]);

  return null;
}
