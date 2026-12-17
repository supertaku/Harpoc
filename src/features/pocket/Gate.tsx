import { GamePress as Pressable, SakugaLayer } from './Sakuga';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Linking,
  Platform,
  BackHandler,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { useFonts } from 'expo-font';
import Constants from 'expo-constants';
import * as Auth from 'expo-local-authentication';
import * as Picker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { SymbolLock } from '../demo/symbolLock';
import { SymbolPad } from './SymbolPad';
import { DemoSession } from '../demo/session';
import { Home } from './Home';
import { sample } from './model';
import { Button, Still, cream, honey, ink, ui } from './kit';
import { Pip, Speech, Emote } from './Speech';
import { LockTown } from './LockTown';

const evaluation = !!Constants.expoConfig?.extra?.harpocEvaluation;

function Lock({
  unlock,
  busy,
  hint,
  symbols,
}: {
  unlock: () => void;
  busy: boolean;
  hint: string;
  symbols?: 'choose' | 'enter' | 'confirm';
}) {
  const { width, height } = useWindowDimensions();
  const [line, set] = useState(0);
  const [talking, speak] = useState(false);
  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => speak(false), 1100);
    return () => clearTimeout(timer);
  }, [talking, line]);
  useEffect(() => {
    if (hint) set(0);
  }, [hint]);
  const lines = [
    symbols
      ? symbols === 'enter'
        ? 'Psst… remember our secret code?'
        : 'Let’s pick a secret code together!'
      : 'Psst… use your fingerprint or phone lock to see my secrets.',
    'I’m Pip. I keep the town’s secrets.',
    'Looking for an app? Try searching by email.',
    'Watch for a chat by the food trucks.',
  ];
  const size = Math.min(156, width * 0.36, height * 0.17);
  return (
    <View style={[ui.fill, { alignItems: 'center', backgroundColor: '#AAE9FA' }]}>
      <LockTown width={width} height={height} />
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
          <View style={{ width: 7, height: 7, backgroundColor: '#AC6934', borderRadius: 2 }} />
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
          <View style={{ width: 7, height: 7, backgroundColor: '#AC6934', borderRadius: 2 }} />
        </View>
      </View>
      <View style={{ position: 'absolute', bottom: height * 0.387, width: '100%', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hear another tip from Pip"
          onPress={() => {
            speak(true);
            set((n) => (n + 1) % lines.length);
          }}
          style={{ alignItems: 'center', marginRight: width * 0.14 }}
        >
          <Speech large text={line === 0 && hint ? hint : lines[line]!} width={Math.min(width * 0.72, 298)} />
          <View style={{ marginRight: width * 0.22, marginTop: -size * 0.12 }}>
            <Pip size={size} roam talking={talking} />
            {talking && (
              <View style={{ position: 'absolute', left: -9, top: size * 0.17 }}>
                <Emote index={[0, 5, 2, 3][line]!} />
              </View>
            )}
          </View>
        </Pressable>
        <View style={{ position: 'absolute', left: width * 0.6, bottom: size * 0.18 }}>
          <Button
            label={symbols ? 'Unlock with a symbol code' : 'Unlock Harpoc with device authentication'}
            icon={symbols ? 'lock' : 'fingerprint'}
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

export function Gate({ Town }: { Town: React.ComponentType<{ leave: () => void }> }) {
  const [ready, error] = useFonts({
    Pixel: require('@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf'),
    Round: require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
  });
  const [still, reduce] = useState(true);
  const [session, set] = useState<DemoSession>();
  const active = useRef<DemoSession | undefined>(undefined);
  const [town, explore] = useState(false);
  const [busy, wait] = useState(false);
  const [useSymbols, offerSymbols] = useState(false);
  const [symbols] = useState(() => new SymbolLock());
  const [pad, showPad] = useState(false);
  const closePad = useCallback(() => {
    symbols.cancel();
    showPad(false);
  }, [symbols]);
  useEffect(() => {
    if (!session && evaluation) {
      void Auth.getEnrolledLevelAsync()
        .then((level) => offerSymbols(level === Auth.SecurityLevel.NONE))
        .catch(() => offerSymbols(false));
    }
  }, [session]);
  const [hint, say] = useState('');
  const [photo, save] = useState<{ mark: string; id?: number }>();
  const lock = useCallback(() => {
    active.current?.clear();
    active.current = undefined;
    set(undefined);
    explore(false);
    save(undefined);
    say('');
  }, []);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce);
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce);
    const state = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        closePad();
        if (active.current) lock();
      }
    });
    return () => {
      motion.remove();
      state.remove();
      active.current?.clear();
    };
  }, [lock, closePad]);
  useEffect(() => {
    if (!town) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      explore(false);
      return true;
    });
    return () => sub.remove();
  }, [town]);
  function openSession() {
    if (AppState.currentState !== 'active') return;
    closePad();
    active.current = new DemoSession(sample.map((item) => item.id));
    set(active.current);
    say('');
  }
  async function unlock() {
    if (busy) return;
    wait(true);
    try {
      const level = await Auth.getEnrolledLevelAsync();
      if (AppState.currentState !== 'active') return;
      if (level === Auth.SecurityLevel.NONE) {
        if (evaluation) {
          offerSymbols(true);
          showPad(true);
        } else if (Platform.OS === 'android') {
          await Linking.sendIntent('android.settings.SECURITY_SETTINGS');
        } else {
          await Linking.openSettings();
        }
        return;
      }
      offerSymbols(false);
      const result = await Auth.authenticateAsync({
        promptMessage: 'Unlock Harpoc',
        disableDeviceFallback: false,
      });
      if (result.success) openSession();
      else say('Still locked. Tap the fingerprint to try again.');
    } catch {
      say('I couldn’t reach your phone lock. Try again.');
    } finally {
      wait(false);
    }
  }
  async function pick(id?: number) {
    lock();
    wait(true);
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
        allowsEditing: false,
      });
      if (result.canceled) return;
      const a = result.assets[0]!;
      const file = new File(a.uri);
      if (!file.uri.startsWith(Paths.cache.uri.replace(/\/$/, '') + '/')) throw Error();
      try {
        if (!a.width || !a.height || a.width * a.height > 12_000_000 || !file.size || file.size > 3145728)
          throw Error();
        const data = await file.base64();
        const format = data.startsWith('R0lGOD')
          ? 'gif'
          : data.startsWith('iVBORw0KGgo')
            ? 'png'
            : data.startsWith('/9j/')
              ? 'jpeg'
              : undefined;
        if (!format || (format === 'gif' && a.width * a.height > 1024 * 1024)) throw Error();
        save({ id, mark: 'data:image/' + format + ';base64,' + data });
        say('Badge ready! Unlock to use it.');
      } finally {
        file.delete();
      }
    } catch {
      say('Try a smaller JPG, PNG or GIF under 3 MB.');
    } finally {
      wait(false);
    }
  }
  if (!ready && !error) return <View style={[ui.fill, { backgroundColor: cream }]} />;
  return (
    <Still.Provider value={still}>
      <SakugaLayer>
        {!session ? (
          <View style={ui.fill}>
            <Lock busy={busy} hint={hint} unlock={unlock} symbols={useSymbols ? symbols.mode : undefined} />
            {evaluation && pad && (
              <View
                style={[
                  ui.center,
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: '#25162770',
                  },
                ]}
              >
                <SymbolPad lock={symbols} onClose={closePad} onOpen={openSession} />
              </View>
            )}
          </View>
        ) : (
          <>
            <View style={{ flex: 1, display: town ? 'none' : 'flex' }}>
              <Home
                session={session}
                lock={lock}
                pick={pick}
                photo={photo?.mark}
                photoId={photo?.id}
                town={() => explore(true)}
                hidden={town}
              />
            </View>
            {town && <Town leave={() => explore(false)} />}
          </>
        )}
      </SakugaLayer>
    </Still.Provider>
  );
}
