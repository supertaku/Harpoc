import type { Aim, LabDoor } from './labDoors';

export type LabMoment = {
  /** How many logins still wait here. */
  left: number;
  picked: boolean;
  /** Somebody is in the air, over this door. */
  carrying: boolean;
  over: Aim;
  doors: readonly LabDoor[];
};
/** What Pip says in the lab, most fitting first. Never a login's name, only what to do next. */
export function labTips({ left, picked, carrying, over, doors }: LabMoment): string[] {
  if (carrying) {
    if (over === 'exit') return ['That’s the way out. I’ll ask you first.'];
    const door = over && doors[over.door];
    if (!door) return ['Now find their door!'];
    return [door.room === undefined ? 'Let go, and we build them a new place!' : door.free ? `Let go, and they move to ${door.name}!` : `${door.name} is full. Try another door!`];
  }
  if (!left) return ['Everyone found a home. Nice work!', 'New logins from other apps will wait right here.'];
  const full = doors.find(({ room, free }) => room !== undefined && !free), build = doors.some(({ room }) => room === undefined);
  return [
    ...(picked ? ['Good pick! Now hold them and drag them to a door.'] : []),
    ...(left <= 5 ? [left === 1 ? 'Only one left. You’re almost done!' : `Only ${left} left. You’re almost done!`] : []),
    'Tap someone to see their login and dress them up.',
    'Hold someone, then drag them to a door.',
    'Each door shows the place behind it.',
    ...(full ? [`${full.name} is full. Nobody there is free to swap.`] : []),
    'Same app, same corner. That’s how I sort them!',
    ...(build ? ['Need more room? The last door builds a new place.'] : []),
    'Don’t need one? Drop them at the exit, bottom left.',
  ];
}
