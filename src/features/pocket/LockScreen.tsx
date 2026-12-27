import { useContext, useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { words } from '../../copy';
import { evaluation } from './build';
import { Drawn, type Reel } from '../../ui/sakuga/Drawn';
import { focusLines } from '../../ui/sakuga/effects';
import { Button, Wide, cream, honey, ink, ui } from './kit';
import { LockTown } from './LockTown';
import { dizzyAt, tapsInARow } from './moments';
import { PipActor, type Act } from './PipActor';
import { Bubble, Typed } from './PipSays';
import { useQuiet } from './QuietHours';
import { GamePress as Pressable, Still } from './Sakuga';
import { Emote } from './Speech';

export type VaultMode = 'off' | 'unsupported' | 'create' | 'open';

function Sign({ width, height }: { width: number; height: number }) {
  const nail = <View style={{ width: 7, height: 7, backgroundColor: '#AC6934', borderRadius: 2 }} />;
  return (
    <View
      style={{
        position: 'absolute',
        top: height * 0.061,
        backgroundColor: '#995735',
        borderColor: ink,
        borderWidth: 3,
        borderRadius: 14,
        paddingBottom: 5,
        transform: [{ rotate: '-3deg' }],
      }}
    >
      <View
        style={[
          ui.row,
          {
            paddingHorizontal: 10,
            paddingVertical: 1,
            backgroundColor: '#FFDB79',
            borderRadius: 10,
            borderColor: '#FFF1B9',
            borderWidth: 3,
            gap: 11,
          },
        ]}
      >
        {nail}
        <Text
          style={{
            fontFamily: 'Pixel',
            fontSize: Math.min(58, height * 0.058, width * 0.139),
            color: ink,
            textShadowColor: cream,
            textShadowRadius: 1,
            textShadowOffset: { width: 0, height: 3 },
          }}
        >
          Harpoc
        </Text>
        {nail}
      </View>
    </View>
  );
}

// Comic lines all round Pip while he shouts. They tremble a little, twelve times a second.
function Shout({ width, height }: { width: number; height: number }) {
  const [reel] = useState<Reel>(() => ({ width, height, frames: 30, fps: 24, draw: (g, frame) =>
    focusLines(g, width * 0.46, height * 0.47, frame / 29, { rx: width * 0.4, ry: height * 0.2, far: height * 0.72, n: 52, step: frame >> 1 }) }));
  return <Drawn reel={reel} style={{ position: 'absolute', left: 0, top: 0 }} />;
}

export function LockScreen({
  mode,
  recover,
  unlock,
  busy,
  hint,
  biometric,
  guide,
  restore,
  strangers,
}: {
  mode: VaultMode;
  recover: () => void;
  unlock: () => void;
  busy: boolean;
  hint: string;
  biometric: boolean;
  guide: () => void;
  /** On a new phone: start from a backup. */
  restore: () => void;
  /** How many fingers or faces in a row were not the right one. */
  strangers: number;
}) {
  const safe = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { active: quiet } = useQuiet();
  const still = useContext(Still);
  const [line, set] = useState(0);
  const [talking, speak] = useState(false);
  const [turns, turn] = useState(0);
  const taps = useRef({ row: 0, at: 0 });
  // Goes up at every tenth quick tap. Zero is steady on his feet.
  const [spun, spin] = useState(0);
  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => speak(false), 1100);
    return () => clearTimeout(timer);
  }, [talking, line]);
  useEffect(() => {
    if (!hint) return;
    set(0);
    spin(0);
  }, [hint]);
  // One jump and one shake for a stranger. With movement off he simply stands there, staring.
  const jump = useSharedValue(0), shake = useSharedValue(0);
  useEffect(() => {
    if (!strangers) return;
    set(0);
    spin(0);
    if (still) return;
    jump.value = withSequence(withTiming(-26, { duration: 110 }), withSpring(0, { damping: 6, stiffness: 240 }));
    shake.value = withSequence(...[-9, 8, -6, 4, 0].map((x) => withTiming(x, { duration: 62 })));
  }, [strangers, still, jump, shake]);
  const startled = useAnimatedStyle(() => ({ transform: [{ translateY: jump.value }] }));
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const { who } = words;
  const shout = !strangers ? '' : strangers > 2 ? who.third : strangers === 2 ? who.second : quiet ? who.hush : who.first;
  const loud = shout === who.first;
  const lines = [
    mode === 'create' ? 'Tap the lock and let’s get you set up!' :
    mode === 'unsupported' ? words.tooOld :
    mode === 'off' && evaluation && Platform.OS === 'android' ? 'Just a visit! Nothing is kept on this version of Android.' :
    biometric ? 'Tap the fingerprint to come in.' : 'Your four digits, please.',
    'I’m Pip. I never tell a secret.',
    mode === 'create' ? 'New phone? Tap I have a backup and everyone comes home.' : 'Your logins stay on this phone. No internet needed.',
    'Tap me in town. I like company!',
  ];
  const size = Math.min(194, width * 0.46, height * 0.193);
  // He waves when you arrive, does something different each time he's tapped, and jumps if opening didn't work.
  const rest: Act = quiet ? 'doze' : line === 2 ? 'mobile' : 'guard';
  const tickled = turns > 0 && turns % 7 === 0;
  const act: Act = shout ? (strangers === 2 ? 'find' : 'angry') : spun ? 'dizzy' : tickled ? 'giggle' : line === 0 && hint ? 'oops' : quiet ? (turns ? 'giggle' : 'doze') : !turns ? 'hello' : (['key', 'guard', 'cheer', 'giggle'] as const)[line]!;
  return (
    <View style={[ui.fill, { alignItems: 'center', backgroundColor: '#AAE9FA' }]}>
      <LockTown width={width} height={height} />
      {mode === 'create' && (
        <View style={{ position: 'absolute', left: 14, bottom: safe.bottom + 18 }}>
          <Wide icon="layers" label="I have a backup" onPress={restore} disabled={busy} />
        </View>
      )}
      {mode === 'open' && (
        <View style={{ position: 'absolute', left: 14, bottom: safe.bottom + 18 }}>
          <Wide icon="edit" label="Use master password" onPress={recover} disabled={busy} />
        </View>
      )}
      <View style={{ position: 'absolute', right: 14, bottom: safe.bottom + 18 }}>
        <Button icon="guide" label="Replay Pip’s guide" onPress={guide} disabled={busy} />
      </View>
      <Sign width={width} height={height} />
      {loud && !still && <Shout key={strangers} width={width} height={height} />}
      <View style={{ position: 'absolute', bottom: height * 0.387, width: '100%', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hear another tip from Pip"
          cue="hoot"
          onPress={() => {
            const now = Date.now();
            taps.current = { row: tapsInARow(taps.current.row, now - taps.current.at), at: now };
            spin(Math.floor(taps.current.row / dizzyAt));
            speak(true);
            turn((n) => n + 1);
            set((n) => (n + 1) % lines.length);
          }}
          style={{ alignItems: 'center', marginRight: width * 0.14 }}
        >
          <Animated.View style={shaken}>
            <Bubble tail="down" fill={loud ? '#FFD3C4' : undefined} style={{ width: Math.min(width * 0.72, 298) }}>
              {loud ? <Text adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityLabel={who.plain}
                style={{ fontFamily: 'Pixel', fontSize: 33, textAlign: 'center', color: ink }}>{shout}</Text>
                : <Typed center text={shout || (spun ? words.dizzy : tickled ? 'Hoo-hoo! That tickles!' : line === 0 && hint ? hint : lines[line]!)} />}
            </Bubble>
          </Animated.View>
          <Animated.View style={[{ marginRight: width * 0.22, marginTop: 1 }, startled]}>
            <PipActor act={act} then={shout ? 'find' : rest} beat={spun ? `spun${spun}` : turns + shout + (line === 0 ? hint : '')} size={size * 1.16} />
            {talking && !spun && (
              <View style={{ position: 'absolute', left: -9, top: size * 0.17 }}>
                <Emote index={[0, 5, 2, 3][line]!} />
              </View>
            )}
          </Animated.View>
        </Pressable>
        <View style={{ position: 'absolute', left: width * 0.6, bottom: size * 0.26 }}>
          <Button
            label={mode === 'create' ? 'Set up Harpoc' : biometric ? 'Open Harpoc' : 'Enter passcode'}
            icon={biometric && mode !== 'create' ? 'fingerprint' : 'lock'}
            big
            tint={honey}
            disabled={busy}
            onPress={unlock}
          >
            <Text style={[ui.name, { fontSize: 16, paddingBottom: 3 }]} maxFontSizeMultiplier={1.2}>{mode === 'create' ? 'Set up' : 'Open'}</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}
