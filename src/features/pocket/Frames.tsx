import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Atlas, FilterMode, Skia, type SkImage } from '@shopify/react-native-skia';
import type { AssetRectangle } from '../../assets/types';
import { Canvas } from '../../ui/Canvas';

/** Pictures of the same size, one after another on a sheet. */
export const row = (count: number, side: number): AssetRectangle[] =>
  Array.from({ length: count }, (_, i) => ({ x: i * side, y: 0, width: side, height: side }));

// Room between two steps. Without it a hair of the next one shows when the size isn't a whole number.
const gap = 2;

const Sheet = memo(function Sheet({ image, cells, columns, scale }: {
  image: SkImage; cells: readonly AssetRectangle[]; columns: number; scale: number;
}) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Atlas
        image={image}
        sprites={cells.map((f) => Skia.XYWHRect(f.x, f.y, f.width, f.height))}
        transforms={cells.map((f, i) => Skia.RSXform(scale, 0, (i % columns) * (f.width * scale + gap), Math.floor(i / columns) * (f.height * scale + gap)))}
        sampling={{ filter: FilterMode.Nearest }}
      />
    </Canvas>
  );
});

/**
 * One moving picture. Every step is drawn once, in a grid that slides past a window. Drawing again at
 * each step was most of the work the town gave the phone. `cells` must keep its identity.
 */
export function Frames({ image, cells, at, scale }: {
  image: SkImage | null; cells: readonly AssetRectangle[]; at: number; scale: number;
}) {
  const columns = useMemo(() => Math.ceil(Math.sqrt(cells.length)), [cells]);
  const width = cells[0]!.width * scale, height = cells[0]!.height * scale;
  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <View style={{
        width: (width + gap) * columns, height: (height + gap) * Math.ceil(cells.length / columns),
        transform: [{ translateX: -(at % columns) * (width + gap) }, { translateY: -Math.floor(at / columns) * (height + gap) }],
      }}>
        {image && <Sheet image={image} cells={cells} columns={columns} scale={scale} />}
      </View>
    </View>
  );
}
