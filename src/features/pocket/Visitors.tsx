import { memo, useContext, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Bite } from './Bite';
import { Sprite } from './Sprite';
import { Still } from './Sakuga';
import { useTicks } from './hooks';
import { useQuiet } from './QuietHours';
import { pedestrianLanes, animalLanes } from './locals';
import { wardrobe } from './model';
import type { WalkingMap } from './routes';
import { Wanderers } from './Wanderers';
import { indoorScenes } from './indoor';

type Props = {
  size: number;
  width: number;
  height: number;
  theme: number;
  map: WalkingMap;
  paused: boolean;
};

// The pets and cafe diners belong to the scene. Human characters in the
// community are individually managed by the unlocked session.
export const Visitors = memo(function Visitors({ size, width, height, theme, map, paused }: Props) {
  const still = useContext(Still);
  const { active: quiet } = useQuiet();
  const indoor = indoorScenes[theme];
  const lanes = useMemo(() => theme === 14 || !indoor ? animalLanes(pedestrianLanes(map, theme)) : [], [map, theme, indoor]);
  const tick = useTicks(quiet ? 155 : 115, !!indoor?.diners?.length && !paused && !still);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Wanderers lanes={lanes} width={width} height={height} size={size} paused={paused} theme={theme} />
      {indoor?.diners?.map((diner, i) => {
        const px = diner.x * width / 100, py = diner.y * height / 100;
        return (
          <View key={'diner-' + i} style={{ position: 'absolute', left: px - size / 2, top: py - size }}>
            <Sprite friend={{ sprite: wardrobe + 250 + i }} size={size} direction={diner.direction}
              frame={still ? 0 : Math.floor(tick / 3)} look="seat" />
            <Bite food={diner.food} size={size} west={diner.direction === 'west'} tick={still ? 0 : tick + i * 11} />
          </View>
        );
      })}
    </View>
  );
});
