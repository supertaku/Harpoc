import { File, Paths } from 'expo-file-system';

// Tiny on/off choices kept as empty files, so Android's own Harpoc screens can read them too.
// Never store anything about a login here.
export type Choice = 'quiet-buttons' | 'calm-motion' | 'hide-resident-badges' | 'first-steps-done'
  | 'lock-right-away' | 'lock-one-minute' | 'list-first';

export function chosen(name: Choice) {
  try {
    return new File(Paths.document, name).exists;
  } catch {
    return false;
  }
}

export function choose(name: Choice, value: boolean) {
  try {
    const file = new File(Paths.document, name);
    if (value) file.write('1');
    else if (file.exists) file.delete();
    return true;
  } catch {
    return false;
  }
}
