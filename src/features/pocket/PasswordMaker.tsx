import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View, type GestureResponderEvent } from 'react-native';
import { phoneTools } from '../demo/autofill';
import { play } from './audio';
import { Button, Wide, honey, ink, mint, ui } from './kit';
import { GamePress } from './Sakuga';
import { TownIcon } from '../../ui/TownIcon';

const least = 12, most = 32;

// The password is made by the phone's own secure random source, not in JavaScript.
export function PasswordMaker({ use, cancel }: { use: (password: string) => void; cancel: () => void }) {
  const [length, resize] = useState(18);
  const [signs, toggle] = useState(true);
  const [made, set] = useState('');
  const [width, measure] = useState(1);
  const start = useRef(0);
  const make = useCallback(() => set(phoneTools()?.makePassword(length, signs) ?? ''), [length, signs]);
  useEffect(make, [make]);
  const slide = (x: number) => {
    const next = Math.round(least + Math.min(1, Math.max(0, x / width)) * (most - least));
    if (next !== length) {
      play('tap');
      resize(next);
    }
  };
  const part = (length - least) / (most - least);
  return (
    <View style={{ gap: 11, padding: 13, borderRadius: 19, borderWidth: 2, borderColor: ink, backgroundColor: '#E9F8F0' }}>
      <View style={ui.row}>
        <Text style={[ui.name, ui.fill]}>A strong new password</Text>
        <Button icon="shuffle" label="Make another one" tint={honey} onPress={make} />
      </View>
      <Text selectable={false} accessibilityLabel="New password, hidden from the screen reader until you use it"
        style={{ fontFamily: 'monospace', fontSize: 19, lineHeight: 27, color: ink, backgroundColor: 'white', borderRadius: 12, padding: 11 }}>
        {made}
      </Text>
      <Text style={ui.sub}>{length} letters long</Text>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Password length"
        accessibilityValue={{ min: least, max: most, now: length }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          resize((n) => Math.min(most, Math.max(least, n + (nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={(e) => measure(Math.max(1, e.nativeEvent.layout.width))}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          start.current = e.nativeEvent.pageX - e.nativeEvent.locationX;
          slide(e.nativeEvent.locationX);
        }}
        onResponderMove={(e: GestureResponderEvent) => slide(e.nativeEvent.pageX - start.current)}
        style={{ height: 48, justifyContent: 'center' }}
      >
        <View pointerEvents="none" style={{ height: 12, borderRadius: 6, borderWidth: 2, borderColor: ink, backgroundColor: 'white', overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${part * 100}%`, backgroundColor: mint }} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: part * (width - 30), width: 30, height: 30, borderRadius: 15,
          borderWidth: 2.5, borderColor: ink, backgroundColor: honey }} />
      </View>
      <GamePress cue="switch" accessibilityRole="switch" accessibilityState={{ checked: signs }} accessibilityLabel="Use symbols"
        onPress={() => toggle(!signs)} style={[ui.row, { minHeight: 48 }]}>
        <Text style={[ui.name, ui.fill]}>Use symbols like ! and ?</Text>
        <View style={[ui.center, { width: 32, height: 32, borderRadius: 10, borderWidth: 2, borderColor: ink, backgroundColor: signs ? mint : 'white' }]}>
          {signs && <TownIcon name="done" size={21} color={ink} />}
        </View>
      </GamePress>
      <Wide label="Use this password" icon="done" tint={mint} disabled={!made} onPress={() => use(made)} />
      <Wide plain label="I’ll type my own" onPress={cancel} />
    </View>
  );
}
