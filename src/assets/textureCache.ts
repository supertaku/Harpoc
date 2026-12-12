export const MAX_TEXTURE_CACHE_BYTES = 64 * 1024 * 1024;

/** LRU cache for decoded textures, bounded by both entry count and estimated bytes. */
export class TextureCache<T> {
  private readonly entries = new Map<string, { readonly value: T; readonly decodedBytes: number }>();
  private decodedBytes = 0;

  constructor(
    private readonly capacity: number,
    private readonly maxDecodedBytes = Number.MAX_SAFE_INTEGER,
    private readonly estimateDecodedBytes: (value: T) => number = () => 1,
  ) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new Error('Texture cache capacity must be a positive integer.');
    }
    if (!Number.isSafeInteger(maxDecodedBytes) || maxDecodedBytes < 1) {
      throw new Error('Texture cache byte budget must be a positive safe integer.');
    }
  }

  get(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (entry === undefined) return undefined;
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    const existing = this.entries.get(key);
    if (existing) {
      this.entries.delete(key);
      this.decodedBytes -= existing.decodedBytes;
    }

    const decodedBytes = this.estimateDecodedBytes(value);
    if (!Number.isSafeInteger(decodedBytes) || decodedBytes < 0 || decodedBytes > this.maxDecodedBytes) {
      return;
    }

    this.entries.set(key, { value, decodedBytes });
    this.decodedBytes += decodedBytes;
    while (this.entries.size > this.capacity || this.decodedBytes > this.maxDecodedBytes) {
      const oldest = this.entries.keys().next().value as string | undefined;
      if (oldest === undefined) break;
      const removed = this.entries.get(oldest);
      this.entries.delete(oldest);
      if (removed) this.decodedBytes -= removed.decodedBytes;
    }
  }

  clear(): void {
    this.entries.clear();
    this.decodedBytes = 0;
  }
}
