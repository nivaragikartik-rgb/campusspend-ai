export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Hostel & Rent'
  | 'Academics'
  | 'Entertainment'
  | 'Shopping'
  | 'Health'
  | 'Subscriptions'
  | 'Other';

export type PaymentMethod = 'UPI' | 'Cash' | 'Card' | 'NetBanking';

export interface Expense {
  id: string;
  note: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  createdAt: number;
  source?: 'manual' | 'voice' | 'split';
}

export interface Roommate {
  id: string;
  name: string;
  color: string;
  isMe?: boolean;
}

export interface SplitBill {
  id: string;
  title: string;
  amount: number;
  paidById: string;
  participantIds: string[];
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
}

export interface Settlement {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface DebtEdge {
  fromId: string;
  toId: string;
  amount: number;
}

export interface SpendingInsight {
  id: string;
  type: 'alert' | 'warning' | 'positive' | 'tip';
  category?: ExpenseCategory;
  title: string;
  message: string;
  metric?: string;
  actionTip: string;
}

export type WeeklyBudgets = Record<ExpenseCategory, number>;

export type ActiveTab = 'dashboard' | 'expenses' | 'split' | 'insights';

export interface LearnedKeywords {
  [keyword: string]: ExpenseCategory;
}

export const CATEGORY_META: Record<
  ExpenseCategory,
  { color: string; bg: string; text: string; border: string; emoji: string }
> = {
  Food: {
    color: '#f97316',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    emoji: '🍽️',
  },
  Travel: {
    color: '#3b82f6',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    emoji: '🚇',
  },
  'Hostel & Rent': {
    color: '#8b5cf6',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    emoji: '🏠',
  },
  Academics: {
    color: '#10b981',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    emoji: '📚',
  },
  Entertainment: {
    color: '#ec4899',
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    emoji: '🎬',
  },
  Shopping: {
    color: '#f59e0b',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    emoji: '🛍️',
  },
  Health: {
    color: '#14b8a6',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    emoji: '💊',
  },
  Subscriptions: {
    color: '#6366f1',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    emoji: '📱',
  },
  Other: {
    color: '#64748b',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    emoji: '🧾',
  },
};

export const ALL_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Travel',
  'Hostel & Rent',
  'Academics',
  'Entertainment',
  'Shopping',
  'Health',
  'Subscriptions',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Card', 'NetBanking'];
