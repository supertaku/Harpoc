import type { QuestionId } from './questions';
import { me } from './pretend';
import type { Demo, Step } from './world';

const album = 'Photo album, ' + me;
const settings = (group: string): Step[] => [{ say: 'Tap me at the top to open Settings.', tap: 'Settings' }, { say: `Open ${group}.`, tap: group }];
const backUp: Step[] = [
  { say: 'Tap Back up now.', tap: 'Back up now' },
  { say: 'Type your master password.', tap: 'Continue', then: { card: 'folder' } },
  { say: 'Choose where to keep it.', tap: 'Save here', then: { card: undefined }, wait: 1400 },
];
const bringBack: Step[] = [
  { say: 'Tap Bring in a backup.', tap: 'Bring in a backup', then: { card: 'backups' } },
  { say: 'Choose the backup file.', tap: 'Harpoc backup', then: { card: 'restore' } },
  { say: 'Type the master password you had back then.', tap: 'Open', then: { card: 'nudge' } },
];

const startFrom: Step[] = [
  { say: 'Tap I have a backup.', tap: 'I have a backup', then: { card: 'backups' } },
  { say: 'Choose the backup file.', tap: 'Harpoc backup', then: { card: 'restore' } },
  { say: 'Type the master password you had back then.', tap: 'Open', then: { card: 'finger' } },
  { say: 'And check your phone lock once.', tap: 'Fingerprint', then: { card: undefined } },
];

