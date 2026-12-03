export const SCAN_COOLDOWN_OPTIONS = [5, 15, 30, 60, 120, 240, 1440] as const;

export function cooldownLabel(minutes: number): string {
  if (minutes === 1440) return "1 day";
  if (minutes >= 60 && minutes % 60 === 0) {
    const hours = minutes / 60;
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  return `${minutes} minutes`;
}
