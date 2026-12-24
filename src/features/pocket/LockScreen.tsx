import { useEffect, useState } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { words } from '../../copy';
import { evaluation } from './build';
import { Button, cream, honey, ink, ui } from './kit';
import { LockTown } from './LockTown';
import { PipActor, type Act } from './PipActor';
import { Bubble, Typed } from './PipSays';
import { useQuiet } from './QuietHours';
import { GamePress as Pressable } from './Sakuga';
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

export function LockScreen({
  mode,
  recover,
  unlock,
  busy,
  hint,
  biometric,
  guide,
}: {
  mode: VaultMode;
  recover: () => void;
  unlock: () => void;
  busy: boolean;
  hint: string;
  biometric: boolean;
  guide: () => void;
}) {
  const safe = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { active: quiet } = useQuiet();
  const [line, set] = useState(0);
  const [talking, speak] = useState(false);
  const [turns, turn] = useState(0);
  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => speak(false), 1100);
    return () => clearTimeout(timer);
  }, [talking, line]);
  useEffect(() => {
    if (hint) set(0);
  }, [hint]);
  const lines = [
    mode === 'create' ? 'Tap the lock and let’s get you set up!' :
    mode === 'unsupported' ? words.tooOld :
    mode === 'off' && evaluation && Platform.OS === 'android' ? 'Just a visit! Nothing is kept on this version of Android.' :
    biometric ? 'Tap the fingerprint to come in.' : 'Your four digits, please.',
    'I’m Pip. I never tell a secret.',
    'Your logins stay on this phone. No internet needed.',
    'Tap me in town. I like company!',
  ];
  const size = Math.min(194, width * 0.46, height * 0.193);
  // He waves when you arrive, does something different each time he's tapped, and jumps if opening didn't work.
  const rest: Act = quiet ? 'doze' : line === 2 ? 'mobile' : 'guard';
  const act: Act = line === 0 && hint ? 'oops' : quiet ? (turns ? 'giggle' : 'doze') : !turns ? 'hello' : (['key', 'guard', 'cheer', 'giggle'] as const)[line]!;
  return (
    <View style={[ui.fill, { alignItems: 'center', backgroundColor: '#AAE9FA' }]}>
      <LockTown width={width} height={height} />
      {mode === 'open' && (
        <View style={{ position: 'absolute', left: 14, bottom: safe.bottom + 18 }}>
          <Button label="Use master password" onPress={recover} disabled={busy}>
            <Text style={[ui.sub, { paddingHorizontal: 12 }]}>Use master password</Text>
          </Button>
        </View>
      )}
      <View style={{ position: 'absolute', right: 14, bottom: safe.bottom + 18 }}>
        <Button icon="guide" label="Replay Pip’s guide" onPress={guide} disabled={busy} />
      </View>
      <Sign width={width} height={height} />
      <View style={{ position: 'absolute', bottom: height * 0.387, width: '100%', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hear another tip from Pip"
          cue="hoot"
          onPress={() => {
            speak(true);
            turn((n) => n + 1);
            set((n) => (n + 1) % lines.length);
          }}
          style={{ alignItems: 'center', marginRight: width * 0.14 }}
        >
          <Bubble tail="down" style={{ width: Math.min(width * 0.72, 298) }}>
            <Typed center text={line === 0 && hint ? hint : lines[line]!} />
          </Bubble>
          <View style={{ marginRight: width * 0.22, marginTop: 1 }}>
            <PipActor act={act} then={rest} beat={turns + (line === 0 ? hint : '')} size={size * 1.16} />
            {talking && (
              <View style={{ position: 'absolute', left: -9, top: size * 0.17 }}>
                <Emote index={[0, 5, 2, 3][line]!} />
              </View>
            )}
          </View>
        </Pressable>
        <View style={{ position: 'absolute', left: width * 0.6, bottom: size * 0.26 }}>
          <Button
            label={mode === 'create' ? 'Set up Harpoc' : biometric ? 'Open Harpoc' : 'Enter passcode'}
            icon={biometric ? 'fingerprint' : 'lock'}
            big
            tint={honey}
            disabled={busy}
            onPress={unlock}
          />
        </View>
      </View>
    </View>
  );
}
