// Native Android reports the acceleration opposing gravity. Ignore small hand tremors.
export function slideOffset(x: number, android: boolean) {
  if (!Number.isFinite(x)) return 0;
  const amount = Math.max(0, Math.min(1, (Math.abs(x) - 0.09) / 0.53));
  return (android ? -1 : 1) * Math.sign(x) * amount * 54;
}
