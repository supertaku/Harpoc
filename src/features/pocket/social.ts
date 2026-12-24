import type { Appearance } from '../../contracts/appearance';
import { templates } from './model';

type PartyKind = 'solo' | 'couple' | 'family' | 'friends' | 'students' | 'players' | 'colleagues';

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
