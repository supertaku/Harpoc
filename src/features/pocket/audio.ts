import { requireOptionalNativeModule } from 'expo-modules-core';
import { choose, chosen } from './prefs';

// Made on the phone in Sounds.kt. A sound says what kind of thing happened, never which login.
export type Cue =
  | 'tap' | 'open' | 'close' | 'enter' | 'arrive' | 'travel' | 'back' | 'drop' | 'save' | 'copy'
  | 'success' | 'oops' | 'lock' | 'delete' | 'switch' | 'whoosh' | 'hoot' | 'who';
const sound = requireOptionalNativeModule<{ play: (name: Cue) => void }>('HarpocFeedback');
let enabled = !chosen('quiet-buttons');
let quiet = false;
export function setQuietAudio(value: boolean) {
  quiet = value;
}
export function soundsEnabled() {
  return enabled;
}
export function setSounds(value: boolean) {
  enabled = value;
  choose('quiet-buttons', !value);
  // Long enough to hear that it works.
  if (value) play('success');
}
let last = 0;
// The small tap waits a moment, so a bigger sound from the same touch can take its place.
let tap: ReturnType<typeof setTimeout> | undefined;
function send(cue: Cue) {
  if (enabled && !quiet) sound?.play(cue);
}
export function play(cue: Cue = 'tap') {
  const now = Date.now();
  if (cue === 'tap') {
    if (now - last < 60) return;
    clearTimeout(tap);
    tap = setTimeout(() => send('tap'), 16);
    return;
  }
  clearTimeout(tap);
  last = now;
  send(cue);
}
