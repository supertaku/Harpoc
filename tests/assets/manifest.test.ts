import { describe, expect, it } from '@jest/globals';
import { alternateAssetProvider, placeholderAssetProvider } from '../../src/assets/providers/builtInAssetProviders';
import { validateAssetManifest } from '../../src/assets/validation/manifest';

function validManifest() {
  return {
    schemaVersion: 1,
    pack: { id: 'placeholder', version: '1.0.0' },
    license: { name: 'CC0-1.0' },
    attribution: { creator: 'Harpoc', source: 'Original placeholder assets' },
    layers: ['body', 'clothing'],
    assets: [
      {
        id: 'terrain.grass.default',
        category: 'terrain',
        texturePath: 'textures/terrain.png',
        dimensions: { width: 64, height: 32 },
        frame: { x: 0, y: 0, width: 32, height: 32 },
      },
      {
        id: 'character.body.standard',
        category: 'character',
        texturePath: 'textures/character.png',
        dimensions: { width: 32, height: 48 },
        frame: { x: 0, y: 0, width: 32, height: 48 },
        layerOrder: ['body', 'clothing'],
      },
    ],
    animations: [
      {
        id: 'character.walk.south',
        direction: 'south',
        frames: ['character.body.standard'],
        duration: 100,
        loop: true,
      },
    ],
    fallbacks: {
      default: 'terrain.grass.default',
      terrain: 'terrain.grass.default',
      character: 'character.body.standard',
    },
  };
}

function mutableManifest(): any {
  return JSON.parse(JSON.stringify(validManifest()));
}

function expectIssue(input: unknown, code: string, path: string) {
  expect(validateAssetManifest(input)).toEqual(
    expect.arrayContaining([expect.objectContaining({ code, path })]),
  );
}

