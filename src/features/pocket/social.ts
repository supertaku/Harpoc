import type { Appearance } from '../../contracts/appearance';
import type { Direction } from '../../contracts/world';
import type { Lane } from './locals';
import { templates } from './model';

export type PartyKind = 'solo' | 'couple' | 'family' | 'friends' | 'students' | 'players' | 'colleagues';
type Activity = 'chat' | 'laugh' | 'argue' | 'sad' | 'sing' | 'dance' | 'play';

const kinds: readonly PartyKind[] = [
  'solo',
  'couple',
  'friends',
  'solo',
  'family',
  'colleagues',
  'solo',
  'players',
  'solo',
  'students',
];

// Keep district visitors separate from the lock screen's passers and manually created notes.
const firstVisitor = 10000;
const visitorsPerLane = 3;
const laneCount = templates.length * 80;

function kindFor(theme: number, slot: number): PartyKind {
  const kind = kinds[(slot * 7 + Math.floor(slot / 8) * 3 + theme) % kinds.length]!;
  if (theme === 8 && kind === 'friends') return 'students';
  if (theme === 4 && kind === 'students') return 'players';
  if ([1, 2, 6, 9, 11, 13].includes(theme) && kind === 'students') return 'colleagues';
  return kind;
}

function identity(sprite: number) {
  const index = sprite - firstVisitor;
  if (!Number.isInteger(index) || index < 0 || index >= laneCount * visitorsPerLane) return;
  const lane = Math.floor(index / visitorsPerLane);
  const theme = Math.floor(lane / 80);
  const slot = lane % 80;
  return { theme, slot, kind: kindFor(theme, slot), member: index % visitorsPerLane };
}

// The supplied LimeZu catalog has one adult body rig and 24 illustrated full outfits.
// These IDs refer to visible clothing in that catalog; younger visitors use the same rig at a smaller size.
const attire: readonly { outfits: readonly number[]; accessories: readonly string[] }[] = [
  { outfits: [4, 17, 23], accessories: ['snapback', ''] },
  { outfits: [5, 6, 22], accessories: ['glasses', ''] },
  { outfits: [3, 5, 10], accessories: ['glasses', ''] },
  { outfits: [1, 14, 21], accessories: ['', 'party-cone'] },
  { outfits: [7, 19, 24], accessories: ['snapback', ''] },
  { outfits: [14, 23, 24], accessories: ['glasses', 'snapback'] },
  { outfits: [13, 14, 22], accessories: ['', 'snapback'] },
  { outfits: [4, 18, 23], accessories: ['beanie', 'snapback'] },
  { outfits: [5, 12, 22], accessories: ['glasses', ''] },
  { outfits: [8, 13, 15], accessories: ['chef-hat'] },
  { outfits: [1, 11, 21], accessories: ['beanie', ''] },
  { outfits: [8, 9, 17, 18], accessories: ['medical-mask', ''] },
  { outfits: [5, 12, 22], accessories: ['detective-hat', ''] },
  { outfits: [5, 6, 22], accessories: ['glasses', ''] },
  { outfits: [3, 4, 17], accessories: [''] },
  { outfits: [1, 7, 19], accessories: ['beanie', ''] },
  { outfits: [5, 12, 22], accessories: ['glasses', ''] },
];

function outfitId(n: number) {
  return `character.outfit.full.style-${String(n).padStart(2, '0')}`;
}

export function socialCostume(sprite: number, look: Appearance): Appearance {
  const person = identity(sprite);
  if (!person) return look;
  const { theme, slot, kind, member } = person;
  const seed = slot * 11 + member * 5;
  const professional = attire[theme]!;
  const working = kind === 'colleagues';
  const dressedForSchool = kind === 'students';
  const playing = kind === 'players' || (kind === 'family' && member === 2);
  if (!working && !dressedForSchool && !playing) return look;
  const outfits = working ? professional.outfits : dressedForSchool ? [4, 10, 12, 14] : [7, 19, 20, 24];
  const hats = working ? professional.accessories : dressedForSchool ? ['glasses', ''] : ['snapback', ''];
  const hat = hats[seed % hats.length];
  return {
    ...look,
    outfitAssetId: outfitId(outfits[seed % outfits.length]!),
    accessoryAssetIds: hat ? ['character.accessory.' + hat] : [],
  };
}

