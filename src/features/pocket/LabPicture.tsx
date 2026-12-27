import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Atlas, FilterMode, Group, Image as PixelImage, MipmapMode, Oval, Path, Rect, RoundedRect, Skia, type SkImage } from '@shopify/react-native-skia';
import { ENVIRONMENT_ANIMATIONS } from '../../engine/animation/environmentAnimations';
import { Canvas } from '../../ui/Canvas';
import { crowdCell, crowdSteps, lookKey, stanceOf } from './labCrowd';
import { glimpse, sameAim, type Aim, type LabDoor } from './labDoors';
import type { Stand } from './labPlan';
import { useTicks } from './hooks';
import type { Place } from './maps/board';
import { labStreet } from './maps/lab';
import type { Friend } from './model';
import { usePictures } from './pictures';
import { paint, picture, portal, portalPixels, portalView } from './pixelArt';
import { GroundArt, picturesOf, PropsArt } from './Scene';
import { usePlaceViews, viewSize } from './placeViews';

export type Waiting = { friend: Friend; stand: Stand };
// Whoever stands on the same colour belongs to the same app.
const pads = ['#8FD3FF', '#FFB7D5', '#B7E4A0', '#FFD97A', '#CDB6FF', '#FFB98A', '#9BECE7', '#F2A9A0'];
const arches = new Map<string, SkImage | null>();
function archOf(tint: string) {
  if (!arches.has(tint)) arches.set(tint, picture(portal.width * (portal.turns + 1), portal.height, paint(portal.width, portal.height, portal.turns + 1, portalPixels(tint))));
  return arches.get(tint)!;
}
const beat = 240;

type Props = {
  place: Place; width: number; height: number; unit: number;
  doors: readonly LabDoor[]; over: Aim; people: readonly Waiting[]; sheets: ReadonlyMap<string, SkImage>; picked?: number; live: boolean; calm: boolean;
};

/** The whole lab as one picture: the rooms, the machines, the doors and everybody who waits. Only what moves is worked out again. */
export const LabPicture = memo(function LabPicture({ place, width, height, ...rest }: Props) {
  const life = place.life ?? none;
  const textures = usePictures(useMemo(() => {
    const { ground, props } = picturesOf(place);
    return [...ground, ...props, ...life.map(([name]) => ENVIRONMENT_ANIMATIONS['environment.' + name]!.assetId)];
  }, [place, life]));
  const views = usePlaceViews(useMemo(() => rest.doors.flatMap(({ theme }) => (theme === undefined ? [] : [theme])), [rest.doors]));
  if (!textures) return null;
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <GroundArt place={place} width={width} height={height} textures={textures} />
      <PropsArt place={place} width={width} height={height} textures={textures} paused />
      <Moving life={life} width={width} height={height} textures={textures} views={views} {...rest} />
    </Canvas>
  );
});
const none: NonNullable<Place['life']> = [];

/** The street in front of the lab, for whoever looks past its lowest rooms. */
export const LabFront = memo(function LabFront({ width, height, top }: { width: number; height: number; top: number }) {
  const textures = usePictures(useMemo(() => { const { ground, props } = picturesOf(labStreet); return [...ground, ...props]; }, []));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top, width, height, backgroundColor: labStreet.ground }}>
      {textures && (
        <Canvas style={StyleSheet.absoluteFill}>
          <GroundArt place={labStreet} width={width} height={height} textures={textures} />
          <PropsArt place={labStreet} width={width} height={height} textures={textures} paused />
        </Canvas>
      )}
    </View>
  );
});

function Moving({ life, width, height, unit, textures, views, doors, over, people, sheets, picked, live, calm }: Omit<Props, 'place'> & {
  life: NonNullable<Place['life']>; textures: ReadonlyMap<string, SkImage | null>; views: ReadonlyMap<number, SkImage>;
}) {
  const tick = useTicks(calm ? beat * 2 : beat, live);
  return (
    <>
      {life.map(([name, x, y, w], i) => {
        const { assetId, frames, frameDurationMs } = ENVIRONMENT_ANIMATIONS['environment.' + name]!, image = textures.get(assetId);
        const f = frames[Math.floor((tick * beat) / frameDurationMs) % frames.length]!, scale = (w * width) / 100 / f.width;
        return image && (
          <Atlas key={name + i} image={image} sprites={[Skia.XYWHRect(f.x, f.y, f.width, f.height)]} sampling={sharp}
            transforms={[Skia.RSXform(scale, 0, (x * width) / 100 - (f.width * scale) / 2, (y * height) / 100 - f.height * scale)]} />
        );
      })}
      {doors.map((door, i) => <Arch key={i} door={door} unit={unit} frame={door.free ? tick % portal.turns : portal.turns} view={door.theme === undefined ? undefined : views.get(door.theme)} lit={sameAim(over, { door: i })} />)}
      <Crowd people={people} sheets={sheets} unit={unit} tick={tick} picked={picked} />
    </>
  );
}
const sharp = { filter: FilterMode.Nearest } as const;

