import { useContext } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { words } from '../../copy';
import { Still, Soft, Wide, cream, ink, ui } from './kit';
import { PipActor, type Act } from './PipActor';
import { PipHead } from './PipSays';

// `plain` is what screen readers hear when the text is a joke.
export type Notice = { text: string; plain?: string; act?: Act; button?: { label: string; go: () => void } };

/** After copying. A password is a hot potato; anything else is just a note. */
export const copiedNotice = (text: string): Notice =>
  text === words.passwordCopied ? { text: words.hotPassword, plain: text, act: 'juggle' } : { text };

// Pip's short messages at the top of the town.
export function Toast({ text, plain, act, button }: Notice) {
  const still = useContext(Still);
  const safe = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <Animated.View
      entering={still ? undefined : FadeInUp.springify().damping(14).stiffness(200)}
      exiting={still ? undefined : FadeOutUp.duration(160)}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: safe.top + 68, left: 14, right: 14, alignItems: 'center', zIndex: 60 }}
    >
      <View accessibilityLiveRegion="polite" style={[ui.row, { gap: 6, maxWidth: Math.min(460, width - 28), minHeight: 58, paddingLeft: 7, paddingRight: 14, borderRadius: 20,
        borderWidth: 2.5, borderBottomWidth: 5, borderColor: ink, backgroundColor: cream }]}>
        {/* For the happy moments all of Pip hops up, taller than the note itself. */}
        {act ? (
          <View style={{ width: 74, height: 46 }}>
            <View style={{ position: 'absolute', left: -9, bottom: -6 }}><PipActor act={act} then="guard" size={92} /></View>
          </View>
        ) : <PipHead size={46} beat={text} />}
        {act && button ? (
          <View style={{ flexShrink: 1, paddingVertical: 9, gap: 7 }}>
            <Text accessibilityLabel={plain} style={[ui.name, { fontSize: 15 }]}>{text}</Text>
            <Wide look="main" label={button.label} onPress={button.go} />
          </View>
        ) : (
          <>
            <Text accessibilityLabel={plain} style={[ui.name, { flexShrink: 1, fontSize: 15 }]}>{text}</Text>
            {button && <Soft label={button.label} onPress={button.go} />}
          </>
        )}
      </View>
    </Animated.View>
  );
}
