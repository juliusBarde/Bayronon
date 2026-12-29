import type { CategoryId, CategorySelection } from './utils/category';

export type AmountVariability  = 'fixed' | 'variable';

export type PaymentPriority =
  | 'cannot_delay'
  | 'late_fee'
  | 'can_delay';


/** Sunday = 0 through Saturday = 6, matching Date.getDay(). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Months are 1–12. Days past the end of a month fall on its last day. */
export type ObligationRecurrence =
  | { type: 'daily' }
  | { type: 'weekly'; weekday: Weekday }
  | { type: 'monthly'; dayOfMonth: number }
  | { type: 'yearly'; month: number; dayOfMonth: number };

export interface ObligationDetails {
  name: string;
  amountCents: number;
  amountVariability: AmountVariability;
  paymentPriority: PaymentPriority;
  category: CategoryId;
  subcategory: CategorySelection['subcategory'];
}

export type ObligationTiming =
  | { dueDate: string | null; recurrence: null }
  | { dueDate: null; recurrence: ObligationRecurrence };

/** Rows saved before schedules existed: a repeat label without a weekday, day, or month. */
export interface LegacyTiming {
  dueDate: string | null;
  recurrence: { type: 'legacy'; frequency: 'weekly' | 'monthly' | 'yearly' };
}

export type NewObligation = ObligationDetails & ObligationTiming;

export type Obligation = ObligationDetails &
  (ObligationTiming | LegacyTiming) & {
    id: number;
    /** Anchors occurrence numbering. Null until the obligation repeats monthly. */
    firstDueDate: string | null;
    createdAt: string;
    updatedAt: string;
  };

export type ResolvedStatus = 'paid' | 'skipped';

export interface ObligationOccurrence {
  id: number;
  obligationId: number;
  sequenceNumber: number;
  dueDate: string;
  status: 'pending' | ResolvedStatus;
  paidAt: string | null;
}

/** Only paid and skipped occurrences are stored; pending ones are calculated from the schedule. */
export type SavedOccurrence = ObligationOccurrence & { status: ResolvedStatus };

/** A row in Bills. The id is null until the occurrence is paid or skipped. */
export type Bill = Omit<ObligationOccurrence, 'id'> &
  Pick<ObligationDetails, 'name' | 'amountCents' | 'category' | 'subcategory'> & {
    id: number | null;
  };
