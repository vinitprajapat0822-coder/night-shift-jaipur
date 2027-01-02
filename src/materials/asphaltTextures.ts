import * as THREE from 'three';

export interface AsphaltTextureSet {
  albedo: THREE.DataTexture;
  roughness: THREE.DataTexture;
  normal: THREE.DataTexture;
}

function hashCell(x: number, y: number, seed: number): number {
  const value = Math.sin((x + seed * 19.19) * 127.1 + (y - seed * 7.73) * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

function smoothNoise(u: number, v: number, frequencyX: number, frequencyY: number, seed: number): number {
  const x = u * frequencyX;
  const y = v * frequencyY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const wrapX = (value: number) => ((value % frequencyX) + frequencyX) % frequencyX;
  const wrapY = (value: number) => ((value % frequencyY) + frequencyY) % frequencyY;
  const sample = (ix: number, iy: number) => hashCell(wrapX(ix), wrapY(iy), seed);
  const a = sample(x0, y0);
  const b = sample(x0 + 1, y0);
  const c = sample(x0, y0 + 1);
  const d = sample(x0 + 1, y0 + 1);
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sy;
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

export function createAsphaltTextures(size = 256): AsphaltTextureSet {
  if (!Number.isInteger(size) || size < 8) throw new RangeError('Asphalt texture size must be an integer >= 8.');

  const pixelCount = size * size;
  const albedoData = new Uint8Array(pixelCount * 4);
  const roughnessData = new Uint8Array(pixelCount * 4);
  const normalData = new Uint8Array(pixelCount * 4);
  const heightField = new Float32Array(pixelCount);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const aggregate = smoothNoise(u, v, 4, 7, 3);
      const stoneGrain = smoothNoise(u, v, 19, 31, 11);
      const microGrain = smoothNoise(u, v, 73, 91, 23);
      const grit = hashCell(x, y, 37);
      heightField[y * size + x] =
        0.45 +
        (aggregate - 0.5) * 0.34 +
        (stoneGrain - 0.5) * 0.16 +
        (microGrain - 0.5) * 0.07 +
        (grit - 0.5) * 0.035;
    }
  }

  const wrappedHeight = (x: number, y: number) => {
    const wrappedX = ((x % size) + size) % size;
    const wrappedY = ((y % size) + size) % size;
    return heightField[wrappedY * size + wrappedX] ?? 0.45;
  };
  const clampByte = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      const offset = index * 4;
      const height = heightField[index] ?? 0.45;
      const grit = hashCell(x, y, 59) - 0.5;
      const aggregate = smoothNoise(x / size, y / size, 4, 7, 3);
      const localRoughness = 0.78 + (0.5 - aggregate) * 0.16 + grit * 0.08;
      const dx = (wrappedHeight(x + 1, y) - wrappedHeight(x - 1, y)) * 3.8;
      const dy = (wrappedHeight(x, y + 1) - wrappedHeight(x, y - 1)) * 3.8;
      const normal = new THREE.Vector3(-dx, -dy, 1).normalize();

      const base = 116 + (height - 0.45) * 72 + grit * 10;
      albedoData[offset] = clampByte(base - 5);
      albedoData[offset + 1] = clampByte(base + 1);
      albedoData[offset + 2] = clampByte(base + 9);
      albedoData[offset + 3] = 255;

      const roughnessByte = clampByte(localRoughness * 255);
      roughnessData[offset] = roughnessByte;
      roughnessData[offset + 1] = roughnessByte;
      roughnessData[offset + 2] = roughnessByte;
      roughnessData[offset + 3] = 255;

      normalData[offset] = clampByte((normal.x * 0.5 + 0.5) * 255);
      normalData[offset + 1] = clampByte((normal.y * 0.5 + 0.5) * 255);
      normalData[offset + 2] = clampByte((normal.z * 0.5 + 0.5) * 255);
      normalData[offset + 3] = 255;
    }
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
