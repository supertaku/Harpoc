import { File, Paths } from 'expo-file-system';

// Tiny on/off choices kept as empty files, so Android's own Harpoc screens can read them too.
// Never store anything about a login here.
export type Choice = 'quiet-buttons' | 'calm-motion' | 'hide-resident-badges' | 'first-steps-done'
  | 'lock-right-away' | 'lock-one-minute' | 'list-first' | 'sounds-on-vibrate' | 'backup-later' | 'late-hello' | 'met-pip' | 'met-lab' | 'slides-menu' | 'real-logos' | 'asked-name';

export function chosen(name: Choice) {
  try {
    return new File(Paths.document, name).exists;
  } catch {
    return false;
  }
}

// Holds back a reminder for a while. The file keeps only when that was.
export function putOff(name: Choice) {
  try {
    new File(Paths.document, name).write(String(Date.now()));
  } catch {
    /* Pip simply asks again next time. */
  }
}

export function putOffFor(name: Choice, ms: number, now = Date.now()) {
  try {
    const file = new File(Paths.document, name);
    const since = file.exists ? now - Number(file.textSync()) : NaN;
    return since >= 0 && since < ms;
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
