export type Period = 'morning' | 'afternoon' | 'sunset' | 'evening';
// Local wall time, including changes to timezone or daylight saving, without location access.
export function periodAt(hour: number): Period {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19) return 'sunset';
  return 'evening';
}
export const daylight: Record<Period, string[]> = {
  morning: ['#FFF5B43D', '#FFF0A20C', '#51AEB51B'],
  afternoon: ['#FFFAE212', '#FFFFFF00', '#10738D0E'],
  sunset: ['#FF996E5C', '#E76C4639', '#5537744F'],
  evening: ['#1E316E9A', '#1C2B5CA8', '#101C53B5'],
};
