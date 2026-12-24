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

  visitTitle: 'Only a visit for now',
  visitBody: 'This phone’s Android is too old to keep logins safely, so everything here disappears when Harpoc locks. Please don’t type real passwords.',

  passwordCopied: 'Password copied. It clears itself in 1 minute.',
  usernameCopied: 'Username copied.',
  detailsCopied: 'Details copied. They clear themselves in 1 minute.',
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
  fileTitle: 'Leave the file there?',
  fileBody: 'It shows every password to anyone who opens it.',

  askFirst: 'First time you sign in somewhere, I’ll ask which login to use. Then I’ll remember.',
  badSite: 'That doesn’t look like a website. Try something like example.com.',
  forgetOldTitle: 'Forget the earlier passwords?',
  forgetOldBody: 'Only do this once the new password works in the app or website. I can’t bring them back.',
  questionStopsFill: 'With a secret question, I won’t fill this login in for you. You can still copy it.',
};
