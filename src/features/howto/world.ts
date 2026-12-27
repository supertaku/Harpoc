import type { ids } from './pretend';

// What a lesson's little phone is showing.
export type Place =
  | 'town' | 'lab' | 'locked' | 'logins' | 'detail' | 'add' | 'settings' | 'fill' | 'import' | 'google' | 'app' | 'phone' | 'chrome' | 'newPhone';
export type Card = 'master' | 'finger' | 'out' | 'folder' | 'pick' | 'backups' | 'restore' | 'suggest' | 'check' | 'nudge';

export type World = {
  at: Place;
  card?: Card;
  toast?: string;
  who: keyof typeof ids | number;
  // Someone running to their spot, or moving in.
  coming?: keyof typeof ids | number;
  hug?: boolean;
  room: number;
  // Several people walking in together.
  parade?: boolean;
  // The very first screen, on a new phone.
  brandNew?: boolean;
  // Many at once, on the page for notes.
  typed?: boolean;
  signedIn?: boolean;
  chosen?: boolean;
  group?: 'safety';
  // In the lab: whoever was looked at last wears something new, or is carried by the finger.
  dressed?: boolean;
  held?: boolean;
  // Rolled down to the exit door.
  low?: boolean;
};
export const fresh: World = { at: 'town', who: 'email', room: 0 };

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
