import { Group, Path } from '@shopify/react-native-skia';
import { Canvas } from './Canvas';
import { memo } from 'react';
import { palette } from './theme';

// Each glyph has a 24-unit view box. The touch targets live on the parent buttons.
const paths = {
  moon: 'M20.7 14A9 9 0 0 1 10 3.3A9 9 0 1 0 20.7 14Z M17 3V9 M14 6H20',
  play: 'M6 3L21 12L6 21Z',
  reset: 'M3 4V10H9 M4 9A9 9 0 1 1 4 16',
  card: 'M4 8H20V22H4Z M8 1L12 5L16 1 M12 5V8 M12 11a2.3 2.3 0 1 0 0.01 0Z M8 19Q12 15 16 19',
  lock: 'M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 14V17',
  fingerprint: 'M4 9Q5 3 12 3Q21 3 21 12 M3 13Q3 17 5 19 M8 20Q6 16 7 11A5 5 0 0 1 17 11Q17 17 20 17 M12 11Q11 18 15 21 M15 14L16 17',
  add: 'M12 4V20M4 12H20',
  close: 'M5 5L19 19M19 5L5 19',
  done: 'M4 12L10 18L21 6',
  photo: 'M3 4H21V20H3Z M4 17L10 11L14 15L17 12L21 16 M15 8H16',
  map: 'M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21Z M9 3V18 M15 6V21',
  down: 'M5 9L12 16L19 9',
  up: 'M5 15L12 8L19 15',
  edit: 'M4 15L16 3L21 8L9 20L3 21Z M14 5L19 10',
  hidden: 'M3 3L21 21 M9 6Q16 4 22 12L19 16 M5 8L2 12Q9 22 16 18',
  guide: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20 M5 9L9 10 M5 13L9 14 M15 10L19 9 M15 14L19 13',
  question: 'M8 8A4 4 0 1 1 14 11L12 13V14 M12 18V18.1 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',
  layers: 'M2 8L12 3L22 8L12 13Z M2 12L12 17L22 12 M2 16L12 21L22 16',
  info: 'M12 8V8.1 M12 12V17 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12',
  find: 'M17 10a7 7 0 1 1 -14 0a7 7 0 1 1 14 0 M15 15L21 21 M7 9Q7.5 7 10 7',
  outfit: 'M8 3Q12 10 16 3L22 7L19.5 12L17 11V21H7V11L4.5 12L2 7Z',
  home: 'M2 11L12 2L22 11 M5 9V21H10V15H14V21H19V9',
  inside: 'M11 6V3H20V21H11V18 M2 12H14 M9 7L14 12L9 17',
  outside: 'M13 6V3H4V21H13V18 M10 12H22 M17 7L22 12L17 17',
  skin: 'M7 20C4 18 3 15 3 10C3 2 10 2 12 2S21 2 21 10Q21 18 15 21 M8 10V11 M16 10V11 M9 15Q12 18 15 15',
  eyes: 'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1 -6 0a3 3 0 1 1 6 0',
  hair: 'M6 21Q3 20 3 15V10C3 0 21 -1 21 10V15Q21 20 18 21 M3 13Q9 13 12 7Q14 12 21 13 M7 13Q8 20 12 20Q16 20 17 13',
  extras: 'M2 15H22 M5 14L7 5Q8 3 11 5L13 5Q16 3 17 5L19 14 M6 11H18 M4 18Q12 21 20 18',
  shuffle: 'M3 5H6Q9 5 10 8 M14 16Q15 19 18 19H21L18 16 M18 22L21 19 M3 19H6C11 19 13 5 18 5H21L18 2 M18 8L21 5',
  pants: 'M6 3H18L20 21H14L12 11L10 21H4Z M6 7H18',
  footwear: 'M4 7H9Q10 13 19 14Q22 15 21 20H3V7Z M4 17H21',
  glasses: 'M2 9H10V13A4 4 0 0 1 2 13Z M14 9H22V13A4 4 0 0 1 14 13Z M10 11H14',
  earrings: 'M6 4V9C-2 20 14 20 6 9 M18 4V9C10 20 26 20 18 9',
  shield: 'M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5Z M8.5 11.5L11 14L15.5 9',
  select: 'M3 7L5 9L8.5 4.5 M12 7H21 M3 17L5 19L8.5 14.5 M12 17H21',
  copy: 'M8 8H20V21H8Z M16 8V3H4V16H8',
  list: 'M4 6H5 M9 6H21 M4 12H5 M9 12H21 M4 18H5 M9 18H21',
  bin: 'M4 7H20 M9 7V4H15V7 M6 7L7 21H17L18 7 M10 11V17 M14 11V17',
  wand: 'M4 20L14 10 M17 3V7 M15 5H19 M20 10V12 M19 11H21 M10 3V5 M9 4H11',
  phone: 'M7 2H17V22H7Z M11 18.5H13',
  globe: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M2 12H22 M12 2Q6 12 12 22 M12 2Q18 12 12 22',
  music: 'M9 18V5L20 3V16 M9 18a3 3 0 1 1 -6 0a3 3 0 1 1 6 0 M20 16a3 3 0 1 1 -6 0a3 3 0 1 1 6 0',
  back: 'M10 6L4 12L10 18 M4 12H20',
  previous: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19',
};

export type TownGlyph = keyof typeof paths;

export const TownIcon = memo(function TownIcon({ name, color = palette.canvas, size = 26 }: {
  name: TownGlyph; color?: string; size?: number;
}) {
  return <Canvas accessible={false} pointerEvents="none" style={{ width: size, height: size }}>
    <Group transform={[{ scale: size / 24 }]}>
      <Path path={paths[name]} color={color} style="stroke" strokeWidth={2.15} strokeJoin="round" strokeCap="round" />
    </Group>
  </Canvas>;
});
