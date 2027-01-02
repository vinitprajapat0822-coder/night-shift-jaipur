import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createNightRadianceTexture } from './ProceduralNightEnvironment';

describe('procedural night HDR environment', () => {
  let texture: THREE.DataTexture | undefined;

  afterEach(() => {
    texture?.dispose();
    texture = undefined;
  });

  it('creates a deterministic linear floating-point equirectangular radiance map', () => {
    texture = createNightRadianceTexture();
    const second = createNightRadianceTexture();
    const data = texture.image.data as Float32Array;

    expect(texture.mapping).toBe(THREE.EquirectangularReflectionMapping);
    expect(texture.type).toBe(THREE.FloatType);
    expect(texture.colorSpace).toBe(THREE.LinearSRGBColorSpace);
    expect(texture.image.width).toBe(256);
    expect(texture.image.height).toBe(128);
    expect(data.some((value) => value > 1)).toBe(true);
    expect(data).toEqual(second.image.data);
    second.dispose();
  });
});
