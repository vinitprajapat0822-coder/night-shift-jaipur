import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createAsphaltTextures, disposeAsphaltTextures } from './asphaltTextures';

describe('procedural asphalt PBR textures', () => {
  let textures: ReturnType<typeof createAsphaltTextures> | undefined;

  afterEach(() => {
    if (textures) disposeAsphaltTextures(textures);
    textures = undefined;
  });

  it('creates deterministic albedo, roughness and tangent-space normal maps', () => {
    textures = createAsphaltTextures(32);
    const second = createAsphaltTextures(32);

    expect(textures.albedo.image.width).toBe(32);
    expect(textures.roughness.image.height).toBe(32);
    expect(textures.normal.image.data).toEqual(second.normal.image.data);
    expect(textures.albedo.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(textures.roughness.colorSpace).toBe(THREE.NoColorSpace);
    expect(textures.normal.colorSpace).toBe(THREE.NoColorSpace);
    disposeAsphaltTextures(second);
  });
});
