import { describe, expect, it, jest } from '@jest/globals';
import { File } from 'expo-file-system';
import { launchImageLibraryAsync } from 'expo-image-picker';
import {
  badgeCategory,
  bankMarks,
  clearRemovedImages,
  importBadgeImage,
  isBadgeImage,
  moveSavedImage,
  removeSavedImage,
  savedImages,
} from '../../src/features/pocket/badgeLibrary';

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
      return '/9j/';
    }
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
    const uri = (await importBadgeImage('photos'))!;
    expect(launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        allowsEditing: true,
        aspect: [1, 1],
      }),
    );
    expect(await importBadgeImage('photos')).toBe(uri);
    expect(savedImages('photos')).toEqual([uri]);
    moveSavedImage(uri, 'banking');
    clearRemovedImages();
    expect(savedImages('photos')).toEqual([]);
    expect(savedImages('banking')).toEqual([uri]);
    expect(badgeCategory(uri)).toBe('banking');
    removeSavedImage(uri);
    expect(savedImages('banking')).toEqual([]);
    expect(new File(uri).exists).toBe(true);
    clearRemovedImages();
    expect(new File(uri).exists).toBe(false);
  });
});
