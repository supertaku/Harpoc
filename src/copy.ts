// The words people read most, in one place. Short, friendly and honest: say what happened,
// whether logins are safe, and what to do next. Android's own screens use res/values/strings.xml.
// tests/features/wording.test.ts keeps old and technical words out of every screen.
export const words = {
  locked: 'Harpoc is locked. Open it again to carry on.',
  notSaved: 'That didn’t save. Your logins are safe. Please try again.',
  cantOpen: 'I couldn’t open your logins. Nothing was lost. Please try again.',
  stillLocked: 'Still locked. Try again, or use your master password.',
  phoneLockChanged: 'Your phone’s lock changed. Use your master password this once, and we’re back to normal.',
  setupStopped: 'Not set up yet. Tap the lock when you’re ready.',
  needPhoneLock: 'First, your phone needs a screen lock. It keeps your logins safe.',
  tooOld: 'Harpoc needs Android 12 or newer to keep your logins.',

  passwordCopied: 'Password copied. It clears itself in 1 minute.',
  usernameCopied: 'Username copied.',
  noteCopied: 'Note copied. It clears itself in 1 minute.',
  copyFailed: 'I couldn’t copy that. Please try again.',

  saved: (name: string) => `${name} is all settled in!`,
  updated: 'All updated!',
  offerPlace: (name: string, place: string) => `${name} is home! Shall I build them a new place, ${place}?`,
  builtPlace: (name: string, place: string) => `${name} has moved to ${place}!`,
  deleted: (count: number) => (count === 1 ? 'Moved to Recently deleted.' : `${count} moved to Recently deleted.`),
  left: (count: number) => (count === 1 ? 'One character waved goodbye.' : `${count} characters waved goodbye.`),
  restored: (name: string) => `Welcome back, ${name}!`,
  resting: 'Three wrong answers. Back in 60 seconds!',

  leaveTitle: 'Leave without saving?',
  leaveBody: 'What you typed here will be lost.',

  askFirst: 'First time you sign in somewhere, I’ll ask which login to use. Then I’ll remember.',
  badSite: 'That doesn’t look like a website. Try something like example.com.',
  questionStopsFill: 'With a secret question, I won’t fill this login in for you. You can still copy it.',
};
