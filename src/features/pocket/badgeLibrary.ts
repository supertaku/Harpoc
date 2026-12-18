import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

export const badgeCategories = [
  { id: 'banking', label: 'Banks & wallets' },
  { id: 'apps', label: 'Apps & mail' },
  { id: 'fun', label: 'Emoji & symbols' },
  { id: 'photos', label: 'Personal photos' },
] as const;

export type BadgeCategory = (typeof badgeCategories)[number]['id'];

export const bankMarks = ['BDO', 'BPI', 'GCash', 'MariBank', 'Maya', 'GoTyme', 'UnionBank', 'Tonik', 'CIMB'];
export const appMarks = ['Gmail', 'Spotify', '📧', '💬', '🎮', '🎵', '📷', '🛒'];
export const funMarks = ['🍓', '🐱', '💜', '🌸', '🐻', '🌻', '🌈', '🍄', '✉', '⭐', '✈️', '📚'];
export const marks = [...bankMarks, ...appMarks, ...funMarks];

export const categoryMarks: Record<BadgeCategory, string[]> = {
  banking: bankMarks,
  apps: appMarks,
  fun: funMarks,
  photos: [],
};

const root = () => new Directory(Paths.document, 'resident-images');
const images = () => new Directory(root(), 'images');
const categoryFolder = (category: BadgeCategory) => new Directory(root(), category);

function imageName(mark: string) {
  if (!mark.startsWith('file:')) return;
  const prefix = images().uri.replace(/\/$/, '') + '/';
  if (!mark.startsWith(prefix)) return;
  const name = mark.slice(prefix.length);
  return /^[a-f0-9]{32}\.(jpeg|png|gif)$/.test(name) ? name : undefined;
}

export function isBadgeImage(mark: string) {
  return mark.startsWith('data:image/') || !!imageName(mark);
}

export function badgeCategory(mark: string): BadgeCategory {
  const name = imageName(mark);
  return (
    badgeCategories.find(
      ({ id }) => categoryMarks[id].includes(mark) || (name && new File(categoryFolder(id), name).exists),
    )?.id ?? 'photos'
  );
}

export function savedImages(category: BadgeCategory): string[] {
  try {
    const folder = categoryFolder(category);
    if (!folder.exists) return [];
    return folder
      .list()
      .filter(
        (item): item is File => item instanceof File && /^[a-f0-9]{32}\.(jpeg|png|gif)$/.test(item.name),
      )
      .map((item) => new File(images(), item.name))
      .filter((item) => item.exists)
      .map((item) => item.uri);
  } catch {
    return [];
  }
}

export function moveSavedImage(uri: string, category: BadgeCategory) {
  const name = imageName(uri);
  if (!name || !new File(images(), name).exists) return;
  const folder = categoryFolder(category);
  folder.create({ intermediates: true, idempotent: true });
  const entry = new File(folder, name);
  entry.create({ overwrite: true });
  for (const { id } of badgeCategories) {
    if (id === category) continue;
    const previous = new File(categoryFolder(id), name);
    if (previous.exists) previous.delete();
  }
}

export function removeSavedImage(uri: string) {
  const name = imageName(uri);
  if (!name) return;
  // A resident can still refer to this file for the current unlocked session.
  for (const { id } of badgeCategories) {
    const entry = new File(categoryFolder(id), name);
    if (entry.exists) entry.delete();
  }
}

// On a new unlocked session, no previous residents can reference removed art.
export function clearRemovedImages() {
  try {
    const folder = images();
    if (!folder.exists) return;
    const kept = new Set<string>();
    for (const { id } of badgeCategories) {
      const category = categoryFolder(id);
      if (!category.exists) continue;
      for (const entry of category.list()) kept.add(entry.name);
    }
    for (const image of folder.list()) {
      if (image instanceof File && imageName(image.uri) && !kept.has(image.name)) image.delete();
    }
  } catch {
    // A failed cleanup must not interrupt access to the session.
  }
}

// Persist only art selected by the user, in a generic category without any
// connection to resident names, account identifiers or vault data.
export async function importBadgeImage(category: BadgeCategory, animated = false) {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: animated ? 1 : 0.8,
    allowsEditing: !animated,
    aspect: [1, 1],
    exif: false,
  });
  if (result.canceled || !result.assets[0]) return;
  const asset = result.assets[0];
  const source = new File(asset.uri);
  if (!source.uri.startsWith(Paths.cache.uri.replace(/\/$/, '') + '/')) throw new Error('Photo unavailable');
  try {
    if (
      !asset.width ||
      !asset.height ||
      asset.width * asset.height > 12_000_000 ||
      !source.size ||
      source.size > 3 * 1024 * 1024
    )
      throw new Error('Photo too large');
    const data = await source.base64();
    const extension = data.startsWith('R0lGOD')
      ? 'gif'
      : data.startsWith('iVBORw0KGgo')
        ? 'png'
        : data.startsWith('/9j/')
          ? 'jpeg'
          : undefined;
    if (!extension || (extension === 'gif' && asset.width * asset.height > 1024 * 1024))
      throw new Error('Unsupported photo');
    const folder = images();
    folder.create({ intermediates: true, idempotent: true });
    const key = source.md5?.toLowerCase();
    if (!key) throw new Error('Photo unavailable');
    const target = new File(folder, key + '.' + extension);
    if (!target.exists) await source.copy(target);
    moveSavedImage(target.uri, category);
    return target.uri;
  } finally {
    source.delete();
  }
}
