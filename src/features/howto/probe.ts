import { Component, type ReactNode } from 'react';

type Fiber = {
  child: Fiber | null;
  sibling: Fiber | null;
  return: Fiber | null;
  type: unknown;
  stateNode: unknown;
  memoizedProps: unknown;
};
type Handlers = {
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress?: () => void;
  onChangeText?: (text: string) => void;
};
type Host = { measureInWindow?: (done: (x: number, y: number, width: number, height: number) => void) => void };
export type Rect = { x: number; y: number; width: number; height: number };
export type Target = { press?: () => void; type?: (text: string) => void; measure: () => Promise<Rect | undefined> };

function* under(fiber: Fiber): Generator<Fiber> {
  for (let child = fiber.child; child; child = child.sibling) {
    yield child;
    yield* under(child);
  }
}
const wordsIn = (fiber: Fiber) => {
  let words = '';
  for (const { type, child, memoizedProps } of under(fiber)) {
    if (typeof memoizedProps === 'string') words += memoizedProps;
    // A browser keeps plain words on the box around them.
    else if (typeof type === 'string' && !child) {
      const inside = (memoizedProps as { children?: unknown } | null)?.children;
      if (typeof inside === 'string') words += inside;
    }
  }
  return words;
};

export function measure(host: unknown) {
  return new Promise<Rect | undefined>((done) => {
    const timer = setTimeout(() => done(undefined), 150);
    (host as Host | null)?.measureInWindow?.((x, y, width, height) => {
      clearTimeout(timer);
      done(width > 0 ? { x, y, width, height } : undefined);
    });
  });
}
// The phone keeps its view one level deeper than a browser does.
const viewOf = (node: unknown) => (node as { canonical?: { publicInstance?: unknown } } | null)?.canonical?.publicInstance ?? node;

/**
 * Finds the real buttons and boxes inside a demo by the words a screen reader says for them.
 * It reads React's own tree, because the screens being shown don't know they are in a demo.
 */
export class Probe extends Component<{ children: ReactNode }> {
  render() {
    return this.props.children;
  }

  private self() {
    let top = (this as unknown as { _reactInternals: Fiber })._reactInternals;
    while (top.return) top = top.return;
    // React keeps two copies of its tree. Only the root knows which one is on screen.
    const root = (top.stateNode as { current: Fiber }).current;
    for (const fiber of under(root)) if (fiber.stateNode === this) return fiber;
  }

  /** Some names go on with a comma and a detail, such as how many live there. The first part is enough. */
  find(label: string, box = false): Target | undefined {
    const self = this.self();
    if (!self) return;
    for (const fiber of under(self)) {
      const props = fiber.memoizedProps as Handlers | null;
      if (typeof props !== 'object' || !props || typeof fiber.type === 'string') continue;
      const { onPress, onChangeText, accessibilityLabel, disabled } = props;
      if (!(box ? onChangeText : onPress) || disabled) continue;
      const name = accessibilityLabel ?? wordsIn(fiber);
      if (name !== label && !name.startsWith(label + ', ')) continue;
      return {
        press: onPress && (() => onPress()),
        type: onChangeText && ((text) => onChangeText(text)),
        measure: async () => {
          for (const { type, stateNode } of under(fiber)) if (typeof type === 'string') return measure(viewOf(stateNode));
        },
      };
    }
  }
}
