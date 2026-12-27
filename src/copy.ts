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
  // Pip's own way of saying it. Screen readers hear `passwordCopied`.
  hotPassword: 'Hot, hot, hot! Paste it quick, I drop it in a minute.',
  dropped: { text: 'Phew. Gone.', plain: 'The copied password is cleared.' },
  usernameCopied: 'Username copied.',
  detailsCopied: 'Details copied. They clear themselves in 1 minute.',
  noteCopied: 'Note copied. It clears itself in 1 minute.',
  copyFailed: 'I couldn’t copy that. Please try again.',

  // Said once, on the first visit to town.
  hello: 'Hi, I’m Pip! If you get stuck, tap me at the top and open How do I…?',
  // Asked once. The name is only for the Harpoc ID.
  askName: 'I made you a Harpoc ID! What name shall I put on it?',
  nameFor: 'It’s only for your Harpoc ID, locked in here with your logins.',
  saved: (name: string) => `${name} is all settled in!`,
  updated: 'All updated!',
  offerPlace: (name: string, place: string) => `${name} is home! Shall I build them a new place, ${place}?`,
  builtPlace: (name: string, place: string) => `${name} has moved to ${place}!`,
  // Moving house. A place is full when nobody there is free any more.
  movedTo: (name: string, place: string) => `${name} is now in ${place}.`,
  placeFull: (place: string) => `${place} is full. Nobody there is free to swap places.`,
  townFull: (most: number) => `Your town has all ${most} places it can have. Delete one to build another.`,
  exitDoor: 'That’s the exit door. Hold someone, bring them here and let go. I’ll ask before they leave.',
  dressed: (name: string) => `Looking good, ${name}! Now hold them and drag them to a door.`,
  labEmpty: 'The lab opens when you bring in logins from another app.',
  deleted: (count: number) => (count === 1 ? 'Moved to Recently deleted.' : `${count} moved to Recently deleted.`),
  left: (count: number) => (count === 1 ? 'One character waved goodbye.' : `${count} characters waved goodbye.`),
  restored: (name: string) => `Welcome back, ${name}!`,
  resting: 'Three wrong answers. Back in 60 seconds!',

  leaveTitle: 'Leave without saving?',
  leaveBody: 'What you typed here will be lost.',
  fileTitle: 'Leave the file there?',
  fileBody: 'It shows every password to anyone who opens it.',

  // Pip meets a finger, face or master password he doesn't know. Screen readers hear `plain`.
  who: {
    first: 'WHO ARE YOU!?', hush: '…who are you?', second: 'Hmm. You again.', third: 'Blink twice if you’re really you.',
    plain: 'That one didn’t match. Try again, or use your phone’s PIN.',
    after: 'That didn’t match. Try again, or use your master password.',
    you: 'Oh! It’s YOU! Come in, come in!',
    rest: 'Let’s both take a breath. Try again in 30 seconds.',
    phoneLock: 'Too many tries. Unlock your phone with its PIN first, then come back.',
  },
  stillShut: 'Still locked. I’m here whenever you’re ready.',
  welcomeHome: 'Welcome home, everyone!',
  late: 'Still up? Me too. I’m an owl, what’s your excuse?',
  dizzy: 'Whoa. Which one of you is real?',
  packed: 'My bags are packed. Where’s our backup?',
  unpacked: 'Now I can unpack.',
  restore: {
    cancelled: 'No backup opened. You can try again, or set up Harpoc fresh.',
    wrong: 'That backup stayed shut. It needs the master password you had when you made it.',
    notBackup: 'That file isn’t a Harpoc backup, or it’s damaged. Try another copy.',
    failed: 'I couldn’t finish that. Nothing was changed. Please try again.',
    saved: 'Everyone is home! Open the lock and come in.',
  },
  backAgain: 'Press back again to lock.',
  joined: (name: string) => `One ${name} now, with everything both of them knew.`,

  trustApps: 'Only connect apps you trust with this login.',
  askFirst: 'The first time you sign in, I’ll ask and then remember.',
  badSite: 'That doesn’t look like a website. Try something like example.com.',
  forgetOldTitle: 'Forget the earlier passwords?',
  forgetOldBody: 'Only do this once the new password works in the app or website. I can’t bring them back.',
  questionStopsFill: 'With a secret question, I won’t fill this login in for you. You can still copy it.',
};
