import { useContext, useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import { TownIcon } from '../../ui/TownIcon';
import { DemoPlayer } from '../howto/DemoPlayer';
import { welcome } from '../howto/demos';
import { words } from '../../copy';
import { evaluation } from './build';
import { Button, Wide, cream, honey, ink, mint, ui } from './kit';
import { GamePress, Still, Subtle } from './Sakuga';
import { PipActor } from './PipActor';
import { LockTown } from './LockTown';
import { useBack } from './hooks';

const pages = [
  { title: 'Hi, I’m Pip!', copy: 'Every character in this town keeps one login safe for you.', act: 'hello', then: 'talk', icon: 'lock', tint: honey },
  { title: 'Move them in', copy: 'Type a login once, or bring them all in from another app or your notes.', act: 'letter', then: 'guard', icon: 'add', tint: '#FFB9A3' },
  { title: 'Call them over', copy: 'Search for a login, and its character comes running.', act: 'find', then: 'find', icon: 'find', tint: '#CDBEFF' },
  { title: 'I’ll do the typing', copy: 'Signing in somewhere? I fill in your username and password.', act: 'cheer', then: 'mobile', icon: 'wand', tint: mint },
  { title: 'Only you can open it', copy: 'Nobody can reset your master password, not even me. Write it down, and make a backup.', act: 'key', then: 'guard', icon: 'fingerprint', tint: '#CFE6FF' },
] as const;

const visited = () => new File(Paths.document, 'pip-tour-owl-v2');
export function firstVisit() {
  try {
    return !visited().exists;
  } catch {
    return true;
  }
}
export function finishGuide() {
  try {
    visited().write('1');
  } catch {
    /* Replay next launch if the preference can't be saved. */
  }
}

/** What someone wants to do right after the welcome. */
export type FirstStep = 'add' | 'import' | 'paste' | 'look';
const firstSteps = [
  ['add', 'Add my first login', 'add', honey], ['import', 'Bring passwords in', 'inside', undefined], ['paste', 'Paste from my notes', 'copy', undefined], ['look', 'Look around', 'home', undefined],
] as const;

export function Guide({ close, choose }: {
  close: () => void;
  /** Ends the last page with a choice. Without it, the last page just closes. */
  choose?: (step: FirstStep) => void;
}) {
  const [index, turn] = useState(0);
  const page = pages[index]!;
  const last = index === pages.length - 1;
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const still = useContext(Still);
  const quiet = useContext(Subtle);
  const [entry] = useState(() => new Animated.Value(1));
  // The picture gives way first on short phones, so the words and buttons always fit.
  const picture = Math.round(Math.min(280, width * 0.66, (height - safe.top - safe.bottom - (last && choose ? 540 : 330)) * 0.6));
  const small = Math.max(last && choose ? 108 : 150, picture);
  useBack(() => (index ? turn(index - 1) : close()));
  useEffect(() => {
    if (still || quiet) {
      entry.setValue(1);
      return;
    }
    entry.setValue(0);
    const motion = Animated.spring(entry, { toValue: 1, damping: 14, stiffness: 175, useNativeDriver: true });
    motion.start();
    return () => motion.stop();
  }, [index, still, quiet, entry]);
  return (
    <View style={[ui.fill, { backgroundColor: '#FFEDAC' }]}>
      <LockTown width={width} height={height} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#2F203980' }]} />
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingTop: safe.top + 12, paddingBottom: safe.bottom + 16, alignItems: 'center' }}
      >
        <View style={[ui.row, { width: '100%', maxWidth: 410, justifyContent: 'space-between' }]}>
          <View style={[ui.row, styles.counter]} accessible accessibilityLabel={`Step ${index + 1} of ${pages.length}`}>
            <TownIcon name="guide" color={ink} size={21} />
            {pages.map((p, i) => (
              <View key={p.icon} style={{ height: 9, width: i === index ? 21 : 9, borderRadius: 5, backgroundColor: i <= index ? ink : '#DAC9AB' }} />
            ))}
          </View>
          <GamePress accessibilityRole="button" accessibilityLabel="Skip the welcome" onPress={close} style={[ui.button, { paddingHorizontal: 16 }]}>
            <Text style={ui.name}>Skip</Text>
          </GamePress>
        </View>
        <View style={[ui.center, { flex: 1, width: '100%', maxWidth: 410, paddingVertical: 10 }]}>
          <Animated.View style={{ zIndex: 2, marginBottom: -14, transform: [
            { translateY: entry.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            { scale: entry.interpolate({ inputRange: [0, 1], outputRange: [0.93, 1] }) },
          ] }}>
            <DemoPlayer key={index} bare demo={welcome[index]!} width={small} />
            <View style={{ position: 'absolute', left: -40, bottom: -4 }}><PipActor act={page.act} then={page.then} size={Math.min(112, small * 0.52)} /></View>
          </Animated.View>
          <View style={[ui.panel, { width: '100%', paddingTop: 24, gap: 10 }]}>
            <View style={[ui.row, { justifyContent: 'center' }]}>
              <View style={[ui.center, styles.stamp, { backgroundColor: page.tint }]}><TownIcon name={page.icon} color={ink} size={21} /></View>
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[ui.title, { flexShrink: 1, fontSize: width < 365 ? 21 : 27 }]}>
                {page.title}
              </Text>
            </View>
            <Text style={[ui.name, { textAlign: 'center', lineHeight: 24, minHeight: 72 }]}>{page.copy}</Text>
            {last && evaluation && <Text style={[ui.sub, { textAlign: 'center' }]}>{words.testOnly}</Text>}
            {last && choose && firstSteps.map(([step, label, icon, tint]) => (
              <Wide key={step} label={label} icon={icon} tint={tint} onPress={() => choose(step)} />
            ))}
            {!(last && choose) && (
              <View style={ui.row}>
                {index > 0 && <Button icon="previous" label="Previous page" onPress={() => turn(index - 1)} />}
                <View style={ui.fill}>
                  <Button label={last ? 'Let’s go' : 'Next page'} tint={last ? mint : honey} onPress={last ? close : () => turn(index + 1)}>
                    <View style={ui.row}>
                      <Text style={ui.name}>{last ? 'Let’s go' : 'Next'}</Text>
                      <TownIcon name={last ? 'done' : 'next'} color={ink} size={19} />
                    </View>
                  </Button>
                </View>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: {
    gap: 7, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: cream, borderWidth: 2, borderRadius: 22, borderColor: ink,
  },
  stamp: { width: 37, height: 37, borderWidth: 2, borderRadius: 13, borderColor: ink, transform: [{ rotate: '-7deg' }] },
});
