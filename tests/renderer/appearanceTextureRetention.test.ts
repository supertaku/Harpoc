import { describe, expect, it } from '@jest/globals';
import { TextureCache } from '../../src/assets/textureCache';
import {
  resolveActiveTextureImage,
  retainActiveTextureImages,
  setActiveTextureImage,
} from '../../src/engine/renderer/activeTextureImages';

describe('active Appearance texture images', () => {
  it('keeps every active image available after the 16-entry reuse cache evicts earlier paths', () => {
    const reuseCache = new TextureCache<string>(16);
    const activeSheets = Array.from({ length: 20 }, (_, index) => ({
      cacheKey: `placeholder:textures/custom-${index}.png`,
      image: `decoded-image-${index}`,
    }));
    let activeImages: ReadonlyMap<string, string> = new Map();

    for (const { cacheKey, image } of activeSheets) {
      reuseCache.set(cacheKey, image);
      activeImages = setActiveTextureImage(activeImages, cacheKey, image);
    }

    expect(reuseCache.get(activeSheets[0].cacheKey)).toBeUndefined();

    const assembledImages = activeSheets.map(({ cacheKey }) =>
      resolveActiveTextureImage(cacheKey, activeImages, (key) => reuseCache.get(key)),
    );

    expect(assembledImages).toEqual(activeSheets.map(({ image }) => image));
    expect(assembledImages.every((image) => image !== undefined)).toBe(true);
  });

  it('prunes removed paths while keeping their images available through the reuse cache', () => {
    const reuseCache = new TextureCache<string>(16);
    const removedKey = 'placeholder:textures/old-hair.png';
    const retainedKey = 'placeholder:textures/current-top.png';
    const addedKey = 'placeholder:textures/new-pants.png';
    const removedImage = 'decoded-old-hair';
    const retainedImage = 'decoded-current-top';
    const addedImage = 'decoded-new-pants';
    reuseCache.set(removedKey, removedImage);
    reuseCache.set(retainedKey, retainedImage);

    let activeImages: ReadonlyMap<string, string> = new Map();
    activeImages = setActiveTextureImage(activeImages, removedKey, removedImage);
    activeImages = setActiveTextureImage(activeImages, retainedKey, retainedImage);
    activeImages = retainActiveTextureImages(activeImages, new Set([retainedKey, addedKey]));

    expect([...activeImages.keys()]).toEqual([retainedKey]);
    expect(resolveActiveTextureImage(removedKey, activeImages, (key) => reuseCache.get(key)))
      .toBe(removedImage);

    activeImages = setActiveTextureImage(activeImages, addedKey, addedImage);
    let reuseLookups = 0;
    const removedLookup = resolveActiveTextureImage(removedKey, activeImages, (key) => {
      reuseLookups += 1;
      return reuseCache.get(key);
    });

    expect(activeImages.has(removedKey)).toBe(false);
    expect(removedLookup).toBe(removedImage);
    expect(reuseLookups).toBe(1);
  });

  it('uses one active image entry when multiple residents or layers share a path', () => {
    const cacheKey = 'placeholder:textures/shared-accessory.png';
    const image = 'decoded-shared-accessory';
    let activeImages: ReadonlyMap<string, string> = new Map();
    activeImages = setActiveTextureImage(activeImages, cacheKey, image);
    const afterAnotherResidentUsesTheSamePath = setActiveTextureImage(activeImages, cacheKey, image);

    expect(afterAnotherResidentUsesTheSamePath.size).toBe(1);
    expect(resolveActiveTextureImage(cacheKey, afterAnotherResidentUsesTheSamePath, () => undefined))
      .toBe(image);
  });

  it('keeps identical texture paths separate across packs', () => {
    const placeholderKey = 'placeholder:textures/custom-hair.png';
    const alternateKey = 'alternate:textures/custom-hair.png';
    let activeImages: ReadonlyMap<string, string> = new Map();
    activeImages = setActiveTextureImage(activeImages, placeholderKey, 'placeholder-image');
    activeImages = setActiveTextureImage(activeImages, alternateKey, 'alternate-image');

    expect(activeImages.size).toBe(2);
    expect(resolveActiveTextureImage(placeholderKey, activeImages, () => undefined))
      .toBe('placeholder-image');
    expect(resolveActiveTextureImage(alternateKey, activeImages, () => undefined))
      .toBe('alternate-image');
  });

  it('keeps reusable base-path images available with an empty appearance catalog and leaves missing paths empty', () => {
    const reuseCache = new TextureCache<string>(16);
    const baseTextureKey = 'placeholder:textures/characters/body-standard.png';
    reuseCache.set(baseTextureKey, 'decoded-base-body');
    const priorActiveImages = setActiveTextureImage(
      new Map<string, string>(),
      'placeholder:textures/previous-appearance.png',
      'decoded-previous-appearance',
    );
    const emptyCatalog = retainActiveTextureImages(priorActiveImages, new Set<string>());

    expect(emptyCatalog.size).toBe(0);
    expect(resolveActiveTextureImage(baseTextureKey, emptyCatalog, (key) => reuseCache.get(key)))
      .toBe('decoded-base-body');
    expect(resolveActiveTextureImage('placeholder:textures/unregistered.png', emptyCatalog, (key) => reuseCache.get(key)))
      .toBeUndefined();
  });
});
