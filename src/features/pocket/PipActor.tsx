import { useContext, useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, runOnJS, useAnimatedStyle, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { Still, Subtle } from './Sakuga';

// Pip's performances are film strips drawn from his Blender model (scripts/assets/pip-model.py), five frames a row.
// zoom and x undo each strip's camera, so he keeps his size and place when one act leads into another.
// pose is the frame shown when movement is off.
export const acts = {
  idle: { art: require('../../../assets/pocket/pip/idle.webp'), frames: 28, loop: true, pose: 0, zoom: 1, x: 0 },
  talk: { art: require('../../../assets/pocket/pip/talk.webp'), frames: 12, loop: true, pose: 4, zoom: 1, x: 0 },
  hello: { art: require('../../../assets/pocket/pip/hello.webp'), frames: 22, loop: false, pose: 11, zoom: 1.192, x: 0 },
  key: { art: require('../../../assets/pocket/pip/key.webp'), frames: 24, loop: false, pose: 23, zoom: 1.192, x: -0.058 },
  guard: { art: require('../../../assets/pocket/pip/guard.webp'), frames: 20, loop: true, pose: 0, zoom: 1, x: 0 },
  find: { art: require('../../../assets/pocket/pip/find.webp'), frames: 28, loop: true, pose: 8, zoom: 1, x: 0 },
  mobile: { art: require('../../../assets/pocket/pip/mobile.webp'), frames: 20, loop: true, pose: 4, zoom: 1, x: 0 },
  cheer: { art: require('../../../assets/pocket/pip/cheer.webp'), frames: 20, loop: false, pose: 9, zoom: 1.192, x: 0 },
  think: { art: require('../../../assets/pocket/pip/think.webp'), frames: 24, loop: true, pose: 0, zoom: 1, x: 0 },
  oops: { art: require('../../../assets/pocket/pip/oops.webp'), frames: 20, loop: false, pose: 10, zoom: 1.192, x: 0 },
  doze: { art: require('../../../assets/pocket/pip/doze.webp'), frames: 24, loop: true, pose: 0, zoom: 1, x: 0 },
  giggle: { art: require('../../../assets/pocket/pip/giggle.webp'), frames: 16, loop: false, pose: 7, zoom: 1, x: 0 },
  letter: { art: require('../../../assets/pocket/pip/letter.webp'), frames: 24, loop: false, pose: 20, zoom: 1.058, x: 0 },
  hum: { art: require('../../../assets/pocket/pip/hum.webp'), frames: 20, loop: true, pose: 0, zoom: 1, x: 0 },
  chat: { art: require('../../../assets/pocket/pip/chat.webp'), frames: 12, loop: true, pose: 4, zoom: 1, x: 0 },
  angry: { art: require('../../../assets/pocket/pip/angry.webp'), frames: 24, loop: false, pose: 9, zoom: 1.192, x: 0 },
  juggle: { art: require('../../../assets/pocket/pip/juggle.webp'), frames: 24, loop: true, pose: 3, zoom: 1.058, x: 0 },
  packed: { art: require('../../../assets/pocket/pip/packed.webp'), frames: 24, loop: true, pose: 3, zoom: 1.192, x: 0 },
  yawn: { art: require('../../../assets/pocket/pip/yawn.webp'), frames: 28, loop: true, pose: 13, zoom: 1.154, x: 0 },
  dizzy: { art: require('../../../assets/pocket/pip/dizzy.webp'), frames: 32, loop: false, pose: 5, zoom: 1.096, x: 0 },
} as const;
export type Act = keyof typeof acts;
const columns = 5;

function Strip({ act, size, on, ready, end }: { act: Act; size: number; on: boolean; ready: () => void; end: () => void }) {
  const still = useContext(Still);
  const quiet = useContext(Subtle);
  const { art, frames, loop, pose, zoom, x } = acts[act];
  const side = size * zoom;
  const frame = useSharedValue<number>(still ? pose : 0);
  const finished = useRef(end);
  finished.current = end;
  useEffect(() => {
    if (!on) return;
    const stop = () => finished.current();
    if (still) {
      frame.value = pose;
      const timer = loop ? undefined : setTimeout(stop, 1600);
      return () => clearTimeout(timer);
    }
    frame.value = 0;
    // Twelve drawings a second, like hand-drawn animation. A little slower during Quiet Hours.
    const length = (frames * 1000) / (quiet ? 8 : 12);
    const run = withTiming(frames - 0.01, { duration: length, easing: Easing.linear }, (done) => {
      if (done && !loop) runOnJS(stop)();
    });
    frame.value = loop ? withRepeat(run, -1) : run;
    return () => cancelAnimation(frame);
  }, [on, still, quiet, frames, loop, pose, frame]);
  const style = useAnimatedStyle(() => {
    const n = Math.floor(frame.value);
    return { transform: [{ translateX: -(n % columns) * side }, { translateY: -Math.floor(n / columns) * side }] };
  });
  return (
    <View style={{ position: 'absolute', width: side, height: side, bottom: 0, left: (size - side) / 2 + x * size, overflow: 'hidden', opacity: on ? 1 : 0 }}>
      <Animated.View style={style}>
        <Image source={art} fadeDuration={0} resizeMethod="scale" onLoad={ready}
          style={{ width: side * columns, height: side * Math.ceil(frames / columns) }} />
      </Animated.View>
    </View>
  );
}

// Plays an act. A short one leads into `then`; the last drawing stays up until the next strip has loaded.
export function PipActor({ act, then = 'idle', size, beat = '', onEnd }: {
  act: Act;
  then?: Act;
  size: number;
  /** Change this to play the same act again. */
  beat?: string | number;
  onEnd?: () => void;
}) {
  const [next, cast] = useState<{ act: Act; take: number }>({ act, take: 0 });
  const [shown, show] = useState<typeof next>();
  // Every take gets its own number, so the same act twice in a row is still two strips.
  const cue = useRef(-1);
  useEffect(() => {
    if (++cue.current) cast({ act, take: cue.current });
  }, [act, beat]);
  const list = shown && shown !== next ? [shown, next] : [next];
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ width: size, height: size }}>
      {list.map((part) => (
        <Strip key={`${part.act}${part.take}`} act={part.act} size={size} on={part === (shown ?? next)}
          ready={() => { if (part === next) show(next); }}
          end={() => {
            if (part !== next) return;
            cast({ act: then, take: ++cue.current });
            onEnd?.();
          }} />
      ))}
    </View>
  );
}