/** What the finger does for each question. Buttons are found by the names screen readers use, so a changed screen breaks a test and not a lesson. */
export const demos: Record<QuestionId, Demo> = {
  add: { steps: [
    { say: 'Tap my face in the corner, then Add.', tap: 'Menu', wait: 700 },
    { tap: 'Add' },
    { say: 'What is it for?', type: ['Name', 'Library card'] },
    { say: 'You have its app! Tap it, and I’ll fill this in there.', tap: 'Connect Library card' },
    { say: 'Now your username or email.', type: ['Username, email or phone', me] },
    { say: 'And the password.', type: ['Password', 'Quiet-Fox-71'] },
    { say: 'Tap Save login.', tap: 'Save login' },
    { say: 'Look, someone moved in to keep it safe!', wait: 1500 },
  ] },
  import: { steps: [
    { say: 'Tap my face in the corner, then Add.', tap: 'Menu', wait: 700 },
    { tap: 'Add' },
    { say: 'Tap Many at once.', tap: 'Many at once' },
    { say: 'Pick the app you use now.', tap: 'Google or Chrome', wait: 900 },
    { say: 'Follow these steps in that app. It makes a file with your passwords.', then: { at: 'google' }, wait: 900 },
    { say: 'In Google’s app, tap Export passwords.', tap: 'Export passwords', then: { at: 'import' }, wait: 250 },
    { say: 'Back in Harpoc, pick the app again and choose the file.', tap: 'Google or Chrome' },
    { tap: 'Choose the file' },
    { tap: 'Passwords from Google', then: { card: undefined }, wait: 900 },
    { say: 'Check the list. A tick means they’re coming.', tap: 'Ready to move in, 6', wait: 1100 },
    { say: 'All good? Move them in!', tap: 'Move 6 logins in', wait: 2600 },
    { say: 'That file shows every password, so delete it.', tap: 'Delete the file', wait: 900 },
    { say: 'Last thing: make a backup.', tap: 'Make a backup now' },
  ] },
  sort: { start: { at: 'lab' }, steps: [
    { say: 'Everyone you bring in waits in my lab, next to the others from the same app.', wait: 700 },
    { say: 'Tap someone to see their login.', tap: 'Spotify', wait: 900 },
    { say: 'Dress them up, so you know them anywhere.', tap: 'Dress up', then: { at: 'lab', dressed: true }, wait: 1500 },
    { say: 'Now hold them…', tap: 'Spotify', then: { held: true }, wait: 500 },
    { say: '…and drag them to a door. It shows the place behind it.', tap: 'Downtown door', wait: 1600 },
    { say: 'They took over from a free character there. Nobody free? Then that place is full.', wait: 900 },
    { say: 'Don’t need someone? Drop them at the exit door. I always ask first.', then: { low: true }, wait: 1900 },
  ] },
  'notes-in': { steps: [
    { say: 'Copied your notes? Then tap my face in the corner, then Add.', tap: 'Menu', wait: 700 },
    { tap: 'Add' },
    { say: 'Tap Many at once, then My notes.', tap: 'Many at once' },
    { tap: 'My notes', wait: 1500 },
    { say: 'Three lines each: what it’s for, the username, the password.', wait: 1500 },
    { say: 'Tap Paste what I copied.', tap: 'Paste what I copied', wait: 1200 },
    { say: 'Tap Check my logins.', tap: 'Check my logins', wait: 1300 },
    { say: 'My bank is here already, so I ask which password is right.', tap: 'Keep the one here, My bank', wait: 1300 },
    { say: 'All good? Move the new one in!', tap: 'Move 1 login in', wait: 2400 },
    { say: 'Now delete them from your notes, so only I know them.', wait: 1100 },
  ] },
  find: { steps: [
    { say: 'Tap my face in the corner, then My logins.', tap: 'Menu', wait: 700 },
    { tap: 'My logins' },
    { say: 'Type a bit of its name or your email.', type: ['Search name, email or website', 'photo'] },
    { say: 'Tap it, and here they come!', tap: album, wait: 2600 },
  ] },
  'fill-on': { steps: [
    ...settings('Filling in passwords'),
    { say: 'Tap Choose Harpoc.', tap: 'Choose Harpoc', then: { at: 'phone' } },
    { say: 'On your phone’s page, pick Harpoc.', tap: 'Harpoc', then: { chosen: true }, wait: 900 },
    { say: 'In Chrome, pick Autofill using another service.', then: { at: 'chrome', chosen: false }, wait: 700 },
    { tap: 'Autofill using another service', then: { chosen: true }, wait: 900 },
    { say: 'Come back, and we’re a team!', then: { at: 'fill' }, wait: 1300 },
  ] },
  forgot: { start: { at: 'locked', chosen: true }, steps: [
    { say: 'Nobody can reset your master password. Not even me.', wait: 700 },
    { say: 'If your fingerprint still opens Harpoc, use it now.', tap: 'Open Harpoc', then: { card: 'finger' } },
    { tap: 'Fingerprint', then: { card: undefined, at: 'town' } },
    { say: 'Tap my face in the corner, then My logins.', tap: 'Menu', wait: 700 },
    { say: 'Your logins are here. Write down the ones you need most.', tap: 'My logins', wait: 1100 },
    { say: 'Remember it? Write it on paper and keep it at home.', wait: 900 },
  ] },
  backup: { steps: [
    ...settings('Lock and backup'),
    ...backUp,
    { say: 'Done! Keep a copy somewhere off this phone too.', wait: 900 },
  ] },
  'use-backup': { steps: [
    ...settings('Lock and backup'),
    ...bringBack,
    { say: 'This replaces what’s here now. Tap Bring it in.', tap: 'Bring it in', then: { card: undefined, at: 'town', parade: true, toast: 'Welcome home, everyone!' }, wait: 2400 },
  ] },
  'new-phone': { start: { at: 'settings', group: 'safety' }, steps: [
    { say: 'On your old phone, tap Back up now.', tap: 'Back up now' },
    { say: 'Type your master password and pick a memory card, or send the file to your new phone.', tap: 'Continue', then: { card: 'folder' } },
    { tap: 'Save here', then: { card: undefined }, wait: 1300 },
    { say: 'On the new phone, open Harpoc.', then: { at: 'newPhone' }, wait: 400 },
    { tap: 'Harpoc', then: { at: 'locked', brandNew: true } },
    ...startFrom,
    { say: 'And everyone comes along!', then: { card: undefined, at: 'town', parade: true, toast: 'Welcome home, everyone!' }, wait: 2400 },
  ] },
  'lost-phone': { start: { at: 'locked' }, steps: [
    { say: 'Whoever finds your phone sees only this lock.', wait: 900 },
    { say: 'Got a new phone? Open Harpoc there.', then: { at: 'locked', brandNew: true }, wait: 700 },
    ...startFrom,
    { say: 'Everyone’s home! No backup yet? Make one today.', then: { card: undefined, at: 'town', parade: true, toast: 'Welcome home, everyone!' }, wait: 2400 },
  ] },
  trusted: { start: { at: 'settings', group: 'safety' }, steps: [
    { say: 'First, tap Back up now. That file stays locked.', tap: 'Back up now' },
    { say: 'Type your master password.', tap: 'Continue', then: { card: 'folder' } },
    { say: 'Save it where the person you trust can keep it.', tap: 'Save here', then: { card: undefined }, wait: 1300 },
    { say: 'Then print a reminder sheet, fill it in by hand and keep it apart from the backup.', wait: 2600 },
  ] },
  'is-safe': { start: { at: 'locked' }, steps: [
    { say: 'Everything stays on this phone. I have no internet.', wait: 1400 },
    { say: 'Only your fingerprint, phone lock or master password opens me.', tap: 'Open Harpoc', then: { card: 'finger' } },
    { tap: 'Fingerprint', then: { card: undefined, at: 'settings', group: 'safety' }, wait: 700 },
    { say: 'Make a backup too. It’s locked just as tightly.', tap: 'Back up now', then: { toast: 'All backed up!' }, wait: 1400 },
  ] },
  'take-out': { steps: [
    ...settings('Lock and backup'),
    { say: 'Tap Take my logins out.', tap: 'Take my logins out', then: { card: 'out' } },
    { say: 'It makes a file. Tap Make the file.', tap: 'Make the file', then: { card: 'master' } },
    { say: 'Type your master password.', tap: 'Continue', then: { card: 'folder' } },
    { say: 'Choose where to save the file.', tap: 'Save here', then: { card: undefined, toast: 'The file is ready.' }, wait: 1000 },
    { say: 'Careful! Anyone with that file can read every password. Delete it when you’re done.', wait: 900 },
  ] },
};

