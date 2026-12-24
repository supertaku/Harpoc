import { words } from '../../copy';
import type { DemoSession } from '../demo/session';
import { Alert } from './Ask';

/** A change that didn't happen. Either Harpoc locked itself meanwhile, or the save was turned down. */
export function refused(session: DemoSession, lock: () => void, title = 'Not saved', text: string = words.notSaved) {
  if (session.active) Alert.alert(title, text);
  else lock();
}
