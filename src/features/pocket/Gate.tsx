import { QuietHours, useQuiet } from './QuietHours';
import { EntryPad } from './EntryPad';
import { DayClock } from './Lighting';
import { play } from './audio';
import { GamePress as Pressable, SakugaLayer } from './Sakuga';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  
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
import { Alert, dismissQuestions, Questions } from './Ask';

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
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Home } from './Home';
import { Button, Still, cream, honey, ink, ui } from './kit';
import { Emote } from './Speech';
import { Bubble, Typed } from './PipSays';
import { PipActor, type Act } from './PipActor';
import { chosen, choose } from './prefs';
import { phoneTools } from '../demo/autofill';
import { words } from '../../copy';
import { LockTown } from './LockTown';

const evaluation = !!Constants.expoConfig?.extra?.harpocEvaluation;
type VaultMode = 'off' | 'unsupported' | 'create' | 'open';
const vault = requireOptionalNativeModule<{
  vaultMode?(): VaultMode;
  openVault(setup: boolean, recovery: boolean): Promise<{ token: string; payload: string } | null>;
  closeVault(token: string): void;
}>('HarpocFeedback');

const key = 'harpoc.evaluation.lock.v1';
const store = {
  read: () => SecureStore.getItem(key),
  write: (value: string) => SecureStore.setItem(key, value),
};
async function biometricsAvailable() {
  return (await Auth.hasHardwareAsync()) && (await Auth.isEnrolledAsync());
}

function Lock({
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

export function Gate({ Town }: { Town: React.ComponentType<{ leave: () => void }> }) {
  const [mode, setMode] = useState<VaultMode>(() => vault?.vaultMode?.() ?? 'off');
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
  const [system, reduce] = useState(true);
  const [calm, calmDown] = useState(() => chosen('calm-motion'));
  const still = system || calm;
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
    if (session || !evaluation || mode !== 'off') return;
    let live = true;
    async function restore() {
      const saved = readLock(store);
      if (!live) return;
      chooseMethod(saved.method);
    }
    void restore().catch(() => {
      if (live) say('I couldn’t check your lock. Tap to try again.');
    });
    return () => {
      live = false;
    };
  }, [session, mode]);
  const lock = useCallback(() => {
    if (active.current) play('lock');
    dismissQuestions();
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
        timer = setTimeout(lock, returnWindowMs);
        return;
      }
      clearTimeout(timer);
      timer = undefined;
      if (!away.resume(Date.now()) || (active.current?.persistent && !active.current.active)) lock();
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
    active.current = new DemoSession([]);
    active.current.addEmptyResidents(0, 3);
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
        Alert.alert('That didn’t save. Please try again.');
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
        Alert.alert('No fingerprint or face yet', 'Add one in your phone’s Settings first.');
        return;
      }
      const result = await Auth.authenticateAsync({
        promptMessage: 'Use your fingerprint or face',
        disableDeviceFallback: true,
      });
      if (result.success && active.current === current && AppState.currentState === 'active') {
        store.write('biometrics');
        chooseMethod('biometrics');
      }
    } catch {
      Alert.alert('That didn’t work', 'Your lock is the same as before.');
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
        promptMessage: 'Open Harpoc',
        disableDeviceFallback: saved.method === 'biometrics',
      });
      if (result.success) openSession();
      else say('Still locked. Tap the fingerprint to try again.');
    } catch {
      say('That didn’t work. Please try again.');
    } finally {
      wait(false);
    }
  }
  async function unlockVault(recovery = false) {
    if (busy || !vault || mode === 'unsupported') return;
    // Without a phone lock Android can't protect anything, so say so and open the right page.
    if (phoneTools()?.fillSetup().phoneLock === false) {
      say(words.needPhoneLock);
      Alert.alert('Lock your phone first', 'Harpoc uses your phone’s PIN, pattern or fingerprint to keep logins safe.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Set a phone lock', onPress: () => phoneTools()?.openSetup('phoneLock') },
      ]);
      return;
    }
    wait(true);
    let token: string | undefined;
    try {
      const result = await vault.openVault(mode === 'create', recovery);
      if (!result) throw new Error();
      token = result.token;
      if (AppState.currentState !== 'active') throw new Error('App inactive');
      const next = DemoSession.fromVault(result.token, result.payload);
      active.current = next;
      set(next);
      say('');
      play('enter');
    } catch {
      if (token) vault.closeVault(token);
      play('oops');
      // After a phone lock reset, trying again can never work. Only the master password can.
      const keyLost = !recovery && mode !== 'create' && phoneTools()?.phoneLockChanged?.() === true;
      say(token ? words.cantOpen : mode === 'create' ? words.setupStopped : keyLost ? words.phoneLockChanged : words.stillLocked);
    } finally {
      setMode(vault.vaultMode?.() ?? 'unsupported');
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
                mode={mode}
                recover={() => void unlockVault(true)}
                busy={busy}
                hint={hint}
                unlock={() => mode === 'off' ? void unlock() : void unlockVault()}
                guide={() => showGuide(true)}
                biometric={mode === 'open' || !evaluation || method === 'biometrics'}
              />
            ) : (
              <>
                <View style={{ flex: 1, display: town ? 'none' : 'flex' }}>
                  <Home
                    session={session}
                    method={method}
                    switchMethod={evaluation && !session.persistent ? switchMethod : undefined}
                    lock={lock}
                    town={() => explore(true)}
                    hidden={town || covered}
                    calm={calm}
                    tour={() => showGuide(true)}
                    setCalm={(value) => { choose('calm-motion', value); calmDown(value); }}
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
                      Alert.alert('Symbols saved', 'Use them next time you open Harpoc.');
                    } else openSession();
                  }}
                />
              </View>
            )}
            <Questions />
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
