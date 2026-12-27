import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Image, Linking, Platform, View } from 'react-native';
import { useFonts } from 'expo-font';
import * as Auth from 'expo-local-authentication';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as SecureStore from 'expo-secure-store';
import { words } from '../../copy';
import { phoneTools, type Restored } from '../demo/autofill';
import { ReturnWindow, returnWindowMs } from '../demo/returnWindow';
import { DemoSession } from '../demo/session';
import { readLock, type LockSetting, SymbolLock } from '../demo/symbolLock';
import { Alert, dismissQuestions, Questions } from './Ask';
import { play } from './audio';
import { evaluation } from './build';
import { EntryPad } from './EntryPad';
import { Guide, finishGuide, firstVisit, type FirstStep } from './Guide';
import { Home } from './Home';
import { Still, ui } from './kit';
import { DayClock } from './Lighting';
import { LockScreen, type VaultMode } from './LockScreen';
import { spotsPerPage } from './seating';
import { chosen, choose } from './prefs';
import { QuietHours } from './QuietHours';
import { SakugaLayer } from './Sakuga';
import { SymbolPad } from './SymbolPad';

// Why it stayed shut, in fixed words, and how many wrong tries came first.
type Opened = { token: string; payload: string; misses: number }
  | { problem: 'cancelled' | 'rest' | 'phoneLock' | 'failed'; misses: number } | null;
