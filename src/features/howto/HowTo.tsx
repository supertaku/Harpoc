import { useContext, useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { TownIcon } from '../../ui/TownIcon';
import { Field, Still, Wide, honey, ink, ui } from '../pocket/kit';
import { PipSays, PipShow } from '../pocket/PipSays';
import { GamePress } from '../pocket/Sakuga';
import { DemoPlayer } from './DemoPlayer';
import { demos } from './demos';
import { Fold } from './Fold';
import { groups, mostAsked, questionBy, questions, type GroupId, type Question, type QuestionId, type Show } from './questions';
import { findQuestions } from './search';

/** Every "How do I…?" with short steps and a playable lesson. Goes inside a Sheet. */
export function HowTo({ start, show }: {
  /** Opens on this question, from a "?" beside something. */
  start?: QuestionId;
  /** "Show me": close this page and open the real one. */
  show: (target: Show) => void;
}) {
  const [query, search] = useState('');
  const [group, unfold] = useState<GroupId>();
  // One question at a time, so only one lesson ever plays.
  const [open, choose] = useState<QuestionId | undefined>(start);
  const [demo, watch] = useState(true);
  const [pinned, unpin] = useState(start);
  const { height } = useWindowDimensions();
  const asked = !!query.trim();
  const found = asked ? findQuestions(query) : [];
  const list = (items: readonly Question[]) => items.map((item) => (
    <Entry key={item.id} item={item} open={open === item.id} toggle={() => choose(open === item.id ? undefined : item.id as QuestionId)}
      demo={demo} watch={() => watch(!demo)} show={show} />
  ));
  if (pinned)
    return (
      <>
        {list([questionBy(pinned)])}
        <Wide icon="question" label="See all questions" onPress={() => { unpin(undefined); choose(undefined); }} />
      </>
    );
  return (
    <>
      <View style={[ui.row, { gap: 8 }]}>
        <TownIcon name="find" size={22} color={ink} />
        <Field style={ui.fill} placeholder="What do you want to do?" accessibilityLabel="Search the questions" value={query}
          onChangeText={(text) => { search(text); choose(undefined); }} />
        {asked && (
          <GamePress accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => { search(''); choose(undefined); }}
            style={[ui.center, { width: 48, height: 48 }]}><TownIcon name="close" size={18} color="#735949" /></GamePress>
        )}
      </View>
      {/* As tall with one answer as with many, so the search box stays put while someone types. */}
      <View style={{ gap: 12, minHeight: height * 0.72 }}>
        {asked ? found.length ? list(found) : (
          <>
            <PipShow act="find" text="Hmm, I don’t know that one. Try another word, like “copy” or “backup”." size={112} />
            <Text accessibilityRole="header" style={ui.name}>People ask these the most</Text>
            {list(mostAsked.map(questionBy))}
          </>
        ) : (
          <>
            <PipSays text="Ask me anything! Tap a question and I’ll show you how." />
            {groups.map(({ id, ...rest }) => (
              <Fold key={id} {...rest} open={group === id} toggle={() => { unfold(group === id ? undefined : id); choose(undefined); }}>
                {list(questions.filter((item) => item.group === id))}
              </Fold>
            ))}
          </>
        )}
      </View>
    </>
  );
}

function Entry({ item, open, toggle, demo, watch, show }: {
  item: Question; open: boolean; toggle: () => void; demo: boolean; watch: () => void; show: (target: Show) => void;
}) {
  return (
    <Fold small title={item.question} open={open} toggle={toggle}>
      <View style={{ gap: 9, paddingHorizontal: 4 }}>
        {item.steps.map((step, i) => (
          <View key={step} style={[ui.row, { gap: 10, alignItems: 'flex-start' }]} accessible accessibilityLabel={`Step ${i + 1}. ${step}`}>
            <View style={[ui.center, { minWidth: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: ink, backgroundColor: honey }]}>
              <Text style={ui.sub} maxFontSizeMultiplier={1.4}>{i + 1}</Text>
            </View>
            <Text textBreakStrategy="balanced" style={[ui.name, ui.fill, { fontSize: 16, lineHeight: 22 }]}>{step}</Text>
          </View>
        ))}
      </View>
      <GamePress accessibilityRole="button" accessibilityLabel={demo ? 'Hide the video' : 'Watch how'} accessibilityState={{ expanded: demo }} onPress={watch}
        style={[ui.row, { justifyContent: 'center', minHeight: 48 }]}>
        <TownIcon name={demo ? 'up' : 'play'} size={18} color={ink} />
        <Text style={ui.name}>{demo ? 'Hide the video' : 'Watch how'}</Text>
      </GamePress>
      {demo && <Lesson id={item.id as QuestionId} />}
      <Wide icon="wand" label="Show me" tint={honey} onPress={() => show(item.show)} />
    </Fold>
  );
}

function Lesson({ id }: { id: QuestionId }) {
  const still = useContext(Still);
  const [width, measure] = useState(0);
  const [here, arrive] = useState(false);
  // The steps appear first. Drawing a whole little town at the same moment would make them stutter.
  useEffect(() => {
    const timer = setTimeout(() => arrive(true), still ? 60 : 320);
    return () => clearTimeout(timer);
  }, [still]);
  const { height } = useWindowDimensions();
  // Small enough to see the words and the whole little phone together.
  const size = Math.min(264, Math.floor(width) - 16, Math.max(200, (height - 230) * 0.62));
  return (
    <View onLayout={(e) => measure(e.nativeEvent.layout.width)} style={{ minHeight: 600 * (size > 0 ? size : 280) / 360 }}>
      {here && size > 0 && <DemoPlayer demo={demos[id]} width={size} />}
    </View>
  );
}
