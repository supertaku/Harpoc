import { createContext, useContext, useEffect, useState, useMemo, memo, type ReactNode } from 'react';
import { AppState, View, StyleSheet } from 'react-native';
import { Rect, Circle, LinearGradient, RadialGradient, vec } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { periodAt, daylight, type Period } from './daylight';
import type { Piece } from './scenery';

const localPeriod = () => periodAt(new Date().getHours());
const Sky = createContext<Period>('afternoon');
const Preview = createContext<{ local: Period; show: (value?: Period) => void }>({
  local: 'afternoon',
  show: () => {},
});
export const usePreview = () => useContext(Preview);
export function DayClock({ children }: { children: ReactNode }) {
  const [preview, show] = useState<Period>();
  useEffect(() => {
    if (!preview) return;
    const reset = setTimeout(() => show(undefined), 18000);
    return () => clearTimeout(reset);
  }, [preview]);
  const [period, setPeriod] = useState(localPeriod);
  useEffect(() => {
    // Align updates to the phone's wall clock. Re-check even between phase
    // boundaries so clock and timezone changes are picked up in the foreground.
    let clock: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(clock);
      setPeriod(localPeriod());
      clock = setTimeout(refresh, 15000 - (Date.now() % 15000));
    };
    refresh();
    const wake = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
      else {
        clearTimeout(clock);
        show(undefined);
      }
    });
    return () => {
      clearTimeout(clock);
      wake.remove();
    };
  }, []);
  return (
    <Preview.Provider value={{ local: period, show }}>
      <Sky.Provider value={preview ?? period}>{children}</Sky.Provider>
    </Preview.Provider>
  );
}
export const useDaylight = () => useContext(Sky);

type Props = { width: number; height: number; pieces?: Piece[]; plaza?: boolean; theme?: number };
const posts = new Set(['lanternpost', 'stadium', 'citylight', 'signal', 'yellow', 'phone', 'lamp', 'pole']);
const vendors = new Set([
  'tacos',
  'ice',
  'market',
  'berrycart',
  'florist',
  'lemonade',
  'sweets',
  'pizza',
  'stand',
  'kiosk',
  'flowercart',
  'busstop',
  'grill',
]);
function Glow({ x, y, r, colors }: { x: number; y: number; r: number; colors: string[] }) {
  return (
    <Circle cx={x} cy={y} r={r}>
      <RadialGradient c={vec(x, y)} r={r} colors={colors} />
    </Circle>
  );
}
// Map-space lighting is attached to the same transform as the buildings.
// Do not tint passwords, badges, dialogue or touch controls.
export const Lighting = memo(function Lighting({ width: w, height: h, pieces, plaza, theme }: Props) {
  const period = useDaylight();
  const night = period === 'evening',
    dusk = period === 'sunset';
  const lights = useMemo(
    () => pieces?.filter(([id]) => id.startsWith('building.') || posts.has(id) || vendors.has(id)) ?? [],
    [pieces],
  );
  if (!w || !h) return null;
  const unit = w * (plaza ? 0.022 : 0.01);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient start={vec(dusk ? w : 0, 0)} end={vec(dusk ? 0 : w, h)} colors={daylight[period]} />
        </Rect>
        {night && (
          <>
            <Glow x={w * 0.74} y={h * 0.18} r={w * 0.78} colors={['#BEEBFF50', '#82C8FF20', '#93C6FF00']} />
            <Glow x={w * 0.28} y={h * 0.68} r={w * 0.68} colors={['#A5DEFF37', '#73A9FF14', '#75B6FF00']} />
          </>
        )}
        {dusk && <Glow x={w * 0.83} y={h * 0.44} r={w * 0.63} colors={['#FFD77A48', '#FFAA6300']} />}
        {(night || dusk) &&
          lights.map(([id, cx, base, size], i) => {
            const lamp = posts.has(id),
              shop = id.startsWith('building.');
            const x = (cx * w) / 100,
              y = (h * base) / 100;
            const radius = (lamp ? 6.6 : shop ? Math.max(7.5, Math.min(16, size * 0.65)) : 5.8) * unit;
            const blue = theme === 2 || (theme === 11 && lamp);
            const sourceY = y - Math.min(((size * w) / 100) * (lamp ? 1.65 : shop ? 0.28 : 0.35), unit * 8);
            return (
              <Glow
                key={i}
                x={x}
                y={sourceY}
                r={radius}
                colors={
                  blue
                    ? ['#CCFFFF9C', '#58E8FF53', '#52CBFF00']
                    : night
                      ? [lamp ? '#FFF4B5CF' : '#FFF4B596', '#FFBC564D', '#FFA54500']
                      : ['#FFF3C182', '#FFAD4100']
                }
              />
            );
          })}
        {night && !plaza && (
          <Glow x={w * 0.5} y={h * 0.5} r={w * 0.155} colors={['#70FFFA88', '#9DEEFF2F', '#74E4FF00']} />
        )}
        {night && plaza && (
          <Glow x={w * 0.45} y={h * 0.54} r={w * 0.47} colors={['#FFF09D99', '#FFCF7F44', '#FFBE7A00']} />
        )}
      </Canvas>
    </View>
  );
});

// Indoors the lamps are on. Rooms only get cosier in the evening, never hard to see.
const roomGlow: [RegExp, number, string[]][] = [
  [/lamp/, 9, ['#FFE9A08C', '#FFC9643A', '#FFB34700']],
  [/stove|fire|oven/, 8, ['#FFC27A78', '#FF9A4E2E', '#FF8A3D00']],
  [/window/, 7, ['#BFE0FF55', '#8FBEFF22', '#8FBEFF00']],
];
export const RoomLight = memo(function RoomLight({ width: w, height: h, pieces }: { width: number; height: number; pieces: Piece[] }) {
  const period = useDaylight();
  const night = period === 'evening';
  if (!w || !h || (!night && period !== 'sunset')) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient start={vec(0, 0)} end={vec(w, h)} colors={night ? ['#2A2C6650', '#2A275E5C'] : ['#FF9C5E26', '#8A4A6A2E']} />
        </Rect>
        {pieces.map(([id, x, base, size], i) => {
          const [, reach, colors] = roomGlow.find(([kind]) => kind.test(id)) ?? [];
          if (!reach || !colors) return null;
          return <Glow key={i} x={(x * w) / 100} y={(base * h) / 100 - (size * w) / 100} r={(reach * w) / 100} colors={colors} />;
        })}
        {night && <Glow x={w * 0.5} y={h * 0.5} r={w * 0.14} colors={['#8AFFF255', '#9DEEFF1E', '#74E4FF00']} />}
      </Canvas>
    </View>
  );
});
