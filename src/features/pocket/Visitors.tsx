import { memo, useContext, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Sprite } from './Art';
import { Still } from './Sakuga';
import { useQuiet } from './QuietHours';
import { pedestrianLanes, animalLanes } from './locals';
import { wardrobe } from './model';
import type { WalkingMap } from './routes';
import { Wanderers } from './Wanderers';
import { indoorScenes } from './indoor';
import { textureSourceFor } from '../../assets/textureSources';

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
  const [tick, step] = useState(0);
  const indoor = indoorScenes[theme];
  const lanes = useMemo(() => theme === 14 || !indoor ? animalLanes(pedestrianLanes(map, theme)) : [], [map, theme, indoor]);
  useEffect(() => {
    if (!indoor?.diners?.length || paused || still) return;
    const timer = setInterval(() => step((n) => n + 1), quiet ? 155 : 115);
    return () => clearInterval(timer);
  }, [indoor, paused, still, quiet]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Wanderers lanes={lanes} width={width} height={height} size={size} paused={paused} theme={theme} />
      {indoor?.diners?.map((diner, i) => {
        const px = diner.x * width / 100, py = diner.y * height / 100;
        const phase = still ? 0 : (tick + i * 11) % 42;
        const lift = phase >= 13 && phase < 25 ? Math.sin((phase - 13) * Math.PI / 12) : 0;
        const face = diner.direction === 'east' ? 1 : -1;
        const meal = textureSourceFor('limezu', 'furniture.indoor.' + diner.food);
        return (
          <View key={'diner-' + i} style={{ position: 'absolute', left: px - size / 2, top: py - size }}>
            <Sprite friend={{ sprite: wardrobe + 250 + i }} size={size} direction={diner.direction}
              frame={still ? 0 : Math.floor(tick / 3)} seated />
            {meal && lift > 0 && <Image source={meal} fadeDuration={0} resizeMode="contain" style={{
              position: 'absolute', width: size * 0.22, height: size * 0.18,
              left: size * (0.5 + face * (0.32 - lift * 0.13)) - size * 0.11,
              top: size * (0.71 - lift * 0.28),
            }} />}
          </View>
        );
      })}
    </View>
  );
});
