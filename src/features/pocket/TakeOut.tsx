import { useState } from 'react';
import { Text } from 'react-native';
import { phoneTools } from '../demo/autofill';
import type { DemoSession } from '../demo/session';
import { Alert } from './Ask';
import { play } from './audio';
import { Wide, ui } from './kit';
import { PipSays } from './PipSays';

/** Remembering the master password, and leaving with everything whenever someone wants to. */
export function TakeOut({ session }: { session: DemoSession }) {
  const [busy, wait] = useState(false);
  const [message, say] = useState('');
  if (!session.persistent) return null;
  async function run(work: () => Promise<string>) {
    if (busy) return;
    wait(true);
    say('');
    say(await work());
    wait(false);
  }
  const practise = () => run(async () => {
    const result = await session.practise();
    if (result !== 'cancelled') play(result === 'right' ? 'success' : 'oops');
    return {
      right: 'Yes! You remember it perfectly.',
      wrong: 'That’s not the one. Try again, or pick a new one with Change master password while your fingerprint still works.',
      cancelled: '',
      failed: 'I couldn’t check that. Please try again.',
    }[result];
  });
  const print = () => run(async () => (await phoneTools()?.printSheet?.()) ? '' : 'I couldn’t open the print screen.');
  const hidden = session.guarded;
  const takeOut = () => Alert.alert('Take your logins out?',
    'This makes a file other password apps can read. Anyone who opens it sees every password, so delete it once you’re done. For keeping safe, use a backup instead.' + (hidden ? ` ${hidden === 1 ? 'One login or note' : `${hidden} logins and notes`} behind a secret question ${hidden === 1 ? 'is' : 'are'} in it too, for anyone to read.` : ''), [
      { text: 'Not now', style: 'cancel' },
      { text: 'Make the file', style: 'destructive', onPress: () => void run(async () => {
        const result = await session.takeOut();
        if (result !== 'cancelled') play(result === 'saved' ? 'success' : 'oops');
        return {
          saved: 'The file is ready. Pictures, places and secret questions stay here. Remember to delete the file afterwards!',
          wrong: 'That isn’t your master password. Please try again.',
          cancelled: 'No file made.',
          leftover: 'The file didn’t finish, and your phone kept a part of it. Open your Files app and delete the one that starts with “Harpoc logins”. Your logins here are safe.',
          failed: 'The file didn’t save. Your logins here are safe. Try another folder.',
        }[result];
      }) },
    ]);
  return (
    <>
      <Text style={ui.name}>Just in case</Text>
      {!!message && <PipSays text={message} />}
      <Wide icon="question" label="Practise my master password" disabled={busy} onPress={practise} />
      <Wide icon="edit" label="Print a reminder sheet" disabled={busy} onPress={print} />
      <Text style={ui.sub}>The sheet has empty lines to fill in by hand. Harpoc never writes anything on it.</Text>
      <Wide icon="outside" label="Take my logins out" disabled={busy} onPress={takeOut} />
    </>
  );
}
