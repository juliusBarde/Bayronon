import type { Obligation, ObligationRecurrence } from '../models';

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function formatLocalDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Formats a stored YYYY-MM-DD date, e.g. 2027-01-15 becomes Jan 15, 2027. */
export function formatDisplayDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${MONTH_NAMES[month - 1].slice(0, 3)} ${day}, ${year}`;
}

/** Formats the month of a stored YYYY-MM-DD date, e.g. January 2027. */
export function formatMonth(date: string): string {
  const [year, month] = date.split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

// monthIndex may overflow past December; Date rolls it into the next year.
function dateInMonth(year: number, monthIndex: number, dayOfMonth: number): Date {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(dayOfMonth, lastDay));
}

/** Returns the first occurrence on or after today, using local calendar days. */
export function getNextOccurrence(recurrence: ObligationRecurrence, now: Date = new Date()): string {
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const today = new Date(year, monthIndex, now.getDate());

  switch (recurrence.type) {
    case 'daily':
      return formatLocalDate(today);
    case 'weekly': {
      const daysAhead = (recurrence.weekday - today.getDay() + 7) % 7;
      return formatLocalDate(new Date(year, monthIndex, today.getDate() + daysAhead));
    }
    case 'monthly': {
      const thisMonth = dateInMonth(year, monthIndex, recurrence.dayOfMonth);
      return formatLocalDate(
        thisMonth >= today ? thisMonth : dateInMonth(year, monthIndex + 1, recurrence.dayOfMonth),
      );
    }
    case 'yearly': {
      const thisYear = dateInMonth(year, recurrence.month - 1, recurrence.dayOfMonth);
      return formatLocalDate(
        thisYear >= today ? thisYear : dateInMonth(year + 1, recurrence.month - 1, recurrence.dayOfMonth),
      );
    }
  }
}

/** Counts whole calendar months between two YYYY-MM-DD dates, ignoring the day. */
export function getMonthsBetween(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
}

/**
 * Returns the next monthly due dates on or after today. Sequence numbers count from firstDueDate,
 * so an occurrence keeps its number as the window moves forward.
 */
export function getUpcomingMonthlyOccurrences(
  dayOfMonth: number,
  firstDueDate: string,
  count: number,
  now: Date = new Date(),
): { sequenceNumber: number; dueDate: string }[] {
  const next = getNextOccurrence({ type: 'monthly', dayOfMonth }, now);
  const start = next > firstDueDate ? next : firstDueDate;
  const [year, month] = start.split('-').map(Number);
  const monthsElapsed = getMonthsBetween(firstDueDate, start);

  return Array.from({ length: count }, (_, index) => ({
    sequenceNumber: monthsElapsed + index + 1,
    dueDate: formatLocalDate(dateInMonth(year, month - 1 + index, dayOfMonth)),
  }));
}

/** One-time and legacy obligations use their stored date; scheduled ones use their next occurrence. */
export function getEffectiveDueDate(obligation: Obligation, now: Date = new Date()): string | null {
  const { recurrence } = obligation;
  if (!recurrence || recurrence.type === 'legacy') {
    return obligation.dueDate;
  }
  return getNextOccurrence(recurrence, now);
}
