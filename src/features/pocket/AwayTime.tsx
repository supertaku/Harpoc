import { useState } from 'react';
import { Text, View } from 'react-native';
import { choose, chosen } from './prefs';
import { Choice, ui } from './kit';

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
          <Choice key={label} fill label={label} name={`Lock after leaving: ${label}`} on={on === i}
            onPress={() => {
              // The new choice is written first, so a failed write never leaves a longer time than before.
              if (name) choose(name, true);
              for (const [, other] of times) if (other && other !== name) choose(other, false);
              turn(now());
            }} />
        ))}
      </View>
      <Text style={ui.sub}>Turning the screen off counts as leaving too.</Text>
    </>
  );
}
