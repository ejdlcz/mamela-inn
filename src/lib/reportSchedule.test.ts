import { describe, expect, it } from 'vitest';
import { isDue } from '../../supabase/functions/weekly-report/schedule';

const at = (s: string) => new Date(`${s}+08:00`);
const tz = 'Asia/Manila';

describe('report schedule', () => {
  it('waits for the full period', () => {
    const last = at('2027-01-04T09:00:05');
    expect(isDue('weekly', last, at('2027-01-10T09:00:00'), tz)).toBe(false);
    expect(isDue('weekly', last, at('2027-01-11T09:00:00'), tz)).toBe(true);
    expect(isDue('biweekly', last, at('2027-01-11T09:00:00'), tz)).toBe(false);
  });
  it('handles short months', () => {
    const last = at('2027-01-31T09:00:00');
    expect(isDue('monthly', last, at('2027-02-27T09:00:00'), tz)).toBe(false);
    expect(isDue('monthly', last, at('2027-02-28T09:00:00'), tz)).toBe(true);
  });
  it('sends the first report, and nothing when off', () => {
    expect(isDue('daily', null, at('2027-01-01T09:00:00'), tz)).toBe(true);
    expect(isDue('off', null, at('2027-01-01T09:00:00'), tz)).toBe(false);
  });
});
