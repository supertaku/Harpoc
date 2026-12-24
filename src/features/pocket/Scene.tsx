import { memo, useContext, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import {
  Atlas,
  DashPathEffect,
  FilterMode,
  Group,
  Image as PixelImage,
  ImageShader,
  Oval,
  Path,
  Rect,
  Skia,
  useImage,
  type SkImage,
} from '@shopify/react-native-skia';
import { limezuAssetProvider } from '../../assets/providers/builtInAssetProviders';
import { textureSourceFor } from '../../assets/textureSources';
import { ENVIRONMENT_ANIMATIONS } from '../../engine/animation/environmentAnimations';
import { Canvas } from '../../ui/Canvas';
import { buildingDoors, doorFrame } from './doors';
import { useTicks } from './hooks';
import { indoorScenes } from './indoor';
import { Lighting } from './Lighting';
import { grove, outskirts } from './outskirts';
import { assetId, usePicture, usePictures } from './pictures';
import { materialAt, pathData, plans, type Material } from './plans';
import { Still } from './Sakuga';
import { designs, details, propsFor, type Piece } from './scenery';
import { pack } from './wardrobe';

export function Ambient({
  piece,
  width,
  height,
  paused,
  facingLeft = false,
}: {
  piece: Piece;
  width: number;
  height: number;
  paused: boolean;
  facingLeft?: boolean;
}) {
  const [name, x, y, w] = piece;
  const animation = ENVIRONMENT_ANIMATIONS['environment.' + name]!;
  const still = useContext(Still);
  const i = useTicks(animation.frameDurationMs, !still && !paused);
  const frame = animation.frames[i % animation.frames.length]!;
  const source = textureSourceFor('limezu', animation.assetId);
  const image = useImage(source ?? null);
  const scale = Math.min(width > 500 ? 1.22 : 2.5, (width * w) / 100 / frame.width);
  const drawn = useMemo(() => image && (
    <Canvas style={StyleSheet.absoluteFill}>
      <Atlas
        image={image}
        sprites={[Skia.XYWHRect(frame.x, frame.y, frame.width, frame.height)]}
        transforms={[Skia.RSXform(scale, 0, 0, 0)]}
        sampling={{ filter: FilterMode.Nearest }}
      />
    </Canvas>
  ), [image, frame, scale]);
  if (!drawn) return null;
  return (
    <View
      style={{
        position: 'absolute',
        left: (width * x) / 100 - (frame.width * scale) / 2,
        bottom: height * (1 - y / 100),
        overflow: 'hidden',
        width: frame.width * scale,
        height: frame.height * scale,
        transform: [{ scaleX: facingLeft ? -1 : 1 }],
      }}
    >
      {drawn}
    </View>
  );
}

// Doors stop moving while something covers the town, without drawing the town again.
type Rest = RefObject<boolean>;
type Placement = { piece: Piece; width: number; height: number };

export function Landmark(props: Placement & { paused?: boolean }) {
  const image = usePicture(props.piece[0]);
  return image ? <PlacedImage {...props} image={image} /> : null;
}

// Resolve each distinct texture once, then mount a complete static layer in one frame.
function scenery(theme: number) {
  const indoor = indoorScenes[theme];
  if (indoor) return [...indoor.rugs, ...propsFor(theme), ...(indoor.food ?? [])];
  const border = outskirts(theme),
    props = propsFor(theme);
  return [...border.filter((p) => p[2] < 20), ...props, ...border.filter((p) => p[2] >= 20)].flatMap(
    (piece) => grove(piece, theme),
  );
}

const Streets = memo(function Streets({
  theme,
  width,
  height,
  paused,
  rest,
}: {
  theme: number;
  width: number;
  height: number;
  paused: boolean;
  rest: Rest;
}) {
  const pieces = useMemo(() => scenery(theme), [theme]);
  const textures = usePictures(useMemo(() => pieces.map(([key]) => key), [pieces]));
  if (!textures) return null;
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {pieces.map((piece, i) => {
        const image = textures.get(piece[0]);
        return image ? (
          <PlacedImage key={i} piece={piece} width={width} height={height} image={image} paused={paused} rest={rest} />
        ) : null;
      })}
    </Canvas>
  );
});

