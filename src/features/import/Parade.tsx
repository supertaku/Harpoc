import { useContext, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { SlideInLeft } from 'react-native-reanimated';
import { useTicks } from '../pocket/hooks';
import { Still } from '../pocket/kit';
import { Sprite } from '../pocket/Sprite';

const gap = 170, stroll = 1500;

/** The first few newcomers walk in one after another, then turn to say hello. */
export function Parade({ sprites }: { sprites: number[] }) {
  const still = useContext(Still);
  const [here, arrive] = useState(still);
  const frame = useTicks(110, !here);
  useEffect(() => {
    const timer = setTimeout(() => arrive(true), sprites.length * gap + stroll);
    return () => clearTimeout(timer);
  }, [sprites.length]);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', justifyContent: 'center', height: 84, overflow: 'hidden', borderRadius: 18, backgroundColor: '#BFE8C8', paddingTop: 12 }}>
      {sprites.map((sprite, i) => (
        <Animated.View key={i} style={{ marginHorizontal: -8 }}
          entering={still ? undefined : SlideInLeft.delay((sprites.length - 1 - i) * gap).duration(stroll)}>
          <Sprite friend={{ sprite }} size={60} direction={here ? 'south' : 'east'} frame={frame} walking={!here} />
        </Animated.View>
      ))}
    </View>
  );
}
