import { createContext, memo, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Atlas, FilterMode, MipmapMode, Skia, type SkImage } from '@shopify/react-native-skia';
import { Image as IdentityImage } from 'expo-image';
import { characterTextureFor } from '../../assets/characterTextures';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { textureSourceFor } from '../../assets/textureSources';
import type { AssetDefinition, AssetRectangle } from '../../assets/types';
import type { Direction } from '../../contracts/world';
import { Canvas } from '../../ui/Canvas';
import type { Look } from './duets';
import type { Friend } from './model';
import { decode } from './pictures';
import { Still } from './Sakuga';
import { appearance, pack } from './wardrobe';

// Close enough to show the sharper drawings.
export const CloseUp = createContext(false);

// Share decoded layers between residents wearing the same outfit. Never decode one atlas per passerby.
const sheets = new Map<number, Promise<SkImage | null>>();
export function loadSheet(source: number) {
  let request = sheets.get(source);
  if (!request) {
    if (sheets.size >= 48) sheets.delete(sheets.keys().next().value!);
    request = decode(source).catch(() => null);
    sheets.set(source, request);
  }
  return request;
}

// Compose only the resident's appearance. Never capture the screen or a form.
export async function residentPortrait(friend: Pick<Friend, 'sprite' | 'look' | 'head'>) {
  const look = friend.look ?? appearance(friend.sprite);
  if (!pack || !look) return '';
  const surface = Skia.Surface.MakeOffscreen(128, 128);
  if (!surface) return '';
  try {
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color('transparent'));
    for (const { definition, layer } of resolveAppearance(look, pack).layers) {
      if (friend.head && underHead(layer)) continue;
      const f = definition.animationFrames?.idle?.south?.[0] ?? definition.frame;
      const source = textureSourceFor('limezu', definition.id);
      if (!source || !f) continue;
      const image = await loadSheet(source);
      if (!image) continue;
      canvas.drawImageRectOptions(
        image,
        Skia.XYWHRect(f.x, f.y, f.width, f.height),
        Skia.XYWHRect((32 - f.width) * 2, 0, f.width * 4, f.height * 4),
        FilterMode.Nearest,
        MipmapMode.None,
      );
    }
    if (friend.head) {
      const head = await decode(friend.head);
      if (head) {
        const side = Math.min(head.width(), head.height());
        canvas.drawImageRectOptions(
          head,
          Skia.XYWHRect((head.width() - side) / 2, (head.height() - side) / 2, side, side),
          Skia.XYWHRect(35, 37, 59, 59),
          FilterMode.Linear,
          MipmapMode.None,
        );
        head.dispose();
      }
    }
    const result = surface.makeImageSnapshot();
    try {
      return result.encodeToBase64();
    } finally {
      result.dispose();
    }
  } finally {
    surface.dispose();
  }
}

function SpriteLayer({
  source,
  cells,
  scale,
  factor,
}: {
  source: number;
  cells: readonly AssetRectangle[];
  scale: number;
  factor: number;
}) {
  const [image, ready] = useState<SkImage | null>(null);
  useEffect(() => {
    let active = true;
    void loadSheet(source).then((value) => {
      if (active) ready(value);
    });
    return () => {
      active = false;
    };
  }, [source]);
  if (!image) return null;
  return (
    <Atlas
      image={image}
      sprites={cells.map((rect) => Skia.XYWHRect(rect.x * factor, rect.y * factor, rect.width * factor, rect.height * factor))}
      transforms={cells.map((rect, i) => Skia.RSXform(scale / factor, 0, (i * 32 + (32 - rect.width) / 2) * scale, 0))}
      sampling={{ filter: FilterMode.Nearest }}
    />
  );
}

// Rows of the character sheet. Sitting has six pictures for each side; the phone and the book skip taking them out.
const poses: Partial<Record<Look, { y: number; sides?: boolean; from?: number }>> = {
  sleep: { y: 64 }, sit: { y: 96, sides: true }, seat: { y: 128, sides: true }, phone: { y: 160, from: 4 }, read: { y: 192, from: 1 },
};

/** Where the steps of a pose are on the sheet of one layer. */
export function cellsOf(a: AssetDefinition, steps: number, { direction = 'south', walking = false, look: pose, tuck = 0 }: {
  direction?: Direction; walking?: boolean; look?: Look; tuck?: number;
}): AssetRectangle[] {
  const frames = a.animationFrames?.[walking ? 'walk' : 'idle']?.[direction], cell = pose && poses[pose];
  return Array.from({ length: steps }, (_, i) => {
    const base = cell && a.dimensions.height >= cell.y + 32
      ? { x: ((cell.sides && direction === 'west' ? 6 : cell.from ?? 0) + i) * 16, y: cell.y, width: 16, height: 32 }
      : frames?.[i % frames.length] ?? a.frame;
    return base && tuck ? { ...base, height: base.height - tuck } : base;
  }).filter((base) => !!base);
}
/** A picture on top of a face hides what the character wears there. */
export const underHead = (layer: string) => /^(eyes|hair|accessory)/.test(layer);

export const Sprite = memo(function Sprite({
  friend,
  direction = 'south',
  frame,
  walking = false,
  look: pose,
  tuck = 0,
  size,
}: {
  friend: Pick<Friend, 'sprite' | 'look' | 'head'>;
  direction?: Direction;
  frame?: number;
  walking?: boolean;
  // A pose other than standing and walking.
  look?: Look;
  // Leaves this many of the 32 picture rows out at the bottom, to sit behind furniture.
  tuck?: number;
  size: number;
}) {
  const layers = useMemo(() => {
    const look = friend.look ?? appearance(friend.sprite);
    return pack && look ? resolveAppearance(look, pack).layers : [];
  }, [friend.look, friend.sprite]);
  const scale = size / 32;
  const hd = useContext(CloseUp) || size >= 72;
  const still = useContext(Still);
  const head = friend.head;
  // All six steps are drawn once, side by side, and slide past a window. Drawing again at every step
  // was most of the work the town gave the phone.
  const steps = frame === undefined ? 1 : 6;
  const covered = !!head;
  const strip = useMemo(() => pack && (
    <Canvas style={StyleSheet.absoluteFill}>
      {layers.map(({ definition: a, layer }) => {
        if (covered && underHead(layer)) return null;
        const cells = cellsOf(a, steps, { direction, walking, look: pose, tuck });
        const { source, resolution } = hd
          ? characterTextureFor('limezu', a)
          : { source: textureSourceFor('limezu', a.id), resolution: 1 };
        return cells.length && source ? (
          <SpriteLayer
            key={layer + ':' + source}
            source={source}
            cells={cells}
            scale={scale}
            factor={resolution}
          />
        ) : null;
      })}
    </Canvas>
  ), [layers, covered, walking, direction, pose, tuck, hd, scale, steps]);
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden' }}>
      <View style={{ width: size * steps, height: size, transform: [{ translateX: -size * ((frame ?? 0) % steps) }] }}>
        {strip}
      </View>
      {head && (
        <IdentityImage
          source={{ uri: head }}
          contentFit="cover"
          autoplay={!still}
          style={{
            position: 'absolute',
            width: size * 0.46,
            height: size * 0.46,
            left: size * 0.27,
            top: size * 0.29,
            borderRadius: size * 0.13,
            borderWidth: 1,
            borderColor: '#352D4B',
            backgroundColor: '#FFF7E9',
          }}
        />
      )}
    </View>
  );
});
