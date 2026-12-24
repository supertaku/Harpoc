import { Image } from 'react-native';
import { textureSourceFor } from '../../assets/textureSources';

/** A bite of food going from the plate to the mouth. `tick` counts up about nine times a second. */
export function Bite({ food, size, west, tick }: { food: string; size: number; west: boolean; tick: number }) {
  const phase = tick % 42;
  const lift = phase >= 13 && phase < 25 ? Math.sin((phase - 13) * Math.PI / 12) : 0;
  const meal = textureSourceFor('limezu', 'furniture.indoor.' + food);
  if (!meal || lift <= 0) return null;
  return (
    <Image source={meal} fadeDuration={0} resizeMode="contain" style={{
      position: 'absolute', width: size * 0.22, height: size * 0.18,
      left: size * (0.5 + (west ? -1 : 1) * (0.32 - lift * 0.13)) - size * 0.11,
      top: size * (0.71 - lift * 0.28),
    }} />
  );
}
