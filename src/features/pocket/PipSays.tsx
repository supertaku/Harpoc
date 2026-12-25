import { useContext, useEffect, useState } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeOutDown, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { Path } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { Arrive } from './Arrive';
import { PipActor, type Act } from './PipActor';
import { Still } from './Sakuga';
import { cream, ink, ui } from './kit';

// Letters arrive as Pip talks. The whole line is laid out and read aloud from the start.
export function Typed({ text, size = 16, center }: { text: string; size?: number; center?: boolean }) {
  const still = useContext(Still);
  const [shown, set] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) return set(text.length);
    set(0);
    let count = 0;
    const timer = setInterval(() => {
      count += 2;
      set(count);
      if (count >= text.length) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [text, still]);
  return (
    <Text accessible accessibilityLabel={text} accessibilityLiveRegion="polite" textBreakStrategy={center ? 'balanced' : 'highQuality'}
      style={[ui.name, { fontSize: size, lineHeight: size * 1.35, textAlign: center ? 'center' : 'left' }]}>
      {text.slice(0, shown)}
      <Text style={{ color: 'transparent' }}>{text.slice(shown)}</Text>
    </Text>
  );
}

// The same rounded bubble Pip uses on Android's sign-in screens.
export function Bubble({ tail, tailAt = 0.36, children, style, fill = cream }: {
  tail: 'left' | 'down';
  tailAt?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  fill?: string;
}) {
  const [{ width: w, height: h }, measure] = useState({ width: 0, height: 0 });
  const t = 12, s = 1.5;
  const shape = () => {
    const left = tail === 'left' ? t : s, right = w - s, bottom = tail === 'down' ? h - t : h - s;
    const y = h / 2, x = w * tailAt, r = Math.min(17, (bottom - s) / 2);
    const arc = (toX: number, toY: number) => `A${r} ${r} 0 0 1 ${toX} ${toY}`;
    return [
      `M${left + r} ${s}H${right - r}${arc(right, s + r)}V${bottom - r}${arc(right - r, bottom)}`,
      tail === 'down' ? `H${x + 13}L${x - 4} ${h - s}L${x - 9} ${bottom}` : '',
      `H${left + r}${arc(left, bottom - r)}`,
      tail === 'left' ? `V${Math.min(bottom - r, y + 9)}L${s} ${y + 3}L${left} ${Math.max(s + r, y - 9)}` : '',
      `V${s + r}${arc(left + r, s)}Z`,
    ].join('');
  };
  return (
    <View
      style={[{ paddingVertical: 10, paddingRight: 14, paddingLeft: tail === 'left' ? t + 13 : 14,
        paddingBottom: tail === 'down' ? t + 11 : 10 }, style]}
      onLayout={(e) => measure(e.nativeEvent.layout)}
    >
      {w > 0 && (
        <Canvas pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
          <Path path={shape()} color={fill} />
          <Path path={shape()} color={ink} style="stroke" strokeWidth={2.4} strokeJoin="round" />
        </Canvas>
      )}
      {children}
    </View>
  );
}

// Pip close up. He chats while his words arrive, then goes back to blinking and looking about.
export function PipHead({ size = 62, beat = '' }: { size?: number; beat?: string }) {
  const still = useContext(Still);
  const [talking, talk] = useState(!still);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (still) return talk(false);
    talk(true);
    hop.value = withDelay(120, withSequence(withTiming(-6, { duration: 120 }), withSpring(0, { damping: 7, stiffness: 260 })));
    const timer = setTimeout(() => talk(false), Math.min(2600, 500 + beat.length * 26));
    return () => clearTimeout(timer);
  }, [beat, still, hop]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }, { rotate: `${hop.value * 0.7}deg` }] }));
  return (
    <Animated.View style={style}>
      <PipActor act={talking ? 'chat' : 'hum'} size={size} />
    </Animated.View>
  );
}

export function PipSays({ text, children, size = 66, float, act }: {
  text: string;
  /** All of Pip acting it out, instead of his face in the round window. */
  act?: Act;
  children?: React.ReactNode;
  size?: number;
  float?: boolean;
}) {
  const still = useContext(Still);
  return (
    <Arrive
      plain={!float} from={90} zoom={0.3} fade={false} bounce={{ damping: 15, stiffness: 190 }}
      exiting={still || !float ? undefined : FadeOutDown.duration(160)}
      style={[ui.row, { gap: 4, width: '100%' }]}
    >
      {act ? <PipActor act={act} size={size * 1.7} /> : (
        <View style={{ borderRadius: size / 2, borderWidth: 2, borderColor: ink, backgroundColor: '#FFE3A3', overflow: 'hidden' }}>
          <PipHead size={size - 4} beat={text} />
        </View>
      )}
      <Bubble tail="left" style={{ flex: 1, gap: 8 }}>
        <Typed text={text} size={15} />
        {children}
      </Bubble>
    </Arrive>
  );
}

// All of Pip, acting something out while he says it. For empty lists and small celebrations.
export function PipShow({ text, act, then, size = 138 }: { text: string; act: Act; then?: Act; size?: number }) {
  return (
    <View style={[ui.row, { gap: 0, width: '100%' }]}>
      <PipActor act={act} then={then} size={size} />
      <Bubble tail="left" style={{ flex: 1 }}>
        <Typed text={text} size={16} />
      </Bubble>
    </View>
  );
}
