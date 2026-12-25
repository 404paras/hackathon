/**
 * Returns today's date in `YYYY-MM-DD` format (IST / UTC+5:30 friendly).
 */
export function getTodayDateString(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  return ist.toISOString().slice(0, 10);
}

/**
 * Computes whether `previousDate` (`YYYY-MM-DD`) is strictly yesterday relative to `today`.
 */
export function isYesterday(previousDate: string | null, today: string): boolean {
  if (!previousDate) return false;
  const prev = new Date(`${previousDate}T00:00:00Z`).getTime();
  const curr = new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = Math.round((curr - prev) / (24 * 60 * 60 * 1000));
  return diffDays === 1;
}
