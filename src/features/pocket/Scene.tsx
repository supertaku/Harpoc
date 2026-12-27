import { memo, useContext, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Atlas,
  DashPathEffect,
  FilterMode,
  Group,
  Image as PixelImage,
  ImageShader,
  MipmapMode,
  Oval,
  Path,
  Rect,
  Skia,
  useImage,
  type SkImage,
} from '@shopify/react-native-skia';
import { textureSourceFor } from '../../assets/textureSources';
import { ENVIRONMENT_ANIMATIONS } from '../../engine/animation/environmentAnimations';
import { Canvas, Turned } from '../../ui/Canvas';
import { buildingDoors, doorFrame } from './doors';
import { Frames } from './Frames';
import { useTicks } from './hooks';
import { ink } from './kit';
import { Lighting, RoomLight } from './Lighting';
import { placeOf } from './maps';
import { board, dot, type Piece, type Place } from './maps/board';
import { usePicture, usePictures } from './pictures';
import { Still } from './Sakuga';
import type { Material, Strip } from './strips';
import { seesawFrame, Taken } from './Taken';
import { pack } from './wardrobe';

/** Points per picture pixel. Wide screens get wider gaps, never bigger people than fit. */
export const pixelOf = (width: number, height: number) => Math.min(width / board.width, (height / board.height) * 1.06);
const shrink = (width: number, height: number) => Math.min(1, (pixelOf(width, height) * board.width) / width);

const toys = ['swing', 'pony', 'trampoline'];
export function Ambient({ piece, width, height, paused, facingLeft = false }: {
  piece: Piece; width: number; height: number; paused: boolean; facingLeft?: boolean;
}) {
  const [name, x, y, w, turned] = piece;
  const animation = ENVIRONMENT_ANIMATIONS['environment.' + name]!;
  const still = useContext(Still);
  // Playground toys only move while somebody is on them.
  const riders = useContext(Taken);
  const moving = !still && (!toys.includes(name) || riders.has(name));
  const i = useTicks(animation.frameDurationMs, moving && !paused);
  const cell = !moving ? 0 : name === 'swing' ? seesawFrame() : i % animation.frames.length;
  const frame = animation.frames[cell]!;
  const source = textureSourceFor('limezu', animation.assetId);
  const image = useImage(source ?? null);
  const scale = ((width * w) / 100 / frame.width) * shrink(width, height);
  const cells = useMemo(() => [...new Map(animation.frames.map((f) => [f.x + ',' + f.y, f])).values()], [animation]);
  if (!image) return null;
  return (
    <View
      style={{
        position: 'absolute',
        left: (width * x) / 100 - (frame.width * scale) / 2,
        bottom: height * (1 - y / 100),
        overflow: 'hidden',
        width: frame.width * scale,
        height: frame.height * scale,
        transform: [{ scaleX: facingLeft || turned ? -1 : 1 }],
      }}
    >
      <Frames image={image} cells={cells} at={cells.findIndex((f) => f.x === frame.x && f.y === frame.y)} scale={scale} />
    </View>
  );
}

// Doors stop moving while something covers the town, without drawing the town again.
type Rest = RefObject<boolean>;
type Size = { width: number; height: number };
type Placement = Size & { piece: Piece };
// Pixels stay sharp in town. On a small card they are smoothed, or half of them would go missing.
const small = (width: number) => width <= 240;
const sampling = (width: number) => ({ filter: small(width) ? FilterMode.Linear : FilterMode.Nearest, mipmap: MipmapMode.None });

export function Landmark(props: Placement & { paused?: boolean }) {
  const image = usePicture(props.piece[0]);
  return image ? <PlacedImage {...props} image={image} /> : null;
}

