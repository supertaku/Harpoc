import type { QuestionId } from './questions';
import { me } from './pretend';
import type { Demo, Step } from './world';

const album = 'Photo album, ' + me, shop = 'Corner shop, ' + me, email = 'Email, ' + me;
const more = 'Dress up, move and more';
const openList = (say: string): Step => ({ say, tap: 'My logins' });
const pick = (tap: string, say?: string): Step => ({ say, tap });
const settings = (group: string): Step[] => [{ say: 'Tap my picture to open Settings.', tap: 'Settings' }, { say: `Open ${group}.`, tap: group }];
const signIn = (place: 'app' | 'site'): Demo['steps'] => [
  { say: place === 'app' ? 'Here’s an app that wants a password. Tap a box.' : 'Here’s a website. Tap a sign-in box.', tap: 'Username box', then: { card: 'suggest' } },
  { say: 'Tap Fill with Harpoc.', tap: 'Fill with Harpoc', then: { card: 'finger' } },
  { say: 'A quick check that it’s you.', tap: 'Fingerprint', then: { card: place === 'app' ? 'match' : 'choose' } },
];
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
    { say: 'Tap Add.', tap: 'Add' },
    { say: 'What is it for?', type: ['Name', 'Library card'] },
    { say: 'Now your username or email.', tap: 'Use ' + me },
    { say: 'And the password.', type: ['Password', 'Quiet-Fox-71'] },
    { say: 'Tap Save login.', tap: 'Save login' },
    { say: 'Look, someone moved in to keep it safe!', wait: 1500 },
  ] },
  import: { steps: [
    { say: 'Tap Add, then From another app.', tap: 'Add' },
    { tap: 'From another app' },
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
  'notes-in': { steps: [
    { say: 'Copied your notes? Then tap Add.', tap: 'Add' },
    { say: 'Tap Paste my notes.', tap: 'Paste my notes', wait: 1500 },
    { say: 'Three lines each: what it’s for, the username, the password.', wait: 1500 },
    { say: 'Tap Paste what I copied.', tap: 'Paste what I copied', wait: 1200 },
    { say: 'Tap Check my logins.', tap: 'Check my logins', wait: 1300 },
    { say: 'My bank is here already, so I ask which password is right.', tap: 'Keep the one here, My bank', wait: 1300 },
    { say: 'All good? Move the new one in!', tap: 'Move 1 login in', wait: 2400 },
    { say: 'Now delete them from your notes, so only I know them.', wait: 1100 },
  ] },
  find: { steps: [
    { say: 'Tap Find a login.', tap: 'Find a login' },
    { say: 'Type a bit of its name or your email.', type: ['Search name, email or website', 'photo'] },
    { say: 'Tap it, and here they come!', tap: album, wait: 2600 },
  ] },
  copy: { steps: [
    openList('Tap My logins.'),
    { say: 'Tap the copy button beside the login.', tap: 'Copy password for Photo album', then: { toast: 'Password copied. It clears itself in 1 minute.' }, wait: 1300 },
    { say: 'Now go to the app and hold the password box.', then: { at: 'app' } },
    { tap: 'Password box', then: { at: 'app', typed: true } },
    { say: 'Tap Paste, and you’re ready to sign in.', tap: 'Sign in', then: { signedIn: true }, wait: 900 },
  ] },
  see: { steps: [
    openList('Tap My logins.'),
    pick(album, 'Tap the login.'),
    { say: 'Tap the eye. It hides again by itself.', tap: 'Show password', wait: 1700 },
    { say: 'Or tap the eye again to hide it now.', tap: 'Hide password' },
  ] },
  'fill-on': { steps: [
    ...settings('Filling in passwords'),
    { say: 'Tap Choose Harpoc.', tap: 'Choose Harpoc', then: { at: 'phone' } },
    { say: 'On your phone’s page, pick Harpoc.', tap: 'Harpoc', then: { chosen: true }, wait: 900 },
    { say: 'In Chrome, pick Autofill using another service.', then: { at: 'chrome', chosen: false }, wait: 700 },
    { tap: 'Autofill using another service', then: { chosen: true }, wait: 900 },
    { say: 'Come back, and we’re a team!', then: { at: 'fill' }, wait: 1300 },
  ] },
  'fill-app': { start: { at: 'app' }, steps: [
    ...signIn('app'),
    { say: 'Found it! Tap Fill it in.', tap: 'Fill it in', then: { card: undefined, typed: true }, wait: 800 },
    { say: 'All typed. Now sign in.', tap: 'Sign in', then: { signedIn: true }, wait: 900 },
  ] },
  'fill-site': { start: { at: 'site' }, steps: [
    ...signIn('site'),
    { say: 'First time here? Pick the login.', tap: 'Photo album' , then: { card: 'choose' } },
    { say: 'Tap Yes, remember. Next time I’ll know.', tap: 'Yes, remember', then: { card: undefined, typed: true }, wait: 800 },
    { say: 'All typed. Now sign in.', tap: 'Sign in', then: { signedIn: true }, wait: 900 },
  ] },
  'fill-save': { start: { at: 'app', typed: true }, steps: [
    { say: 'Sign in like you always do.', tap: 'Sign in', then: { signedIn: true, card: 'keep' } },
    { say: 'When your phone asks, tap Save.', tap: 'Save', then: { card: 'finger' } },
    { say: 'A quick check that it’s you.', tap: 'Fingerprint', then: { card: 'right' } },
    { say: 'Is it right? Tap Save login.', tap: 'Save login', then: { card: undefined, toast: 'All safe! Photo album now has a home in your town.' }, wait: 1600 },
  ] },
  'fill-why': { start: { at: 'app' }, steps: [
    { say: 'Nothing happened? First, check your settings.', then: { at: 'town' } },
    { tap: 'Settings' },
    { say: 'Open Filling in passwords. Every step should have a tick.', tap: 'Filling in passwords', wait: 1300 },
    { say: 'This one is missing. Tap it and pick Harpoc.', tap: 'Choose Harpoc', then: { at: 'phone' } },
    { tap: 'Harpoc', then: { chosen: true } },
    { say: 'Now try the box again.', then: { at: 'app' } },
    { tap: 'Password box', then: { card: 'suggest' }, wait: 1000 },
    { say: 'Still nothing? That app may not allow it. Copy the password instead.', then: { card: undefined, at: 'logins' } },
    { tap: 'Copy password for Photo album', then: { toast: 'Password copied. It clears itself in 1 minute.' }, wait: 1200 },
  ] },
  'fill-bank': { steps: [
    openList('Some bank apps keep helpers out. Open My logins.'),
    { say: 'Tap the copy button beside your bank.', tap: 'Copy password for My bank', then: { toast: 'Password copied. It clears itself in 1 minute.' }, wait: 1300 },
    { say: 'In the bank app, hold the password box and tap Paste.', then: { at: 'app' } },
    { tap: 'Password box', then: { typed: true }, wait: 1100 },
  ] },
  change: { steps: [
    openList('Changed it in the app already? Now tap My logins.'),
    pick(shop, 'Tap the login.'),
    pick('Edit login', 'Tap Edit login.'),
    { say: 'Type the new password.', type: ['Keeps the old one if empty', 'Brave-Tulip-26'] },
    { say: 'Tap Save changes.', tap: 'Save changes', wait: 1500 },
  ] },
  strong: { steps: [
    { say: 'Adding or editing a login? Look for the wand.', tap: 'Add' },
    pick('Make a strong one for me', 'Tap Make a strong one for me.'),
    { say: 'Don’t like it? Shuffle for another.', tap: 'Make another one', wait: 900 },
    { say: 'Tap Use this password.', tap: 'Use this password', wait: 900 },
    { say: 'You never have to remember it. I will!', wait: 900 },
  ] },
  earlier: { steps: [
    openList('Tap My logins.'),
    pick(email, 'Tap the login.'),
    pick('Earlier passwords (1)', 'Tap Earlier passwords.'),
    { say: 'Tap the eye to see it.', tap: 'Show earlier password 1', wait: 1600 },
  ] },
  details: { steps: [
    openList('Tap My logins.'),
    pick(shop, 'Tap the login.'),
    pick('Edit login', 'Tap Edit login.'),
    { say: 'Type it under Extra details.', type: ['Extra details', 'Member number 0000'] },
    { say: 'Tap Save changes.', tap: 'Save changes', wait: 900 },
    { say: 'It hides like a password. Tap the eye to see it.', tap: 'Show extra details', wait: 1500 },
  ] },
  rename: { steps: [
    openList('Tap My logins.'),
    pick(shop, 'Tap the login.'),
    pick('Edit login', 'Tap Edit login.'),
    { say: 'Type the new name.', type: ['Name', 'Grocery store'] },
    { say: 'Tap Save changes.', tap: 'Save changes', wait: 1400 },
  ] },
  delete: { steps: [
    openList('Tap My logins.'),
    pick(shop, 'Tap the login.'),
    pick(more, 'Tap Dress up, move and more.'),
    { say: 'Tap Delete login.', tap: 'Delete login' },
    { say: 'Sure? Tap Delete.', tap: 'Delete', then: { card: undefined, at: 'town', toast: 'Moved to Recently deleted.' }, wait: 1300 },
    { say: 'Changed your mind? It waits in Recently deleted for 30 days.', wait: 900 },
  ] },
  restore: { steps: [
    openList('Tap My logins.'),
    pick('Recently deleted (1)', 'Go down and tap Recently deleted.'),
    { say: 'Tap the round arrow.', tap: 'Bring back Old forum', wait: 1700 },
    { say: 'Welcome back! Nothing was lost.', wait: 800 },
  ] },
  twins: { start: { twins: true }, steps: [
    openList('Tap My logins.'),
    pick('Password check-up', 'Go down and tap Password check-up.'),
    { say: 'Look, twins! Tap Make them one.', tap: 'Make them one', wait: 1100 },
    { say: 'Tap the password that’s right.', tap: 'Use password 1, Photo album', wait: 1500 },
    { say: 'Now there’s only one, and it knows everything both knew.', wait: 1000 },
  ] },
  note: { steps: [
    { say: 'Tap Add, then Note.', tap: 'Add' },
    { tap: 'Note' },
    { say: 'Give it a name if you like.', type: ['Name', 'Locker at work'] },
    { say: 'Write your note.', type: ['Note', 'Number 12, code 0000'] },
    { say: 'Tap Save note.', tap: 'Save note', wait: 1600 },
  ] },
  secret: { steps: [
    openList('Tap My logins.'),
    pick(shop, 'Tap the login you want to guard.'),
    pick(more, 'Tap Dress up, move and more.'),
    pick('Ask a secret question first', 'Tap Ask a secret question first.'),
    { say: 'Write a question only you can answer.', type: ['Your question', 'My first pet’s name?'] },
    { type: ['Your secret answer', 'mango'] },
    { say: 'Tap Save question.', tap: 'Save question', wait: 1200 },
    { say: 'Now I ask before I show anything.', wait: 900 },
  ] },
  unsecret: { steps: [
    openList('Tap My logins.'),
    pick('Spare key, Private note', 'Tap the login or note.'),
    { say: 'Type your answer.', type: ['Your secret answer', 'mango'] },
    { tap: 'Show note' },
    pick(more, 'Tap Dress up, move and more.'),
    { say: 'Tap Stop asking the secret question.', tap: 'Stop asking the secret question', wait: 1300 },
  ] },
  wifi: { steps: [
    openList('Kept it as a note? Tap My logins.'),
    pick('Wi-Fi at home, Private note', 'Tap the note.'),
    { say: 'Tap the eye and let them read it.', tap: 'Show note', wait: 1700 },
    { say: 'Or tap copy, and paste it in a message.', tap: 'Copy note', then: { toast: 'Note copied. It clears itself in 1 minute.' }, wait: 1300 },
  ] },
  dress: { steps: [
    openList('Tap My logins.'),
    pick(album, 'Tap the login.'),
    pick(more, 'Tap Dress up, move and more.'),
    pick('Clothes', 'Tap Clothes.'),
    { say: 'Pick what you like.', tap: 'Outfit 4', wait: 800 },
    { say: 'Or let me surprise you!', tap: 'Surprise me', wait: 900 },
    { say: 'Happy? Tap Looks good!', tap: 'Looks good!', wait: 1700 },
  ] },
  icon: { steps: [
    openList('Tap My logins.'),
    pick(album, 'Tap the login.'),
    pick('Change icon', 'Tap the little icon beside the character.'),
    pick('Emoji & symbols', 'Pick a group.'),
    { say: 'Pick an icon you like.', tap: '🌻', wait: 700 },
    { say: 'Add a tiny sticker if you want.', tap: 'Heart', wait: 700 },
    { say: 'Tap Use this icon.', tap: 'Use this icon', wait: 1700 },
  ] },
  picture: { steps: [
    openList('Tap My logins, then the login.'),
    pick(album),
    pick('Change icon', 'Tap the little icon beside the character.'),
    { say: 'Tap Use my own picture.', tap: 'Use my own picture', then: { card: 'photos' } },
    { say: 'Choose a photo.', tap: 'Dog photo', then: { card: 'crop' } },
    { say: 'Move it until it fits.', tap: 'Use this picture', then: { card: undefined, photo: true }, wait: 700 },
    { say: 'Tap Use this icon.', tap: 'Use this icon', wait: 1700 },
  ] },
  move: { steps: [
    openList('Tap My logins.'),
    pick(album, 'Tap the login.'),
    pick(more, 'Tap Dress up, move and more.'),
    pick('Move', 'Tap Move.'),
    { say: 'Pick their new place.', tap: 'Picnic park', wait: 1700 },
    { say: 'In town you can also hold someone and drag them.', wait: 900 },
  ] },
  extra: { steps: [
    { say: 'Tap Add, then Characters.', tap: 'Add' },
    { tap: 'Characters' },
    { say: 'How many would you like?', type: ['How many characters', '4'] },
    { say: 'Tap Move them in.', tap: 'Move them in', wait: 2600 },
  ] },
  visit: { steps: [
    { say: 'Tap the name at the top.', tap: 'Places. You’re in Home', wait: 1000 },
    { say: 'Tap a place to go there.', tap: 'Picnic park', wait: 1700 },
    { say: 'You can also walk off the edge of the town.', wait: 900 },
  ] },
  build: { steps: [
    { say: 'Tap Add, then Place.', tap: 'Add' },
    { tap: 'Place', wait: 1000 },
    { say: 'Pick one you like.', tap: 'Café', wait: 700 },
    { say: 'Give it your own name if you want.', type: ['Café', 'Coffee time'] },
    { say: 'Build it!', tap: 'Create place', wait: 1700 },
  ] },
  'place-name': { start: { room: 1 }, steps: [
    { say: 'Go to the place, then tap its name.', tap: 'Places. You’re in Downtown', wait: 900 },
    pick('Rename', 'Tap Rename.'),
    { say: 'Type a new name.', type: ['Name of this place', 'Money street'] },
    { say: 'Tap Save name.', tap: 'Save name', wait: 1200 },
    { say: 'Delete is right beside Rename.', tap: 'Places. You’re in Money street', wait: 600 },
    { say: 'If you delete a place, its logins move to your first one.', tap: 'Delete', then: {}, wait: 900 },
  ] },
  lock: { steps: [
    { say: 'Tap the lock.', tap: 'Lock Harpoc', wait: 1100 },
    { say: 'All shut! I also lock by myself after you leave.', wait: 1100 },
  ] },
  timing: { steps: [
    ...settings('Lock and backup'),
    { say: 'Pick how long I stay open after you leave.', tap: 'Lock after leaving: 1 minute', wait: 900 },
    { say: 'Right away is the safest.', tap: 'Lock after leaving: Right away', wait: 1000 },
  ] },
  fingerprint: { start: { at: 'locked' }, steps: [
    { say: 'Tap the fingerprint button.', tap: 'Open Harpoc', then: { card: 'finger' } },
    { say: 'Touch the fingerprint spot on your phone.', tap: 'Fingerprint', then: { card: undefined, at: 'town' }, wait: 1100 },
    { say: 'You’re in! Not working? Your master password always opens me.', wait: 900 },
  ] },
  forgot: { start: { at: 'locked', chosen: true }, steps: [
    { say: 'Nobody can reset your master password. Not even me.', wait: 700 },
    { say: 'If your fingerprint still opens Harpoc, use it now.', tap: 'Open Harpoc', then: { card: 'finger' } },
    { tap: 'Fingerprint', then: { card: undefined, at: 'town' } },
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
  checkup: { steps: [
    openList('Tap My logins.'),
    pick('Password check-up', 'Go down and tap Password check-up.'),
    { say: 'I look at every password, right here on your phone.', wait: 1400 },
    pick(shop, 'Tap one to fix it.'),
    { say: 'Change it in the app or website first. Then tap Edit login and save the new one.', tap: 'Edit login', wait: 900 },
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
  practise: { steps: [
    ...settings('Lock and backup'),
    { say: 'Tap Practise my master password.', tap: 'Practise my master password' },
    { say: 'Type it from memory, then tap Check.', tap: 'Check', then: { card: undefined }, wait: 1500 },
    { say: 'Can’t remember? Pick a new one while your fingerprint still works.', wait: 900 },
  ] },
  sounds: { steps: [
    ...settings('Sound and look'),
    { say: 'Tap Sounds. Shh!', tap: 'Sounds', then: { sounds: false }, wait: 1300 },
  ] },
  hear: { steps: [
    ...settings('Sound and look'),
    { say: 'Is Sounds on? If the phone keeps me quiet, I say why right here.', wait: 1500 },
    { say: 'Turn the volume up with the buttons on the side.', wait: 1300 },
    { say: 'And check the moon. When it’s on, I whisper.', tap: 'Close', wait: 1200 },
  ] },
  'big-text': { steps: [
    { say: 'Harpoc uses the letter size of your phone.', wait: 1100 },
    { say: 'Open your phone’s Settings and look for Display, then Font size.', wait: 1500 },
    { say: 'Make it bigger, then come back.', tap: 'My logins', wait: 1300 },
  ] },
  movement: { start: { parade: true }, steps: [
    ...settings('Sound and look'),
    { say: 'Tap Movement.', tap: 'Movement', wait: 900 },
    { say: 'Everyone stands still now.', tap: 'Close', wait: 1300 },
  ] },
  quiet: { steps: [
    { say: 'Tap the moon. No sounds, no chatter, slower walks.', tap: 'Quiet Hours', then: { quiet: true, night: true }, wait: 1700 },
    { say: 'Want it every night? It’s in Settings, under Sound and look.', tap: 'Settings' },
    { tap: 'Sound and look', wait: 900 },
  ] },
  sky: { steps: [
    ...settings('Sound and look'),
    { say: 'Go down and tap a time of day.', tap: 'Night', wait: 1700 },
    { say: 'It goes back to your own clock by itself.', wait: 900 },
  ] },
  'hide-icons': { steps: [
    { say: 'See the icons over their heads?', wait: 600 },
    ...settings('Sound and look'),
    { say: 'Tap Icons in town.', tap: 'Icons in town', wait: 900 },
    { say: 'All gone! Nobody can tell who looks after what.', tap: 'Close', wait: 1300 },
  ] },
  'list-first': { steps: [
    ...settings('Sound and look'),
    { say: 'Tap Start with My logins.', tap: 'Start with My logins', wait: 900 },
    { say: 'Next time, Harpoc opens right on your list.', then: { at: 'logins' }, wait: 1300 },
  ] },
};

/** The welcome’s five little pictures. Each loops in about six seconds. */
export const welcome: Demo[] = [
  { steps: [{ wait: 500 }, { then: { coming: 'album', hug: true }, wait: 4600 }] },
  { start: { at: 'add' }, steps: [
    { type: ['Name', 'Library'], wait: 250 }, { type: ['Password', 'Quiet-Fox'], wait: 250 }, { then: { at: 'town', parade: true, toast: 'Everyone moved in!' }, wait: 2800 },
  ] },
  { start: { at: 'logins' }, steps: [{ type: ['Search name, email or website', 'photo'], wait: 400 }, { tap: album, wait: 2300 }] },
  { start: { at: 'app' }, steps: [
    { tap: 'Username box', then: { card: 'suggest' }, wait: 400 }, { tap: 'Fill with Harpoc', then: { card: 'match' }, wait: 700 },
    { tap: 'Fill it in', then: { card: undefined, typed: true }, wait: 900 }, { tap: 'Sign in', then: { signedIn: true }, wait: 900 },
  ] },
  { start: { at: 'locked', card: 'master' }, steps: [
    { tap: 'Continue', then: { card: 'finger' }, wait: 700 }, { tap: 'Fingerprint', then: { card: undefined, at: 'settings', group: 'safety' }, wait: 700 },
    { tap: 'Back up now', then: { toast: 'All backed up!' }, wait: 1500 },
  ] },
];
