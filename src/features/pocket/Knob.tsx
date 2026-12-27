import { useContext, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Drawn, type Reel } from '../../ui/sakuga/Drawn';
import { drawing, FH, FPS, FW, OFF_END, ON_END, type Paints } from '../../ui/sakuga/toggle';
import { Still } from './Sakuga';

const width = 62, height = 32, scale = width / 220;
const paints: Record<'mint' | 'night', Paints> = {
  mint: { ink: '#47332B', track: '#E9DDC5', pri: '#94E7CA', soft: '#D3F3E6', lav: '#A6EBD3', deep: '#5CC4A2', line: '#2C6A57', mark: '#47332B', acc: '#FF8A6E', card: '#FFFDF4' },
  night: { ink: '#47332B', track: '#E9DDC5', pri: '#A49EEA', soft: '#DAD6FA', lav: '#BFBAF4', deep: '#7E76D2', line: '#443C86', mark: '#47332B', acc: '#FFD369', card: '#FFFDF4' },
};

/** The little switch beside a setting. The whole row is what people tap. Flipping it throws up a splash. */
export function Knob({ on, look = 'mint' }: { on: boolean; look?: keyof typeof paints }) {
  const still = useContext(Still);
  const [flip, turn] = useState({ on, seed: 0 });
  // It appears the way it is set. Only a change is drawn.
  if (flip.on !== on) turn({ on, seed: flip.seed + 1 });
  const reel = useMemo<Reel>(() => ({
    width: FW * scale, height: FH * scale, frames: (flip.on ? ON_END : OFF_END) + 1, fps: FPS,
    draw: (pen, f) => {
      pen.scale(scale);
      drawing(pen, paints[look], { on: flip.on, f, seed: flip.seed, from: 160 }, null);
    },
  }), [flip, look]);
  return (
    <View pointerEvents="none" style={{ width, height }}>
      <Drawn reel={reel} still={still || !flip.seed} style={{ position: 'absolute', left: width / 2 - 150 * scale, top: height / 2 - 231.2 * scale }} />
    </View>
  );
}
