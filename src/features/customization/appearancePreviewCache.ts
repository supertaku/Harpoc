import type { SkImage } from '@shopify/react-native-skia';
import { TextureCache } from '../../assets/textureCache';

/** Shared by the composed preview and its option thumbnails. */
export const appearancePreviewCache = new TextureCache<SkImage>(
  24,
  4 * 1024 * 1024,
  (image) => image.width() * image.height() * 4,
);

export function appearancePreviewSpriteKey(providerId: string, layer: string, texturePath: string): string {
  return `${providerId}:${layer}:${texturePath}`;
}
