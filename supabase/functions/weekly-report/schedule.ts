export type Frequency = 'off' | 'daily' | 'weekly' | 'biweekly' | 'monthly';

const DAYS = { daily: 1, weekly: 7, biweekly: 14 } as const;

/** Moves a date by one period. A month keeps the day, or uses the month's last day. */
function shift(date: Date, frequency: Exclude<Frequency, 'off'>, direction: 1 | -1): Date {
  const out = new Date(date);
  if (frequency !== 'monthly') {
    out.setUTCDate(out.getUTCDate() + direction * DAYS[frequency]);
    return out;
  }
  out.setUTCDate(1);
  out.setUTCMonth(out.getUTCMonth() + direction);
  const lastDay = new Date(Date.UTC(out.getUTCFullYear(), out.getUTCMonth() + 1, 0)).getUTCDate();
  out.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return out;
}

const dayKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' }).format(date);

/** Compares calendar days, so a job that runs a few seconds early is not a day late. */
export function isDue(
  frequency: Frequency,
  lastSent: Date | null,
  now: Date,
  timeZone: string,
): boolean {
  if (frequency === 'off') return false;
  if (!lastSent) return true;
  const lastDay = new Date(`${dayKey(lastSent, timeZone)}T00:00:00Z`);
  return dayKey(now, timeZone) >= shift(lastDay, frequency, 1).toISOString().slice(0, 10);
}

/** Start of the period for the very first report. */
export const periodStart = (frequency: Frequency, now: Date): Date =>
  shift(now, frequency === 'off' ? 'weekly' : frequency, -1);
