/** Store a decoded image for a texture path that is currently active. */
export function setActiveTextureImage<T>(
  images: ReadonlyMap<string, T>,
  cacheKey: string,
  image: T,
): ReadonlyMap<string, T> {
  if (images.get(cacheKey) === image) return images;
  const next = new Map(images);
  next.set(cacheKey, image);
  return next;
}

/** Drop image references for paths that are no longer in the active catalog. */
export function retainActiveTextureImages<T>(
  images: ReadonlyMap<string, T>,
  activeCacheKeys: ReadonlySet<string>,
): ReadonlyMap<string, T> {
  let hasInactiveImage = false;
  for (const cacheKey of images.keys()) {
    if (!activeCacheKeys.has(cacheKey)) {
      hasInactiveImage = true;
      break;
    }
  }
  if (!hasInactiveImage) return images;

  return new Map([...images].filter(([cacheKey]) => activeCacheKeys.has(cacheKey)));
}

/** Prefer an active image before consulting the bounded reuse cache. */
export function resolveActiveTextureImage<T>(
  cacheKey: string,
  activeImages: ReadonlyMap<string, T>,
  getReusableImage: (cacheKey: string) => T | undefined,
): T | undefined {
  return activeImages.get(cacheKey) ?? getReusableImage(cacheKey);
}
