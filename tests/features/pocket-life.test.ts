import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import selection from '../../scripts/assets/limezu-selection.json';
import { footprints } from '../../src/features/pocket/geography';
import { edgeIntent, holdMs, boundCamera, pinchCamera, pinchStart } from '../../src/features/pocket/camera';
import { nearHome, nearestCell, walkingMap, planWalk } from '../../src/features/pocket/routes';
import { pedestrianLanes, passerAt, animalLanes } from '../../src/features/pocket/locals';
import { reaction, protest } from '../../src/features/pocket/conversations';
import { passers, plaza } from '../../src/features/pocket/plaza';
import { freshName, templates } from '../../src/features/pocket/model';
import { sample } from '../helpers/sample';
import { materialAt, plans, pathData } from '../../src/features/pocket/plans';
import { propsFor } from '../../src/features/pocket/scenery';
import { buildingDoors, doorFrame } from '../../src/features/pocket/doors';
import { indoorScenes, isIndoor } from '../../src/features/pocket/indoor';
import { findPath } from '../../src/engine/pathfinding/navigationGrid';

describe('Pocket camera', () => {
  const viewport = { width: 390, height: 840 };
  it('keeps the focal point under the moving midpoint, in both directions', () => {
    const frame = { viewport, scene: { width: 660, height: 1250 } };
    const cam = { zoom: 1, translation: { x: -88, y: -170 } };
    const a = { x: 100, y: 300 },
      b = { x: 200, y: 400 };
    const c = { x: 70, y: 270 },
      d = { x: 270, y: 470 };
    const start = pinchStart(cam, a, b);
    const next = pinchCamera(frame, start, c, d);
    expect(next.zoom).toBeCloseTo(2);
    // The point first held between the fingers stays between them.
    expect(start.anchor.x * next.zoom + next.translation.x).toBe(170);
    expect(start.anchor.y * next.zoom + next.translation.y).toBe(370);
    expect(pinchCamera(frame, pinchStart(next, c, d), a, b)).toEqual(cam);
  });
  it('can reveal each whole island and clamp an extreme zoom or pan', () => {
    for (const [sx, sy] of footprints) {
      const scene = { width: sx * viewport.width, height: sy * viewport.height };
      const far = boundCamera({ scene, viewport }, 0, { x: 9999, y: -9999 });
      expect(far.zoom).toBeGreaterThan(0);
      expect(far.translation.x).toBeCloseTo((viewport.width - scene.width * far.zoom) / 2);
      expect(far.translation.y).toBeCloseTo((viewport.height - scene.height * far.zoom) / 2);
      const near = boundCamera({ scene, viewport }, 99, { x: 9999, y: -9999 });
      expect(near.zoom).toBe(2.35);
      expect(near.translation.x).toBeCloseTo(0);
      expect(near.translation.y).toBeCloseTo(viewport.height - scene.height * near.zoom);
    }
  });
});

