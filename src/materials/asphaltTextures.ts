import * as THREE from 'three';

export interface AsphaltTextureSet {
  albedo: THREE.DataTexture;
  roughness: THREE.DataTexture;
  normal: THREE.DataTexture;
}

function seededNoise(index: number): number {
  let value = (index + 0x6d2b79f5) >>> 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967295;
}

function createTexture(data: Uint8Array, size: number): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(28, 28);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createAsphaltTextures(size = 128): AsphaltTextureSet {
  const pixelCount = size * size;
  const albedoData = new Uint8Array(pixelCount * 4);
  const roughnessData = new Uint8Array(pixelCount * 4);
  const normalData = new Uint8Array(pixelCount * 4);

  for (let index = 0; index < pixelCount; index += 1) {
    const offset = index * 4;
    const noise = seededNoise(index) * 28 - 14;
    const grain = seededNoise(index + 9137) * 36 - 18;
    const nx = Math.round(128 + (seededNoise(index + 301) - 0.5) * 22);
    const ny = Math.round(128 + (seededNoise(index + 701) - 0.5) * 22);

    albedoData[offset] = Math.max(0, Math.min(255, 118 + noise));
    albedoData[offset + 1] = Math.max(0, Math.min(255, 128 + noise));
    albedoData[offset + 2] = Math.max(0, Math.min(255, 142 + noise));
    albedoData[offset + 3] = 255;

    roughnessData[offset] = Math.max(0, Math.min(255, 205 + grain));
    roughnessData[offset + 1] = roughnessData[offset]!;
    roughnessData[offset + 2] = roughnessData[offset]!;
    roughnessData[offset + 3] = 255;

    normalData[offset] = nx;
    normalData[offset + 1] = ny;
    normalData[offset + 2] = 252;
    normalData[offset + 3] = 255;
  }

  const albedo = createTexture(albedoData, size);
  albedo.colorSpace = THREE.SRGBColorSpace;
  const roughness = createTexture(roughnessData, size);
  roughness.colorSpace = THREE.NoColorSpace;
  const normal = createTexture(normalData, size);
  normal.colorSpace = THREE.NoColorSpace;

  return { albedo, roughness, normal };
}

export function disposeAsphaltTextures(textures: AsphaltTextureSet): void {
  textures.albedo.dispose();
  textures.roughness.dispose();
  textures.normal.dispose();
}
