import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Arrive } from './Arrive';
import { play } from './audio';
import { Button, Still, ui } from './kit';

// Lets a page bring freshly opened choices into view, or start a new step at its top.
export const Reveal = createContext<(top?: 'top') => void>(() => undefined);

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
  const reveal = useCallback((top?: 'top') => {
    if (top) scroller.current?.scrollTo({ y: 0, animated: false });
    else setTimeout(() => scroller.current?.scrollToEnd({ animated: !still }), 90);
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
            <Text style={[ui.title, ui.fill]} accessibilityRole="header" numberOfLines={title.includes(" ") ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.6}>{title}</Text>
            {help && <Button icon="question" label="How does this work?" onPress={help} />}
            <Button icon="close" label="Close" onPress={close} />
          </View>
          {preview}
          <ScrollView ref={scroller} key={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 6 }}>
            <Arrive duration={230} style={{ gap: 12 }}>
              <Reveal.Provider value={reveal}>{children}</Reveal.Provider>
            </Arrive>
          </ScrollView>
        </Arrive>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}
