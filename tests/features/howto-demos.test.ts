import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, createElement, createRef } from 'react';
import { TextInput } from 'react-native';
import { createRoot, type Root } from 'test-renderer';

// Nothing in a lesson may reach any of these.
const mockOutside = { copy: jest.fn(), alert: jest.fn(), prefs: jest.fn(), picker: jest.fn(), haptics: jest.fn(), sound: jest.fn(), vault: jest.fn() };
jest.mock('../../src/features/demo/autofill', () => ({
  nativeVault: () => { mockOutside.vault(); },
  phoneTools: () => ({ copyText: mockOutside.copy, makePassword: () => 'Made-Up-Password-1', fillSetup: () => undefined, openSetup: mockOutside.vault }),
}));
jest.mock('../../src/features/pocket/Ask', () => ({ Alert: { alert: (...args: unknown[]) => mockOutside.alert(...args) } }));
jest.mock('../../src/features/pocket/prefs', () => ({ chosen: () => false, choose: (...args: unknown[]) => mockOutside.prefs(...args) }));
jest.mock('react-native-reanimated', () => {
  const { View, Text } = jest.requireActual('react-native') as typeof import('react-native');
  // Every entrance and easing, however it is put together.
  const any: unknown = new Proxy(() => undefined, { get: () => any, apply: () => any });
  const value = (first: unknown) => ({ value: first, get: () => first, set: () => undefined });
  const kept = jest.requireActual('react') as typeof import('react');
  const known: Record<string, unknown> = {
    __esModule: true, default: { View, Text, createAnimatedComponent: (part: unknown) => part },
    useSharedValue: (first: unknown) => kept.useState(() => value(first))[0], useAnimatedStyle: () => ({}), cancelAnimation: () => undefined,
    withTiming: (to: unknown) => to, withSpring: (to: unknown) => to, withDelay: (_ms: number, to: unknown) => to, withRepeat: (to: unknown) => to,
    withSequence: (...to: unknown[]) => to.at(-1),
  };
  return new Proxy(known, { get: (all, name: string) => all[name] ?? any });
});
jest.mock('expo-file-system', () => {
  class Nowhere { exists = false; uri = 'nowhere'; list() { return []; } }
  return { File: Nowhere, Directory: Nowhere, Paths: { document: '', cache: { uri: '' } } };
});
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: () => mockOutside.picker() }));
jest.mock('expo-haptics', () => ({ selectionAsync: () => mockOutside.haptics(), notificationAsync: () => mockOutside.haptics() }));
jest.mock('expo-modules-core', () => ({
  ...(jest.requireActual('expo-modules-core') as object), requireOptionalNativeModule: (name: string) => (name === 'HarpocFeedback' ? { play: () => mockOutside.sound() } : null),
}));
jest.mock('@shopify/react-native-skia', () => {
  const none = () => null;
  return new Proxy({ useImage: none, Skia: new Proxy({}, { get: () => () => ({}) }) } as Record<string, unknown>,
    { get: (known, name: string) => known[name] ?? (/^(FilterMode|MipmapMode)$/.test(name) ? {} : name === 'vec' ? () => ({}) : name === '__esModule' ? true : none) });
});
jest.mock('../../src/ui/Canvas', () => ({ Canvas: () => null }));
jest.mock('../../src/ui/sakuga/Drawn', () => ({ Drawn: () => null }));
// Pictures only. A lesson never presses these.
jest.mock('../../src/features/pocket/Scene', () => ({ Scene: () => null }));
jest.mock('../../src/features/pocket/LabPicture', () => ({ LabPicture: () => null, LabFront: () => null }));
jest.mock('../../src/features/pocket/ExitDoor', () => ({ ...(jest.requireActual('../../src/features/pocket/ExitDoor') as object), ExitDoor: () => null }));
jest.mock('../../src/features/pocket/Sprite', () => ({ Sprite: () => null }));
jest.mock('../../src/features/pocket/LockTown', () => ({ LockTown: () => null }));