function PlacedImage({
  piece,
  width,
  height,
  image,
  paused,
  rest,
}: Placement & { image: SkImage; paused?: boolean; rest?: Rest }) {
  const [key, x, y, w] = piece;
  const sw = (width * w) / 100;
  const sh = key === 'hoops' ? height * 0.28 : (sw * image.height()) / image.width();
  const left = (width * x) / 100 - sw / 2;
  const base = (height * y) / 100;
  return (
    <Group>
      {!/^(building|furniture|interior)\./.test(key) &&
        key !== 'hoops' && key !== 'soccer' && (
        <Oval
          x={left + sw * 0.16}
          y={base - Math.min(4, sh * 0.08)}
          width={sw * 0.68}
          height={Math.min(6, sh * 0.16)}
          color="#40302932"
        />
      )}
      <PixelImage
        image={image}
        fit="fill"
        x={Math.round(left)}
        y={Math.round(base - sh)}
        width={Math.round(sw)}
        height={Math.round(sh)}
        sampling={{ filter: FilterMode.Nearest }}
      />
      {buildingDoors[key]?.map((entry) => (
        <DoorOverlay
          key={entry.x}
          door={entry}
          paused={!!paused}
          rest={rest}
          left={left}
          top={base - sh}
          scale={sw / image.width()}
          phase={Math.round(x * 2 + y + entry.x)}
        />
      ))}
    </Group>
  );
}

function DoorOverlay({
  door,
  paused,
  rest,
  left,
  top,
  scale,
  phase,
}: {
  door: (typeof buildingDoors)[string][number];
  paused: boolean;
  rest?: Rest;
  left: number;
  top: number;
  scale: number;
  phase: number;
}) {
  const image = useImage(textureSourceFor('limezu', door.sheet) ?? null);
  const [tick, step] = useState(0);
  useEffect(() => {
    if (!image || paused) return;
    const id = setInterval(() => { if (!rest?.current) step((n) => n + 1); }, 120);
    return () => clearInterval(id);
  }, [image, paused, rest]);
  if (!image || paused) return null;
  const frame = doorFrame(door, tick, phase);
  return (
    <Atlas
      image={image}
      sprites={[Skia.XYWHRect(frame * door.width, 0, door.width, door.height)]}
      transforms={[
        Skia.RSXform(scale, 0, Math.round(left + door.x * scale), Math.round(top + door.y * scale)),
      ]}
      sampling={{ filter: FilterMode.Nearest }}
    />
  );
}

export function Tiles({ id, width, height, tile }: { id: string; width: number; height: number; tile?: number }) {
  const image = usePicture(id);
  return <Surface image={image} width={width} height={height} size={tile} />;
}

// Keeps screen pixels off the exact edge between two texture pixels. Landing on it made the
// pattern flip along a diagonal line across the floor.
const nudge = 0.06;
function Surface({ image, width, height, size }: { image: SkImage | null; width: number; height: number; size?: number }) {
  // Repeat the 16px swatch on the GPU instead of allocating one transform per tile.
  const tile = size ?? (width > 500 ? 20 : 32);
  return image ? (
    <Rect x={0} y={0} width={width} height={height}>
      <ImageShader
        image={image}
        tx="repeat"
        ty="repeat"
        fit="fill"
        rect={Skia.XYWHRect(nudge, nudge, tile, tile)}
        sampling={{ filter: FilterMode.Nearest }}
      />
    </Rect>
  ) : null;
}

