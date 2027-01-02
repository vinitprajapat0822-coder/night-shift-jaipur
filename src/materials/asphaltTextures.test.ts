import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createAsphaltTextures, disposeAsphaltTextures } from './asphaltTextures';

describe('procedural asphalt PBR textures', () => {
  let textures: ReturnType<typeof createAsphaltTextures> | undefined;

  afterEach(() => {
    if (textures) disposeAsphaltTextures(textures);
    textures = undefined;
  });

  it('creates deterministic albedo, roughness and height-derived tangent normals', () => {
    textures = createAsphaltTextures(64);
    const second = createAsphaltTextures(64);
    expect(textures.albedo.image.width).toBe(64);
    expect(textures.roughness.image.height).toBe(64);
    expect(textures.normal.image.data).toEqual(second.normal.image.data);
    expect(textures.albedo.image.data).toEqual(second.albedo.image.data);
    expect(textures.roughness.image.data).toEqual(second.roughness.image.data);
    expect(textures.albedo.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(textures.roughness.colorSpace).toBe(THREE.NoColorSpace);
    expect(textures.normal.colorSpace).toBe(THREE.NoColorSpace);

    const normalData = textures.normal.image.data as Uint8Array;
    const uniqueNormalRed = new Set(Array.from({ length: normalData.length / 4 }, (_, index) => normalData[index * 4]));
    expect(uniqueNormalRed.size).toBeGreaterThan(5);
    disposeAsphaltTextures(second);
  });

  it('rejects invalid texture sizes', () => {
    expect(() => createAsphaltTextures(4)).toThrow(RangeError);
  });
});
