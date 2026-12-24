import { Text, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import type { LockSetting } from '../demo/symbolLock';
import { Button, ink, mint, ui } from './kit';
import { GamePress as Pressable } from './Sakuga';

const choices = [
  ['symbols', 'lock', 'Symbols', 'Use symbols', 'Change my symbols'],
  ['biometrics', 'fingerprint', 'Fingerprint', 'Use fingerprint or face', 'Use fingerprint or face'],
] as const;
const hints: Record<LockSetting, string> = {
  symbols: 'Enter your passcode, then your symbols.',
  device: 'Use your four digits.',
  biometrics: 'Your fingerprint or face opens Harpoc.',
};

// How the preview on older Android versions opens. Android 12 and newer use the phone's own lock.
export function LockChoice({ method, pick }: { method: LockSetting; pick: (method: LockSetting) => void }) {
  return (
    <>
      <Text style={ui.name}>Opening Harpoc</Text>
      <View style={ui.row}>
        {choices.map(([option, icon, label, use, change]) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: method === option }}
            accessibilityLabel={method === option ? change : use}
            onPress={() => pick(option)}
            style={[ui.button, ui.row, ui.fill, { backgroundColor: method === option ? mint : '#FFF' }]}
          >
            <TownIcon name={icon} size={20} color={ink} />
            <Text style={ui.sub}>{label}</Text>
            {method === option && <TownIcon name="done" size={16} color={ink} />}
          </Pressable>
        ))}
      </View>
      <Text style={ui.sub}>{hints[method]}</Text>
      {method !== 'device' && (
        <Button onPress={() => pick('device')} label="Use passcode only">
          <Text style={ui.sub}>Use passcode only</Text>
        </Button>
      )}
    </>
  );
}
