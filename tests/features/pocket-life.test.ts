import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import selection from '../../scripts/assets/limezu-selection.json';
import { boundCamera, closest, pinchCamera, pinchStart, swipeTo } from '../../src/features/pocket/camera';
import { reaction, protest } from '../../src/features/pocket/conversations';
import { passers, plaza } from '../../src/features/pocket/plaza';
import { freshName } from '../../src/features/pocket/model';
import { sample } from '../helpers/sample';
import { buildingDoors, doorFrame } from '../../src/features/pocket/doors';

describe('Pocket camera', () => {
  const viewport = { width: 390, height: 840 };
  it('keeps the focal point under the moving midpoint, in both directions', () => {
    const cam = { zoom: 1.1, translation: { x: -30, y: -60 } };
    const a = { x: 100, y: 300 },
      b = { x: 200, y: 400 };
    const c = { x: 70, y: 270 },
      d = { x: 270, y: 470 };
    const start = pinchStart(cam, a, b);
    const next = pinchCamera(viewport, start, c, d);
    expect(next.zoom).toBeCloseTo(2.2);
    // The point first held between the fingers stays between them.
    expect(start.anchor.x * next.zoom + next.translation.x).toBeCloseTo(170);
    expect(start.anchor.y * next.zoom + next.translation.y).toBeCloseTo(370);
    const back = pinchCamera(viewport, pinchStart(next, c, d), a, b);
    expect(back.zoom).toBeCloseTo(cam.zoom);
    expect(back.translation.x).toBeCloseTo(cam.translation.x);
    expect(back.translation.y).toBeCloseTo(cam.translation.y);
  });
  it('shows a whole place and never what is past its edges', () => {
    const far = boundCamera(viewport, 0, { x: 9999, y: -9999 });
    expect(far.zoom).toBe(1);
    expect(far.translation.x).toBeCloseTo(0);
    expect(far.translation.y).toBeCloseTo(0);
    const near = boundCamera(viewport, 99, { x: 9999, y: -9999 });
    expect(near.zoom).toBe(closest);
    expect(near.translation.x).toBeCloseTo(0);
    expect(near.translation.y).toBeCloseTo(viewport.height * (1 - closest));
  });
});

describe('Doors', () => {
  it('keeps every picture of a door inside its sheet', () => {
    for (const doors of Object.values(buildingDoors)) {
      for (const door of doors) {
        const asset = selection.assets.find((entry) => entry.id === door.sheet);
        expect(asset?.dimensions).toEqual({ width: door.frames * door.width, height: door.height });
        expect(doorFrame(door, 0, 0)).toBe(0);
        for (let tick = 0; tick < 120; tick++) {
          expect(doorFrame(door, tick, 13)).toBeGreaterThanOrEqual(0);
          expect(doorFrame(door, tick, 13)).toBeLessThan(door.frames);
        }
      }
    }
  });
});

describe('Public plaza and conversations', () => {
  it('uses premium landmarks with anonymous, on-screen pedestrians', () => {
    const ids = new Set(selection.assets.map((a) => a.id));
    for (const [name] of plaza) expect(ids.has(name.includes('.') ? name : 'prop.town.' + name)).toBe(true);
    expect(ids.has('environment.dialogue.sheet')).toBe(true);
    expect(ids.has('environment.emotes.sheet')).toBe(true);
    expect(passers.length).toBeGreaterThanOrEqual(10);
    expect(passers.length).toBeLessThanOrEqual(20);
    for (const [x, y, span] of passers) {
      expect(Math.min(x, x + span)).toBeGreaterThan(0);
      expect(Math.max(x, x + span)).toBeLessThan(100);
      expect(y > 0 && y < 100).toBe(true);
    }
  });
  it('cycles through a scream and distinct, repeatable pickup responses', () => {
    expect(new Set(sample.map((f) => protest(f.id, 1))).size).toBe(sample.length);
    for (const f of sample) {
      expect(protest(f.id, 0)).toBe('AAAAAAA!');
      expect(protest(f.id, 2)).not.toBe(protest(f.id, 1));
      expect(protest(f.id, 4)).toBe(protest(f.id, 0));
    }
  });
  it('trades speaking roles and never gives bystanders a line', () => {
    for (let index = 0; index < 10; index++) {
      for (const reply of [false, true]) {
        const talk = { a: 1, b: 2, index, reply };
        expect(reaction(talk, reply ? 2 : 1)).toContain(' ');
        expect(reaction(talk, reply ? 1 : 2)).not.toContain(' ');
        expect(reaction(talk, 3)).toBeUndefined();
      }
    }
  });
});

describe('Swiping to the next place', () => {
  it('needs a real pull, or a quick flick', () => {
    expect(swipeTo({ x: 29, y: -31 }, 100)).toBeUndefined();
    expect(swipeTo({ x: 1, y: 47 }, 900)).toBeUndefined();
    expect(swipeTo({ x: 1, y: 47 }, 120)).toBe('north');
    expect(swipeTo({ x: -13, y: -75 }, 900)).toBe('south');
    expect(swipeTo({ x: 66, y: 4 }, 900)).toBe('west');
    expect(swipeTo({ x: -74, y: -24 }, Infinity)).toBe('east');
  });
});

describe('suggesting a name for a new place', () => {
  it('numbers a second one instead of refusing it', () => {
    const have = ['Meadow', 'Meadow 2'];
    expect(freshName('Meadow', (name) => have.includes(name))).toBe('Meadow 3');
    expect(freshName('Office', (name) => have.includes(name))).toBe('Office');
  });
});

describe('pages that grow after they appear', () => {
  // Reanimated's `entering` keeps the first size of what it moves. Whatever arrives later can be seen
  // but not tapped, so only things of a fixed size may use it. Everything else uses Arrive.
  it('only lets things of a fixed size use a remembered entrance', () => {
    const fixed = ['Parade.tsx', 'FillSetup.tsx', 'DressUp.tsx', 'Places.tsx', 'Sheet.tsx', 'Speech.tsx', 'Toast.tsx'];
    const found = ['pocket', 'howto', 'import', 'customization'].flatMap((folder) =>
      readdirSync('src/features/' + folder).filter((name) => name.endsWith('.tsx'))
        .flatMap((name) => (readFileSync(`src/features/${folder}/${name}`, 'utf8').match(/entering=/g) ?? []).map(() => name)));
    expect(found.sort()).toEqual(fixed.sort());
  });
});

// A plain text box can be offered to another password app, even with the master password in it.
it('native text boxes are never offered to other password apps', () => {
  const folder = 'modules/harpoc-feedback/android/src/main/java/expo/modules/harpocfeedback';
  const plain = readdirSync(folder).filter((name) => name.endsWith('.kt') &&
    /[^:] EditText\(/.test(readFileSync(`${folder}/${name}`, 'utf8')));
  expect(plain).toEqual([]);
  expect(readFileSync(`${folder}/PrivateBox.kt`, 'utf8')).toContain('View.AUTOFILL_TYPE_NONE');
});
