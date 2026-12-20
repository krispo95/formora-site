import { describe, expect, it } from 'vitest';
import { daysBetween, formatDate, parseCalendarDate, todayLocal, type CalendarDate } from '../../src/lib/dates';

const d = (s: string) => parseCalendarDate(s) as CalendarDate;

describe('calendar dates', () => {
  it('rejects impossible dates instead of rolling them over', () => {
    expect(parseCalendarDate('2025-02-29')).toBeNull();
    expect(parseCalendarDate('2024-02-29')).toBe('2024-02-29');
    expect(parseCalendarDate('2026-13-01')).toBeNull();
    expect(parseCalendarDate('2026-1-1')).toBeNull();
    expect(parseCalendarDate('')).toBeNull();
  });

  it('counts days across leap years and DST changes', () => {
    expect(daysBetween(d('2024-02-28'), d('2024-03-01'))).toBe(2);
    expect(daysBetween(d('2025-02-28'), d('2025-03-01'))).toBe(1);
    // Europe and the US change clocks in March and October/November.
    expect(daysBetween(d('2026-03-28'), d('2026-03-30'))).toBe(2);
    expect(daysBetween(d('2026-10-24'), d('2026-11-02'))).toBe(9);
    expect(daysBetween(d('2026-11-24'), d('2026-09-01'))).toBe(-84);
  });

  it('formats the stored day, never a neighbour', () => {
    expect(formatDate(d('2026-03-01'))).toBe('Mar 1, 2026');
    expect(formatDate(d('2026-12-31'))).toBe('Dec 31, 2026');
  });

  it('takes "today" from the local calendar', () => {
    expect(todayLocal(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});
