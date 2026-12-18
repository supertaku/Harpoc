import { premiumCharacterHd } from './premiumCharacterHdBundle';
import { premiumAssetPackReady } from './premiumAssetBundle';
import { textureSourceFor } from './textureSources';
import type { AssetDefinition } from './types';

export interface CharacterTexture {
  readonly source: number | undefined;
  readonly width: number;
  readonly height: number;
  readonly resolution: number;
}

function hdTextureFor(providerId: string, asset: AssetDefinition) {
  return providerId === 'limezu' && premiumAssetPackReady ? premiumCharacterHd[asset.id] : undefined;
}

/** Logical frames and placement always use the original manifest dimensions. */
export function characterTextureFor(providerId: string, asset: AssetDefinition): CharacterTexture {
  return hdTextureFor(providerId, asset) ?? {
    source: textureSourceFor(providerId, asset.id),
    ...asset.dimensions,
    resolution: 1,
  };
}

/** A small frame-only texture keeps the editor's scrolling option grid cheap. */
export function characterThumbnailTextureFor(providerId: string, asset: AssetDefinition): CharacterTexture & {
  readonly originX: number;
  readonly originY: number;
} {
  const hd = hdTextureFor(providerId, asset);
  if (!hd) return { ...characterTextureFor(providerId, asset), originX: 0, originY: 0 };
  return {
    source: hd.thumbnail,
    width: hd.thumbnailFrame.width * hd.resolution,
    height: hd.thumbnailFrame.height * hd.resolution,
    resolution: hd.resolution,
    originX: hd.thumbnailFrame.x,
    originY: hd.thumbnailFrame.y,
  };
}
