import { QuietHours, useQuiet, quietPip } from './QuietHours';
import { EntryPad } from './EntryPad';
import { DayClock } from './Lighting';
import { play } from './audio';
import { GamePress as Pressable, SakugaLayer } from './Sakuga';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AccessibilityInfo,
  AppState,
  Linking,
  Image,
  Platform,
  BackHandler,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { useFonts } from 'expo-font';
import Constants from 'expo-constants';
import * as Auth from 'expo-local-authentication';
import { Guide, finishGuide, firstVisit } from './Guide';
import { ReturnWindow, returnWindowMs } from '../demo/returnWindow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { readLock, type LockSetting, SymbolLock } from '../demo/symbolLock';
import { SymbolPad } from './SymbolPad';
import { DemoSession } from '../demo/session';
import { Home } from './Home';
import { sample } from './model';
import { Button, Still, cream, honey, ink, ui } from './kit';
import { Speech, Emote } from './Speech';
import { LockTown } from './LockTown';

const evaluation = !!Constants.expoConfig?.extra?.harpocEvaluation;

const key = 'harpoc.evaluation.lock.v1';
const store = {
  read: () => SecureStore.getItem(key),
  write: (value: string) => SecureStore.setItem(key, value),
};
async function biometricsAvailable() {
  return (await Auth.hasHardwareAsync()) && (await Auth.isEnrolledAsync());
}

