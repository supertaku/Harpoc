import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { palette } from './theme';

// Each glyph has a 24-unit view box. The touch targets live on the parent buttons.
const paths = {
  find: 'M17 10a7 7 0 1 1 -14 0a7 7 0 1 1 14 0 M15 15L21 21 M7 9Q7.5 7 10 7',
  outfit: 'M8 3Q12 10 16 3L22 7L19.5 12L17 11V21H7V11L4.5 12L2 7Z',
  home: 'M2 11L12 2L22 11 M5 9V21H10V15H14V21H19V9',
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
  previous: 'M15 5L8 12L15 19',
  next: 'M9 5L16 12L9 19',
};

export type TownGlyph = keyof typeof paths;

export function TownIcon({ name, color = palette.canvas, size = 26 }: {
  name: TownGlyph; color?: string; size?: number;
}) {
  return <Canvas accessible={false} pointerEvents="none" style={{ width: size, height: size }}>
    <Group transform={[{ scale: size / 24 }]}>
      <Path path={paths[name]} color={color} style="stroke" strokeWidth={2.15} strokeJoin="round" strokeCap="round" />
    </Group>
  </Canvas>;
}
