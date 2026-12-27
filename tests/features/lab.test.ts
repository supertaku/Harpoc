import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('@shopify/react-native-skia', () => ({ Skia: {}, FilterMode: {}, MipmapMode: {} }));
jest.mock('../../src/features/demo/autofill', () => ({ nativeVault: () => undefined, phoneTools: () => undefined }));

import { DemoSession } from '../../src/features/demo/session';
import { arrange } from '../../src/features/import/arrange';
import { boundLab, furthest, inWorld, lookAt, nearest, onScreen, type LabView } from '../../src/features/pocket/labCamera';
import { aimAt, freeText, labDoors, sameAim } from '../../src/features/pocket/labDoors';
import { appOf, keepPlan, planLab } from '../../src/features/pocket/labPlan';
import { labTips } from '../../src/features/pocket/labTips';
import { places } from '../../src/features/pocket/maps';
import { lab, labExit, labPlace, labRooms, labSpots, mostPortals, pipSpot, portalsInHall, portalSpots, wayOut } from '../../src/features/pocket/maps/lab';
import { linked } from '../../src/features/pocket/maps/ways';
import { arrivals, isNew, labTheme, members, mostPlaces, templates, type Friend } from '../../src/features/pocket/model';
import { exitOf, overExit, throughExit, wayToExit } from '../../src/features/pocket/screen';
import { spotsPerPage } from '../../src/features/pocket/seating';

const login = (name: string, i = 0) => ({ found: { name, identity: `me${i}@example.com`, password: 'pw' + i, memo: '', sites: [], packages: [] } });
function brought(names: string[]) {
  const session = new DemoSession();
  expect(session.addEmptyResidents(0, spotsPerPage)).toBe(true);
  const { arrivals: list, build } = arrange(names.map((name, i) => login(name, i)), session.rooms);
  expect(session.bring(list, build)).toBe(true);
  return session;
}
const lab_ = (session: DemoSession) => session.rooms.findIndex(({ theme }) => theme === labTheme);
const waiting = (session: DemoSession) => members(session.friends, lab_(session));
const count = (session: DemoSession, room: number) => session.friends.filter(({ space }) => space === room).length;

describe('the lab', () => {
  it('has a spot for 120, all inside and none on top of another, the doors or Pip', () => {
    expect(labSpots).toBe(120);
    const spots = labRooms.flatMap((room) => room.spots);
    expect(spots).toHaveLength(labSpots);
    const others = [...portalSpots(portalsInHall), { x: pipSpot[0], y: pipSpot[1] }, { x: labExit[0], y: labExit[1] }];
    spots.forEach(({ x, y }, i) => {
      expect(x).toBeGreaterThanOrEqual(7);
      expect(x).toBeLessThanOrEqual(lab.width - 7);
      expect(y).toBeLessThanOrEqual(lab.height);
      for (const other of spots.slice(i + 1)) expect(Math.hypot(other.x - x, (other.y - y) * 1.1)).toBeGreaterThan(13);
      for (const other of others) expect(Math.hypot(other.x - x, other.y - y)).toBeGreaterThan(12);
    });
  });
  it('is bigger than the screen, with a door for every place somebody can have', () => {
    expect(portalsInHall).toBe(mostPlaces);
    for (let n = 1; n <= mostPortals; n++) {
      const doors = portalSpots(n);
      expect(doors).toHaveLength(n);
      doors.forEach((door, i) => doors.slice(i + 1).forEach((other) => expect(Math.hypot(other.x - door.x, other.y - door.y)).toBeGreaterThan(38)));
      expect(labPlace(n).scale).toBeLessThan(1);
    }
  });
  it('leads everybody out through the exit door', () => {
    for (const { spots } of labRooms) for (const { x, y } of spots) {
      const way = wayOut([x, y]);
      expect(way[0]).toEqual([x, y]);
      expect(Math.hypot(way.at(-1)![0] - labExit[0], way.at(-1)![1] - labExit[1])).toBeLessThan(6);
    }
  });
});

