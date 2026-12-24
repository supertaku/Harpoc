import { useContext, useEffect, type ComponentProps } from 'react';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { Still } from './Sakuga';

/**
 * Lets something float into place. Reanimated's own `entering` remembers the size a page had when it
 * appeared: if more arrives a moment later, everything below the old edge can be seen but not tapped.
 * This one only moves and fades, so it is safe for content that grows.
 */
export function Arrive({ from = 25, zoom = 1, fade = true, duration = 220, delay = 0, bounce, plain, style, ...props }: ComponentProps<typeof Animated.View> & {
  /** How far below its place it starts. */
  from?: number;
  /** The size it starts at, where 1 is full size. */
  zoom?: number;
  fade?: boolean;
  duration?: number;
  delay?: number;
  bounce?: { damping: number; stiffness: number };
  /** Appears at once. */
  plain?: boolean;
}) {
  const still = useContext(Still) || !!plain;
  const part = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) part.value = 1;
    else part.value = withDelay(delay, bounce ? withSpring(1, bounce) : withTiming(1, { duration, easing: Easing.out(Easing.poly(4)) }));
    // Once, when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);
  const moving = useAnimatedStyle(() => ({
    opacity: fade ? Math.min(1, part.value) : 1,
    transform: [{ translateY: (1 - part.value) * from }, { scale: zoom + (1 - zoom) * part.value }],
  }));
  return <Animated.View {...props} style={[style, moving]} />;
}