function PlacedImage({ piece, width, height, image, paused, rest, flat }: Placement & { image: SkImage; paused?: boolean; rest?: Rest; flat?: boolean }) {
  const [key, x, y, w, turned] = piece;
  const sw = ((width * w) / 100) * (flat ? 1 : shrink(width, height));
  const sh = (sw * image.height()) / image.width();
  const left = (width * x) / 100 - sw / 2;
  const base = (height * y) / 100;
  return (
    <Group>
      {!flat && !/^(building|furniture|interior)\./.test(key) && (
        <Oval x={left + sw * 0.16} y={base - Math.min(4, sh * 0.08)} width={sw * 0.68} height={Math.min(6, sh * 0.16)} color="#40302932" />
      )}
      <Group transform={turned ? [{ scaleX: -1 }] : undefined} origin={{ x: Math.round(left) + Math.round(sw) / 2, y: base }}>
        <PixelImage image={image} fit="fill" x={Math.round(left)} y={Math.round(base - sh)} width={Math.round(sw)} height={Math.round(sh)} sampling={sampling(width)} />
      </Group>
      {!small(width) && buildingDoors[key]?.map((entry) => (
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
  // Only a door that really moves draws the town again.
  const tick = useRef(0);
  const [frame, show] = useState(0);
  useEffect(() => {
    if (!image || paused) return;
    const id = setInterval(() => { if (!rest?.current) show(doorFrame(door, ++tick.current, phase)); }, 120);
    return () => clearInterval(id);
  }, [image, paused, rest, door, phase]);
  if (!image || paused) return null;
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

export function Tiles({ id, width, height }: Size & { id: string }) {
  const image = usePicture(id);
  return image ? <Pattern image={image} x={0} y={0} width={width} height={height} tile={width > 500 ? 20 : 32} /> : null;
}

// Keeps screen pixels off the exact edge between two texture pixels. Landing on it made the
// pattern flip along a diagonal line across the floor.
const nudge = 0.06;
// Repeats a small picture on the GPU instead of placing every tile.
function Pattern({ image, x, y, width, height, tile, tall = tile, mini = false }: Size & { image: SkImage; x: number; y: number; tile: number; tall?: number; mini?: boolean }) {
  return (
    <Rect x={x} y={y} width={width} height={height}>
      <ImageShader image={image} tx="repeat" ty="repeat" fit="fill" rect={Skia.XYWHRect(x + nudge, y + nudge, tile, tall)}
        sampling={{ filter: mini ? FilterMode.Linear : FilterMode.Nearest }} />
    </Rect>
  );
}

// Texture, colour and edge.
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

export function pathData(strip: Strip, width: number, height: number) {
  return strip.points.map(([x, y], i) => (i ? 'L' : 'M') + ((x * width) / 100).toFixed(2) + ' ' + ((y * height) / 100).toFixed(2)).join('') +
    (strip.closed ? 'Z' : '');
}

function Paths({ strips, path, width, height, textures, scale }: Size & { strips: Strip[]; path?: string; textures: Textures; scale: number }) {
  // The edges of one material are painted together, so they disappear where two paths meet.
  const runs = useMemo(() => {
    const groups: Strip[][] = [];
    for (const strip of strips) {
      const run = groups.at(-1);
      if (run?.[0]?.material === strip.material) run.push(strip);
      else groups.push([strip]);
    }
    return groups;
  }, [strips]);
  const unit = width / 100;
  const tile = Skia.XYWHRect(nudge, nudge, unit * 16 * dot.x * scale, unit * 16 * dot.x * scale);
  const edge = small(width) ? 0.27 : 1;
  return runs.map((run, n) => {
    const material = run[0]!.material;
    const [texture, fill, rim] = surfaces[material];
    const deep = material === 'water' || material === 'wood';
    const image = textures.get(texture);
    return (
      <Group key={n}>
        {run.map((strip, i) => (
          <Path key={'rim' + i} path={pathData(strip, width, height)} style="stroke" strokeCap="round" strokeJoin="round"
            strokeWidth={unit * strip.wide + (material === 'water' ? 6 : deep ? 3.5 : 2.4) * edge} color={rim} opacity={deep ? 1 : 0.72} />
        ))}
        {run.map((strip, i) => {
          const props = {
            path: pathData(strip, width, height), strokeWidth: strip.wide * unit, style: strip.filled ? 'fill' as const : 'stroke' as const,
            strokeJoin: 'round' as const, strokeCap: 'round' as const,
          };
          return (
            <Group key={i}>
              <Path {...props} color={material === 'path' ? path ?? fill : fill} />
              {image && (
                <Path {...props} opacity={deep ? 0.84 : material === 'glass' || material === 'track' ? 0.17 : 0.45}>
                  <ImageShader image={image} tx="repeat" ty="repeat" fit="fill" rect={tile} sampling={{ filter: FilterMode.Nearest }} />
                </Path>
              )}
              {material === 'road' && !strip.filled && (
                <Path {...props} strokeWidth={unit * 0.8} color="#FFE9A2"><DashPathEffect intervals={[unit * 4.4, unit * 3]} /></Path>
              )}
              {material === 'glass' && <Path {...props} style="stroke" strokeWidth={unit * 0.7} color="#84FCFF" />}
            </Group>
          );
        })}
      </Group>
    );
  });
}

type Textures = ReadonlyMap<string, SkImage | null>;
const none: Piece[] = [];

/** Everything a place is drawn with. */
export const picturesOf = ({ floors, walls = [], strips = [], rugs = none, pieces, food = none }: Place) => ({
  ground: [...floors.map(({ tile }) => tile), ...walls.map(({ wall }) => 'terrain.indoor.wall.' + wall), ...strips.map(({ material }) => surfaces[material][0]), ...rugs.map(([key]) => key)],
  props: [...pieces, ...food].map(([key]) => key),
});

/** Floors, paths and walls, without a canvas of their own. */
export const GroundArt = memo(function GroundArt({ place, width, height, textures }: Size & { place: Place; textures: Textures }) {
  const { floors, walls, strips, rugs: flat = none, path, scale = 1 } = place;
  const mini = small(width);
  // Floors and walls are 16 picture pixels to a tile, and walls are two tiles high.
  const tile = width * 16 * dot.x * scale / 100, high = tile * 2 * shrink(width, height);
  return (
    <>
      {floors.map((floor, i) => {
        const image = textures.get(floor.tile);
        return image && (
          <Group key={'floor' + i} opacity={floor.soft ?? 1}>
            <Pattern image={image} mini={mini} tile={tile} x={(floor.x * width) / 100} y={(floor.y * height) / 100} width={(floor.width * width) / 100} height={(floor.height * height) / 100} />
          </Group>
        );
      })}
      {strips && <Paths strips={strips} path={path} width={width} height={height} textures={textures} scale={scale} />}
      {walls?.map((wall, i) => {
        const image = textures.get('terrain.indoor.wall.' + wall.wall);
        const box = { x: (wall.x * width) / 100, width: (wall.width * width) / 100 }, base = (wall.base * height) / 100;
        return (
          <Group key={'wall' + i}>
            <Rect {...box} y={base} height={tile * 0.17} color="#3A283026" />
            {image && <Pattern image={image} mini={mini} tile={tile} tall={high} {...box} y={base - high} height={high} />}
          </Group>
        );
      })}
      {flat.map((piece, i) => {
        const image = textures.get(piece[0]);
        return image && <PlacedImage key={'flat' + i} flat piece={piece} width={width} height={height} image={image} />;
      })}
    </>
  );
});
const Ground = memo(function Ground({ place, ...size }: Size & { place: Place }) {
  const textures = usePictures(useMemo(() => picturesOf(place).ground, [place]));
  return textures ? <Canvas style={StyleSheet.absoluteFill}><GroundArt place={place} {...size} textures={textures} /></Canvas> : null;
});

type Pane = NonNullable<Place['glass']>[number];
/** A glass wall: a clear pane with light on it from the front, a thin line from above. */
function Glass({ pane, width, height }: Size & { pane: Pane }) {
  const x = (pane.x * width) / 100, y = (pane.y * height) / 100, w = (pane.width * width) / 100, h = (pane.height * height) / 100;
  const thin = pane.width < 3, side = small(width) ? 0.6 : 1;
  return (
    <Group clip={{ x, y, width: w, height: h }}>
      <Rect x={x} y={y} width={w} height={h} color={thin ? '#DDF1FA' : '#CDEBF888'} />
      {!thin && [[0.3, 0.08], [0.6, 0.04]].map(([at, wide]) => (
        <Path key={at} color="#FFFFFF99" path={`M${x + w * at! + h * 0.4} ${y}L${x + w * (at! + wide!) + h * 0.4} ${y}L${x + w * (at! + wide!)} ${y + h}L${x + w * at!} ${y + h}Z`} />
      ))}
      <Rect x={x + side} y={y + side} width={w - side * 2} height={h - side * 2} style="stroke" strokeWidth={side * 2} color="#4B5B73" />
    </Group>
  );
}

/** Everything that stands on the ground, without a canvas of its own. */
export const PropsArt = memo(function PropsArt({ place, width, height, paused, rest, textures }: Size & { place: Place; paused?: boolean; rest?: Rest; textures: Textures }) {
  const pieces = useMemo(() => standing(place), [place]);
  return (
    <>
      {pieces.map((piece, i) => {
        if ('width' in piece) return <Glass key={i} pane={piece} width={width} height={height} />;
        const image = textures.get(piece[0]);
        return image && <PlacedImage key={i} piece={piece} width={width} height={height} image={image} paused={paused} rest={rest} />;
      })}
    </>
  );
});
const Props = memo(function Props({ place, paused, rest, ...size }: Size & { place: Place; paused: boolean; rest: Rest }) {
  const textures = usePictures(useMemo(() => picturesOf(place).props, [place]));
  return textures ? <Canvas style={StyleSheet.absoluteFill}><PropsArt place={place} {...size} paused={paused} rest={rest} textures={textures} /></Canvas> : null;
});

/** Everything that stands still in a place, from back to front. */
export function standing({ pieces, glass = [], food = [] }: Place): (Piece | Pane)[] {
  const base = (piece: Piece | Pane) => ('width' in piece ? piece.y + piece.height : piece[2]);
  return [...[...pieces, ...glass].sort((a, b) => base(a) - base(b)), ...food];
}

/**
 * What lies past the edges of a place that is drawn a little smaller than the screen: its own edge once more,
 * as in a mirror, so grass stays grass and a floor stays a floor. Only the strips that show are drawn.
 */
export const Beyond = memo(function Beyond({ theme, width, height, top, bottom, side }: Size & { theme: number; top: number; bottom: number; side: number }) {
  const place = placeOf(theme);
  const lit = useMemo(() => [...place.pieces, ...(place.life ?? [])], [place]);
  const rest = useRef(true);
  if (!pack) return null;
  // One point of overlap hides the seam.
  const strips = [
    { key: 'top', on: top, box: { left: 0, top: -top, width, height: top + 1 }, turn: [{ translateY: top + 1 }, { scaleY: -1 }] },
    { key: 'bottom', on: bottom, box: { left: 0, top: height - 1, width, height: bottom + 1 }, turn: [{ translateY: height }, { scaleY: -1 }] },
    { key: 'left', on: side, box: { left: -side, top: 0, width: side + 1, height }, turn: [{ translateX: side + 1 }, { scaleX: -1 }] },
    { key: 'right', on: side, box: { left: width - 1, top: 0, width: side + 1, height }, turn: [{ translateX: width }, { scaleX: -1 }] },
  ] as const;
  return strips.map(({ key, on, box, turn }) => on > 0.5 && (
    <View key={key} pointerEvents="none" style={{ position: 'absolute', overflow: 'hidden', ...box }}>
      <Turned.Provider value={turn as never}>
        <Ground place={place} width={width} height={height} />
        <Props place={place} width={width} height={height} paused rest={rest} />
        {place.indoor ? <RoomLight width={width} height={height} pieces={lit} /> : <Lighting width={width} height={height} theme={theme} pieces={lit} />}
      </Turned.Provider>
    </View>
  ));
});

/** A whole place without its people. Small ones, on cards, stand still. */
export const Scene = memo(function Scene({ theme, width, height, paused = false }: Size & { theme: number; paused?: boolean }) {
  const still = useContext(Still);
  const rest = useRef(paused);
  useEffect(() => { rest.current = paused; }, [paused]);
  const place = placeOf(theme);
  const lit = useMemo(() => [...place.pieces, ...(place.life ?? [])], [place]);
  const colour = place.indoor ? '#4A3540' : place.ground;
  if (!pack) return <View style={[StyleSheet.absoluteFill, { backgroundColor: colour }]} />;
  const size = { width, height };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colour, overflow: 'hidden' }]}>
      <Ground key={'ground' + theme} place={place} {...size} />
      <Props key={'props' + theme} place={place} {...size} paused={still} rest={rest} />
      {!small(width) && place.life?.map((piece, i) => <Ambient key={theme + piece[0] + i} piece={piece} {...size} paused={paused} />)}
      {!small(width) && place.signs?.map(({ text, x, y }) => (
        <View key={text + x} style={{ position: 'absolute', left: (width * x * dot.x) / 100 - 45, top: (height * y * dot.y) / 100, width: 90, alignItems: 'center' }}>
          <Text allowFontScaling={false} style={{ fontFamily: 'Round', fontSize: 14, letterSpacing: 3, color: ink, backgroundColor: '#FFE9A8', borderColor: ink, borderWidth: 2, borderRadius: 7, paddingLeft: 10, paddingRight: 7 }}>{text}</Text>
        </View>
      ))}
      {!small(width) && (place.indoor ? <RoomLight {...size} pieces={lit} /> : <Lighting {...size} theme={theme} pieces={lit} />)}
    </View>
  );
});
