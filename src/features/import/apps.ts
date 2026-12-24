// Where people's passwords are now, and how to get them out as a file. Menu names as shown in English.
export type Source = { id: string; name: string; mark: string; steps: string[]; phone: boolean };

export const sources: Source[] = [
  { id: 'google', name: 'Google or Chrome', mark: '🔵', phone: true, steps: [
    'Open Chrome and tap the three dots, then Settings.',
    'Tap Google Password Manager, then the gear.',
    'Tap Export passwords and use your screen lock.',
    'Save the file in Downloads, then come back here.',
  ] },
  { id: 'bitwarden', name: 'Bitwarden', mark: '🛡️', phone: true, steps: [
    'Open Bitwarden and tap Settings, then Vault.',
    'Tap Export vault. Choose .csv as the file format.',
    'Type your Bitwarden master password and save the file.',
    'Come back here.',
  ] },
  { id: 'firefox', name: 'Firefox', mark: '🦊', phone: false, steps: [
    'On your computer, open the Firefox menu, then Passwords.',
    'Click the three dots, then Export passwords.',
    'Move the file to this phone with a USB cable, then come back here.',
  ] },
  { id: 'apple', name: 'iPhone or Mac', mark: '🍎', phone: false, steps: [
    'On your Mac, open the Passwords app.',
    'In the File menu, choose Export All Passwords to File.',
    'Move the file to this phone with a USB cable, then come back here.',
  ] },
  { id: 'other', name: 'Another app', mark: '📦', phone: true, steps: [
    'Open that app’s settings and look for Export.',
    'If it asks what kind of file, choose CSV. A locked file won’t open here.',
    'Save it on this phone, then come back here.',
  ] },
];
