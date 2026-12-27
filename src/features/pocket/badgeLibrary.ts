import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { phoneTools } from '../demo/autofill';
import { appLogos, bankLogos } from './logos';

export const badgeCategories = [
  { id: 'banking', label: 'Banks & wallets' },
  { id: 'apps', label: 'Apps & mail' },
  { id: 'fun', label: 'Emoji & symbols' },
  { id: 'photos', label: 'Personal photos' },
] as const;

export type BadgeCategory = (typeof badgeCategories)[number]['id'];

export const bankMarks = bankLogos.map(({ mark }) => mark);
export const appMarks = [...appLogos.map(({ mark }) => mark), '📧', '💬', '🎮', '🎵', '📷', '🛒'];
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
  // A saved resident can still refer to this file after it leaves the picker.
  for (const { id } of badgeCategories) {
    const entry = new File(categoryFolder(id), name);
    if (entry.exists) entry.delete();
  }
}

// Retire a file only when neither the gallery nor any saved resident uses it.
export function clearRemovedImages(references: readonly (string | undefined)[] = []) {
  try {
    const folder = images();
    if (!folder.exists) return;
    const kept = new Set<string>();
    for (const uri of references) {
      const name = uri && imageName(uri);
      if (name) kept.add(name);
    }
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

export type BadgeImageDraft = {
  uri: string;
  extension: 'jpeg' | 'png' | 'gif';
};

const maxGifBytes = 3 * 1024 * 1024;
const maxPhotoBytes = 12 * 1024 * 1024;

export async function chooseBadgeImage(): Promise<BadgeImageDraft | undefined> {
  phoneTools()?.errand?.(true);
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    // Android preserves GIF frames only with the original quality and no
    // system editing. Still images go to Harpoc's own crop screen instead.
    quality: 1,
    allowsEditing: false,
    exif: false,
  }).finally(() => phoneTools()?.errand?.(false));
  if (result.canceled || !result.assets[0]) return;
  const asset = result.assets[0];
  const source = new File(asset.uri);
  if (!source.uri.startsWith(Paths.cache.uri.replace(/\/$/, '') + '/')) throw new Error('Photo unavailable');
  try {
    if (
      !asset.width ||
      !asset.height ||
      asset.width * asset.height > 24_000_000 ||
      !source.size ||
      source.size > maxPhotoBytes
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
    if (!extension || (extension === 'gif' && (source.size > maxGifBytes || asset.width * asset.height > 1024 * 1024)))
      throw new Error('Unsupported photo');
    return { uri: source.uri, extension };
  } catch (error) {
    discardBadgeImage({ uri: source.uri, extension: 'jpeg' });
    throw error;
  }
}

export function discardBadgeImage(draft: BadgeImageDraft) {
  const source = new File(draft.uri);
  try {
    if (source.exists) source.delete();
  } catch {
    // The selected image is temporary cache art and can be discarded later.
  }
}

// Persist only art selected by the user, in a generic category without any
// connection to resident names, account identifiers or vault data. GIFs are
// copied byte-for-byte, while still images use the exact crop the user chose.
export async function saveBadgeImage(category: BadgeCategory, draft: BadgeImageDraft, crop?: Uint8Array) {
  const source = new File(draft.uri);
  let cropped: File | undefined;
  try {
    let selected = source;
    let extension = draft.extension;
    if (extension !== 'gif') {
      if (!crop?.length) throw new Error('Choose a crop first');
      cropped = new File(source.uri + '.crop.png');
      cropped.create({ overwrite: true });
      await cropped.write(crop);
      selected = cropped;
      extension = 'png';
    }
    const folder = images();
    folder.create({ intermediates: true, idempotent: true });
    const key = selected.md5?.toLowerCase();
    if (!key) throw new Error('Photo unavailable');
    const target = new File(folder, key + '.' + extension);
    if (!target.exists) await selected.copy(target);
    moveSavedImage(target.uri, category);
    return target.uri;
  } finally {
    discardBadgeImage(draft);
    if (cropped?.exists) cropped.delete();
  }
}