const InteriorFloor = memo(function InteriorFloor({ theme, width, height }: { theme: number; width: number; height: number }) {
  const scene = indoorScenes[theme]!;
  const wall = usePicture('terrain.indoor.wall.' + scene.wall);
  const floor = usePicture('terrain.indoor.floor.' + scene.floor);
  const tile = width / 30;
  const wallHeight = tile * 2;
  const bands = [
    { x: 0, y: height * 0.235 - wallHeight, width, height: wallHeight },
    { x: 0, y: height * 0.858, width: width * 0.43, height: wallHeight },
    { x: width * 0.57, y: height * 0.858, width: width * 0.43, height: wallHeight },
  ];
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={width} height={height} color="#4A3540" />
      <Group clip={{ x: 0, y: height * 0.22, width, height: height * 0.66 }}>
        <Rect x={0} y={height * 0.22} width={width} height={height * 0.66} color={scene.ground} />
        <Surface image={floor} width={width} height={height} size={tile} />
      </Group>
      {bands.map((band, i) => (
        <Rect key={i} {...band} color="#806B5D">
          {wall && <ImageShader image={wall} tx="repeat" ty="repeat" fit="fill"
            rect={Skia.XYWHRect(nudge, band.y + nudge, tile, wallHeight)} sampling={{ filter: FilterMode.Nearest }} />}
        </Rect>
      ))}
      <Rect x={0} y={height * 0.235} width={width} height={Math.max(1, tile * 0.3)} color="#3A28301F" />
      {[0, width - tile * 0.25].map((x) => (
        <Rect key={x} x={x} y={height * 0.235 - wallHeight} width={tile * 0.25} height={height * 0.623 + wallHeight * 2} color="#4A3540" />
      ))}
    </Canvas>
  );
});

const surfaces: Record<Material, [string, string, string]> = {
  path: ['terrain.town.pale', '#EFC998', '#AF8A5A'],
  road: ['terrain.road.asphalt', '#767788', '#EBE3CA'],
  wood: ['terrain.town.pier', '#DC9964', '#834D37'],
  water: ['terrain.town.water', '#54C9E2', '#DBFFF6'],
  track: ['terrain.town.clay', '#ED8366', '#FFF2DB'],
  glass: ['terrain.path.stone', '#8780C4', '#5E537F'],
  stone: ['terrain.path.stone', '#D6D3D4', '#AEA3B2'],
  grass: ['terrain.grass.default', '#AFE195', '#93BC71'],
  sand: ['terrain.town.sand', '#F9D588', '#FDF4C5'],
  clay: ['terrain.town.clay', '#D9A577', '#B88865'],
};

const Paving = memo(function Paving({ theme, width, height }: { theme: number; width: number; height: number }) {
  const city = [1, 2, 11, 12].includes(theme);
  const floor: Material = theme === 12 ? 'glass' : city ? 'stone' : theme === 5 ? 'sand' : 'grass';
  const strips = plans[theme]!;
  // Paint the borders of a material together so they disappear inside junctions.
  const runs = useMemo(() => {
    const groups: (typeof strips)[] = [];
    for (const strip of strips) {
      const run = groups[groups.length - 1];
      if (run?.[0]?.material === strip.material) run.push(strip);
      else groups.push([strip]);
    }
    return groups;
  }, [strips]);
  const mini = width <= 240;
  const loaded = usePictures(useMemo(
    () => (mini ? [] : [floor, ...strips.map((s) => s.material)].map((name) => surfaces[name][0])),
    [strips, floor, mini],
  ));
  if (!loaded && !mini) return null;
  const texture = (name: Material) => (mini ? undefined : loaded?.get(surfaces[name][0])) ?? null;
  const unit = width / 100;
  const tile = Skia.XYWHRect(0, 0, 20, 20);
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group opacity={theme === 12 ? 0.12 : city ? 0.33 : 0.47}>
        <Surface image={texture(floor)} width={width} height={height} />
      </Group>
      {runs.map((run, n) => (
        <Group key={n}>
          {run.map((s, i) => {
            const water = s.material === 'water',
              timber = s.material === 'wood';
            return (
              <Path
                key={i}
                path={pathData(s, width, height)}
                style="stroke"
                strokeCap="round"
                strokeJoin="round"
                strokeWidth={unit * (s.wide + (water ? 1.45 : timber ? 0.85 : 0.55))}
                color={surfaces[s.material][2]}
                opacity={water || timber ? 1 : 0.72}
              />
            );
          })}
          {run.map((s, i) => {
            const [, fill] = surfaces[s.material];
            const pattern = texture(s.material);
            const path = pathData(s, width, height);
            const line = s.wide * unit;
            const props = {
              path,
              strokeWidth: line,
              style: s.filled ? ('fill' as const) : ('stroke' as const),
              strokeJoin: 'round' as const,
              strokeCap: 'round' as const,
            };
            const water = s.material === 'water',
              timber = s.material === 'wood';
            return (
              <Group key={i}>
                <Path {...props} color={s.material === 'path' ? designs[theme]!.path : fill} />
                {pattern && (
                  <Path
                    {...props}
                    opacity={
                      water || timber ? 0.84 : s.material === 'glass' || s.material === 'track' ? 0.17 : 0.45
                    }
                  >
                    <ImageShader
                      image={pattern}
                      tx="repeat"
                      ty="repeat"
                      fit="fill"
                      rect={tile}
                      sampling={{ filter: FilterMode.Nearest }}
                    />
                  </Path>
                )}
                {s.material === 'road' && !s.filled && (
                  <Path {...props} strokeWidth={unit * 0.42} color="#FFE9A2">
                    <DashPathEffect intervals={[unit * 2.3, unit * 1.55]} />
                  </Path>
                )}
                {s.material === 'glass' && (
                  <Path {...props} style="stroke" strokeWidth={unit * 0.66} color="#84FCFF" />
                )}
                {s.material === 'track' && <Path {...props} strokeWidth={unit * 0.33} color="#FFF8DB" />}
              </Group>
            );
          })}
        </Group>
      ))}
    </Canvas>
  );
});