/** The welcome’s five little pictures. Each starts where people really start, and loops in under ten seconds. */
export const welcome: Demo[] = [
  { steps: [{ wait: 500 }, { then: { coming: 'album', hug: true }, wait: 4600 }] },
  { steps: [
    { wait: 300 }, { tap: 'Menu', wait: 600 }, { tap: 'Add', wait: 500 },
    { type: ['Name', 'Library'], wait: 250 }, { type: ['Password', 'Quiet-Fox'], wait: 250 }, { then: { at: 'town', parade: true, toast: 'Everyone moved in!' }, wait: 2800 },
  ] },
  { steps: [
    { wait: 300 }, { tap: 'Menu', wait: 600 }, { tap: 'My logins', wait: 500 },
    { type: ['Search name, email or website', 'photo'], wait: 400 }, { tap: album, wait: 2300 },
  ] },
  { start: { at: 'app' }, steps: [
    { tap: 'Username box', then: { card: 'suggest' }, wait: 400 }, { tap: 'Fill with Harpoc', then: { card: 'check' }, wait: 900 },
    { tap: 'Fingerprint', then: { card: undefined, typed: true }, wait: 900 }, { tap: 'Sign in', then: { signedIn: true }, wait: 900 },
  ] },
  { start: { at: 'locked', card: 'master' }, steps: [
    { tap: 'Continue', then: { card: 'finger' }, wait: 700 }, { tap: 'Fingerprint', then: { card: undefined, at: 'settings', group: 'safety' }, wait: 700 },
    { tap: 'Back up now', then: { toast: 'All backed up!' }, wait: 1500 },
  ] },
];
