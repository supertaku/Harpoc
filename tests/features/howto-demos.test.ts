import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, createElement, createRef } from 'react';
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
// Pictures only. A lesson never presses these.
jest.mock('../../src/features/pocket/Scene', () => ({ Scene: () => null }));
jest.mock('../../src/features/pocket/Sprite', () => ({ Sprite: () => null }));
jest.mock('../../src/features/pocket/LockTown', () => ({ LockTown: () => null }));

import { demos, welcome } from '../../src/features/howto/demos';
import { DemoPlayer } from '../../src/features/howto/DemoPlayer';
import { perform } from '../../src/features/howto/perform';
import { PretendSession } from '../../src/features/howto/pretend';
import { Probe } from '../../src/features/howto/probe';
import { Stage, type Stagehand } from '../../src/features/howto/stage';
import type { Demo } from '../../src/features/howto/world';
import { Still } from '../../src/features/pocket/Sakuga';

let root: Root;
beforeEach(() => { jest.useFakeTimers(); });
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
    await act(async () => root.render(createElement(DemoPlayer, { demo: demos.lock, width: 280 })));
    await pass(20_000);
    const words = JSON.stringify(root.container.queryAll(({ props }) => typeof props.accessibilityLabel === 'string').map(({ props }) => props.accessibilityLabel));
    expect(words).toContain('That’s all! Your turn.');
    expect(words).toContain('Play');
    const hidden = root.container.queryAll(({ props }) => props.importantForAccessibility === 'no-hide-descendants' && props.pointerEvents === 'none');
    expect(hidden.length).toBeGreaterThan(0);
  });

  it('waits for a tap on Next when movement is off', async () => {
    root = createRoot({ textComponentTypes: ['Text', 'RCTText', 'RCTVirtualText'] });
    await act(async () => root.render(createElement(Still.Provider, { value: true }, createElement(DemoPlayer, { demo: demos.lock, width: 280 }))));
    const has = (label: string) => root.container.queryAll(({ props }) => props.accessibilityLabel === label).length > 0;
    await pass(20_000);
    expect(has('Tap the lock.')).toBe(true);
    for (let i = 0; i < 2; i++) {
      const next = root.container.queryAll(({ props }) => props.accessibilityLabel === 'Next step' && typeof props.onClick === 'function')[0]!;
      await act(async () => next.props.onClick({ nativeEvent: {} }));
      await pass(3000);
    }
    expect(has('That’s all! Your turn.')).toBe(true);
    // Next is a real button, so only its own two taps are heard.
    expect(mockOutside.sound).toHaveBeenCalledTimes(2);
    mockOutside.sound.mockClear();
  });
});