describe('who waits where', () => {
  const people = (names: string[]) => names.map((name, id) => ({ id, name, badge: '🔑' }));
  it('knows the logins of one app, however they are called', () => {
    const of = (name: string) => appOf({ id: 1, name, badge: '🔑' });
    expect(new Set(['Netflix', 'Netflix (2)', 'netflix.com', 'https://www.netflix.com/login'].map(of)).size).toBe(1);
    expect(of('City water 2')).toBe(of('City water'));
    expect(of('City water')).not.toBe(of('City bus'));
  });
  it('gives 110 logins one page, a spot each, and keeps an app together in one room', () => {
    const names = Array.from({ length: 110 }, (_, i) => (i < 9 ? 'Facebook' : i < 23 ? 'Gmail' : i < 28 ? 'Shopee' : 'Thing ' + String.fromCharCode(65 + (i % 26)) + i));
    const list = people(names), plan = planLab(list);
    expect(plan.size).toBe(110);
    expect(new Set([...plan.values()].map(({ page, spot }) => `${page}:${spot.x},${spot.y}`)).size).toBe(110);
    expect(Math.max(...[...plan.values()].map(({ page }) => page))).toBe(0);
    for (const [from, to] of [[0, 9], [9, 23], [23, 28]] as const) {
      const rooms = new Set(list.slice(from, to).map(({ id }) => labRooms.findIndex(({ spots }) => spots.includes(plan.get(id)!.spot))));
      expect(rooms.size).toBe(1);
      expect(new Set(list.slice(from, to).map(({ id }) => plan.get(id)!.group)).size).toBe(1);
    }
  });
  it('opens a second page for whoever is too many', () => {
    const plan = planLab(people(Array.from({ length: 131 }, (_, i) => 'Site ' + i + 'x')));
    expect([...plan.values()].filter(({ page }) => page === 1)).toHaveLength(11);
  });
  it('lets everyone keep their spot while others leave', () => {
    const list = people(['Gmail', 'Gmail', 'Bank', 'Shop', 'School']), plan = planLab(list);
    expect(keepPlan(list.slice(1), plan)).toBe(plan);
    expect(keepPlan([...list, { id: 9, name: 'New', badge: '🔑' }], plan)).not.toBe(plan);
  });
});

describe('the doors', () => {
  it('show each place, how many are free there, and one more to build', () => {
    const session = brought(['Gmail', 'Bank']);
    session.createRoom({ name: 'Office', theme: 13 });
    const doors = labDoors(session.rooms, session.friends);
    expect(doors.map(({ name, free }) => [name, free])).toEqual([['Home', spotsPerPage], ['Office', spotsPerPage], ['New place', 12]]);
    expect(doors.map(({ room }) => room)).toEqual([0, 2, undefined]);
    expect([freeText(3), freeText(0)]).toEqual(['3 free', 'Full']);
    doors.forEach(({ x, y }, door) => expect(sameAim(aimAt(doors, { x: x / lab.width, y: (y - 20) / lab.height }), { door })).toBe(true));
    expect(aimAt(doors, { x: labExit[0] / lab.width, y: (labExit[1] - 20) / lab.height })).toBe('exit');
    expect(aimAt(doors, { x: 0.5, y: 0.5 })).toBeUndefined();
  });
  it('are no more than the lab has room for', () => {
    const session = brought(['Gmail']);
    for (let i = 0; i < mostPlaces - 1; i++) expect(session.createRoom({ name: 'Place ' + i, theme: 1 })).toBe(true);
    expect(session.createRoom({ name: 'One more', theme: 1 })).toBe(false);
    const doors = labDoors(session.rooms, session.friends);
    expect(doors).toHaveLength(mostPlaces);
    expect(doors.every(({ room }) => room !== undefined)).toBe(true);
  });
  it('are what Pip talks about', () => {
    const session = brought(['Gmail']), doors = labDoors(session.rooms, session.friends), none = { left: 3, picked: false, carrying: false, over: undefined, doors };
    expect(labTips({ ...none, carrying: true, over: { door: 0 } })[0]).toContain('Home');
    expect(labTips({ ...none, carrying: true, over: { door: 0 }, doors: doors.map((door) => ({ ...door, free: 0 })) })[0]).toContain('full');
    expect(labTips({ ...none, carrying: true, over: 'exit' })[0]).toContain('ask');
    expect(labTips({ ...none, left: 0 })[0]).toContain('Everyone');
    expect(labTips({ ...none, picked: true })[0]).toContain('drag');
  });
});

