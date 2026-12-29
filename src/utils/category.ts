export const OBLIGATION_CATEGORIES = [
  {
    value: 'housing',
    label: 'Housing',
    subcategories: ['Rent', 'Mortgage', 'Association Dues', 'Property Maintenance'],
  },
  {
    value: 'utilities',
    label: 'Utilities',
    subcategories: ['Electricity', 'Water', 'Internet', 'Mobile Load / Postpaid', 'Cable TV', 'LPG'],
  },
  {
    value: 'loan',
    label: 'Loans & Debt',
    subcategories: [
      'Personal Loan', 'Car Loan', 'Motorcycle Loan', 'Credit Card',
      'Salary Loan', 'Buy Now Pay Later', 'Other Debt',
    ],
  },
  {
    value: 'transportation',
    label: 'Transportation',
    subcategories: [
      'Fuel', 'Vehicle Maintenance', 'Parking', 'Toll Fees',
      'Public Transportation', 'Vehicle Registration',
    ],
  },
  {
    value: 'family-support',
    label: 'Family & Personal Support',
    subcategories: [
      'Partner Support', 'Child Support', "Parents' Allowance",
      'Family Allowance', 'Household Allowance', 'Other Support',
    ],
  },
  {
    value: 'healthcare',
    label: 'Healthcare',
    subcategories: ['Health Insurance', 'HMO', 'Medicine', 'Medical Bills', 'Dental', 'Checkup'],
  },
  {
    value: 'education',
    label: 'Education',
    subcategories: ['Tuition', 'School Fees', 'Books & Supplies', 'School Allowance', 'Online Courses'],
  },
  {
    value: 'insurance',
    label: 'Insurance',
    subcategories: ['Life Insurance', 'Vehicle Insurance', 'Property Insurance', 'Other Insurance'],
  },
  {
    value: 'subscription',
    label: 'Subscriptions & Memberships',
    subcategories: ['Streaming', 'Software', 'Cloud Storage', 'Gym', 'Membership Fees'],
  },
  {
    value: 'tax',
    label: 'Taxes & Government',
    subcategories: ['Income Tax', 'Real Property Tax', 'SSS', 'PhilHealth', 'Pag-IBIG', 'Government Fees'],
  },
  {
    value: 'lifestyle',
    label: 'Lifestyle & Personal',
    subcategories: ['Shopping Installments', 'Personal Care', 'Pet Expenses', 'Hobbies', 'Other Personal Payments'],
  },
  {
    value: 'other',
    label: 'Other',
    subcategories: ['Miscellaneous', 'Uncategorized'],
  },
] as const;

export type ObligationCategory = (typeof OBLIGATION_CATEGORIES)[number];
export type CategoryId = ObligationCategory['value'];

export interface CategorySelection {
  category: CategoryId;
  subcategory: ObligationCategory['subcategories'][number] | null;
}