function Lock({
  unlock,
  busy,
  hint,
  biometric,
  guide,
}: {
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
  useEffect(() => {
    if (!talking) return;
    const timer = setTimeout(() => speak(false), 1100);
    return () => clearTimeout(timer);
  }, [talking, line]);
  useEffect(() => {
    if (hint) set(0);
  }, [hint]);
  const lines = [
    biometric ? 'Tap the fingerprint to come in.' : 'Your four digits, please.',
    'I’m Pip. I know things.',
    'Looking for an app? Try searching by email.',
    'Look for me in the moonlit sanctuary.',
  ];
  const size = Math.min(194, width * 0.46, height * 0.193);
  return (
    <View style={[ui.fill, { alignItems: 'center', backgroundColor: '#AAE9FA' }]}>
      <LockTown width={width} height={height} />
      <View style={{ position: 'absolute', right: 14, bottom: safe.bottom + 18 }}>
        <Button icon="guide" label="Replay Pip’s guide" onPress={guide} disabled={busy} />
      </View>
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
          <View style={{ marginRight: width * 0.22, marginTop: 1 }}>
            <Image
              source={quiet ? quietPip : require('../../../assets/pocket/pip-secret.png')}
              resizeMode="contain"
              style={{ width: size, height: size }}
            />
            {talking && (
              <View style={{ position: 'absolute', left: -9, top: size * 0.17 }}>
                <Emote index={[0, 5, 2, 3][line]!} />
              </View>
            )}
          </View>
        </Pressable>
        <View style={{ position: 'absolute', left: width * 0.6, bottom: size * 0.26 }}>
          <Button
            label={biometric ? 'Unlock with biometrics' : 'Enter passcode'}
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

export function Gate({ Town }: { Town: React.ComponentType<{ leave: () => void }> }) {
  const [ready, error] = useFonts({
    Pixel: require('@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf'),
    Round: require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
  });
  const [guide, showGuide] = useState(firstVisit);
  const [covered, cover] = useState(false);
  const dismissGuide = useCallback(() => {
    finishGuide();
    showGuide(false);
  }, []);
  const [still, reduce] = useState(true);
  const [session, set] = useState<DemoSession>();
  const active = useRef<DemoSession | undefined>(undefined);
  const [town, explore] = useState(false);
  const [busy, wait] = useState(false);
  const [method, chooseMethod] = useState<LockSetting>('device');

  const [entry, showEntry] = useState(false);
  const cancelEntry = useCallback(() => showEntry(false), []);
  const [pad, showPad] = useState<SymbolLock>();
  const padRef = useRef<SymbolLock | undefined>(undefined);
  const startPad = (value: SymbolLock) => {
    padRef.current = value;
    showPad(value);
  };
  const closePad = useCallback(() => {
    showEntry(false);
    padRef.current?.cancel();
    padRef.current = undefined;
    showPad(undefined);
  }, []);
  const [hint, say] = useState('');
  useEffect(() => {
    if (session || !evaluation) return;
    let live = true;
    async function restore() {
      const saved = readLock(store);
      if (!live) return;
      chooseMethod(saved.method);
    }
    void restore().catch(() => {
      if (live) say('Couldn’t read lock settings. Tap to retry.');
    });
    return () => {
      live = false;
    };
  }, [session]);
  const lock = useCallback(() => {
    active.current?.clear();
    active.current = undefined;
    set(undefined);
    explore(false);
    say('');
  }, []);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce);
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', reduce);
    const away = new ReturnWindow();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const state = AppState.addEventListener('change', (s) => {
      if (s !== 'active') {
        closePad();
        if (!active.current || timer !== undefined) return;
        cover(true);
        away.leave(Date.now());
        active.current.setAutofillBackground(true);
        timer = setTimeout(lock, returnWindowMs);
        return;
      }
      clearTimeout(timer);
      timer = undefined;
      if (!away.resume(Date.now())) lock();
      else active.current?.setAutofillBackground(false);
      cover(false);
    });
    return () => {
      clearTimeout(timer);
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
    play('enter');
    active.current = new DemoSession(sample.map((item) => item.id));
    active.current.activateAutofill();
    set(active.current);
    say('');
  }
  async function switchMethod(next: LockSetting) {
    if (!evaluation || busy || !active.current) return;
    if (next === 'device') {
      try {
        await SecureStore.deleteItemAsync(key);
        chooseMethod('device');
      } catch {
        Alert.alert('Couldn’t update the lock');
      }
      return;
    }
    if (next === 'symbols') {
      startPad(new SymbolLock(store));
      return;
    }
    const current = active.current;
    wait(true);
    try {
      if (!(await biometricsAvailable())) {
        Alert.alert('Biometrics unavailable', 'Enroll a fingerprint or face in your phone settings first.');
        return;
      }
      const result = await Auth.authenticateAsync({
        promptMessage: 'Enable biometric unlock',
        disableDeviceFallback: true,
      });
      if (result.success && active.current === current && AppState.currentState === 'active') {
        store.write('biometrics');
        chooseMethod('biometrics');
      }
    } catch {
      Alert.alert('Couldn’t switch locks', 'Your existing lock is unchanged.');
    } finally {
      wait(false);
    }
  }
  async function unlock(passcodeEntered = false) {
    if (busy) return;
    wait(true);
    try {
      const saved = evaluation ? readLock(store) : { method: 'device' as const };
      if (AppState.currentState !== 'active') return;
      if (evaluation && saved.method !== 'biometrics' && !passcodeEntered) {
        showEntry(true);
        return;
      }
      if (evaluation && saved.method === 'device') {
        openSession();
        return;
      }
      if (evaluation && saved.method === 'symbols') {
        chooseMethod('symbols');
        startPad(saved.lock);
        return;
      }
      const level = await Auth.getEnrolledLevelAsync();
      if (
        level === Auth.SecurityLevel.NONE ||
        (saved.method === 'biometrics' && !(await biometricsAvailable()))
      ) {
        if (Platform.OS === 'android') await Linking.sendIntent('android.settings.SECURITY_SETTINGS');
        else await Linking.openSettings();
        return;
      }
      const result = await Auth.authenticateAsync({
        promptMessage: 'Unlock Harpoc',
        disableDeviceFallback: saved.method === 'biometrics',
      });
      if (result.success) openSession();
      else say('Still locked. Tap the fingerprint to try again.');
    } catch {
      say('Couldn’t unlock. Please try again.');
    } finally {
      wait(false);
    }
  }
  if (!ready && !error) return <Launch />;
  return (
    <Still.Provider value={still}>
      <QuietHours>
        <DayClock>
          <SakugaLayer>
            {guide ? (
              <Guide close={dismissGuide} />
            ) : !session ? (
              <Lock
                busy={busy}
                hint={hint}
                unlock={() => void unlock()}
                guide={() => showGuide(true)}
                biometric={!evaluation || method === 'biometrics'}
              />
            ) : (
              <>
                <View style={{ flex: 1, display: town ? 'none' : 'flex' }}>
                  <Home
                    session={session}
                    method={method}
                    switchMethod={evaluation ? switchMethod : undefined}
                    lock={lock}
                    town={() => explore(true)}
                    hidden={town || covered}
                  />
                </View>
                {town && <Town leave={() => explore(false)} />}
              </>
            )}
            {evaluation && entry && !session && (
              <View
                accessibilityViewIsModal
                style={[
                  ui.center,
                  {
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: '#25162770',
                  },
                ]}
              >
                <EntryPad
                  cancel={cancelEntry}
                  accept={() => {
                    cancelEntry();
                    void unlock(true);
                  }}
                />
              </View>
            )}
            {evaluation && pad && (
              <View
                accessibilityViewIsModal
                style={[
                  ui.center,
                  {
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: '#25162770',
                  },
                ]}
              >
                <SymbolPad
                  lock={pad}
                  onClose={closePad}
                  onOpen={() => {
                    if (padRef.current !== pad) return;
                    chooseMethod('symbols');

                    if (active.current) {
                      closePad();
                      Alert.alert('Symbol lock saved', 'Use your new sequence next time you unlock.');
                    } else openSession();
                  }}
                />
              </View>
            )}
            {covered && (
              <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0 }}>
                <Launch />
              </View>
            )}
          </SakugaLayer>
        </DayClock>
      </QuietHours>
    </Still.Provider>
  );
}

function Launch() {
  return (
    <View style={[ui.fill, ui.center, { backgroundColor: '#FFEDAC' }]}>
      <Image source={require('../../../assets/pocket/pip-icon.png')} style={{ width: 192, height: 192 }} />
    </View>
  );
}