import { demos, welcome } from '../../src/features/howto/demos';
import { DemoPlayer } from '../../src/features/howto/DemoPlayer';
import { perform } from '../../src/features/howto/perform';
import { PretendSession } from '../../src/features/howto/pretend';
import { Probe } from '../../src/features/howto/probe';
import { Stage, type Stagehand } from '../../src/features/howto/stage';
import type { Demo } from '../../src/features/howto/world';
import { AddLogin } from '../../src/features/pocket/Login';
import { Still } from '../../src/features/pocket/Sakuga';
import { Foot } from '../../src/features/pocket/Sheet';

let root: Root;
// Going into a box opens the phone's own keyboard.
const keyboard = (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus;
beforeEach(() => { jest.useFakeTimers(); keyboard.mockClear(); });
afterEach(async () => {
  await act(async () => root?.unmount());
  jest.useRealTimers();
  for (const [name, spy] of Object.entries(mockOutside)) {
    if (name !== 'vault') expect(spy).not.toHaveBeenCalled();
    spy.mockClear();
  }
});
const pass = async (ms: number) => {
  await act(async () => { await jest.advanceTimersByTimeAsync(ms); });
  // There is no real screen here, so say how big everything is.
  await act(async () => root.container.queryAll(({ props }) => typeof props.onLayout === 'function')
    .forEach(({ props }) => props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } })));
};

async function runs({ start, steps }: Demo) {
  const probe = createRef<Probe>(), hand = createRef<Stagehand>();
  root = createRoot({ textComponentTypes: ['Text', 'RCTText', 'RCTVirtualText'] });
  await act(async () => root.render(createElement(Still.Provider, { value: true }, createElement(Probe, { ref: probe, children: createElement(Stage, { start, hand }) }))));
  for (const [i, step] of steps.entries()) {
    let done: boolean | undefined;
    void perform(step, { probe: probe.current, hand: hand.current }, { quiet: false }).then((ok) => { done = ok; });
    for (let t = 0; t < 40 && done === undefined; t++) await pass(100);
    if (!done) throw new Error(`Step ${i + 1} couldn’t find “${step.tap ?? step.type?.[0]}”`);
    await pass(500);
  }
  // It would cover the lesson.
  expect(keyboard).not.toHaveBeenCalled();
}

describe('Lessons', () => {
  it.each(Object.entries(demos))('%s runs to its end', async (_id, demo) => { await runs(demo); });
  it.each(welcome.map((demo, i) => [i + 1, demo] as const))('welcome picture %i runs to its end', async (_page, demo) => { await runs(demo); });

  it('uses only made-up logins, kept nowhere', () => {
    const session = new PretendSession();
    expect(session.friends.filter(({ note }) => !note).every(({ identity }) => identity.endsWith('@example.com'))).toBe(true);
    expect(session.checkup().reused).toHaveLength(1);
    session.clear();
    expect(session.friends).toEqual([]);
    expect(mockOutside.vault).not.toHaveBeenCalled();
  });

  it('plays by itself, says it is finished, and hides its picture from screen readers', async () => {
    root = createRoot({ textComponentTypes: ['Text', 'RCTText', 'RCTVirtualText'] });
    await act(async () => root.render(createElement(DemoPlayer, { demo: demos.find, width: 280 })));
    await pass(32_000);
    const words = JSON.stringify(root.container.queryAll(({ props }) => typeof props.accessibilityLabel === 'string').map(({ props }) => props.accessibilityLabel));
    expect(words).toContain('That’s all! Your turn.');
    expect(words).toContain('Play');
    const hidden = root.container.queryAll(({ props }) => props.importantForAccessibility === 'no-hide-descendants' && props.pointerEvents === 'none');
    expect(hidden.length).toBeGreaterThan(0);
  });

  it('waits for a tap on Next when movement is off', async () => {
    root = createRoot({ textComponentTypes: ['Text', 'RCTText', 'RCTVirtualText'] });
    await act(async () => root.render(createElement(Still.Provider, { value: true }, createElement(DemoPlayer, { demo: demos.find, width: 280 }))));
    const has = (label: string) => root.container.queryAll(({ props }) => props.accessibilityLabel === label).length > 0;
    await pass(20_000);
    expect(has('Tap my face in the corner, then My logins.')).toBe(true);
    for (let i = 0; i < demos.find.steps.length; i++) {
      const next = root.container.queryAll(({ props }) => props.accessibilityLabel === 'Next step' && typeof props.onClick === 'function')[0]!;
      await act(async () => next.props.onClick({ nativeEvent: {} }));
      await pass(3000);
    }
    expect(has('That’s all! Your turn.')).toBe(true);
    // Next is a real button, so only its own taps are heard.
    expect(mockOutside.sound).toHaveBeenCalledTimes(demos.find.steps.length);
    mockOutside.sound.mockClear();
  });
});

