import { useContext, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { TownIcon } from '../../ui/TownIcon';
import { opinionOf } from '../demo/checkup';
import type { DemoSession } from '../demo/session';
import { ink, mint, ui } from './kit';
import { Still } from './Sakuga';

const looks = {
  strong: { icon: 'lock', tint: mint, text: 'Boing! Strong', plain: 'This password is strong.' },
  weak: { icon: 'lock', tint: '#FFD9C7', text: 'Oops! Easy to guess', plain: 'This password is easy to guess.' },
  shared: { icon: 'outfit', tint: '#FFEBB5', text: 'Same outfit as another', plain: 'Another login uses this password too.' },
} as const;

/** A weak password falls over, a strong one bounces. It sits above the box, clear of the keyboard, and waits until the typing stops. */
export function Opinion({ session, password, name, identity, id }: {
  session: DemoSession; password: string; name: string; identity: string; id?: number;
}) {
  const still = useContext(Still);
  const [kind, settle] = useState<ReturnType<typeof opinionOf>>();
  const turn = useSharedValue(0), hop = useSharedValue(0);
  useEffect(() => {
    const timer = setTimeout(() => settle(opinionOf(session, { password, name, identity, id })), 650);
    return () => clearTimeout(timer);
  }, [session, password, name, identity, id]);
  useEffect(() => {
    turn.value = 0;
    hop.value = 0;
    if (kind === 'weak') turn.value = still ? 78 : withSequence(withTiming(-9, { duration: 170 }), withTiming(84, { duration: 330 }), withTiming(72, { duration: 110 }), withTiming(78, { duration: 110 }));
    if (kind === 'strong' && !still) hop.value = withSequence(...[13, 8, 3].flatMap((height) => [withTiming(-height, { duration: 130 }), withTiming(0, { duration: 130 })]));
    if (kind === 'shared' && !still) turn.value = withSequence(...[-12, 12, -8, 0].map((angle) => withTiming(angle, { duration: 100 })));
  }, [kind, still, turn, hop]);
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }, { rotate: `${turn.value}deg` }] }));
  if (!kind) return null;
  const { icon, tint, text, plain } = looks[kind];
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={plain}
      style={[ui.row, { gap: 6, paddingLeft: 7, paddingRight: 10, borderRadius: 12, backgroundColor: tint, flexShrink: 1 }]}>
      <Animated.View style={body}><TownIcon name={icon} size={17} color={ink} /></Animated.View>
      <Text numberOfLines={1} style={[ui.sub, { color: ink, flexShrink: 1, lineHeight: 26 }]}>{text}</Text>
    </View>
  );
}