/** One door: the place behind it, seen through a slow swirl. Its shutter is down when nobody there is free. */
function Arch({ door, unit, frame, view, lit }: { door: LabDoor; unit: number; frame: number; view?: SkImage; lit: boolean }) {
  const image = archOf(door.tint), left = (door.x - portal.width / 2) * unit, top = (door.y - portal.height) * unit;
  const box = { x: left + portalView.x * unit, y: top + portalView.y * unit, width: portalView.width * unit, height: portalView.height * unit };
  const r = box.width / 2;
  const clip = Skia.RRectXY(Skia.XYWHRect(box.x, box.y, box.width, box.height + r), r, r);
  const part = glimpse(box.width, box.height), zoom = box.width / part.width;
  const middle = box.x + box.width / 2, plus = box.y + box.height * 0.52, arm = unit * 4;
  return (
    <Group>
      {lit && <RoundedRect x={left - unit * 2} y={top - unit * 2} width={(portal.width + 4) * unit} height={(portal.height + 3) * unit} r={18 * unit} color={door.free ? '#FFE48A' : '#FFB7AD'} />}
      <Group clip={clip}>
        <Group clip={Skia.XYWHRect(box.x, box.y, box.width, box.height)}>
          <Rect {...box} color={door.room === undefined ? '#EAFBFF' : door.tint} />
          {view && <PixelImage image={view} fit="fill" x={box.x - part.x * zoom} y={box.y - part.y * zoom} width={(viewSize.width / 2) * zoom} height={(viewSize.height / 2) * zoom}
            sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }} />}
          {door.room === undefined && <Path path={`M${middle - arm} ${plus}H${middle + arm}M${middle} ${plus - arm}V${plus + arm}`} style="stroke" strokeWidth={unit * 2.4} strokeCap="round" color="#3E8F78" />}
        </Group>
      </Group>
      {image && <Atlas image={image} sprites={[Skia.XYWHRect(frame * portal.width, 0, portal.width, portal.height)]} transforms={[Skia.RSXform(unit, 0, left, top)]} sampling={sharp} />}
    </Group>
  );
}

/** Now and then somebody looks to a side. Otherwise they only breathe, read and scroll. */
const glance = (tick: number, id: number) => {
  const at = (tick + ((id * 37) % 60)) % 60;
  return at < 6 ? 'east' as const : at > 30 && at < 36 ? 'west' as const : 'south' as const;
};
function Crowd({ people, sheets, unit, tick, picked }: { people: readonly Waiting[]; sheets: ReadonlyMap<string, SkImage>; unit: number; tick: number; picked?: number }) {
  const ground = useMemo(() => {
    const colours = new Map<string, string>();
    for (const { stand: { spot, group } } of people) {
      if (spot.tuck) continue;
      const colour = group === undefined ? '#2D304A30' : pads[group % pads.length]!;
      const wide = (group === undefined ? 8 : 11) * unit, high = wide * 0.45;
      colours.set(colour, `${colours.get(colour) ?? ''}M${spot.x * unit - wide} ${spot.y * unit}a${wide} ${high} 0 1 0 ${wide * 2} 0a${wide} ${high} 0 1 0 ${-wide * 2} 0Z`);
    }
    return [...colours];
  }, [people, unit]);
  // Whoever stands lower is in front.
  const looks = useMemo(() => {
    const groups = new Map<string, Waiting[]>();
    for (const one of [...people].sort((a, b) => a.stand.spot.y - b.stand.spot.y)) {
      const key = lookKey(one.friend), same = groups.get(key);
      if (same) same.push(one);
      else groups.set(key, [one]);
    }
    return [...groups].map(([key, list]) => ({ key, list, transforms: list.map(({ stand: { spot } }) => Skia.RSXform(unit, 0, (spot.x - crowdCell / 2) * unit, (spot.y - crowdCell) * unit)) }));
  }, [people, unit]);
  const chosen = picked === undefined ? undefined : people.find(({ friend }) => friend.id === picked)?.stand.spot;
  return (
    <>
      {ground.map(([colour, path]) => <Path key={colour} path={path} color={colour} />)}
      {chosen && <Oval x={(chosen.x - 13) * unit} y={(chosen.y - 6.6) * unit} width={26 * unit} height={12.4 * unit} style="stroke" strokeWidth={unit * 1.7} color="#FFD369" />}
      {chosen && <Oval x={(chosen.x - 14) * unit} y={(chosen.y - 7.6) * unit} width={28 * unit} height={14.4 * unit} style="stroke" strokeWidth={1.4} color="#47332B" />}
      {looks.map(({ key, list, transforms }) => {
        const image = sheets.get(key);
        return image && (
          <Atlas key={key} image={image} sampling={sharp} transforms={transforms} sprites={list.map(({ friend: { id }, stand: { spot } }) => {
            const { look, face, tuck = 0 } = spot, standing = look === 'stand';
            const step = Math.floor((tick + id) / (standing ? 3 : look === 'sit' ? 2 : 1)) % crowdSteps;
            return Skia.XYWHRect(step * crowdCell, stanceOf(look, standing && face === 'south' ? glance(tick, id) : face) * crowdCell, crowdCell, crowdCell - tuck);
          })} />
        );
      })}
    </>
  );
}
