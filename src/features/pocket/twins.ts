import type { DemoSession, Places, Twin } from '../demo/session';
import { Alert } from './Ask';

type Typed = { name: string; identity: string; password: string; memo: string; places?: Places };

/**
 * Pip notices a login that looks like one already saved, and lets the person decide. Nothing is replaced on its own.
 * The same username in the same app or website is always one account, so that one is never saved twice.
 */
export function askAboutTwin(session: DemoSession, twin: Twin, typed: Typed, does: {
  // It is saved already, so go there. `learned` when it took what was typed.
  open: (id: number, learned: boolean) => void;
  keepBoth: () => void;
  failed: () => void;
  // A new secret question belongs to a new login only.
  guarded: boolean;
}) {
  const { friend, asks, same, like } = twin;
  const learns = !asks && !does.guarded;
  const learn = () => (session.updateFrom(friend.id, typed.password, typed.memo, typed.places) ? does.open(friend.id, true) : does.failed());
  const back = { text: 'Go back', style: 'cancel' as const };
  if (friend.deletedAt)
    return Alert.alert('This one left earlier. Bring it back?', `${friend.name} is waiting in Recently deleted. ${
      asks ? 'It has a secret question, so it keeps the password it had.' : same ? 'It has the same password.'
        : learns ? 'It takes the password you just typed, and I keep the one before it.' : 'It keeps the password it had.'}`, [
      { text: 'Bring it back', onPress: () => {
        if (!session.restore([friend.id])) does.failed();
        else if (learns) learn();
        else does.open(friend.id, false);
      } },
      ...(like === 'sure' ? [] : [{ text: 'Save as a new one', onPress: does.keepBoth }]), back,
    ], { pip: 'letter' });
  Alert.alert('Wait… twins?!', asks ? `${friend.name} is already here with this username, behind a secret question.`
    : same ? `${friend.name} is already here with the same username and password.`
      : `${friend.name} is already here with this username, but another password.`, [
    ...(learns && !same ? [{ text: 'Update its password', onPress: learn }] : []),
    { text: 'Open it', onPress: () => {
      if (learns && same && (typed.memo.trim() || typed.places?.apps.length || typed.places?.sites.length)) return learn();
      if (same) return does.open(friend.id, false);
      // The password just typed may be the only copy of a new one.
      Alert.alert('Open it without saving?', 'The password you typed here will be lost.', [
        { text: 'Open it anyway', style: 'destructive', onPress: () => does.open(friend.id, false) }, back,
      ]);
    } },
    ...(like === 'sure' ? [] : [{ text: 'Keep both', onPress: does.keepBoth }]), back,
  ], { pip: 'twins' });
}
