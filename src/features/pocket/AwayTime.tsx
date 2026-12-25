import { useState } from 'react';
import { Text, View } from 'react-native';
import { choose, chosen } from './prefs';
import { GamePress } from './Sakuga';
import { honey, ui } from './kit';

const times = [['Right away', 'lock-right-away'], ['1 minute', 'lock-one-minute'], ['5 minutes', undefined]] as const;

/** How long Harpoc stays open after switching to another app. VaultAccess.kt reads the same choice. */
export function AwayTime() {
  const now = () => times.findIndex(([, name]) => !name || chosen(name));
  const [on, turn] = useState(now);
  return (
    <>
      <Text style={ui.name}>Lock after leaving Harpoc</Text>
      <View style={[ui.row, { gap: 6 }]}>
        {times.map(([label, name], i) => (
          <GamePress key={label} accessibilityRole="radio" accessibilityLabel={`Lock after leaving: ${label}`} accessibilityState={{ checked: on === i }}
            onPress={() => {
              // The new choice is written first, so a failed write never leaves a longer time than before.
              if (name) choose(name, true);
              for (const [, other] of times) if (other && other !== name) choose(other, false);
              turn(now());
            }}
            style={[ui.button, ui.fill, { backgroundColor: on === i ? honey : '#FFFDF4' }]}>
            <Text style={[ui.sub, { textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
          </GamePress>
        ))}
      </View>
      <Text style={ui.sub}>Turning the screen off counts as leaving too. Choosing a file or picture never locks you out right away.</Text>
    </>
  );
}
