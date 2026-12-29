import type { Recurrence } from './utils/constants';
import type { CategoryId, CategorySelection } from './utils/category';

export type AmountVariability  = 'fixed' | 'variable';

export type PaymentPriority =
  | 'cannot_delay'
  | 'late_fee'
  | 'can_delay';


export interface Obligation {
  id: number;
  name: string;
  amountCents: number;
  amountVariability: AmountVariability;
  paymentPriority: PaymentPriority;
  dueDate: string | null;
  recurrence: Recurrence['type'];
  category: CategoryId;
  subcategory: CategorySelection['subcategory'];
  createdAt: string;
  updatedAt: string;
}

export type NewObligation = Pick<
  Obligation,
  'name' | 'amountCents' | 'amountVariability' | 'paymentPriority' | 'dueDate' | 'recurrence' | 'category' | 'subcategory'
>;
