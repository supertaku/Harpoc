import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, Image, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { TownIcon } from '../../ui/TownIcon';
import { activeAt, clockText, defaultPlan, readPlan, shiftTime, toggleNow, type QuietPlan } from './quiet';
import { setQuietAudio } from './audio';
import { GamePress, Subtle } from './Sakuga';
import { Button, ink, ui } from './kit';

const file = () => new File(Paths.document, 'quiet-hours-v1.json');
function restore() {
  try {
    const saved = file();
    return saved.exists ? readPlan(saved.textSync()) : defaultPlan;
  } catch {
    return defaultPlan;
  }
}
const Quiet = createContext({
  active: false,
  plan: defaultPlan,
  change: (_plan: QuietPlan) => {},
  toggle: () => {},
  unsaved: false,
});
export const useQuiet = () => useContext(Quiet);
export const quietPip = require('../../../assets/pocket/pip-quiet.png');
export function QuietHours({ children }: { children: ReactNode }) {
  const [plan, set] = useState(restore);
  const [active, mark] = useState(() => activeAt(plan, new Date()));
  const [unsaved, warn] = useState(false);
  function apply(p: QuietPlan) {
    const value = activeAt(p, new Date());
    mark(value);
    setQuietAudio(value);
  }
  useEffect(() => {
    const refresh = () => apply(plan);
    refresh();
    const timer = setInterval(refresh, 5000);
    const sub = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [plan]);
  function change(next: QuietPlan) {
    apply(next);
    set(next);
    try {
      file().write(JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  const toggle = () => change(toggleNow(plan, new Date()));
  return (
    <Quiet.Provider value={{ active, plan, change, toggle, unsaved }}>
      <Subtle.Provider value={active}>{children}</Subtle.Provider>
    </Quiet.Provider>
  );
}

const night = '#363360';
const muted = '#E5E2FF';
export function MoonButton() {
  const { active, toggle } = useQuiet();
  return (
    <GamePress
      cue="switch"
      accessibilityRole="switch"
      accessibilityState={{ checked: active }}
      accessibilityLabel="Quiet Hours"
      onPress={toggle}
      style={[ui.button, active && { backgroundColor: night }]}
    >
      <TownIcon name="moon" size={24} color={active ? '#FFDE81' : ink} />
    </GamePress>
  );
}
export function QuietSettings() {
  const { active, plan, toggle, change, unsaved } = useQuiet();
  const until = plan.until && plan.until > Date.now() ? new Date(plan.until) : null;
  return (
    <View style={{ gap: 10, padding: 12, backgroundColor: '#EFEDFF', borderRadius: 20 }}>
      <GamePress
        cue="switch"
        accessibilityRole="switch"
        accessibilityLabel="Quiet Hours"
        accessibilityState={{ checked: active }}
        onPress={toggle}
        style={ui.row}
      >
        <Image source={quietPip} style={{ width: 52, height: 52 }} />
        <View style={ui.fill}>
          <Text style={[ui.name, { color: night }]}>Quiet Hours</Text>
          <Text style={[ui.sub, { color: night }]}>
            {until
              ? 'Changed by hand until ' + clockText(until.getHours() * 60 + until.getMinutes())
              : 'No sounds or chatter. Slower walks.'}
          </Text>
        </View>
        <Text style={[ui.name, { color: night }]}>{active ? 'On' : 'Off'}</Text>
      </GamePress>
      <GamePress
        cue="switch"
        accessibilityRole="switch"
        accessibilityLabel="Daily schedule"
        accessibilityState={{ checked: plan.scheduled }}
        style={[
          ui.button,
          ui.row,
          { backgroundColor: plan.scheduled ? night : muted, paddingHorizontal: 12 },
        ]}
        onPress={() => change({ ...plan, scheduled: !plan.scheduled, manual: false, until: undefined })}
      >
        <Text style={[ui.name, ui.fill, { color: plan.scheduled ? 'white' : night }]}>Daily schedule</Text>
        <Text style={[ui.sub, { color: plan.scheduled ? 'white' : night }]}>
          {plan.scheduled ? 'On' : 'Off'}
        </Text>
      </GamePress>
      {plan.scheduled &&
        (['start', 'end'] as const).map((field) => (
          <View key={field} style={[ui.row, { gap: 6 }]}>
            <Text style={[ui.name, ui.fill]}>{field === 'start' ? 'From' : 'Until'}</Text>
            <Button
              icon="previous"
              label={'Earlier ' + field}
              onPress={() => change(shiftTime(plan, field, -15))}
            />
            <Text style={[ui.name, { minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>
              {clockText(plan[field])}
            </Text>
            <Button icon="next" label={'Later ' + field} onPress={() => change(shiftTime(plan, field, 15))} />
          </View>
        ))}
      {plan.scheduled && (
        <Text style={ui.sub}>Tap the moon any time to change it for now.</Text>
      )}
      {unsaved && <Text style={ui.sub}>That didn’t save, so it lasts until you close Harpoc.</Text>}
    </View>
  );
}