describe('validateAssetManifest', () => {
  it('accepts a manifest with complete metadata, references, and fallbacks', () => {
    expect(validateAssetManifest(validManifest())).toEqual([]);
  });

  it('validates both updated built-in packs and their directional animation catalogs', async () => {
    const directions = ['north', 'east', 'south', 'west'];
    const expectedAnimationIds = [
      ...directions.map((direction) => `animation.idle.${direction}`),
      ...directions.map((direction) => `animation.walk.${direction}`),
    ];

    for (const provider of [placeholderAssetProvider, alternateAssetProvider]) {
      const manifest = await provider.loadManifest();

      expect(manifest.pack.version).toBe('1.2.0');
      expect(validateAssetManifest(manifest)).toEqual([]);
      expect(manifest.animations?.map((animation) => animation.id)).toEqual(
        expect.arrayContaining(expectedAnimationIds),
      );
    }
  });

  it('retains the legacy one-frame south idle animation in both built-in packs', async () => {
    for (const provider of [placeholderAssetProvider, alternateAssetProvider]) {
      const manifest = await provider.loadManifest();
      const legacyIdle = manifest.animations?.find((animation) => animation.id === 'animation.idle.south');

      expect(legacyIdle?.frames).toEqual(['character.body.standard']);
      expect(legacyIdle?.layerFrames).toBeUndefined();
      if (!legacyIdle) throw new Error(`Missing legacy idle animation in ${provider.id}.`);
      expect(validateAssetManifest({ ...manifest, animations: [legacyIdle] })).toEqual([]);
    }
  });

  it('reports duplicate semantic asset IDs', () => {
    const input = mutableManifest();
    input.assets.push({ ...input.assets[1] });

    expectIssue(input, 'duplicate_asset_id', 'assets[2].id');
  });

  it('requires an asset category to match the first segment of its semantic ID', () => {
    const input = mutableManifest();
    input.assets[0].category = 'character';
    delete input.fallbacks.terrain;

    expectIssue(input, 'asset_category_mismatch', 'assets[0].category');
  });

  it('rejects texture paths that escape the pack root', () => {
    const input = mutableManifest();
    input.assets[0].texturePath = '../outside.png';

    expectIssue(input, 'unsafe_texture_path', 'assets[0].texturePath');
  });

  it('reports frames that extend beyond declared texture dimensions', () => {
    const input = mutableManifest();
    input.assets[0].frame.x = 60;

    expectIssue(input, 'frame_out_of_bounds', 'assets[0].frame');
  });

  it('reports anchors outside the declared frame', () => {
    const input = mutableManifest();
    input.assets[0].anchor = { x: 33, y: 0 };

    expectIssue(input, 'anchor_out_of_bounds', 'assets[0].anchor');
  });

  it('reports pivots outside the declared frame', () => {
    const input = mutableManifest();
    input.assets[0].pivot = { x: 0, y: -1 };

    expectIssue(input, 'pivot_out_of_bounds', 'assets[0].pivot');
  });

  it('reports collision bounds outside the declared frame', () => {
    const input = mutableManifest();
    input.assets[0].collisionBounds = { x: 24, y: 24, width: 16, height: 16 };

    expectIssue(input, 'collision_bounds_out_of_bounds', 'assets[0].collisionBounds');
  });

  it('rejects zero texture dimensions', () => {
    const input = mutableManifest();
    input.assets[0].dimensions.width = 0;

    expectIssue(input, 'invalid_texture_dimensions', 'assets[0].dimensions.width');
  });

  it('rejects texture dimensions above 8192 pixels', () => {
    const input = mutableManifest();
    input.assets[0].dimensions.height = 8193;

    expectIssue(input, 'invalid_texture_dimensions', 'assets[0].dimensions.height');
  });

  it('accepts a texture whose estimated RGBA size is exactly 16 MiB', () => {
    const input = mutableManifest();
    input.assets[0].dimensions = { width: 2048, height: 2048 };

    expect(validateAssetManifest(input)).toEqual([]);
  });

  it('rejects a texture whose estimated RGBA size exceeds 16 MiB', () => {
    const input = mutableManifest();
    input.assets[0].dimensions = { width: 2049, height: 2048 };

    expectIssue(input, 'texture_memory_limit_exceeded', 'assets[0].dimensions');
  });

  it('reports animation frames that reference absent assets', () => {
    const input = mutableManifest();
    input.animations[0].frames[0] = 'character.body.missing';

    expectIssue(input, 'unknown_animation_asset', 'animations[0].frames[0]');
  });

  it('rejects animation durations that are not positive', () => {
    const input = mutableManifest();
    input.animations[0].duration = 0;

    expectIssue(input, 'invalid_animation_duration', 'animations[0].duration');
  });

  it('rejects a non-object layerFrames value', () => {
    const input = mutableManifest();
    input.animations[0].layerFrames = [];

    expectIssue(input, 'invalid_animation_layer_frames', 'animations[0].layerFrames');
  });

  it('rejects layerFrames that name an undeclared compositing layer', () => {
    const input = mutableManifest();
    input.animations[0].layerFrames = { cape: ['character.body.standard'] };

    expectIssue(input, 'unknown_animation_layer', 'animations[0].layerFrames.cape');
  });

  it('rejects layer frame arrays that do not match the body frame count', () => {
    const input = mutableManifest();
    input.animations[0].layerFrames = {
      body: ['character.body.standard', 'character.body.standard'],
    };

    expectIssue(input, 'animation_layer_frame_count_mismatch', 'animations[0].layerFrames.body');
  });

  it('rejects layerFrames references to absent assets', () => {
    const input = mutableManifest();
    input.animations[0].layerFrames = { body: ['character.body.missing'] };

    expectIssue(
      input,
      'unknown_animation_layer_asset',
      'animations[0].layerFrames.body[0]',
    );
  });

  it('rejects layer frame assets that do not declare the matching compositing layer', () => {
    const input = mutableManifest();
    input.assets[1].layerOrder = ['body'];
    input.animations[0].layerFrames = { clothing: ['character.body.standard'] };

    expectIssue(
      input,
      'animation_layer_asset_mismatch',
      'animations[0].layerFrames.clothing[0]',
    );
  });

  it('reports layer references that are absent from the manifest', () => {
    const input = mutableManifest();
    input.assets[1].layerOrder[1] = 'missing-layer';

    expectIssue(input, 'unknown_layer_reference', 'assets[1].layerOrder[1]');
  });

  it('rejects duplicate layer definitions', () => {
    const input = mutableManifest();
    input.layers.push('body');

    expectIssue(input, 'duplicate_layer_definition', 'layers[2]');
  });

  it('rejects duplicate names in an asset layer order', () => {
    const input = mutableManifest();
    input.assets[1].layerOrder[1] = 'body';

    expectIssue(input, 'duplicate_layer_order', 'assets[1].layerOrder[1]');
  });

  it('rejects non-finite layer offset coordinates', () => {
    const input = mutableManifest();
    input.assets[1].layerOffset = { x: Number.POSITIVE_INFINITY, y: 0 };

    expectIssue(input, 'invalid_layer_offset', 'assets[1].layerOffset');
  });

  it('requires category fallback coverage', () => {
    const input = mutableManifest();
    delete input.fallbacks.character;

    expectIssue(input, 'missing_category_fallback', 'fallbacks.character');
  });

  it('requires a default fallback', () => {
    const input = mutableManifest();
    delete input.fallbacks.default;

    expectIssue(input, 'missing_default_fallback', 'fallbacks.default');
  });

  it('rejects a fallback whose asset category does not match', () => {
    const input = mutableManifest();
    input.fallbacks.terrain = 'character.body.standard';

    expectIssue(input, 'fallback_category_mismatch', 'fallbacks.terrain');
  });

  it('rejects a fallback that points to an absent asset', () => {
    const input = mutableManifest();
    input.fallbacks.terrain = 'terrain.grass.missing';

    expectIssue(input, 'unknown_fallback_asset', 'fallbacks.terrain');
  });

  it('rejects an outfit that does not support its combination body type', () => {
    const input = mutableManifest();
    input.assets[1].bodyType = 'standard';
    input.assets.push({
      id: 'character.outfit.red',
      category: 'character',
      texturePath: 'textures/outfit.png',
      dimensions: { width: 32, height: 48 },
      frame: { x: 0, y: 0, width: 32, height: 48 },
      compatibleBodyTypes: ['large'],
    });
    input.characterCombinations = [
      {
        id: 'standard-with-red-outfit',
        bodyAssetId: 'character.body.standard',
        outfitAssetIds: ['character.outfit.red'],
      },
    ];

    expectIssue(
      input,
      'incompatible_outfit_body_type',
      'characterCombinations[0].outfitAssetIds[0]',
    );
  });

  it('reports a character combination with an absent body asset', () => {
    const input = mutableManifest();
    input.characterCombinations = [
      {
        id: 'missing-body',
        bodyAssetId: 'character.body.missing',
        outfitAssetIds: [],
      },
    ];

    expectIssue(input, 'unknown_character_body', 'characterCombinations[0].bodyAssetId');
  });

  it('reports a character combination with an absent outfit asset', () => {
    const input = mutableManifest();
    input.characterCombinations = [
      {
        id: 'missing-outfit',
        bodyAssetId: 'character.body.standard',
        outfitAssetIds: ['character.outfit.missing'],
      },
    ];

    expectIssue(input, 'unknown_character_outfit', 'characterCombinations[0].outfitAssetIds[0]');
  });

  it('requires license metadata', () => {
    const input = mutableManifest();
    delete input.license;

    expectIssue(input, 'missing_license', 'license');
  });

  it('requires attribution metadata', () => {
    const input = mutableManifest();
    delete input.attribution;

    expectIssue(input, 'missing_attribution', 'attribution');
  });

  it('reports non-object input without throwing', () => {
    expectIssue(null, 'invalid_manifest', '$');
  });
});
