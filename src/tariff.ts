const MINUTE_MS = 60_000;

export interface TariffState {
  /** True during a weekday peak window (UTC). */
  isPeak: boolean;
  /** Whole minutes left until the current tariff window ends. */
  remainingMinutes: number;
  /** Fraction (1..0) of the current window still remaining. */
  remainingRatio: number;
  /** True when 15 minutes or less are left in the current window. */
  isEndingSoon: boolean;
}

/** Peak window: Mon–Fri UTC, 01:00–04:00 and 06:00–10:00. */
function isPeakMs(ms: number): boolean {
  const date = new Date(ms);
  const day = date.getUTCDay();
  if (day === 0 || day === 6) return false;
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  return (minutes >= 60 && minutes < 240) || (minutes >= 360 && minutes < 600);
}

export function getTariffState(now: Date): TariffState {
  const ms = now.getTime();
  const minuteStart = Math.floor(ms / MINUTE_MS) * MINUTE_MS;
  const peak = isPeakMs(minuteStart);

  // Boundaries are minute-aligned, so minute steps find the exact window edges.
  let next = minuteStart + MINUTE_MS;
  while (isPeakMs(next) === peak) next += MINUTE_MS;
  let prev = minuteStart - MINUTE_MS;
  while (isPeakMs(prev) === peak) prev -= MINUTE_MS;

  const windowStart = prev + MINUTE_MS;
  const windowEnd = next;
  const remainingMs = windowEnd - ms;

  return {
    isPeak: peak,
    remainingMinutes: Math.max(0, Math.floor(remainingMs / MINUTE_MS)),
    remainingRatio: Math.min(1, Math.max(0, remainingMs / (windowEnd - windowStart))),
    isEndingSoon: remainingMs <= 15 * MINUTE_MS,
  };
}
