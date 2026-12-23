export interface LateFee {
  type: 'fixed' | 'percentage';
  value: number;
}

export interface PaymentRules {
  canDelay: boolean;
  lateFee: LateFee;
}

export interface Reminder {
  enabled: boolean;
  daysBefore: number;
}

export interface Recurrence {
  type: 'monthly' | 'weekly' | 'yearly';
  interval: number;
  dueDay: number;
}

export interface Bill {
  name: string;
  category: string;
  description: string;
  amountType: 'fixed' | 'estimated';
  amount: number;
  recurrence: Recurrence;
  startDate: string;
  endDate: string | null;
  paymentRules: PaymentRules;
  reminder: Reminder;
}