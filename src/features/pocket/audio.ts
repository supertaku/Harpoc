import { requireOptionalNativeModule } from 'expo-modules-core';
import { File, Paths } from 'expo-file-system';
type Cue = 'tap' | 'enter' | 'arrive' | 'travel' | 'back' | 'drop';
const sound = requireOptionalNativeModule<{ play: (name: Cue) => void }>('HarpocFeedback');
const muted = () => new File(Paths.document, 'quiet-buttons');
let enabled = true;
let quiet = false;
export function setQuietAudio(value: boolean) {
  quiet = value;
}
try {
  enabled = !muted().exists;
} catch {}
export function soundsEnabled() {
  return enabled;
}
export function setSounds(value: boolean) {
  enabled = value;
  try {
    const pref = muted();
    if (!value) pref.write('1');
    else if (pref.exists) pref.delete();
  } catch {}
  if (value) play('arrive');
}
let lastTap = 0;
export function play(cue: Cue = 'tap') {
  if (cue === 'tap') {
    const now = Date.now();
    if (now - lastTap < 35) return;
    lastTap = now;
  }
  if (enabled && !quiet) sound?.play(cue);
}
