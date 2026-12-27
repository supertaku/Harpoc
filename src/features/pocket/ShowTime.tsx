import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { Circle, FilterMode, Group, Image as PixelImage, MipmapMode, RadialGradient, Rect, vec } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import type { Show } from './director';
import { board, type Thing } from './maps/board';
import { layer } from './Passing';
import { usePicture } from './pictures';
import { pixelOf } from './Scene';

type Size = { width: number; height: number };

/** What flies, rolls and dims during a scene. One clock runs all of it, and it stops together with the cast. */
export const ShowTime = memo(function ShowTime({ show, width, height, paused, over }: Size & { show: Show; paused: boolean; over: () => void }) {
  const [clock] = useState(() => new Animated.Value(0));
  const elapsed = useRef(0);
  const { length, things = [], dim, glow = [] } = show;
  useEffect(() => {
    if (paused) return;
    const since = Date.now(), left = Math.max(0, length - elapsed.current);
    Animated.timing(clock, { toValue: length, duration: left, easing: Easing.linear, useNativeDriver: true, isInteraction: false }).start();
    const timer = setTimeout(over, left);
    return () => {
      clearTimeout(timer);
      elapsed.current = Math.min(length, elapsed.current + Date.now() - since);
      clock.setValue(elapsed.current);
    };
  }, [paused, clock, length, over]);
  return (
    <>
      {dim && <Dark clock={clock} dim={dim} glow={glow} width={width} height={height} />}
      {things.map((thing, i) => <Flying key={i} thing={thing} clock={clock} width={width} height={height} />)}
    </>
  );
});

function Dark({ clock, dim: [from, to, dark], glow, width, height }: Size & { clock: Animated.Value; dim: [number, number, number]; glow: [number, number, number][] }) {
  const pools = glow.map(([x, y, r]) => ({ x: (x / board.width) * width, y: (y / board.height) * height, r: (r / board.width) * width }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: layer.dim,
      opacity: clock.interpolate({ inputRange: [from - 1, from, from + 700, Math.max(from + 701, to - 500), Math.max(from + 702, to)], outputRange: [0, 0, 1, 1, 0], extrapolate: 'clamp' }) }]}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group layer>
          <Rect x={0} y={0} width={width} height={height} color={`rgba(24, 18, 58, ${dark})`} />
          {pools.map(({ x, y, r }, i) => (
            <Circle key={i} cx={x} cy={y} r={r} blendMode="dstOut">
              <RadialGradient c={vec(x, y)} r={r} colors={['#000000F2', '#000000B2', '#00000000']} positions={[0, 0.55, 1]} />
            </Circle>
          ))}
        </Group>
        {pools.map(({ x, y, r }, i) => (
          <Circle key={i} cx={x} cy={y} r={r}>
            <RadialGradient c={vec(x, y)} r={r} colors={['#FFD6824C', '#FFD68200']} />
          </Circle>
        ))}
      </Canvas>
    </Animated.View>
  );
}

function Flying({ thing, clock, width, height }: Size & { thing: Thing; clock: Animated.Value }) {
  const { at, emoji, picture } = thing;
  const style = useMemo(() => {
    const times = at.map(([ms]) => ms), first = times[0]!, last = times.at(-1)!, fade = Math.min(180, (last - first) / 4);
    const path = (index: 1 | 2, scale: number) => clock.interpolate({ inputRange: times, outputRange: at.map((point) => point[index] * scale), extrapolate: 'clamp' });
    return {
      opacity: clock.interpolate({ inputRange: [first - 1, first, first + fade, last - fade, last], outputRange: picture ? [0, 1, 1, 1, 0] : [0, 0, 1, 1, 0], extrapolate: 'clamp' }),
      transform: [{ translateX: path(1, width / board.width) }, { translateY: path(2, height / board.height) }],
    };
  }, [at, clock, picture, width, height]);
  if (picture) return <Rider {...{ thing, picture, width, height, style }} />;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -20, top: -22, width: 40, alignItems: 'center', zIndex: layer.things }, style]}>
      <Text allowFontScaling={false} style={{ fontSize: 20, lineHeight: 26 }}>{emoji}</Text>
    </Animated.View>
  );
}

function Rider({ thing, picture, width, height, style }: Size & { thing: Thing; picture: string; style: object }) {
  const image = usePicture(picture), pixel = pixelOf(width, height);
  if (!image) return null;
  const w = Math.round(image.width() * pixel), h = Math.round(image.height() * pixel);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -w / 2, top: -h, width: w, height: h, zIndex: Math.round((Math.max(...thing.at.map(([, , y]) => y)) / board.height) * 1000) }, style]}>
      <Canvas style={[StyleSheet.absoluteFill, thing.flip && { transform: [{ scaleX: -1 }] }]}>
        <PixelImage image={image} fit="fill" x={0} y={0} width={w} height={h} sampling={{ filter: FilterMode.Nearest, mipmap: MipmapMode.None }} />
      </Canvas>
    </Animated.View>
  );
}
