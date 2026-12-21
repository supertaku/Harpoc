import { useContext, useEffect, useState } from 'react';
import { Animated, BackHandler, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import { TownIcon } from '../../ui/TownIcon';
import { Button, cream, honey, ink, mint, ui } from './kit';
import { GamePress, Still, Subtle } from './Sakuga';
import { LockTown } from './LockTown';

const pages = [
  {
    title: 'Psst! I’m Pip.',
    copy: 'Welcome to Harpoc! Each character in town can hold a password or a little note for you.',
    art: require('../../../assets/pocket/pip-key.png'),
    icon: 'lock',
    tint: honey,
  },
  {
    title: 'Pick a keeper',
    copy: 'Tap + to create a character, or tap someone walking by. Give them a login or a note, then dress them up.',
    art: require('../../../assets/pocket/pip-secret.png'),
    icon: 'outfit',
    tint: '#FFB9A3',
  },
  {
    title: 'Call them over',
    copy: 'Tap the magnifying glass and search by name, email or space. Pick a match and they’ll come right over.',
    art: require('../../../assets/pocket/pip-find.png'),
    icon: 'find',
    tint: '#CDBEFF',
  },
  {
    title: 'A hand signing in',
    copy: 'Pick Harpoc for autofill and link your login to an app. When I peek in, verify it’s you and choose a character to fill it.',
    art: require('../../../assets/pocket/pip-fill.png'),
    icon: 'done',
    tint: mint,
  },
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

export function Guide({ close }: { close: () => void }) {
  const [index, turn] = useState(0);
  const page = pages[index]!;
  const last = index === pages.length - 1;
  const { width, height } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const still = useContext(Still);
  const quiet = useContext(Subtle);
  const [entry] = useState(() => new Animated.Value(1));
  const size = Math.min(265, width * 0.62, height * 0.31);
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index) turn(index - 1);
      else close();
      return true;
    });
    return () => back.remove();
  }, [index, close]);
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
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#2F203967' }]} />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: safe.top + 12,
          paddingBottom: safe.bottom + 22,
          alignItems: 'center',
        }}
      >
        <View style={[ui.row, { width: '100%', maxWidth: 410, justifyContent: 'space-between' }]}>
          <View
            style={[ui.row, styles.counter]}
            accessible
            accessibilityLabel={`Step ${index + 1} of ${pages.length}`}
          >
            <TownIcon name="guide" color={ink} size={21} />
            {pages.map((p, i) => (
              <View
                key={p.icon}
                style={{
                  height: 9,
                  width: i === index ? 21 : 9,
                  borderRadius: 5,
                  backgroundColor: i <= index ? ink : '#DAC9AB',
                }}
              />
            ))}
          </View>
          <GamePress
            accessibilityRole="button"
            accessibilityLabel="Close guide"
            onPress={close}
            style={[ui.button, { paddingHorizontal: 16 }]}
          >
            <Text style={ui.name}>{last ? 'Close' : 'Skip'}</Text>
          </GamePress>
        </View>
        <View style={[ui.center, { flex: 1, width: '100%', maxWidth: 410, paddingVertical: 12 }]}>
          <Animated.Image
            source={page.art}
            resizeMode="contain"
            style={{
              width: size,
              height: size,
              marginBottom: -7,
              zIndex: 2,
              transform: [
                { translateY: entry.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
                { scale: entry.interpolate({ inputRange: [0, 1], outputRange: [0.89, 1] }) },
              ],
            }}
          />
          <View style={[ui.panel, { width: '100%', paddingTop: 22, gap: 13 }]}>
            <View style={[ui.row, { justifyContent: 'center' }]}>
              <View style={[ui.center, styles.stamp, { backgroundColor: page.tint }]}>
                <TownIcon name={page.icon} color={ink} size={21} />
              </View>
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                style={[ui.title, { flexShrink: 1, fontSize: width < 365 ? 23 : 28 }]}
              >
                {page.title}
              </Text>
            </View>
            <Text style={[ui.name, { textAlign: 'center', lineHeight: 24, minHeight: 96 }]}>{page.copy}</Text>
            <View style={ui.row}>
              {index > 0 && <Button icon="previous" label="Previous tip" onPress={() => turn(index - 1)} />}
              <View style={ui.fill}>
                <Button
                  label={last ? 'Let’s go' : 'Next tip'}
                  tint={last ? mint : honey}
                  onPress={last ? close : () => turn(index + 1)}
                >
                  <View style={ui.row}>
                    <Text style={ui.name}>{last ? 'Let’s go' : 'Next'}</Text>
                    <TownIcon name={last ? 'done' : 'next'} color={ink} size={19} />
                  </View>
                </Button>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  counter: {
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: cream,
    borderWidth: 2,
    borderRadius: 22,
    borderColor: ink,
  },
  stamp: {
    width: 37,
    height: 37,
    borderWidth: 2,
    borderRadius: 13,
    borderColor: ink,
    transform: [{ rotate: '-7deg' }],
  },
});
