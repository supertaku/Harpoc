import { createContext, memo, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Atlas, FilterMode, MipmapMode, Skia, type SkImage } from '@shopify/react-native-skia';
import { Image as IdentityImage } from 'expo-image';
import { characterTextureFor } from '../../assets/characterTextures';
import { resolveAppearance } from '../../assets/customization/resolveAppearance';
import { textureSourceFor } from '../../assets/textureSources';
import type { AssetRectangle } from '../../assets/types';
import type { Direction } from '../../contracts/world';
import { Canvas } from '../../ui/Canvas';
import type { Friend } from './model';
import { decode } from './pictures';
import { Still } from './Sakuga';
import { appearance, pack } from './wardrobe';

// Close enough to show the sharper drawings.
export const CloseUp = createContext(false);

// Share decoded layers between residents wearing the same outfit. Never decode one atlas per passerby.
const sheets = new Map<number, Promise<SkImage | null>>();
function loadSheet(source: number) {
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
      if (friend.head && /^(eyes|hair|accessory)/.test(layer)) continue;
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
  rect,
  scale,
  factor,
}: {
  source: number;
  rect: AssetRectangle;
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
      sprites={[Skia.XYWHRect(rect.x * factor, rect.y * factor, rect.width * factor, rect.height * factor)]}
      transforms={[Skia.RSXform(scale / factor, 0, ((32 - rect.width) * scale) / 2, 0)]}
      sampling={{ filter: FilterMode.Nearest }}
    />
  );
}

export const Sprite = memo(function Sprite({
  friend,
  direction = 'south',
  frame = 0,
  walking = false,
  seated = false,
  resting,
  size,
}: {
  friend: Pick<Friend, 'sprite' | 'look' | 'head'>;
  direction?: Direction;
  frame?: number;
  walking?: boolean;
  seated?: boolean;
  // Sitting on the ground, facing this way.
  resting?: Direction;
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
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden' }}>
      {pack && (
        <Canvas style={StyleSheet.absoluteFill}>
          {layers.map(({ definition: a, layer }) => {
            if (head && /^(eyes|hair|accessory)/.test(layer)) return null;
            const frames = a.animationFrames?.[walking ? 'walk' : 'idle']?.[direction];
            // Row five of the selected crop has two six-frame seated loops.
            const f = resting
              ? { x: ((resting === 'west' ? 6 : 0) + (frame % 6)) * 16, y: 96, width: 16, height: 32 }
              : seated
              ? { x: ((direction === 'west' ? 6 : 0) + (frame % 6)) * 16, y: 128, width: 16, height: 32 }
              : (frames?.[frame % frames.length] ?? a.frame);
            const { source, resolution } = hd
              ? characterTextureFor('limezu', a)
              : { source: textureSourceFor('limezu', a.id), resolution: 1 };
            return f && source ? (
              <SpriteLayer
                key={layer + ':' + source}
                source={source}
                rect={f}
                scale={scale}
                factor={resolution}
              />
            ) : null;
          })}
        </Canvas>
      )}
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
