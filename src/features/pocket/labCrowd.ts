import { useEffect, useState } from 'react';
import { FilterMode, MipmapMode, Skia, type SkImage } from '@shopify/react-native-skia';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { textureSourceFor } from '../../assets/textureSources';
import type { Look } from './duets';
import type { Face } from './maps/lab';
import type { Friend } from './model';
import { cellsOf, loadSheet, underHead } from './Sprite';
import { appearance, pack } from './wardrobe';

// Up to 120 people wait in the lab, most of them in the same suit. Everything one look can do in here is drawn once,
// on one small sheet, and the whole crowd is then a single picture.
const stances: readonly { look: Look; face: Face }[] = [
  { look: 'stand', face: 'south' }, { look: 'stand', face: 'east' }, { look: 'stand', face: 'west' },
  { look: 'sit', face: 'east' }, { look: 'sit', face: 'west' }, { look: 'phone', face: 'south' }, { look: 'read', face: 'south' },
];
export const crowdSteps = 6, crowdCell = 32;
/** The row of the sheet for a pose. The phone and the book are only ever held to the front. */
export const stanceOf = (look: Look, face: Face) =>
  Math.max(0, stances.findIndex((one) => one.look === look && (one.face === face || look === 'phone' || look === 'read')));

type Dressed = Pick<Friend, 'sprite' | 'look' | 'head'>;
export const lookKey = ({ sprite, look, head }: Dressed) => (look ? JSON.stringify(look) : '#' + sprite) + (head ? '+' : '');
const sheets = new Map<string, Promise<SkImage | null>>();

async function draw(friend: Dressed): Promise<SkImage | null> {
  const look = friend.look ?? appearance(friend.sprite);
  if (!pack || !look) return null;
  const layers = resolveAppearance(look, pack).layers.filter(({ layer }) => !friend.head || !underHead(layer));
  const images = await Promise.all(layers.map(({ definition }) => {
    const source = textureSourceFor('limezu', definition.id);
    return source ? loadSheet(source) : null;
  }));
  const surface = Skia.Surface.Make(crowdSteps * crowdCell, stances.length * crowdCell);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));
  layers.forEach(({ definition }, i) => {
    const image = images[i];
    if (image) stances.forEach(({ look, face }, row) => cellsOf(definition, crowdSteps, { look, direction: face }).forEach((f, step) =>
      canvas.drawImageRectOptions(image, Skia.XYWHRect(f.x, f.y, f.width, f.height),
        Skia.XYWHRect(step * crowdCell + (crowdCell - f.width) / 2, row * crowdCell, f.width, f.height), FilterMode.Nearest, MipmapMode.None)));
  });
  return surface.makeImageSnapshot();
}
function sheetOf(friend: Dressed) {
  const key = lookKey(friend);
  let job = sheets.get(key);
  if (!job) {
    if (sheets.size >= 200) sheets.delete(sheets.keys().next().value!);
    job = draw(friend).catch(() => null);
    sheets.set(key, job);
  }
  return job;
}

/** The sheets of everybody in the lab, by look. Whoever changes clothes keeps the old ones until the new ones are ready. */
export function useCrowd(friends: readonly Dressed[]): ReadonlyMap<string, SkImage> {
  const [ready, set] = useState<ReadonlyMap<string, SkImage>>(new Map());
  const wanted = [...new Map(friends.map((friend) => [lookKey(friend), friend]))];
  const all = wanted.map(([key]) => key).join('|');
  useEffect(() => {
    let active = true;
    void Promise.all(wanted.map(async ([key, friend]) => [key, await sheetOf(friend)] as const)).then((loaded) => {
      if (active) set(new Map(loaded.flatMap(([key, image]) => (image ? [[key, image] as const] : []))));
    });
    return () => { active = false; };
    // The looks are all that counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all]);
  return ready;
}
