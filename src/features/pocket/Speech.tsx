import { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  Canvas,
  Group,
  Atlas,
  Skia,
  FilterMode,
  Image as PixelImage,
  useImage,
} from '@shopify/react-native-skia';
import { textureSourceFor } from '../../assets/textureSources';
import { Still } from './Sakuga';
import { ui } from './kit';

export function Pip({
  size = 48,
  roam = false,
  talking = false,
  walking: moving,
  facingLeft,
}: {
  size?: number;
  roam?: boolean;
  talking?: boolean;
  walking?: boolean;
  facingLeft?: boolean;
}) {
  const still = useContext(Still);
  const [tick, next] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => next((n) => (n + 1) % 88), 125);
    return () => clearInterval(id);
  }, [still, roam, talking]);
  const sheet = useImage(require('../../../assets/pocket/pip.png'));
  const t = still || !roam || talking ? 0 : tick;
  const walking = !still && (moving ?? ((t >= 22 && t < 38) || (t >= 50 && t < 66)));
  const left = facingLeft ?? (t >= 50 && t < 66);
  const frame = walking
    ? 3 + (tick % 4)
    : talking && !still && tick % 3 === 0
      ? 2
      : !still && (tick === 15 || tick === 70)
        ? 1
        : 0;
  const x = Math.max(0, Math.min(16, t - 22, 66 - t)) * Math.min(42, size) * 0.054;
  return (
    <View
      pointerEvents="none"
      style={{ width: size, height: size, transform: [{ translateX: x }, { scaleX: left ? -1 : 1 }] }}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        {sheet && (
          <Atlas
            image={sheet}
            sprites={[Skia.XYWHRect(frame * 64, 0, 64, 64)]}
            transforms={[Skia.RSXform(size / 64, 0, 0, 0)]}
            sampling={{ filter: FilterMode.Nearest }}
          />
        )}
      </Canvas>
    </View>
  );
}

// Stretch the blank UI tile only along straight runs. Corners and tail keep their pixels.
export function Speech({ text, width, large = false }: { text: string; width: number; large?: boolean }) {
  const tile = useImage(textureSourceFor('limezu', 'environment.dialogue.sheet') ?? null);
  const [height, measure] = useState(large ? 76 : 36);
  const unit = large ? 3 : 2;
  const srcX = [0, 2, 4, 8, 10, 12],
    dstX = [0, 2 * unit, width / 2 - 2 * unit, width / 2 + 2 * unit, width - 2 * unit, width];
  const srcY = [0, 3, 10, 15],
    dstY = [0, 3 * unit, height - 5 * unit, height];
  return (
    <View
      pointerEvents="none"
      style={{
        width,
        paddingHorizontal: large ? 15 : 5,
        paddingTop: large ? 11 : 5,
        paddingBottom: large ? 20 : 11,
        backgroundColor: tile ? 'transparent' : '#FFF9E8',
      }}
      onLayout={(e) => measure(Math.round(e.nativeEvent.layout.height))}
    >
      {tile && (
        <Canvas style={StyleSheet.absoluteFill}>
          {srcX.slice(0, -1).map((sx, i) =>
            srcY.slice(0, -1).map((sy, j) => {
              const x = dstX[i]!,
                y = dstY[j]!,
                w = dstX[i + 1]! - x,
                h = dstY[j + 1]! - y;
              const dx = w / (srcX[i + 1]! - sx),
                dy = h / (srcY[j + 1]! - sy);
              return (
                <Group key={i + '-' + j} clip={{ x, y, width: w, height: h }}>
                  <PixelImage
                    image={tile}
                    x={x - sx * dx}
                    y={y - sy * dy}
                    width={12 * dx}
                    height={15 * dy}
                    fit="fill"
                    sampling={{ filter: FilterMode.Nearest }}
                  />
                </Group>
              );
            }),
          )}
        </Canvas>
      )}
      <Text
        accessibilityLiveRegion={large ? 'polite' : 'none'}
        numberOfLines={large ? undefined : 1}
        adjustsFontSizeToFit
        style={[ui.name, { fontSize: large ? 16 : 13, color: '#342E4F', textAlign: 'center' }]}
      >
        {text}
      </Text>
    </View>
  );
}

export function Emote({ index, size = 30 }: { index: number; size?: number }) {
  const image = useImage(textureSourceFor('limezu', 'environment.emotes.sheet') ?? null);
  return (
    <Canvas style={{ width: size, height: size }}>
      {image && (
        <Atlas
          image={image}
          sprites={[Skia.XYWHRect(index * 16, 0, 16, 16)]}
          transforms={[Skia.RSXform(size / 16, 0, 0, 0)]}
          sampling={{ filter: FilterMode.Nearest }}
        />
      )}
    </Canvas>
  );
}
