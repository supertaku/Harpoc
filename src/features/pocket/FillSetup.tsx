import { useCallback, useContext, useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { TownIcon, type TownGlyph } from '../../ui/TownIcon';
import { phoneTools, type FillReason, type SetupState, type SetupStep } from '../demo/autofill';
import { play } from './audio';
import { Still, Wide, honey, ink, mint, ui } from './kit';
import { PipSays, PipShow } from './PipSays';

export function readSetup() {
  try {
    return phoneTools()?.fillSetup();
  } catch {
    return undefined;
  }
}
export const readyToFill = (state: SetupState | undefined) =>
  !!state && state.phoneLock && state.chosen && state.chrome !== 'off';

// Checks again whenever the person comes back from Android's settings.
export function useSetup() {
  const [state, set] = useState(readSetup);
  useEffect(() => {
    const check = () => set((old) => {
      const next = readSetup();
      return JSON.stringify(next) === JSON.stringify(old) ? old : next;
    });
    const timer = setInterval(check, 1500);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return state;
}

const reasons: Partial<Record<FillReason, string>> = {
  PHONE_LOCKED: 'Last time your phone was locked. Unlock it, then tap the box again.',
  UNREADABLE_SCREEN: 'Last time that app didn’t let me see its sign-in boxes. Copy your login instead.',
  NO_SIGN_IN_FORM: 'Last time I didn’t see a sign-in screen. I stay quiet on sign-up, code and card screens.',
  NOT_SAFE: 'Last time I wasn’t sure who owned that page, so I stayed quiet.',
  NOTHING_SAVED: 'Last time there was nothing saved yet. Add a login first.',
  FAILED: 'Something went wrong last time. Tap the box again.',
};

function Step({ n, done, title, text, action, onPress, icon }: {
  n: number;
  done: boolean;
  title: string;
  text: string;
  action?: string;
  onPress?: () => void;
  icon: TownGlyph;
}) {
  const still = useContext(Still);
  return (
    <Animated.View
      entering={still ? undefined : FadeInDown.delay(n * 70).duration(260)}
      accessibilityLabel={`${title}. ${done ? 'Done' : 'Not done yet'}`}
      style={{ borderWidth: 2, borderColor: done ? '#4FAE8B' : ink, borderRadius: 18, padding: 12, gap: 9,
        backgroundColor: done ? '#E6F8EE' : '#FFFDF4' }}
    >
      <View style={ui.row}>
        <View style={[ui.center, { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: ink,
          backgroundColor: done ? mint : 'white' }]}>
          {done ? (
            <Animated.View key="done" entering={still ? undefined : ZoomIn.springify().damping(9).stiffness(260)}>
              <TownIcon name="done" size={21} color={ink} />
            </Animated.View>
          ) : <TownIcon name={icon} size={20} color={ink} />}
        </View>
        <View style={ui.fill}>
          <Text style={ui.name}>{title}</Text>
          <Text style={ui.sub}>{done ? 'All set!' : text}</Text>
        </View>
      </View>
      {!done && action && onPress && <Wide label={action} tint={honey} onPress={onPress} />}
    </Animated.View>
  );
}

export function FillSetup() {
  const state = useSetup();
  const [failed, fail] = useState(false);
  const [celebrated, celebrate] = useState(() => readyToFill(state));
  const ready = readyToFill(state);
  useEffect(() => {
    if (ready && !celebrated) {
      celebrate(true);
      play('success');
    }
  }, [ready, celebrated]);
  const open = useCallback((step: SetupStep) => fail(!phoneTools()?.openSetup(step)), []);
  if (!state) return <Text style={ui.sub}>Filling in passwords needs Android 12 or newer.</Text>;
  const last = phoneTools()?.lastFillCheck();
  const why = last && Date.now() - last.time < 3_600_000 ? reasons[last.reason] : undefined;
  return (
    <>
      {ready
        ? <PipShow act="cheer" then="mobile" text="Ready! Tap a sign-in box in any app and look for “Fill with Harpoc”." />
        : <PipSays text="I can type your logins for you. Just a few switches and we’re a team!" />}
      <Step n={1} done={state.phoneLock} icon="lock" title="Lock your phone"
        text="Set a PIN, pattern or fingerprint. It keeps everyone else out."
        action="Set a phone lock" onPress={() => open('phoneLock')} />
      <Step n={2} done={state.chosen} icon="phone" title="Choose Harpoc"
        text="Pick Harpoc on the next screen, then come back."
        action="Choose Harpoc" onPress={() => open('chosen')} />
      {state.chrome !== 'missing' && (
        <Step n={3} done={state.chrome === 'on'} icon="globe" title="Let me help in Chrome"
          text={state.chrome === 'unknown'
            ? 'Update Chrome, then turn on “Autofill using another service”.'
            : 'Turn on “Autofill using another service”, then restart Chrome.'}
          action="Open Chrome’s settings" onPress={() => open('chrome')} />
      )}
      <Step n={4} done={state.tested} icon="wand" title="Give it a try"
        text="Open an app’s sign-in screen and tap a box. I’ll pop up!" />
      {!!why && <Text style={ui.sub}>{why}</Text>}
      {failed && <Text style={ui.sub}>I couldn’t open that page. Look for “Passwords” in your phone’s Settings.</Text>}
    </>
  );
}
