import { FilterMode, MipmapMode, Skia, type SkImage } from '@shopify/react-native-skia';
import type { WorldMap } from '../../contracts/world-map';
import type { MapTextureValue } from './mapTextureCatalog';
import { createSceneDrawPlan } from './drawPlan';

/** A single 640 x 880 overview instead of reconciling the entire town at street cadence. */
export function townOverview(map: WorldMap, textures: ReadonlyMap<string, MapTextureValue<SkImage>>) {
  const { width, height } = map.bounds;
  const surface = Skia.Surface.Make(Math.ceil(width / 3), Math.ceil(height / 3));
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.scale(1 / 3, 1 / 3);
  const paint = Skia.Paint();
  const plan = createSceneDrawPlan(map.layers, []);
  const draw = (id: string, x: number, y: number, w: number, h: number) => {
    const image = textures.get(id)?.image;
    if (!image) return;
    canvas.drawImageRectOptions(image, Skia.XYWHRect(0, 0, image.width(), image.height()),
      Skia.XYWHRect(x, y, w, h), FilterMode.Nearest, MipmapMode.None, paint);
  };
  for (const layer of plan.tileLayers) {
    layer.cells.forEach((cell, i) => {
      if (cell) draw(cell.assetId, i % layer.columns * 16, Math.floor(i / layer.columns) * 16, 16, 16);
    });
  }
  for (const command of plan.worldCommands) {
    if (command.kind !== 'object') continue;
    const g = command.object.geometry;
    if (g.kind !== 'tile') continue;
    if (g.transform.flipDiagonal) {
      canvas.save();
      canvas.rotate(90, g.x + g.width / 2, g.y + g.height / 2);
    }
    draw(g.assetId, g.x, g.y, g.width, g.height);
    if (g.transform.flipDiagonal) canvas.restore();
  }
  surface.flush();
  const image = surface.makeImageSnapshot();
  surface.dispose();
  paint.dispose();
  return image;
}