const vault = requireOptionalNativeModule<{
  vaultMode?(): VaultMode;
  openVault(setup: boolean, recovery: boolean): Promise<Opened>;
  restoreVault?(): Promise<Restored>;
  addListener?(event: 'stranger', heard: (event: { misses: number }) => void): { remove(): void };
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

export function Gate() {
  const [mode, setMode] = useState<VaultMode>(() => vault?.vaultMode?.() ?? 'off');
  const [ready, error] = useFonts({
    Pixel: require('@expo-google-fonts/pixelify-sans/700Bold/PixelifySans_700Bold.ttf'),
    Round: require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
  });
  const [guide, showGuide] = useState(firstVisit);
  const [covered, cover] = useState(false);
  // What they chose on the last page of the welcome. The town starts there, once.
  const [firstStep, begin] = useState<FirstStep>();
  const dismissGuide = useCallback(() => {
    finishGuide();
    showGuide(false);
  }, []);
  // The name from the welcome. It is kept nowhere until it can be locked in with the logins.
  const newcomer = useRef<string | undefined>(undefined);
  function introduce(next: DemoSession) {
    if (newcomer.current === undefined) return;
    // A backup may know their name already.
    if (!next.owner?.name && !next.setName(newcomer.current)) return;
    choose('asked-name', true);
    newcomer.current = undefined;
  }
  const [system, reduce] = useState(true);
  const [calm, calmDown] = useState(() => chosen('calm-motion'));
  const still = system || calm;
  const [session, set] = useState<DemoSession>();
  const active = useRef<DemoSession | undefined>(undefined);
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
  // Fingers or faces the phone didn't know, during one try.
  const [strangers, meet] = useState(0);
  const [greeting, greet] = useState('');
  useEffect(() => {
    const listener = vault?.addListener?.('stranger', ({ misses }) => {
      meet(misses);
      play('who');
      AccessibilityInfo.announceForAccessibility(words.who.plain);
    });
    return () => listener?.remove();
  }, []);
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
    if (active.current) {
      play('lock');
      begin(undefined);
    }
    dismissQuestions();
    active.current?.clear();
    active.current = undefined;
    set(undefined);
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
        const limit = phoneTools()?.awayLimit?.() ?? returnWindowMs;
        if (!limit) return lock();
        away.leave(Date.now(), limit);
        timer = setTimeout(lock, limit);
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
  function openSession() {
    if (AppState.currentState !== 'active') return;
    closePad();
    play('enter');
    active.current = new DemoSession();
    active.current.addEmptyResidents(0, spotsPerPage);
    introduce(active.current);
    set(active.current);
    say('');
    if (Platform.OS === 'android') Alert.alert(words.visitTitle, words.visitBody, [{ text: 'Look around', style: 'cancel' }]);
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
  // Without a phone lock Android can't protect anything, so say so and open the right page.
  function phoneLocked() {
    if (phoneTools()?.fillSetup().phoneLock !== false) return true;
    say(words.needPhoneLock);
    Alert.alert('Lock your phone first', 'Harpoc uses your phone’s PIN, pattern or fingerprint to keep logins safe.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Set a phone lock', onPress: () => phoneTools()?.openSetup('phoneLock') },
    ]);
    return false;
  }
  function enter({ token, payload }: { token: string; payload: string }, hello: string) {
    if (AppState.currentState !== 'active') throw new Error('App inactive');
    const next = DemoSession.fromVault(token, payload);
    active.current = next;
    introduce(next);
    greet(hello);
    set(next);
    say('');
    play('enter');
  }
  // A new phone and an old backup: no need to set anything up first.
  async function restore() {
    if (busy || !vault?.restoreVault || !phoneLocked()) return;
    wait(true);
    let token: string | undefined;
    try {
      const result = await vault.restoreVault();
      if ('problem' in result) {
        if (result.problem !== 'cancelled') play(result.problem === 'saved' ? 'success' : 'oops');
        say(words.restore[result.problem]);
        return;
      }
      token = result.token;
      enter(result, words.welcomeHome);
    } catch {
      if (token) vault.closeVault(token);
      play('oops');
      say(token ? words.cantOpen : words.restore.failed);
    } finally {
      setMode(vault.vaultMode?.() ?? 'unsupported');
      wait(false);
    }
  }
  async function unlockVault(recovery = false) {
    if (busy || !vault || mode === 'unsupported' || !phoneLocked()) return;
    wait(true);
    meet(0);
    let token: string | undefined;
    try {
      const result = await vault.openVault(mode === 'create', recovery);
      if (result && 'problem' in result) {
        const { problem, misses } = result;
        // After a phone lock reset, trying again can never work. Only the master password can.
        const keyLost = !recovery && mode !== 'create' && phoneTools()?.phoneLockChanged?.() === true;
        // Changing your mind is no reason for a fuss.
        if (problem !== 'cancelled' || keyLost) play('oops');
        say(keyLost ? words.phoneLockChanged : mode === 'create' ? words.setupStopped : problem === 'rest' ? words.who.rest
          : problem === 'phoneLock' ? words.who.phoneLock : misses && !recovery ? words.who.after : problem === 'cancelled' ? words.stillShut : words.stillLocked);
        return;
      }
      if (!result) throw new Error();
      token = result.token;
      enter(result, result.misses ? words.who.you : '');
    } catch {
      if (token) vault.closeVault(token);
      play('oops');
      say(token ? words.cantOpen : mode === 'create' ? words.setupStopped : words.stillLocked);
    } finally {
      meet(0);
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
              <Guide close={dismissGuide} choose={(step) => { begin(step); dismissGuide(); }}
                named={session || mode === 'open' ? undefined : (name) => { newcomer.current = name; }} />
            ) : !session ? (
              <LockScreen
                mode={mode}
                recover={() => void unlockVault(true)}
                busy={busy}
                hint={hint}
                unlock={() => mode === 'off' ? void unlock() : void unlockVault()}
                guide={() => showGuide(true)}
                restore={() => void restore()}
                strangers={strangers}
                biometric={mode === 'open' || !evaluation || method === 'biometrics'}
              />
            ) : (
              <Home
                session={session}
                firstStep={firstStep}
                greeting={greeting}
                method={method}
                switchMethod={evaluation && !session.persistent ? switchMethod : undefined}
                lock={lock}
                hidden={covered}
                calm={calm}
                tour={() => showGuide(true)}
                setCalm={(value) => { choose('calm-motion', value); calmDown(value); }}
              />
            )}
            {evaluation && entry && !session && (
              <Overlay>
                <EntryPad
                  cancel={cancelEntry}
                  accept={() => {
                    cancelEntry();
                    void unlock(true);
                  }}
                />
              </Overlay>
            )}
            {evaluation && pad && (
              <Overlay>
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
              </Overlay>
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

// Dims everything behind a number or symbol pad.
function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <View accessibilityViewIsModal style={[ui.center, { position: 'absolute', inset: 0, backgroundColor: '#25162770' }]}>
      {children}
    </View>
  );
}

function Launch() {
  return (
    <View style={[ui.fill, ui.center, { backgroundColor: '#FFEDAC' }]}>
      <Image source={require('../../../assets/pocket/pip-icon.png')} style={{ width: 192, height: 192 }} />
    </View>
  );
}
