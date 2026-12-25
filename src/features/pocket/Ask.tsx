import { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { Arrive } from './Arrive';
import { play } from './audio';
import { PipActor, type Act } from './PipActor';
import { PipHead } from './PipSays';
import { Wide, honey, ui } from './kit';

type Choice = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Question = { id: number; title: string; text?: string; choices: Choice[]; onDismiss?: () => void; pip?: Pip };

// What Pip does while he waits for an answer.
type Pip = Act | 'twins';
let waiting: Question[] = [];
let count = 0;
let refresh: (() => void) | undefined;
function next(list: Question[]) {
  waiting = list;
  refresh?.();
}

// Pip asks instead of Android's grey box. Called the same way as React Native's own Alert.
export const Alert = {
  alert(title: string, text?: string, choices?: Choice[], options?: { cancelable?: boolean; onDismiss?: () => void; pip?: Pip }) {
    next([...waiting, { id: ++count, title, text, onDismiss: options?.onDismiss, pip: options?.pip,
      choices: choices?.length ? choices : [{ text: 'OK', style: 'cancel' }] }]);
  },
};

// Locking answers every open question with "no".
export function dismissQuestions() {
  const open = waiting;
  next([]);
  open.forEach(away);
}
function away(question: Question) {
  const no = question.choices.find((choice) => choice.style === 'cancel');
  if (no) no.onPress?.();
  else question.onDismiss?.();
}

function Peeking({ pip, beat }: { pip?: Pip; beat: string }) {
  if (!pip) return <PipHead size={104} beat={beat} />;
  if (pip !== 'twins') return <PipActor act={pip} then="guard" size={112} />;
  // Two of him, staring at each other.
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      <PipActor act="hello" then="think" size={104} />
      <View style={{ transform: [{ scaleX: -1 }] }}><PipActor act="hello" then="think" size={104} /></View>
    </View>
  );
}

export function Questions() {
  const [, redraw] = useState(0);
  useEffect(() => {
    refresh = () => redraw((n) => n + 1);
    refresh();
    return () => { refresh = undefined; };
  }, []);
  const question = waiting[0];
  useEffect(() => {
    if (question) play('open');
  }, [question]);
  if (!question) return null;
  function answer(choice?: Choice) {
    next(waiting.filter((item) => item !== question));
    if (choice) choice.onPress?.();
    else away(question!);
  }
  // The safe answer always sits last, where Back leads too.
  const choices = [...question.choices].sort((a, b) => Number(a.style === 'cancel') - Number(b.style === 'cancel'));
  return (
    <Modal transparent visible statusBarTranslucent animationType="none" onRequestClose={() => answer()}>
      <Arrive key={question.id} from={0} duration={140}
        style={[ui.center, { flex: 1, backgroundColor: '#38273599', padding: 24 }]}>
        <Arrive accessibilityViewIsModal accessibilityRole="alert" style={{ width: '100%', maxWidth: 420, paddingTop: 66 }}
          from={0} zoom={0.6} fade={false} bounce={{ damping: 16, stiffness: 240 }}>
          {/* Pip peeks over the top edge from behind the card. */}
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
            <Peeking pip={question.pip} beat={question.title} />
          </View>
          <View style={[ui.panel, { paddingTop: 20 }]}>
          <Text accessibilityRole="header" style={[ui.name, { fontSize: 20, textAlign: 'center' }]}>{question.title}</Text>
          {!!question.text && <Text style={[ui.sub, { fontSize: 15, lineHeight: 21, textAlign: 'center' }]}>{question.text}</Text>}
          <View style={{ gap: 6, marginTop: 4 }}>
            {/* One button stands out: the first. */}
            {choices.map((choice, i) => (
              <Wide key={choice.text} label={choice.text} plain={choice.style === 'cancel' && choices.length > 1}
                tint={choice.style === 'destructive' ? '#FFD5CC' : i ? undefined : honey} onPress={() => answer(choice)} />
            ))}
          </View>
          </View>
        </Arrive>
      </Arrive>
    </Modal>
  );
}