export type SocialParty = {
  lane: Lane;
  theme: number;
  kind: PartyKind;
  seed: number;
  members: readonly { sprite: number; smaller: boolean }[];
};

export function socialParties(lanes: readonly Lane[], theme: number): SocialParty[] {
  return lanes.map((lane) => {
    const slot = lane.look.sprite - 40 - theme * 80;
    const kind = kindFor(theme, slot);
    const first = firstVisitor + (theme * 80 + slot) * visitorsPerLane;
    const count = kind === 'solo' ? 1 : kind === 'family' ? 3 : 2;
    const members = Array.from({ length: count }, (_, member) => ({
      sprite: first + member,
      smaller: kind === 'players' || (kind === 'family' && member === 2),
    }));
    return { lane, theme, kind, seed: slot * 37 + theme * 53, members };
  });
}

const interactions: Record<Activity, readonly [string, string, number]> = {
  chat: ['Hello!', 'Hey there!', 2],
  laugh: ['Ha ha ha!', 'Too funny!', 9],
  argue: ['Hey! Not fair!', 'Sorry!', 10],
  sad: ['*sniff*', 'Need a hug?', 7],
  sing: ['La la la!', 'Sing along!', 6],
  dance: ['Dance!', 'Love this song!', 6],
  play: ['Tag! You’re it!', 'Race you!', 3],
};

// A few overheard local exchanges make uniforms and relationships easier to read.
const onDuty: readonly (readonly [string, string])[] = [
  ['Mail for Pip!', 'Next door!'],
  ['On patrol!', 'All clear.'],
  ['Docking now.', 'Bay three!'],
  ['Feed the ducks?', 'Peas only!'],
  ['One more lap!', 'Yes, coach!'],
  ['Tide’s high.', 'Boats in!'],
  ['Fresh apples!', 'Two please.'],
  ['Trail’s clear!', 'Thanks, ranger.'],
  ['Library card?', 'Here it is!'],
  ['Order up!', 'Thanks, chef!'],
  ['New painting?', 'Still drying.'],
  ['On call!', 'Vitals stable.'],
  ['Peace and quiet.', 'A lovely evening.'],
  ['Meeting at ten.', 'I’ll be there.'],
  ['Tea is ready.', 'Thank you!'],
  ['Play it again?', 'From the top!'],
  ['Look at that!', 'Beautiful, isn’t it?'],
];
const smallTalk: Partial<Record<PartyKind, readonly [string, string, number]>> = {
  couple: ['Hold my hand?', 'Always.', 0],
  family: ['Where’s Pip?', 'By the bridge!', 2],
  students: ['Quiz today?', 'Study break!', 3],
  friends: ['Picnic later?', 'I’ll bring tea!', 9],
};
const partyActivities: Record<PartyKind, readonly Activity[]> = {
  solo: ['sing', 'chat', 'sad'],
  couple: ['chat', 'laugh', 'sad', 'sing', 'argue'],
  family: ['play', 'laugh', 'chat', 'sad'],
  friends: ['laugh', 'dance', 'argue', 'chat', 'sing'],
  students: ['play', 'laugh', 'chat', 'argue'],
  players: ['play', 'laugh', 'dance', 'play'],
  colleagues: ['chat', 'argue', 'laugh', 'chat'],
};

export type SocialPerson = {
  look: { sprite: number };
  x: number;
  y: number;
  walking: boolean;
  direction: Direction;
  frame: number;
  scale: number;
  hop: number;
  tilt: number;
  speech?: string;
  emote?: number;
};

