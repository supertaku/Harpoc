import { memo, useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveAppearance } from '../assets/customization/resolveAppearance';
import { textureSourceFor } from '../assets/textureSources';
import type { AssetManifest } from '../assets/types';
import type { Appearance } from '../contracts/appearance';
import type { CameraViewport } from '../contracts/world-map';
import type { Vector2 } from '../contracts/world';
import { palette } from './theme';

// Label, focal tile, artwork and the width in tiles that frames the landmark.
const districts = [
  ['Pine Camp', 18, 22, 'prop.town.tent', 29],
  ['Academy', 60, 22, 'prop.town.clock', 34],
  ['Field Day', 102, 20, 'prop.town.basketball', 34],
  ['Cedar Row', 17, 54, 'building.town.sky', 34],
  ['Market Sq.', 60, 69, 'prop.town.fruit', 17],
  ['Arcade', 100, 64, 'building.town.coffee', 31],
  ['Gardens', 18, 94, 'prop.town.flowercart', 32],
  ['Old Town', 53, 94, 'building.town.brick', 29],
  ['Midtown', 101, 96, 'building.town.office', 32],
  ['West Pier', 11, 140, 'building.town.beacon', 23],
  ['Sunset Bay', 66, 140, 'prop.town.palm', 24],
  ['East Pier', 108, 138, 'building.town.gelato', 24],
  ['Windrise', 50, -9, 'prop.town.windmill', 22],
  ['Willow Lake', -10, 71, 'prop.town.gardenbird', 19],
  ['East End', 130, 57, 'building.town.garage', 20],
  ['Gull Key', 80, 171, 'prop.town.spade', 22],
] as const;

export function Artwork({ id, size = 30 }: { id: string; size?: number }) {
  const source = textureSourceFor('limezu', id);
  return source ? <Image accessible={false} source={source} resizeMode="contain" fadeDuration={0}
    style={{ width: size, height: size }} /> : null;
}

export function DistrictLabel({ index, overview }: { index: number; overview: boolean }) {
  const [title,,,art] = districts[index]!;
  return <View style={styles.location}>
    <Artwork id={overview ? 'prop.town.fruit' : art} />
    <Text style={styles.title}>{overview ? 'Market Sq.' : title}</Text>
    <Text style={styles.arrow}>{overview ? '+' : '▾'}</Text>
  </View>;
}

export function DistrictMap({ viewport, width, height, onJump }: {
  viewport: CameraViewport; width: number; height: number; onJump: (point: Vector2, span?: number) => void;
}) {
  const zoom = Math.min(viewport.width / width, viewport.height / height);
  const left = (viewport.width - width * zoom) / 2;
  const top = (viewport.height - height * zoom) / 2;
  return <View style={StyleSheet.absoluteFill}>
    <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={({ nativeEvent }) => {
      onJump({ x: (nativeEvent.locationX - left) / zoom, y: (nativeEvent.locationY - top) / zoom });
    }} />
    {districts.map(([title, x, y,, span], index) => {
      const pinWidth = Math.min(width * zoom / 3 - 4, 105);
      const cx = (x + 20) * 16 * zoom;
      const cy = (y + 20) * 16 * zoom;
      const pinX = index === 13 ? 0 : index === 14 ? width * zoom - pinWidth
        : index >= 12 ? cx - pinWidth / 2 : (index % 3 + 0.5) * width * zoom / 3 - pinWidth / 2;
      const pinY = index === 13 || index === 14 ? 96 * 16 * zoom
        : index === 5 ? 76 * 16 * zoom : index === 6 || index === 8 ? 117 * 16 * zoom : cy;
      return <Pressable key={title} accessibilityRole="button" accessibilityLabel={'Visit ' + title}
        onPress={() => onJump({ x: cx / zoom, y: cy / zoom }, span)}
        style={[styles.pin, {
          width: pinWidth, left: left + pinX,
          top: top + pinY - 22,
        }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.pinText}>{title}</Text>
      </Pressable>;
    })}
  </View>;
}

/** Crop a still from the same south-facing layers as the world sprite. */
export const Portrait = memo(function Portrait({ appearance, manifest }: { appearance: Appearance; manifest: AssetManifest }) {
  const layers = useMemo(() => resolveAppearance(appearance, manifest).layers, [appearance, manifest]);
  if (manifest.pack.id !== 'limezu') return null;
  return <View style={styles.portrait} pointerEvents="none">
    {layers.map(({ definition: a, layer }) => {
      const frame = a.animationFrames?.idle?.south?.[0] ?? a.frame;
      const source = textureSourceFor('limezu', a.id);
      if (!frame || !source) return null;
      return <Image key={layer} accessible={false} source={source} fadeDuration={0} resizeMode="stretch"
        style={{ position: 'absolute', width: a.dimensions.width * 2, height: a.dimensions.height * 2,
          left: -frame.x * 2, top: -frame.y * 2 - 17 }} />;
    })}
  </View>;
});

const styles = StyleSheet.create({
  location: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, minHeight: 48,
    backgroundColor: palette.badge, borderWidth: 2, borderBottomWidth: 4, borderColor: palette.canvas, borderRadius: 15 },
  title: { color: palette.canvas, fontWeight: '900', fontSize: 16 },
  arrow: { color: palette.canvas, fontWeight: '900', fontSize: 18 },
  pin: { position: 'absolute', height: 44, alignItems: 'center', justifyContent: 'center' },
  pinText: { fontSize: 13, fontWeight: '800', backgroundColor: palette.canvas, color: palette.badge,
    borderWidth: 1, borderColor: palette.badge, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9 },
  portrait: { width: 32, height: 40, overflow: 'hidden', borderRadius: 9, backgroundColor: palette.surfacePressed },
});
