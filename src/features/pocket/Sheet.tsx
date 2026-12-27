import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Arrive } from './Arrive';
import { play } from './audio';
import { Button, Still, ui } from './kit';

// Lets a page bring freshly opened choices into view, start a new step at its top, or
// slide up just enough to show one part that the keyboard would cover.
export type Part = React.ComponentRef<typeof View>;
export const Reveal = createContext<(to?: 'top' | Part) => void>(() => undefined);

// The button that finishes a page stays at the bottom, above the keyboard, while the boxes scroll.
export const Foot = createContext<((button: React.ReactNode) => void) | undefined>(undefined);
export function Footer({ children }: { children: React.ReactNode }) {
  const put = useContext(Foot);
  useEffect(() => put?.(children));
  useEffect(() => () => put?.(undefined), [put]);
  return put ? null : children;
}

// One panel that rises from the bottom. Moving between pages keeps it in place and swaps the
// contents, so people never lose their bearings.
export function Sheet({ title, close, back, help, preview, page = title, children }: {
  title: string;
  close: () => void;
  back?: () => void;
  // Opens the matching question in How do I…?
  help?: () => void;
  preview?: React.ReactNode;
  page?: string;
  children: React.ReactNode;
}) {
  const safe = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const still = useContext(Still);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const [foot, put] = useState<React.ReactNode>();
  const reveal = useCallback((to?: 'top' | Part) => {
    if (to === 'top') scroller.current?.scrollTo({ y: 0, animated: false });
    else setTimeout(() => {
      if (!to) return scroller.current?.scrollToEnd({ animated: !still });
      scroller.current?.getNativeScrollRef()?.measureInWindow((_x, top, _w, height) => to.measureInWindow((_left, y, _width, tall) => {
        // The box being typed in sits right above, so it stays in view too.
        const hidden = Math.min(y + tall + 8 - top - height, y - top - 96);
        if (tall && hidden > 0) scroller.current?.scrollTo({ y: offset.current + hidden, animated: !still });
      }));
    }, 90);
  }, [still]);
  useEffect(() => {
    play('open');
    return () => play('close');
  }, []);
  return (
    <Animated.View
      style={StyleSheet.absoluteFill}
      entering={still ? undefined : FadeIn.duration(150)}
      exiting={still ? undefined : FadeOut.duration(170)}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', backgroundColor: '#38273566', paddingTop: safe.top + 8 }]}
      >
        <View style={StyleSheet.absoluteFill} onTouchEnd={close} importantForAccessibility="no" />
        <Arrive
          accessibilityViewIsModal
          from={screen.height} fade={false} duration={330}
          exiting={still ? undefined : SlideOutDown.duration(180).easing(Easing.in(Easing.quad))}
          style={[ui.panel, {
            width: '100%',
            maxWidth: 560,
            maxHeight: '94%',
            alignSelf: 'center',
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
            borderBottomWidth: 0,
            paddingBottom: safe.bottom + 14,
          }]}
        >
          <View style={ui.row}>
            {back && <Button icon="back" label="Back" onPress={back} />}
            <Text style={[ui.title, ui.fill]} accessibilityRole="header" numberOfLines={title.length > 14 && title.includes(' ') ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.6}>{title}</Text>
            {help && <Button icon="question" label="How does this work?" onPress={help} />}
            <Button icon="close" label="Close" onPress={close} />
          </View>
          {preview}
          <ScrollView ref={scroller} key={page} keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
            onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }} contentContainerStyle={{ paddingBottom: 6 }}>
            <Arrive duration={230} style={{ gap: 12 }}>
              <Foot.Provider value={put}><Reveal.Provider value={reveal}>{children}</Reveal.Provider></Foot.Provider>
            </Arrive>
          </ScrollView>
          {foot}
        </Arrive>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}
