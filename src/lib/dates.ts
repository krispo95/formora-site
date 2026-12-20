/**
 * Calendar dates. A measurement belongs to a day, not to an instant: a
 * waist measured on 3 March is a 3 March measurement wherever the browser
 * happens to be. Dates are therefore kept as `YYYY-MM-DD` strings and all
 * arithmetic is done on day numbers in UTC, where no day is 23 or 25 hours
 * long.
 */

export type CalendarDate = string & { readonly __calendarDate: unique symbol };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseCalendarDate(raw: string): CalendarDate | null {
  const match = ISO_DATE.exec(raw.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  const probe = new Date(Date.UTC(year, month - 1, day));
  // Rejects 2025-02-30 and friends: Date would quietly roll them over.
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    return null;
  }
  return raw.trim() as CalendarDate;
}

/** Days since 1970-01-01 for a calendar date. */
export function dayNumber(date: CalendarDate): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function fromDayNumber(day: number): CalendarDate {
  return new Date(day * 86_400_000).toISOString().slice(0, 10) as CalendarDate;
}

/** Whole days from `earlier` to `later`; negative when they are swapped. */
export function daysBetween(earlier: CalendarDate, later: CalendarDate): number {
  return dayNumber(later) - dayNumber(earlier);
}

/** The local calendar date right now, for "today" defaults. */
export function todayLocal(now: Date = new Date()): CalendarDate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}` as CalendarDate;
}

/**
 * "Mar 3, 2026" in US English regardless of the browser's locale: the tools
 * are English pages written first for US readers, and a date that switches
 * language mid-sentence reads as a bug. Formatted in UTC so the day never
 * shifts.
 */
export function formatDate(date: CalendarDate): string {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(dayNumber(date) * 86_400_000));
}

/** "84 days" / "1 day" — the span between two dates, for result captions. */
export function formatSpan(days: number): string {
  const n = Math.abs(days);
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromDayNumber(dayNumber(date) + days);
}
