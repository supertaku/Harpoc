import type { ids } from './pretend';

// What a lesson's little phone is showing.
export type Place =
  | 'town' | 'locked' | 'logins' | 'detail' | 'add' | 'memory' | 'populate' | 'create' | 'spaces' | 'rename' | 'move' | 'icon' | 'clothes'
  | 'bin' | 'settings' | 'fill' | 'checkup' | 'import' | 'google' | 'app' | 'site' | 'phone' | 'chrome' | 'newPhone';
export type Card =
  | 'master' | 'practice' | 'finger' | 'out' | 'folder' | 'pick' | 'backups' | 'restore' | 'delete' | 'photos' | 'crop' | 'suggest' | 'match' | 'choose' | 'keep' | 'right' | 'nudge';

export type World = {
  at: Place;
  card?: Card;
  toast?: string;
  who: keyof typeof ids | number;
  // Someone running to the glowing circle, or moving in.
  coming?: keyof typeof ids | number;
  hug?: boolean;
  room: number;
  // Several people walking in together.
  parade?: boolean;
  // The very first screen, on a new phone.
  brandNew?: boolean;
  // Someone saved twice, for the lesson about twins.
  twins?: boolean;
  // Bring passwords in, on the page for notes.
  pasting?: boolean;
  typed?: boolean;
  signedIn?: boolean;
  chosen?: boolean;
  group?: 'safety' | 'look';
  sounds: boolean;
  movement: boolean;
  icons: boolean;
  quiet: boolean;
  night?: boolean;
  list?: boolean;
  after: string;
  look: number;
  photo?: boolean;
};
export const fresh: World = { at: 'town', who: 'email', room: 0, sounds: true, movement: true, icons: true, quiet: false, after: '5 minutes', look: 0 };

export type Step = {
  // Pip's words. They stay up until he says something else.
  say?: string;
  // Milliseconds to look around afterwards.
  wait?: number;
  // Presses the real button with this name. With `then`, it is only pointed at and the picture changes instead.
  tap?: string;
  type?: [box: string, text: string];
  then?: Partial<World>;
};
export type Demo = { start?: Partial<World>; steps: Step[] };
