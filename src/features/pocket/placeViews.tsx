import { useEffect, useState } from 'react';
import { drawAsPicture, Skia, type SkImage } from '@shopify/react-native-skia';
import { placeOf } from './maps';
import { board } from './maps/board';
import { loadPictures } from './pictures';
import { GroundArt, picturesOf, PropsArt } from './Scene';
import { pack } from './wardrobe';

/** Every place as one picture, for the doors that lead to it. Two dots to a picture pixel, so it stays crisp on a card. */
export const viewSize = { width: board.width * 2, height: board.height * 2 } as const;
const views = new Map<number, SkImage>();
const jobs = new Map<number, Promise<void>>();

async function draw(theme: number) {
  const place = placeOf(theme), { ground, props } = picturesOf(place);
  const textures = await loadPictures([...ground, ...props]);
  const drawn = await drawAsPicture(
    <>
      <GroundArt place={place} {...viewSize} textures={textures} />
      <PropsArt place={place} {...viewSize} textures={textures} paused />
    </>, Skia.XYWHRect(0, 0, viewSize.width, viewSize.height));
  const surface = Skia.Surface.Make(viewSize.width, viewSize.height);
  if (!surface) return;
  const canvas = surface.getCanvas();
  canvas.drawColor(Skia.Color(place.indoor ? '#4A3540' : place.ground));
  canvas.drawPicture(drawn);
  views.set(theme, surface.makeImageSnapshot());
}

/** The places behind the doors, each as soon as it is drawn. One after another, so the lab never stutters. */
export function usePlaceViews(themes: readonly number[]): ReadonlyMap<number, SkImage> {
  const all = [...new Set(themes)].join();
  const [ready, set] = useState<ReadonlyMap<number, SkImage>>(() => new Map(views));
  useEffect(() => {
    if (!pack || !all) return;
    let active = true;
    void (async () => {
      for (const theme of all.split(',').map(Number)) {
        if (views.has(theme)) continue;
        let job = jobs.get(theme);
        if (!job) {
          job = draw(theme).catch(() => { jobs.delete(theme); });
          jobs.set(theme, job);
        }
        await job;
        if (!active) return;
        set(new Map(views));
        await new Promise((next) => { setTimeout(next, 40); });
      }
      if (active) set(new Map(views));
    })();
    return () => { active = false; };
  }, [all]);
  return ready;
}
