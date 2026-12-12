import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { palette } from '../../ui/theme';

/** Evaluation-only sample. No vault, persistence, navigation or clipboard access. */
export function DemoPassword({ index }: { index: number }) {
  const [held, setHeld] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Hold to show fictional password"
      delayLongPress={250}
      onLongPress={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      style={styles.button}
    >
      <Text style={styles.label}>{held ? 'Demo!Maple' + (100 + index) : 'Hold for demo'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minWidth: 106, minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10, backgroundColor: palette.mint, borderRadius: 12 },
  label: { fontSize: 12, fontWeight: '800', color: palette.canvas },
});
