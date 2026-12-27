import { useEffect, useState } from 'react';
import { loadData, Skia, type SkImage } from '@shopify/react-native-skia';
import { textureSourceFor } from '../../assets/textureSources';

/** Town props are named without their prefix, such as 'tent'. Everything else uses its full ID. */
export function assetId(key: string) {
  return key.includes('.') ? key : 'prop.town.' + key;
}

export function decode(source: number | string | null) {
  return loadData(source, (data) => Skia.Image.MakeImageFromEncoded(data));
}

// Pictures stay ready once loaded, so coming back to a place never flashes empty ground.
const pictures = new Map<string, SkImage>();
const loading = new Map<string, Promise<SkImage | null>>();
function picture(key: string) {
  let job = loading.get(key);
  if (!job) {
    job = decode(textureSourceFor('limezu', assetId(key)) ?? null).then((image) => {
      if (image) pictures.set(key, image);
      else loading.delete(key);
      return image;
    }, () => {
      loading.delete(key);
      return null;
    });
    loading.set(key, job);
  }
  return job;
}

/** One picture, or null until it has loaded. */
export function usePicture(key: string) {
  const [image, set] = useState(() => pictures.get(key) ?? null);
  useEffect(() => {
    let active = true;
    void picture(key).then((next) => active && set(next));
    return () => { active = false; };
  }, [key]);
  return image;
}

/** Every picture at once, for drawing outside of the screen. */
export async function loadPictures(keys: readonly string[]): Promise<ReadonlyMap<string, SkImage | null>> {
  return new Map(await Promise.all([...new Set(keys)].map(async (key) => [key, await picture(key)] as const)));
}

/** Every picture at once, so a place appears whole. Undefined until all have loaded. */
export function usePictures(keys: readonly string[]): ReadonlyMap<string, SkImage | null> | undefined {
  const [ready, set] = useState<ReadonlyMap<string, SkImage | null> | undefined>(
    () => (keys.every((key) => pictures.has(key)) ? pictures : undefined),
  );
  useEffect(() => {
    let active = true;
    void loadPictures(keys).then((loaded) => active && set(loaded));
    return () => { active = false; };
  }, [keys]);
  return ready;
}