describe('New login', () => {
  const label = (name: string) => root.container.queryAll(({ props }) => props.accessibilityLabel === name)[0];
  let probe: ReturnType<typeof createRef<Probe>>;
  const work = async (step: Parameters<typeof perform>[0]) => {
    let done: boolean | undefined;
    void perform(step, { probe: probe.current, hand: null }, { quiet: false }).then((ok) => { done = ok; });
    for (let t = 0; t < 40 && done === undefined; t++) await pass(100);
    expect([step.tap ?? step.type, done]).toEqual([step.tap ?? step.type, true]);
  };
  const press = (tap: string) => work({ tap });
  const write = (box: string, text: string) => work({ type: [box, text] });
  const form = async (session: PretendSession, foot?: () => void) => {
    const save = jest.fn(), id = session.nextResidentId;
    probe = createRef<Probe>();
    root = createRoot({ textComponentTypes: ['Text', 'RCTText', 'RCTVirtualText'] });
    await act(async () => root.render(createElement(Still.Provider, { value: true }, createElement(Foot.Provider, { value: foot }, createElement(Probe, { ref: probe, children:
      createElement(AddLogin, { session, rooms: session.rooms, initial: 0, id, save, opened: jest.fn(), touched: jest.fn(), sprite: 5 }) })))));
    return { id, save };
  };
  it('offers the app that sounds like the name, and connects it only after a tap', async () => {
    for (const tapped of [false, true]) {
      const session = new PretendSession();
      const { id, save } = await form(session);
      expect(label('Connect Library card')).toBeUndefined();
      await write('Name', 'Library card');
      await pass(400);
      expect(label('Connect Library card')).toBeDefined();
      if (tapped) {
        await press('Connect Library card');
        expect(label('Connected to Library card')).toBeDefined();
      }
      await write('Password', 'Made-Up-1');
      await press('Save login');
      expect(save).toHaveBeenCalledTimes(1);
      expect(session.fillsIn(id)?.apps.map((app) => app.label)).toEqual(tapped ? ['Library card'] : undefined);
    }
    mockOutside.sound.mockClear();
    mockOutside.haptics.mockClear();
  });
  it('goes to the first box by itself, and to the username once an app is connected', async () => {
    await form(new PretendSession(), () => undefined);
    await pass(500);
    expect(keyboard).toHaveBeenCalledTimes(1);
    await write('Name', 'Library card');
    await pass(400);
    await press('Connect Library card');
    await pass(400);
    expect(keyboard).toHaveBeenCalledTimes(2);
    mockOutside.sound.mockClear();
    mockOutside.haptics.mockClear();
  });
  it('takes a website still in its box, and stops when it can’t be one', async () => {
    const session = new PretendSession();
    const { id, save } = await form(session);
    await write('Name', 'Garden club');
    await write('Password', 'Made-Up-1');
    await press('Type a website');
    await write('Website', 'nowhere');
    await press('Save login');
    expect(save).not.toHaveBeenCalled();
    await write('Website', 'garden.example.com');
    await press('Save login');
    expect(save).toHaveBeenCalledTimes(1);
    expect(session.fillsIn(id)?.sites).toEqual(['garden.example.com']);
    mockOutside.sound.mockClear();
    mockOutside.haptics.mockClear();
  });
});