describe('Pocket landmarks and roaming', () => {
  it('draws distinct scene plans at full and thumbnail sizes', () => {
    for (const width of [100, 600]) {
      const shapes = plans.map((plan) => plan.map((s) => pathData(s, width, width * 2)).join(' '));
      expect(new Set(shapes).size).toBe(templates.length);
    }
    expect(materialAt(5, 0.63, 0.43)).toBe('wood');
    expect(materialAt(5, 0.68, 0.43)).toBe('water');
    expect(materialAt(3, 0.36, 0.48)).toBe('water');
  });
  const ids = new Set(selection.assets.map((a) => a.id));
  it.each(footprints.map((_, i) => i))('gives template %i usable stops and walkable routes', (theme) => {
    const props = propsFor(theme);
    expect(props.length).toBeGreaterThanOrEqual(12);
    for (const [name] of props) expect(ids.has(name.includes('.') ? name : 'prop.town.' + name)).toBe(true);
    if (theme === 4) expect(props.map(([name]) => name)).toEqual(expect.arrayContaining(['hoopwest', 'hoopeast']));
    const map = walkingMap(theme);
    expect(map.cells.some((p) => materialAt(theme, p.x, p.y) === 'water')).toBe(false);
    const local = nearHome(map, { x: 0.45, y: 0.52 });
    expect(local.cells.length).toBeGreaterThan(8);
    expect(local.cells.every((p) => Math.abs(p.x - 0.5) < 0.155 && Math.abs(p.y - 0.5) < 0.121)).toBe(true);
    const lanes = pedestrianLanes(map, theme);
    expect(new Set(animalLanes(lanes)).size).toBe(3);
    expect(lanes.length).toBeGreaterThanOrEqual(32);
    expect(
      lanes.filter((l) => l.a.x > 0.31 && l.a.x < 0.68 && l.a.y > 0.33 && l.a.y < 0.67).length,
    ).toBeGreaterThanOrEqual(5);
    for (const lane of lanes) {
      for (let tick = 0; tick < 100; tick += 5) {
        const { x, y } = passerAt(lane, tick, 1200);
        const cell = Math.floor(y * map.grid.rows) * map.grid.columns + Math.floor(x * map.grid.columns);
        if (map.grid.blocked[cell] !== false) throw Error('Blocked NPC lane');
      }
    }
    expect(map.stops.length).toBeGreaterThan(5);
    let seed = 872;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const occupied = [{ x: 0.7, y: 0.55 }];
    const { columns, rows, blocked } = map.grid;
    let from = nearestCell(map, { x: 0.5, y: 0.51 });
    const seen = new Set<number>();
    for (let n = 0; n < 20; n++) {
      const route = planWalk(map, from, occupied, rng);
      if (!route.length) continue;
      for (const to of route) {
        const dx = to.x - from.x,
          dy = to.y - from.y;
        const steps = Math.ceil(Math.hypot(dx * columns, dy * rows) * 2);
        for (let i = 1; i <= steps; i++) {
          const col = Math.floor((from.x + (dx * i) / steps) * columns);
          const row = Math.floor((from.y + (dy * i) / steps) * rows);
          if (blocked[row * columns + col] !== false)
            throw Error('Route crossed blocked cell ' + col + ',' + row);
        }
        from = to;
      }
      expect(Math.hypot(from.x - 0.7, (from.y - 0.55) * 1.8)).toBeGreaterThanOrEqual(0.074);
      seen.add(Math.floor(from.x * columns) + Math.floor(from.y * rows) * columns);
    }
    expect(seen.size).toBeGreaterThan(6);
  });
  it('uses an authored animated door in every district and keeps every frame inside the selected sheet', () => {
    for (const theme of footprints.keys())
      expect(propsFor(theme).some(([name]) => isIndoor(theme) ? name === 'interior.door.entry.wood' : !!buildingDoors[name])).toBe(true);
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
  it('connects the indoor entrances around furniture and keeps diners seated beside the tables', () => {
    for (const [key, scene] of Object.entries(indoorScenes)) {
      if (!scene) continue;
      expect(ids.has('terrain.indoor.floor.' + scene.floor)).toBe(true);
      expect(ids.has('terrain.indoor.wall.' + scene.wall)).toBe(true);
      for (const [name] of [...scene.rugs, ...(scene.food ?? [])]) expect(ids.has(name)).toBe(true);
      const map = walkingMap(Number(key));
      const center = nearestCell(map, { x: 0.5, y: 0.53 });
      for (const point of [{ x: 0.5, y: 0.25 }, { x: 0.5, y: 0.82 }, { x: 0.05, y: 0.5 }, { x: 0.95, y: 0.5 }]) {
        expect(findPath(map.grid, center, nearestCell(map, point))?.length).toBeGreaterThan(0);
      }
      for (const { x, y, direction } of scene.diners ?? []) {
        expect(scene.pieces).toContainEqual(['furniture.indoor.chair.' + direction, x, y - 0.45, 3.1]);
      }
    }
    expect(indoorScenes[9]?.spots?.flatMap(({ seats }) => seats).length).toBeGreaterThan(6);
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

describe('Edge travel preview', () => {
  it('only arms after a deliberate pull beyond a camera limit', () => {
    expect(edgeIntent({ x: 29, y: -31 })).toBeUndefined();
    expect(edgeIntent({ x: 1, y: 47 })?.dir).toBe('north');
    expect(edgeIntent({ x: -13, y: -45 })?.dir).toBe('south');
    expect(edgeIntent({ x: 56, y: 4 })?.dir).toBe('west');
    expect(edgeIntent({ x: -74, y: -24 })?.dir).toBe('east');
    expect(holdMs).toBeGreaterThanOrEqual(900);
  });
  it('ignores small tremors, cancels a pullback and resets distance on a turn', () => {
    const edge = edgeIntent({ x: -100, y: 0 });
    expect(edgeIntent({ x: -93, y: -4 }, edge)).toEqual(edge);
    expect(edgeIntent({ x: -72, y: 3 }, edge)).toBeUndefined();
    expect(edgeIntent({ x: -23, y: -58 }, edge)).toEqual({ dir: 'south', peak: 58 });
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
    const fixed = ['Parade.tsx', 'FillSetup.tsx', 'Login.tsx', 'Places.tsx', 'Sheet.tsx', 'Speech.tsx', 'Toast.tsx'];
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
