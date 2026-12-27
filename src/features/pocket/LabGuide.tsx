import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { play } from './audio';
import { useBack } from './hooks';
import { Wide, honey, ink, ui } from './kit';
import { PipSays } from './PipSays';

/** What the lab shows while Pip talks about it. */
export type GuideAim = 'all' | 'someone' | 'doors' | 'free' | 'way out';
export const guideSteps: readonly { aim: GuideAim; text: string }[] = [
  { aim: 'all', text: 'Welcome to my lab! Everyone you bring in waits here, next to the others from the same app.' },
  { aim: 'someone', text: 'Tap someone to see their login. Dress them up there, so you know them anywhere.' },
  { aim: 'doors', text: 'Then hold them and drag them to a door. Each door shows the place behind it.' },
  { aim: 'free', text: 'There they take over from a free character. Nobody free? Then that place is full.' },
  { aim: 'way out', text: 'Don’t need one any more? Drop them at the exit door. I always ask first.' },
];

/** Pip shows newcomers around his lab, once. It can be seen again from How do I…? */
export function LabGuide({ look, done, bottom }: {
  /** Moves the lab to what this is about. `below` is how much of the screen the words cover. */
  look: (aim: GuideAim | undefined, below: number) => void; done: () => void; bottom: number;
}) {
  const [at, go] = useState(0);
  const tall = useRef(190);
  const step = guideSteps[at]!, last = at === guideSteps.length - 1;
  const edge = Math.max(14, bottom - 64);
  const aim = useCallback(() => look(step.aim, tall.current + edge + 10), [look, step, edge]);
  useEffect(aim, [aim]);
  const finish = () => { play('success'); done(); };
  useBack(() => (at ? go(at - 1) : done()));
  return (
    <View style={{ position: 'absolute', left: 10, right: 10, bottom: edge, alignItems: 'center' }}
      onLayout={(e) => {
        const { height } = e.nativeEvent.layout;
        if (Math.abs(height - tall.current) < 6) return;
        tall.current = height;
        aim();
      }}>
      <View style={{ width: '100%', maxWidth: 440 }}>
        <PipSays float size={66} text={step.text}>
          <View style={[ui.row, { justifyContent: 'center', gap: 6 }]} accessible accessibilityLabel={`Step ${at + 1} of ${guideSteps.length}`}>
            {guideSteps.map((_, i) => <View key={i} style={{ width: i === at ? 20 : 8, height: 8, borderRadius: 4, borderWidth: 1.2, borderColor: ink, backgroundColor: i === at ? honey : '#FFF' }} />)}
          </View>
          <View style={[ui.row, { gap: 7 }]}>
            {!last && <Wide look="quiet" label="Skip" onPress={done} />}
            <View style={ui.fill}><Wide look="main" label={last ? 'Got it!' : 'Next'} onPress={() => (last ? finish() : go(at + 1))} /></View>
          </View>
        </PipSays>
      </View>
    </View>
  );
}
