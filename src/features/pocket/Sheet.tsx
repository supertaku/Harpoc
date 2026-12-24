import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { play } from './audio';
import { Button, Still, ui } from './kit';

// Lets a page bring freshly opened choices into view.
export const Reveal = createContext<() => void>(() => undefined);

// One panel that rises from the bottom. Moving between pages keeps it in place and swaps the
// contents, so people never lose their bearings.
export function Sheet({ title, close, back, preview, page = title, children }: {
  title: string;
  close: () => void;
  back?: () => void;
  preview?: React.ReactNode;
  page?: string;
  children: React.ReactNode;
}) {
  const safe = useSafeAreaInsets();
  const still = useContext(Still);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback(() => { setTimeout(() => scroller.current?.scrollToEnd({ animated: !still }), 90); }, [still]);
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
        <Animated.View
          accessibilityViewIsModal
          entering={still ? undefined : SlideInDown.duration(330).easing(Easing.out(Easing.poly(4)))}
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
            <Text style={[ui.title, ui.fill]} accessibilityRole="header" numberOfLines={2}>{title}</Text>
            <Button icon="close" label="Close" onPress={close} />
          </View>
          {preview}
          <ScrollView ref={scroller} key={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 6 }}>
            <Animated.View entering={still ? undefined : FadeInDown.duration(230)} style={{ gap: 12 }}>
              <Reveal.Provider value={reveal}>{children}</Reveal.Provider>
            </Animated.View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}
