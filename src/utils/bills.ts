import type { Bill, Obligation, SavedOccurrence } from '../models';
import { formatMonth, getUpcomingMonthlyOccurrences } from './recurrence';

export const UPCOMING_BILL_MONTHS = 6;

/** Identifies a bill by month, so a saved status still applies after the due day is edited. */
export function getBillKey(bill: Pick<Bill, 'obligationId' | 'dueDate'>): string {
  return `${bill.obligationId}:${bill.dueDate.slice(0, 7)}`;
}

export interface BillMonth {
  /** Month and year, e.g. January 2027. */
  title: string;
  data: Bill[];
}

/** Groups bills already sorted by due date under their month. */
export function groupBillsByMonth(bills: Bill[]): BillMonth[] {
  const months: BillMonth[] = [];
  for (const bill of bills) {
    const title = formatMonth(bill.dueDate);
    const current = months[months.length - 1];
    if (current?.title === title) {
      current.data.push(bill);
    } else {
      months.push({ title, data: [bill] });
    }
  }
  return months;
}

/** Calculates upcoming monthly bills and applies any saved paid or skipped status. */
export function getUpcomingBills(
  obligations: Obligation[],
  occurrences: SavedOccurrence[],
  now: Date = new Date(),
): Bill[] {
  const saved = new Map(occurrences.map((occurrence) => [getBillKey(occurrence), occurrence]));

  return obligations
    .flatMap((obligation): Bill[] => {
      const { id, recurrence, firstDueDate, name, amountCents, category, subcategory } = obligation;
      if (recurrence?.type !== 'monthly' || firstDueDate === null) {
        return [];
      }

      return getUpcomingMonthlyOccurrences(recurrence.dayOfMonth, firstDueDate, UPCOMING_BILL_MONTHS, now).map(
        ({ sequenceNumber, dueDate }) => {
          const occurrence = saved.get(getBillKey({ obligationId: id, dueDate }));
          return {
            id: occurrence?.id ?? null,
            obligationId: id,
            sequenceNumber,
            dueDate: occurrence?.dueDate ?? dueDate,
            status: occurrence?.status ?? 'pending',
            paidAt: occurrence?.paidAt ?? null,
            name,
            amountCents,
            category,
            subcategory,
          };
        },
      );
    })
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate) || left.obligationId - right.obligationId);
}