export const Scene = memo(function Scene({
  theme,
  width,
  height,
  paused = false,
}: {
  theme: number;
  width: number;
  height: number;
  paused?: boolean;
}) {
  const still = useContext(Still);
  const rest = useRef(paused);
  useEffect(() => { rest.current = paused; }, [paused]);
  const indoor = indoorScenes[theme];
  const dressing = useMemo(() => scenery(theme), [theme]);
  const animated =
    !indoor &&
    width > 240 &&
    pack &&
    details[theme]?.map((piece, i) => (
      <Ambient key={piece[0] + i} piece={piece} width={width} height={height} paused={paused} />
    ));
  const groundColor = indoor?.ground ?? designs[theme]!.ground;
  if (!pack) return <View style={[StyleSheet.absoluteFill, { backgroundColor: groundColor }]} />;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: groundColor, overflow: 'hidden' }]}
    >
      {indoor ? <InteriorFloor theme={theme} width={width} height={height} /> :
        <Paving key={theme} theme={theme} width={width} height={height} />}
      {!indoor && theme !== 4 &&
        theme !== 2 &&
        theme !== 12 &&
        width > 240 &&
        Array.from({ length: 58 }, (_, i) => {
          const x = (i % 2 ? 0.66 : 0.05) + (0.28 * ((i * 17) % 37)) / 37;
          const y = 0.29 + (0.52 * ((i * 17 + i * i) % 41)) / 41;
          if (materialAt(theme, x, y)) return null;
          const key = [1, 2, 11].includes(theme)
            ? ['pebble', 'granite']
            : theme === 5
              ? ['pebble', 'shell']
              : ['clover', 'grasstuft', 'petals', 'bud'];
          const src = textureSourceFor('limezu', assetId(key[i % key.length]!));
          return src ? (
            <Image
              key={i}
              source={src}
              fadeDuration={0}
              resizeMode="contain"
              style={{
                position: 'absolute',
                width: 13,
                height: 12,
                left: width * x,
                top: height * y,
                opacity: 0.68,
              }}
            />
          ) : null;
        })}
      {width > 240 ? (
        <Streets theme={theme} width={width} height={height} paused={still} rest={rest} />
      ) : (
        dressing
          .filter(([, , , w]) => w >= 7)
          .map(([key, x, y, w], i) => {
            const id = assetId(key);
            const source = textureSourceFor('limezu', id);
            const a = limezuAssetProvider?.resolveAsset(id);
            if (!source || !a) return null;
            const sw = (width * w) / 100;
            return (
              <Image
                key={i}
                source={source}
                fadeDuration={0}
                resizeMode="stretch"
                style={{
                  position: 'absolute',
                  width: sw,
                  height: key === 'hoops' ? height * 0.28 : (sw * a.dimensions.height) / a.dimensions.width,
                  left: (width * x) / 100 - sw / 2,
                  bottom: height * (1 - y / 100),
                }}
              />
            );
          })
      )}
      {animated}
      {!indoor && width > 240 && <Lighting width={width} height={height} theme={theme} pieces={dressing} />}
    </View>
  );
});