/** Coordinate every party on its original, unobstructed lane. Member spacing reserves
 * part of the lane for the formation, keeping every foot position in walkable cells. */
export function socialPartyAt(
  party: SocialParty,
  tick: number,
  width: number,
  height: number,
  size: number,
  claimed: ReadonlySet<number>,
  still = false,
): SocialPerson[] {
  const {
    kind,
    lane: { a, b },
    members,
    seed,
    theme,
  } = party;
  const visible = members.filter(({ sprite }) => !claimed.has(sprite));
  if (!visible.length) return [];
  const vertical = b.y !== a.y;
  const length = Math.hypot((b.x - a.x) * width, (b.y - a.y) * height);
  const reserve = Math.min(0.86, (size * 0.48 * (members.length - 1)) / Math.max(1, length));
  const running = kind === 'players' || kind === 'students';
  const speed = running ? 4.7 : 2.1 + (seed % 4) * 0.28;
  const travel = Math.max(7, Math.round((length * (1 - reserve)) / speed));
  const pause = members.length === 1 ? 22 : 42 + (seed % 13);
  const half = travel + pause;
  const elapsed = (still ? 0 : tick) + seed;
  const leg = Math.floor(elapsed / half);
  const moment = elapsed % half;
  const forward = leg % 2 === 0;
  const progress = Math.min(1, moment / travel);
  const moving = !still && progress < 1;
  const idle = moment - travel;
  const activities = partyActivities[kind];
  const activity = activities[(leg + seed) % activities.length]!;
  const dance = !still && !moving && activity === 'dance';
  const play = !still && !moving && activity === 'play';
  const dialogue = !still && !moving && idle > 2 && idle < pause - 3;
  const speaker = visible[Math.floor(Math.max(0, idle - 3) / 15) % visible.length]!;
  const line = activity === 'chat' ? (smallTalk[kind] ?? interactions.chat) : interactions[activity];

  return visible.map((person) => {
    const i = members.indexOf(person);
    const offset = members.length === 1 ? 0 : (reserve * i) / (members.length - 1);
    const fraction = (forward ? progress : 1 - progress) * (1 - reserve) + offset;
    const x = a.x + (b.x - a.x) * fraction;
    const y = a.y + (b.y - a.y) * fraction;
    const toward = moving
      ? forward
      : dance
        ? (Math.floor(tick / 4) + i) % 2 === 0
        : i < (members.length - 1) / 2;
    const direction =
      still || (!moving && members.length === 1 && !dance)
        ? 'south'
        : vertical
          ? toward
            ? 'south'
            : 'north'
          : toward
            ? 'east'
            : 'west';
    const shaking = !still && !moving && person === speaker && activity === 'sad';
    const skipping = !still && ((moving && running) || dance || play);
    const hop = shaking
      ? Math.sin(tick * 1.9) * size * 0.029
      : skipping
        ? Math.round(Math.sin((tick + i * 2) * 0.9) ** 2 * size * 0.095)
        : 0;
    const talking = dialogue && person === speaker;
    const speech =
      talking && idle % 15 < 11
        ? kind === 'colleagues' && activity === 'chat'
          ? onDuty[theme]![i % 2]
          : (activity === 'chat' || activity === 'sad' || activity === 'argue' ? i : leg + i) % 2 === 0
            ? line[0]
            : line[1]
        : undefined;
    return {
      look: { sprite: person.sprite },
      x,
      y,
      direction,
      walking: moving || dance || play,
      frame: still ? 0 : i + (moving || dance || play ? tick * (running ? 2 : 1) : Math.floor(tick / 7)),
      scale: person.smaller ? 0.73 : 1,
      hop,
      tilt: dance ? Math.sin((tick + i) * 0.8) * 7 : 0,
      speech,
      emote: talking && !speech ? line[2] : undefined,
    };
  });
}
