// Minutes on the device's local clock. No location or account data.
export type QuietPlan = { scheduled: boolean; start: number; end: number; manual: boolean; until?: number };
export const defaultPlan: QuietPlan = { scheduled: false, start: 22 * 60, end: 7 * 60, manual: false };

export function readPlan(raw: string): QuietPlan {
  try {
    const p = JSON.parse(raw);
    const minute = (value: number) => Number.isInteger(value) && value >= 0 && value < 1440;
    if (
      typeof p.scheduled === 'boolean' &&
      typeof p.manual === 'boolean' &&
      minute(p.start) &&
      minute(p.end) &&
      p.start !== p.end &&
      (p.until === undefined || Number.isFinite(p.until))
    )
      return p;
  } catch {}
  return defaultPlan;
}
export function activeAt(plan: QuietPlan, now: Date) {
  if (!plan.scheduled || (plan.until ?? 0) > now.getTime()) return plan.manual;
  const t = now.getHours() * 60 + now.getMinutes();
  return plan.start < plan.end ? t >= plan.start && t < plan.end : t >= plan.start || t < plan.end;
}
export function toggleNow(plan: QuietPlan, now: Date): QuietPlan {
  const manual = !activeAt(plan, now);
  if (!plan.scheduled) return { ...plan, manual };
  if ((plan.until ?? 0) > now.getTime()) return { ...plan, until: undefined };
  const boundary = new Date(now);
  boundary.setHours(0, manual ? plan.start : plan.end, 0, 0);
  if (boundary <= now) boundary.setDate(boundary.getDate() + 1);
  return { ...plan, manual, until: boundary.getTime() };
}
export function shiftTime(plan: QuietPlan, field: 'start' | 'end', delta: number): QuietPlan {
  const other = field === 'start' ? plan.end : plan.start;
  const shifted = (plan[field] + delta + 1440) % 1440;
  return {
    ...plan,
    until: undefined,
    [field]: shifted === other ? (shifted + delta + 1440) % 1440 : shifted,
  };
}
export function clockText(t: number) {
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}
