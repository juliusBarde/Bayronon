import type { PaymentPriority } from '../models';
import type { CategoryId, CategorySelection, ObligationCategory } from './category';

type SubcategoryOf<C extends CategoryId> =
  Extract<ObligationCategory, { value: C }>['subcategories'][number];

type PriorityDefaults = {
  [C in CategoryId]: {
    priority: PaymentPriority;
    exceptions?: Partial<Record<SubcategoryOf<C>, PaymentPriority>>;
  };
};

// Typical consequences of paying late, not provider terms. When unsure, use the stricter answer.
const PRIORITY_DEFAULTS: PriorityDefaults = {
  housing: {
    priority: 'cannot_delay',
    exceptions: {
      Mortgage: 'late_fee',
      'Association Dues': 'late_fee',
      'Property Maintenance': 'can_delay',
    },
  },
  utilities: {
    priority: 'cannot_delay',
    exceptions: {
      Internet: 'late_fee',
      'Mobile Load / Postpaid': 'late_fee',
      'Cable TV': 'late_fee',
    },
  },
  loan: { priority: 'late_fee' },
  transportation: {
    priority: 'cannot_delay',
    exceptions: {
      'Vehicle Registration': 'late_fee',
      'Vehicle Maintenance': 'can_delay',
    },
  },
  'family-support': {
    priority: 'cannot_delay',
    exceptions: {
      "Parents' Allowance": 'can_delay',
      'Family Allowance': 'can_delay',
      'Other Support': 'can_delay',
    },
  },
  healthcare: {
    priority: 'cannot_delay',
    exceptions: {
      Dental: 'can_delay',
      Checkup: 'can_delay',
    },
  },
  education: {
    priority: 'late_fee',
    exceptions: {
      'School Allowance': 'cannot_delay',
      'Books & Supplies': 'can_delay',
      'Online Courses': 'can_delay',
    },
  },
  insurance: { priority: 'cannot_delay' },
  subscription: { priority: 'can_delay' },
  tax: {
    priority: 'late_fee',
    exceptions: { SSS: 'cannot_delay' },
  },
  lifestyle: {
    priority: 'can_delay',
    exceptions: { 'Shopping Installments': 'late_fee' },
  },
  other: { priority: 'cannot_delay' },
};

export function getDefaultPaymentPriority(selection: CategorySelection | null): PaymentPriority {
  if (!selection) {
    return 'cannot_delay';
  }

  const { priority, exceptions } = PRIORITY_DEFAULTS[selection.category];
  const bySubcategory: Partial<Record<string, PaymentPriority>> = exceptions ?? {};
  return (selection.subcategory && bySubcategory[selection.subcategory]) || priority;
}
