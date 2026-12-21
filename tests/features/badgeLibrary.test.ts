import { describe, expect, it, jest } from '@jest/globals';
import { File } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';
import {
  badgeCategory,
  bankMarks,
  clearRemovedImages,
  chooseBadgeImage,
  discardBadgeImage,
  saveBadgeImage,
  isBadgeImage,
  moveSavedImage,
  removeSavedImage,
  savedImages,
} from '../../src/features/pocket/badgeLibrary';
import { centerCrop, panCrop, zoomCrop } from '../../src/features/pocket/badgeCrop';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///cache/art.jpg', width: 480, height: 480 }],
  })),
}));

jest.mock('expo-file-system', () => {
  const files = new Set<string>();
  class Item {
    uri: string;
    constructor(base: string | Item, name?: string) {
      this.uri = (typeof base === 'string' ? base : base.uri) + (name ? '/' + name : '');
    }
    get name() {
      return this.uri.split('/').pop();
    }
    get exists() {
      return files.has(this.uri);
    }
    create() {
      files.add(this.uri);
    }
    delete() {
      files.delete(this.uri);
    }
  }
  class File extends Item {
    size = 2048;
    md5 = 'ab'.repeat(16);
    async base64() {
      return this.name?.endsWith('.gif') ? 'R0lGODlh' : '/9j/';
    }
    async write() {}
    copy(target: File) {
      target.create();
    }
  }
  class Directory extends Item {
    list() {
      return [...files].filter((path) => path.startsWith(this.uri + '/')).map((path) => new File(path));
    }
  }
  return { File, Directory, Paths: { document: 'file:///local', cache: { uri: 'file:///cache' } } };
});

describe('badge library', () => {
  it('groups the Philippine app icons separately from photos and symbols', () => {
    expect(bankMarks).toEqual(expect.arrayContaining(['MariBank', 'Maya', 'GoTyme', 'UnionBank']));
    for (const mark of bankMarks) expect(badgeCategory(mark)).toBe('banking');
    expect(badgeCategory('Gmail')).toBe('apps');
    expect(badgeCategory('🐱')).toBe('fun');
    expect(isBadgeImage('file:///local/resident-images/images/../invalid.jpeg')).toBe(false);
  });

  it('crops, reuses, moves and retires art without invalidating a live face', async () => {
    const crop = new Uint8Array([1, 2, 3]);
    new File('file:///cache/art.jpg').create();
    const photo = (await chooseBadgeImage())!;
    expect(photo.extension).toBe('jpeg');
    expect(savedImages('photos')).toEqual([]);
    const uri = await saveBadgeImage('photos', photo, crop);
    expect(new File(photo.uri).exists).toBe(false);
    expect(uri).toMatch(/\.png$/);
    expect(launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        allowsEditing: false,
        quality: 1,
      }),
    );
    new File('file:///cache/art.jpg').create();
    expect(await saveBadgeImage('photos', (await chooseBadgeImage())!, crop)).toBe(uri);
    expect(savedImages('photos')).toEqual([uri]);
    moveSavedImage(uri, 'banking');
    clearRemovedImages();
    expect(savedImages('photos')).toEqual([]);
    expect(savedImages('banking')).toEqual([uri]);
    expect(badgeCategory(uri)).toBe('banking');
    removeSavedImage(uri);
    expect(savedImages('banking')).toEqual([]);
    clearRemovedImages([undefined, uri]);
    expect(new File(uri).exists).toBe(true);
    clearRemovedImages();
    expect(new File(uri).exists).toBe(false);
  });

  it('recognizes a GIF automatically and saves its original format without cropping', async () => {
    new File('file:///cache/art.gif').create();
    jest.mocked(launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/art.gif', width: 320, height: 320 }],
    });
    const gif = (await chooseBadgeImage())!;
    expect(gif.extension).toBe('gif');
    const saveCrop = jest.spyOn(File.prototype, 'write');
    const uri = await saveBadgeImage('fun', gif);
    expect(saveCrop).not.toHaveBeenCalled();
    saveCrop.mockRestore();
    expect(uri).toMatch(/\.gif$/);
    expect(savedImages('fun')).toEqual([uri]);
    removeSavedImage(uri);
    clearRemovedImages();
  });

  it('discards an image without adding it to the collection if cropping is cancelled', async () => {
    new File('file:///cache/art.jpg').create();
    const photo = (await chooseBadgeImage())!;
    discardBadgeImage(photo);
    expect(new File(photo.uri).exists).toBe(false);
    expect(savedImages('photos')).toEqual([]);
  });

  it('pans and magnifies a square crop without leaving the image bounds', () => {
    const size = { width: 600, height: 400 };
    const crop = centerCrop(size);
    expect(crop).toEqual({ x: 100, y: 0, side: 400 });
    expect(panCrop(size, crop, -1000, 1000, 200)).toEqual({ x: 200, y: 0, side: 400 });
    const close = zoomCrop(size, crop, 2);
    expect(close).toEqual({ x: 200, y: 100, side: 200 });
    expect(panCrop(size, close, 50, -50, 200)).toEqual({ x: 150, y: 150, side: 200 });
    expect(zoomCrop(size, close, 20).side).toBe(100);
    expect(zoomCrop(size, close, 0.05).side).toBe(400);
  });
});
