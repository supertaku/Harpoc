import { useState } from 'react';
import { words } from '../../copy';
import type { DemoSession } from '../demo/session';
import { longestName } from '../demo/vaultDocument';
import { play } from './audio';
import { Field, Labelled, Wide } from './kit';
import { PipSays } from './PipSays';
import { refused } from './refused';
import { Footer } from './Sheet';

/** The box for a name, in the welcome and in Settings. */
export const NameField = ({ value, type, done, focus }: { value: string; type: (text: string) => void; done: () => void; focus?: (on: boolean) => void }) => (
  <Field accessibilityLabel="Your name" placeholder="Alex" autoCapitalize="words" maxLength={longestName} value={value} onChangeText={type}
    returnKeyType="done" onSubmitEditing={done} onFocus={() => focus?.(true)} onBlur={() => focus?.(false)} />
);

/** The name on the Harpoc ID. An empty box takes it off again. */
export function YourName({ session, lock, touched, done }: { session: DemoSession; lock: () => void; touched: (typed: boolean) => void; done: () => void }) {
  const [saved] = useState(() => session.owner?.name ?? '');
  const [name, set] = useState(saved);
  const changed = name.trim() !== saved;
  function save() {
    if (!changed) return;
    if (!session.setName(name)) return refused(session, lock);
    touched(false);
    play('save');
    done();
  }
  return (
    <>
      <PipSays text={words.nameFor} />
      <Labelled label="Your name"><NameField value={name} type={(text) => { set(text); touched(text.trim() !== saved); }} done={save} /></Labelled>
      <Footer><Wide label="Save name" icon="done" look="main" disabled={!changed} onPress={save} /></Footer>
    </>
  );
}
