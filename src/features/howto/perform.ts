import { setQuietAudio } from '../pocket/audio';
import type { Probe, Target } from './probe';
import type { Stagehand } from './stage';
import type { Step } from './world';

export type Cast = { probe: Probe | null; hand: Stagehand | null };

// Real buttons that reach outside the lesson: copying, the photo picker, another window, a question over the whole app.
// A lesson may only point at these.
export const offLimits = /^(Copy |Dress up$|Use my own picture$|Move picture|Remove picture$|Use picture as face$|Quiet Hours$|Add (app|website)$|Bring in a backup$|Delete .* forever$|Forget earlier|Take my logins out$|Print a reminder)/;

export const pause = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

/** Waits for a button or box to show up. Nothing when it never does. */
export async function find(cast: Cast, name: string, box = false, patience = 2600): Promise<Target | undefined> {
  for (let waited = 0; ; waited += 60) {
    const target = cast.probe?.find(name, box);
    if (target || waited >= patience) return target;
    await pause(60);
  }
}

// Panels play little sounds of their own. A lesson is silent.
function hushed(quiet: boolean, work: () => void) {
  setQuietAudio(true);
  try {
    work();
  } finally {
    setTimeout(() => setQuietAudio(quiet), 0);
  }
}

/** Does one step for real. False when the button it needs isn't there. */
export async function perform(step: Step, cast: Cast, { quiet, slow }: { quiet: boolean; slow?: boolean }) {
  const { tap, type, then } = step;
  if (type) {
    const [box, text] = type;
    for (let end = slow ? 1 : text.length; end <= text.length; end++) {
      const typing = (await find(cast, box, true))?.type;
      if (!typing) return false;
      hushed(quiet, () => typing(text.slice(0, end)));
      if (slow) await pause(70);
    }
  }
  if (tap) {
    const target = await find(cast, tap);
    if (!target?.press || (!then && offLimits.test(tap))) return false;
    if (!then) hushed(quiet, target.press);
  }
  if (then) hushed(quiet, () => cast.hand?.change(then));
  return true;
}
