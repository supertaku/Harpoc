/** The buttons of the menu, on a quarter of a circle: straight up, slanting, and straight to the left. */
export const fan = [
  { to: 'town', label: 'Town', icon: 'map', angle: 90 },
  { to: 'logins', label: 'My logins', icon: 'list', angle: 135 },
  { to: 'add', label: 'Add', icon: 'add', angle: 180 },
] as const;
export type Stop = (typeof fan)[number]['to'];

export const hub = 72, petal = 80;
/** From the middle of the menu button to the middle of the others. Far enough that they never touch each other. */
export const reach = 130;

/** Where something on the fan is, seen from the middle of the button. */
export function onFan(angle: number, distance?: number) {
  'worklet';
  const far = distance ?? reach;
  const a = (angle * Math.PI) / 180;
  return { x: Math.cos(a) * far, y: -Math.sin(a) * far };
}

/** Which button a finger points at. Only the direction counts, so a short or a long swipe both work. */
export function aimed(dx: number, dy: number): number | undefined {
  if (Math.hypot(dx, dy) < hub * 0.62) return undefined;
  const angle = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
  if (angle < 58 || angle > 212) return undefined;
  const off = fan.map((stop) => Math.abs(stop.angle - angle));
  return off.indexOf(Math.min(...off));
}
