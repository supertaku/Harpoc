import { describe, expect, it } from '@jest/globals';
import manifest from '../../assets/manifests/limezu.json';
import type { AssetManifest } from '../../src/assets/types';
import { resolveAppearance } from '../../src/assets/customization/resolveAppearance';
import { randomizeCharacterAppearance } from '../../src/assets/customization/characterCatalog';
import { pedestrianLanes } from '../../src/features/pocket/locals';
import { walkingMap } from '../../src/features/pocket/routes';
import { templates } from '../../src/features/pocket/model';
import {
  socialCostume,
  socialParties,
  socialPartyAt,
  type PartyKind,
} from '../../src/features/pocket/social';

const themes = templates.map((_, theme) => theme);
const unclaimed = new Set<number>();

describe('Social district crowds', () => {
  it('gives every district mixed public parties and globally distinct note-adoption sprites', () => {
    const all = new Set<number>();
    for (const theme of themes) {
      const parties = socialParties(pedestrianLanes(walkingMap(theme), theme), theme);
      const kinds = new Set<PartyKind>(parties.map(({ kind }) => kind));
      expect(kinds.has('solo')).toBe(true);
      expect(kinds.has('couple')).toBe(true);
      expect(kinds.has('family')).toBe(true);
      expect(kinds.has('colleagues')).toBe(true);
      expect(parties.some(({ members }) => members.some(({ smaller }) => smaller))).toBe(true);
      for (const { members } of parties)
        for (const { sprite } of members) {
          expect(sprite).toBeGreaterThan(1200);
          expect(all.has(sprite)).toBe(false);
          all.add(sprite);
        }
    }
  });

  it.each(themes)('keeps the feet of every visitor in walkable cells in district %i', (theme) => {
    const map = walkingMap(theme);
    const parties = socialParties(pedestrianLanes(map, theme), theme);
    for (const party of parties)
      for (let tick = 0; tick < 400; tick += 3) {
        const people = socialPartyAt(party, tick, 1170, 2340, 60, unclaimed);
        for (const { x, y } of people) {
          const cell = Math.floor(y * map.grid.rows) * map.grid.columns + Math.floor(x * map.grid.columns);
          if (map.grid.blocked[cell] !== false)
            throw Error(`Visitor crossed a blocked cell in district ${theme}`);
        }
        if (new Set(people.map(({ x, y }) => `${x},${y}`)).size !== people.length)
          throw Error('Party members must occupy distinct positions');
      }
  });

  it('keeps other members on their original routes after a note adopts a visitor', () => {
    const party = socialParties(pedestrianLanes(walkingMap(3), 3), 3).find(
      ({ members }) => members.length === 3,
    )!;
    const people = socialPartyAt(party, 45, 1170, 2340, 60, unclaimed);
    const remaining = socialPartyAt(party, 45, 1170, 2340, 60, new Set([people[1]!.look.sprite]));
    expect(remaining.map(({ look, x, y }) => ({ look, x, y }))).toEqual(
      [people[0], people[2]].map((person) => ({
        look: person!.look,
        x: person!.x,
        y: person!.y,
      })),
    );
  });

  it('provides smiling, singing, sad, argumentative, dancing and playful moments and freezes for reduced motion', () => {
    const parties = socialParties(pedestrianLanes(walkingMap(3), 3), 3);
    const lines = new Set<string>();
    let dancing = false;
    let hopping = false;
    for (const party of parties) {
      for (let tick = 0; tick < 850; tick += 5)
        for (const person of socialPartyAt(party, tick, 1170, 2340, 60, unclaimed)) {
          if (person.speech) lines.add(person.speech);
          dancing ||= person.tilt !== 0;
          hopping ||= person.hop !== 0;
        }
      const still = socialPartyAt(party, 0, 1170, 2340, 60, unclaimed, true);
      expect(socialPartyAt(party, 850, 1170, 2340, 60, unclaimed, true)).toEqual(still);
      expect(
        still.every((p) => !p.walking && p.frame === 0 && p.hop === 0 && p.tilt === 0 && !p.speech),
      ).toBe(true);
    }
    for (const line of ['Ha ha ha!', 'La la la!', '*sniff*', 'Sorry!']) expect(lines.has(line)).toBe(true);
    expect(dancing).toBe(true);
    expect(hopping).toBe(true);
  });

  it('selects valid, stable premium professional outfits for anonymous visitor identities', () => {
    const pack = manifest as unknown as AssetManifest;
    const base = randomizeCharacterAppearance(
      pack,
      {
        id: 'social-test',
        bodyAssetId: '',
        pantsAssetId: '',
        topAssetId: '',
        footwearAssetId: '',
      },
      () => 0.5,
    );
    for (const theme of [1, 4, 6, 8, 9, 11]) {
      const party = socialParties(pedestrianLanes(walkingMap(theme), theme), theme).find(
        (p) => p.kind === 'colleagues',
      )!;
      for (const { sprite } of party.members) {
        const look = socialCostume(sprite, base);
        expect(socialCostume(sprite, base)).toEqual(look);
        expect(resolveAppearance(look, pack).issues).toEqual([]);
        if (theme === 9) expect(look.accessoryAssetIds).toEqual(['character.accessory.chef-hat']);
        if (theme === 11) expect(['08', '09', '17', '18']).toContain(look.outfitAssetId?.slice(-2));
      }
    }
    expect(socialCostume(1201, base)).toBe(base);
  });
});
