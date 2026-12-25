import { useState } from 'react';
import { Text } from 'react-native';
import { Alert } from './Ask';
import type { DemoSession } from '../demo/session';
import { play } from './audio';
import { words } from '../../copy';
import { Wide, honey, ui } from './kit';
import { backupOverdue } from './moments';
import { PipSays } from './PipSays';

function ago(time: number) {
  const days = Math.floor((Date.now() - time) / 86_400_000);
  return days < 1 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/** Opens a backup, says what's in it, and brings it in when someone says yes. Tells them how it went. */
export async function bringBackup(session: DemoSession, restored: () => void, chosen = false) {
  const found = await session.openBackup(chosen);
  if (found.result !== 'ready') {
    if (found.result !== 'cancelled') play('oops');
    return {
      cancelled: 'Nothing changed.',
      wrong: 'That didn’t open it. Check the password, or try another copy of the file. Nothing changed.',
      notBackup: 'That file isn’t a Harpoc backup, or it’s damaged. Nothing changed.',
      failed: 'I couldn’t open that file. Nothing changed.',
    }[found.result];
  }
  const made = new Date(found.made).toLocaleDateString();
  const count = `${found.logins} ${found.logins === 1 ? 'login' : 'logins'}` +
    (found.notes ? ` and ${found.notes} ${found.notes === 1 ? 'note' : 'notes'}` : '');
  return new Promise<string>((done) => Alert.alert('Bring this backup in?',
    `It’s from ${made}, with ${count}. It replaces everything in Harpoc now.`, [
      { text: 'Keep what I have', style: 'cancel', onPress: () => done('Nothing changed.') },
      { text: 'Bring it in', onPress: () => {
        if (session.useBackup()) {
          play('success');
          restored();
          done('Welcome home, everyone!');
        } else {
          play('oops');
          done('I couldn’t bring it in. Everything here is as it was.');
        }
      } },
    ], { onDismiss: () => done('Nothing changed.') }));
}

export function needsBackup(session: DemoSession, logins: number) {
  const last = session.backedUp;
  if (!session.persistent || logins < 3) return false;
  return !last || !!last.older || backupOverdue(last);
}

export function Backup({ session, restored }: { session: DemoSession; restored: () => void }) {
  const [busy, wait] = useState(false);
  const [message, say] = useState('');
  const last = session.backedUp;
  if (!session.persistent) return <Text style={ui.sub}>Backups need Android 12 or newer.</Text>;
  async function run(work: () => Promise<string>) {
    if (busy) return;
    wait(true);
    say('');
    try {
      say(await work());
    } finally {
      wait(false);
    }
  }
  const change = () => run(async () => {
    const ok = await session.changeMaster();
    play(ok ? 'success' : 'oops');
    return ok ? 'Your new master password is ready. Backups you made before still open with the earlier one, so make a fresh backup.'
      : 'Nothing changed. Your old master password still works.';
  });
  const save = () => run(async () => {
    const waited = backupOverdue(session.backedUp);
    const result = await session.saveBackup();
    if (result === 'cancelled') return 'No backup made this time.';
    if (result === 'saved' || result === 'partial') play('success');
    else play('oops');
    if (result === 'weak')
      Alert.alert('Make your master password stronger first', 'A backup can travel, so it needs a longer password that’s hard to guess.', [
        { text: 'Not now', style: 'cancel' }, { text: 'Change it', onPress: change },
      ]);
    return {
      saved: `${waited ? words.unpacked + ' ' : ''}Backed up, and I checked that it opens. Keep a copy off this phone too.`,
      partial: 'Backed up! A few big pictures didn’t fit, so those will use a drawn icon.',
      weak: 'Change your master password, then back up.',
      wrong: 'That isn’t your master password. Please try again.',
      failed: 'The backup didn’t save. Your logins here are safe. Try another folder.',
    }[result];
  });
  const open = () => run(() => bringBackup(session, restored));
  return (
    <>
      <PipSays text={message || (last
        ? last.older ? `Last backup ${ago(last.time)}. It still opens with your earlier master password, until you make a new one.`
          : last.changes ? `Last backup ${ago(last.time)}. A few things changed since.` : `All backed up ${ago(last.time)}!`
        : 'If this phone gets lost, a backup brings everyone home.')} />
      <Wide icon="layers" label={busy ? 'One moment…' : 'Back up now'} tint={honey} disabled={busy} onPress={save} />
      <Wide icon="reset" label="Bring in a backup" disabled={busy} onPress={open} />
      <Wide icon="lock" label="Change master password" disabled={busy} onPress={change} />
      <Text style={ui.sub}>The backup is locked with your master password. Without it, nobody can read it.</Text>
    </>
  );
}