describe('moving somebody', () => {
  let session: DemoSession;
  beforeEach(() => { session = brought(Array.from({ length: 14 }, (_, i) => 'Site ' + 'abcdefghijklmn'[i])); });

  it('replaces a free character, at the very same spot', () => {
    const [mover] = waiting(session), free = session.friends.filter(({ space, empty }) => !space && empty)[0]!;
    const moved = session.send(mover!.id, 0);
    expect(Array.isArray(moved)).toBe(true);
    expect(session.friends.find(({ id }) => id === mover!.id)).toMatchObject({ space: 0, seat: free.seat, name: mover!.name, sprite: mover!.sprite });
    expect(session.friends.some(({ id }) => id === free.id)).toBe(false);
    expect([count(session, 0), waiting(session).length]).toEqual([spotsPerPage, 13]);
    expect(session.reveal(mover!.id)).toMatchObject({ status: 'visible' });
  });
  it('says a place is full when nobody there is free, and changes nothing', () => {
    waiting(session).slice(0, spotsPerPage).forEach(({ id }) => expect(Array.isArray(session.send(id, 0))).toBe(true));
    const before = session.friends, [last] = waiting(session);
    expect(session.send(last!.id, 0)).toBe('full');
    expect(session.friends).toEqual(before);
  });
  it('trades places between two homes, so neither gets bigger', () => {
    session.createRoom({ name: 'Office', theme: 13 });
    const office = session.rooms.findIndex(({ name }) => name === 'Office'), { id } = waiting(session)[0]!;
    session.send(id, 0);
    expect(Array.isArray(session.send(id, office))).toBe(true);
    expect([count(session, 0), count(session, office)]).toEqual([spotsPerPage, spotsPerPage]);
  });
  it('never leads back into the lab, or to where they are', () => {
    const { id } = waiting(session)[0]!;
    session.send(id, 0);
    expect(session.send(id, lab_(session))).toBeUndefined();
    expect(session.send(id, 0)).toBeUndefined();
    expect(session.send(99_999, 0)).toBeUndefined();
  });
  it('can be undone', () => {
    const before = [...session.friends].sort((a, b) => a.id - b.id), moved = session.send(waiting(session)[0]!.id, 0);
    expect(session.unsend(moved as Friend[])).toBe(true);
    expect([...session.friends].sort((a, b) => a.id - b.id)).toEqual(before);
  });
  it('is not new any more afterwards', () => {
    const { id } = waiting(session)[0]!, who = () => session.friends.find((one) => one.id === id)!;
    expect(isNew(who(), session.rooms)).toBe(true);
    session.send(id, 0);
    expect(isNew(who(), session.rooms)).toBe(false);
  });
  it('keeps the lab the only place with its name', () => {
    expect(session.renameRoom(lab_(session), 'Other')).toBe(false);
    expect(session.renameRoom(0, ' new ARRIVALS ')).toBe(false);
    expect(session.createRoom({ ...arrivals })).toBe(false);
    // The number the lab is drawn by is never one a place is saved with.
    expect(labTheme).toBe(templates.length);
  });
});

describe('looking around the lab', () => {
  const view: LabView = { world: { width: 608, height: 1318 }, width: 411, height: 891, top: 88, bottom: 100 };
  it('shows all of it at most, and never goes past its edges', () => {
    const { zoom, translation } = boundLab(view, 0.01, { x: 0, y: 0 });
    expect(zoom).toBe(furthest(view));
    expect(translation.y).toBeGreaterThanOrEqual(view.top - 0.01);
    expect(translation.y + view.world.height * zoom).toBeLessThanOrEqual(view.height - view.bottom + 0.01);
    expect(boundLab(view, 9, { x: 0, y: 0 }).zoom).toBe(nearest);
    expect(boundLab(view, 1, { x: 500, y: 500 }).translation).toEqual({ x: 0, y: view.top });
    expect(boundLab(view, 1, { x: -5000, y: -5000 }).translation).toEqual({ x: view.width - view.world.width, y: view.height - view.bottom - view.world.height });
  });
  it('finds the same point again from the screen', () => {
    const camera = lookAt(view, { x: 0.4, y: 0.6 }, 1.3), p = inWorld(view, camera, onScreen(view, camera, { x: 0.3, y: 0.7 }));
    expect(p.x).toBeCloseTo(0.3);
    expect(p.y).toBeCloseTo(0.7);
  });
});

describe('the exit door', () => {
  it.each(templates.map(({ name }, i) => [name, places[i]!] as const))('of %s can be reached from every spot', (_name, place) => {
    const [x, y] = exitOf(place);
    expect(overExit(place, { x: x / 216, y: (y - 20) / 468 })).toBe(true);
    expect(overExit(place, { x: 0.9, y: 0.4 })).toBe(false);
    for (const seat of place.seats) {
      const way = wayToExit(place, seat);
      expect(way.at(-1)).toEqual([x, y - 2]);
      expect(way.length).toBeGreaterThan(1);
    }
    expect(throughExit(place).at(-1)).toEqual([x, y - 2]);
    // All paths lead to each other, so nobody cuts across the furniture.
    const lines = linked(place.ways), met = [lines[0]!];
    for (const line of met) for (const other of lines) if (!met.includes(other) && line.some((a) => other.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6))) met.push(other);
    expect(met).toHaveLength(lines.length);
    // Nobody lives in front of it.
    for (const seat of place.seats) expect(Math.abs((seat.x / 100) * 216 - x) < 17 && Math.abs((seat.y / 100) * 468 - y) < 15).toBe(false);
  });
});
