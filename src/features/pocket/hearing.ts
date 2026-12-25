export type Heard = { ringer: string; volume: number; resting: boolean };

// The switch says On, yet nothing is heard. Say why, instead of leaving people guessing.
export function whySilent(heard: Heard | null | undefined, onVibrate: boolean) {
  if (!heard) return '';
  // Android calls the phone silent during Do Not Disturb, so that comes first.
  if (heard.resting) return 'Do Not Disturb is on, so I’m quiet too.';
  if (heard.ringer === 'silent') return 'Your phone is on silent, so I’m quiet too.';
  if (heard.ringer === 'vibrate' && !onVibrate) return 'Your phone is on vibrate, so I’m quiet too.';
  if (!heard.volume) return 'Your media volume is at zero. Press the volume button on the side of your phone.';
  if (heard.volume < 0.2) return 'Your media volume is very low. Press the volume button on the side of your phone.';
  return '';
}
