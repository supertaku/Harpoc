import type { TownGlyph } from '../../ui/TownIcon';

/** The page in Harpoc that "Show me" opens. `fill` and `safety` are groups in Settings; `search` is My logins with the search box ready. */
export type Show = 'add' | 'lab' | 'search' | 'import' | 'paste' | 'fill' | 'safety';

// Only what the screens can't explain by themselves. Anything a labelled button already says stays out.
export const groups = [
  { id: 'start', title: 'Start here', icon: 'home' },
  { id: 'safe', title: 'Staying safe', icon: 'lock' },
] as const satisfies readonly { id: string; title: string; icon: TownGlyph }[];
export type GroupId = (typeof groups)[number]['id'];

export type Question = {
  id: string;
  group: GroupId;
  question: string;
  steps: readonly string[];
  // Other ways people ask for this.
  words: readonly string[];
  show: Show;
};

export const questions = [
  // Start here
  { id: 'add', group: 'start', question: 'How do I add a login?', show: 'add',
    steps: ['Tap Pip’s face in the corner, then Add.', 'Type what it’s for, your username and your password. If I spot its app on your phone, tap it and I’ll fill this in there.',
      'Tap Save login. Someone moves in to look after it!'],
    words: ['new account', 'save password', 'store', 'put in', 'create login', 'first', 'write down'] },
  { id: 'import', group: 'start', question: 'How do I bring passwords from another app?', show: 'import',
    steps: ['Tap Pip’s face in the corner, then Add, then Many at once.', 'Pick the app you use now. I’ll show what to tap there.', 'Choose the file it makes, check the list and move them in. They wait together in New arrivals.',
      'Delete that file, then make a backup.'],
    words: ['google', 'chrome', 'bitwarden', 'firefox', 'iphone', 'apple', 'lastpass', 'transfer', 'import', 'switch', 'all my passwords', 'many at once', 'move from'] },
  { id: 'notes-in', group: 'start', question: 'How do I paste passwords from my notes?', show: 'paste',
    steps: ['In your notes, write three lines for each login: what it’s for, the username, then the password. Copy it all.', 'In Harpoc, tap Pip’s face in the corner, then Add, then Many at once, then My notes. Tap Paste what I copied.',
      'Tap Check my logins. The eye shows a password, so you can be sure. Then move them in. I tell you when one is here already.', 'Delete them from your notes, and from its bin too.'],
    words: ['paste my notes', 'from notes', 'notepad', 'keep notes', 'google keep', 'samsung notes', 'written down', 'copy and paste', 'list of passwords', 'notes app'] },
  { id: 'sort', group: 'start', question: 'How do I sort my new logins?', show: 'lab',
    steps: ['Everyone you bring in waits in New arrivals, next to the others from the same app. Tap one to see the login and dress them up.',
      'Hold them and drag them to a door. Each door shows the place behind it.', 'They take over from a free character there. Nobody free? That place is full, so pick another door or build a new place.',
      'Don’t need one any more? Drop them at the exit door. I always ask first.'],
    words: ['lab', 'new arrivals', 'move', 'doors', 'portal', 'drag', 'organize', 'tidy up', 'full', 'too many', 'groups', 'dress up', 'another place', 'get rid of'] },
  { id: 'find', group: 'start', question: 'How do I find a login?', show: 'search',
    steps: ['Tap Pip’s face in the corner, then My logins. Quicker: hold it, slide to My logins and let go.', 'Type part of its name or your email.', 'Tap it, and it comes running!'],
    words: ['search', 'look for', 'where is', 'too many logins', 'lost login', 'call over', 'can’t see', 'list'] },
  { id: 'fill-on', group: 'start', question: 'How do I turn on filling?', show: 'fill',
    steps: ['Tap Pip at the top to open Settings, then Filling in passwords.', 'Tap Choose Harpoc and pick Harpoc on your phone’s page.', 'Come back. In Chrome, turn on “Autofill using another service” too.'],
    words: ['set up', 'enable', 'automatic', 'auto', 'type for me', 'chrome', 'google keeps asking', 'not working', 'won’t fill', 'doesn’t pop up', 'doesn’t suggest', 'website', 'app'] },
  // Staying safe
  { id: 'forgot', group: 'safe', question: 'What if I forget my master password?', show: 'safety',
    steps: ['Nobody can reset it, not even me. Write it on paper and keep it somewhere safe.',
      'Already forgot? Your fingerprint or phone lock still opens Harpoc. Don’t remove the app or change your phone’s lock.',
      'Open Settings, then Lock and backup. Practise it, pick a new one or print a reminder sheet to fill in by hand.'],
    words: ['forgot', 'forgotten', 'lost password', 'reset', 'can’t remember', 'locked out', 'can’t open', 'recover'] },
  { id: 'backup', group: 'safe', question: 'How do I make a backup?', show: 'safety',
    steps: ['Tap Pip at the top to open Settings, then Lock and backup.', 'Tap Back up now and type your master password.', 'Choose where to keep it. Put a copy somewhere off this phone too.'],
    words: ['save a copy', 'save everything', 'computer', 'usb', 'cloud', 'safe copy', 'spare'] },
  { id: 'use-backup', group: 'safe', question: 'How do I use a backup?', show: 'safety',
    steps: ['In Settings, open Lock and backup, then tap Bring in a backup.', 'Choose the backup file.', 'Type the master password you had when you made it, then tap Bring it in. It replaces what’s here now.'],
    words: ['restore', 'open backup', 'load', 'get everything back', 'reinstall', 'removed the app'] },
  { id: 'new-phone', group: 'safe', question: 'How do I move to a new phone?', show: 'safety',
    steps: ['On your old phone, make a backup and move that file to the new phone.', 'Put Harpoc on the new phone and open it. Tap I have a backup.', 'Choose the file and type your master password.', 'Check that everyone came along before you clear the old phone.'],
    words: ['change phone', 'switch phone', 'transfer', 'upgrade', 'bought a phone', 'another phone', 'new device', 'second phone'] },
  { id: 'lost-phone', group: 'safe', question: 'What if I lose my phone?', show: 'safety',
    steps: ['Your logins stay locked. A finder needs your phone lock or your master password.', 'Got a backup? On your next phone, open Harpoc and tap I have a backup. Everyone is home again.', 'No backup means no copy anywhere, so make one today and keep it off this phone.'],
    words: ['stolen', 'theft', 'missing phone', 'broke my phone', 'broken phone', 'lost'] },
  { id: 'trusted', group: 'safe', question: 'Can someone I trust help in an emergency?', show: 'safety',
    steps: ['Make a backup and give them a copy to keep. It stays locked.', 'Tap Print a reminder sheet and fill it in by hand.', 'Keep the sheet somewhere safe, away from the backup. Only both together open your logins.'],
    words: ['family', 'husband', 'wife', 'children', 'emergency', 'if I die', 'will', 'hospital', 'give access', 'share', 'trusted person'] },
  { id: 'take-out', group: 'safe', question: 'Can I take my logins out?', show: 'safety',
    steps: ['In Settings, open Lock and backup, then tap Take my logins out.', 'Tap Make the file, type your master password and choose where to save the file.', 'Careful: anyone with that file can read every password. Delete it as soon as you’re done.'],
    words: ['export', 'leave harpoc', 'another app', 'file', 'download', 'print', 'move away', 'stop using', 'another password manager'] },
  { id: 'is-safe', group: 'safe', question: 'Is Harpoc safe?', show: 'safety',
    steps: ['Your logins stay on this phone, scrambled. Harpoc has no internet access, so it can’t send them anywhere.', 'Only your fingerprint, phone lock or master password opens them. Nobody else can, not even us.',
      'The weak spots are outside: keep your phone updated, and never tell anyone your master password.', 'Make a backup. If this phone breaks, that file is the only other copy.'],
    words: ['can hackers see', 'hacker', 'hacked', 'who can see my passwords', 'trust', 'secure', 'safe to use', 'online', 'steal', 'spy', 'privacy'] },
] as const satisfies readonly Question[];
export type QuestionId = (typeof questions)[number]['id'];

export const mostAsked: readonly QuestionId[] = ['add', 'fill-on', 'forgot', 'backup', 'new-phone'];
export const questionBy = (id: QuestionId): Question => questions.find((item) => item.id === id)!;
