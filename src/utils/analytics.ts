import { ALL_CATEGORIES, Expense, ExpenseCategory, SpendingInsight } from '../types';

export function formatINR(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);
  return `${amount < 0 ? '-' : ''}₹${formatted}`;
}

export function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - d.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function exportExpensesToCSV(expenses: Expense[], filename = 'campusspend-expenses.csv') {
  const headers = ['Date', 'Note', 'Category', 'Amount (INR)', 'Payment Method', 'Source'];
  const escapeCell = (value: string | number) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = expenses.map((e) =>
    [
      e.date,
      e.note,
      e.category,
      e.amount.toFixed(2),
      e.paymentMethod,
      e.source ?? 'manual',
    ]
      .map(escapeCell)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CategoryWeeklyStats {
  category: ExpenseCategory;
  thisWeek: number;
  weeklyAverage: number;
  deltaPercent: number;
  total4Weeks: number;
}

export function computeCategoryWeeklyStats(expenses: Expense[]): CategoryWeeklyStats[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const thisWeekByCat: Record<ExpenseCategory, number> = {} as Record<ExpenseCategory, number>;
  const prev3WeeksByCat: Record<ExpenseCategory, number> = {} as Record<ExpenseCategory, number>;

  for (const cat of ALL_CATEGORIES) {
    thisWeekByCat[cat] = 0;
    prev3WeeksByCat[cat] = 0;
  }

  for (const exp of expenses) {
    const d = new Date(`${exp.date}T00:00:00`);
    const diffDays = Math.floor((today.getTime() - d.getTime()) / 86_400_000);
    if (diffDays >= 0 && diffDays < 7) {
      thisWeekByCat[exp.category] += exp.amount;
    } else if (diffDays >= 7 && diffDays < 28) {
      prev3WeeksByCat[exp.category] += exp.amount;
    }
  }

  return ALL_CATEGORIES.map((category) => {
    const thisWeek = Math.round(thisWeekByCat[category]);
    const avgFromHistory = prev3WeeksByCat[category] / 3;
    const weeklyAverage = Math.round(avgFromHistory);
    const deltaPercent =
      avgFromHistory > 0
        ? Math.round(((thisWeek - avgFromHistory) / avgFromHistory) * 100)
        : 0;

    return {
      category,
      thisWeek,
      weeklyAverage,
      deltaPercent,
      total4Weeks: Math.round(thisWeekByCat[category] + prev3WeeksByCat[category]),
    };
  }).filter((s) => s.thisWeek > 0 || s.weeklyAverage > 0);
}

const TIPS_BY_CATEGORY: Record<ExpenseCategory, string> = {
  Food: 'Try swapping 2 delivery orders this week with mess meals or batch-cooked snacks to save ₹300–₹450.',
  Travel: 'Check student metro/bus pass options instead of single rides to cut weekly commute costs by up to 25%.',
  'Hostel & Rent': 'Log shared utilities right away in Split Bills so no roommate forgets their share.',
  Academics: 'Split textbook purchases or use library PDFs and print double-sided to trim study costs.',
  Entertainment: 'Look for student ID discounts and weekday matinee shows for movies and campus fests.',
  Shopping: 'Use the 24-hour rule before checking out online carts to avoid impulse student buys.',
  Health: 'Generic pharmacy stores near campus often carry identical medicines for 40% less.',
  Subscriptions: 'Review overlapping plans and verify student pricing (Spotify, Prime, YouTube Premium).',
  Other: 'Add a quick note when logging expenses so the AI categorizer can track patterns accurately.',
};

export function generateSpendingInsights(expenses: Expense[]): SpendingInsight[] {
  const stats = computeCategoryWeeklyStats(expenses);
  const insights: SpendingInsight[] = [];

  // Alerts for categories exceeding weekly average (by both % and rupee amount)
  const overspent = stats
    .filter((s) => s.thisWeek > s.weeklyAverage && s.weeklyAverage > 0 && s.deltaPercent >= 15)
    .sort((a, b) => b.thisWeek - b.weeklyAverage - (a.thisWeek - a.weeklyAverage));

  for (const item of overspent) {
    const isSevere = item.deltaPercent >= 40;
    const diff = item.thisWeek - item.weeklyAverage;
    insights.push({
      id: `over-${item.category}`,
      type: isSevere ? 'alert' : 'warning',
      category: item.category,
      title: `${item.category} is ${item.deltaPercent}% above weekly avg`,
      message: `You spent ${formatINR(item.thisWeek)} this week vs. your typical ${formatINR(item.weeklyAverage)}/wk (${formatINR(diff)} extra).`,
      metric: `+${item.deltaPercent}%`,
      actionTip: TIPS_BY_CATEGORY[item.category],
    });
  }

  // Positive wins for categories significantly below weekly average
  const saved = stats
    .filter((s) => s.weeklyAverage >= 100 && s.thisWeek < s.weeklyAverage * 0.8)
    .sort((a, b) => a.deltaPercent - b.deltaPercent)
    .slice(0, 2);

  for (const item of saved) {
    const savings = item.weeklyAverage - item.thisWeek;
    insights.push({
      id: `save-${item.category}`,
      type: 'positive',
      category: item.category,
      title: `Nice restraint on ${item.category}!`,
      message: `Down ${Math.abs(item.deltaPercent)}% from your ${formatINR(item.weeklyAverage)} weekly average — saving ${formatINR(savings)} so far.`,
      metric: `${item.deltaPercent}%`,
      actionTip: 'Move this saved amount toward your weekend buffer or textbook fund.',
    });
  }

  // Daily burn rate & weekend spike tip
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisWeekTotal = expenses
    .filter((e) => {
      const d = new Date(`${e.date}T00:00:00`);
      const diff = Math.floor((today.getTime() - d.getTime()) / 86_400_000);
      return diff >= 0 && diff < 7;
    })
    .reduce((acc, e) => acc + e.amount, 0);

  if (thisWeekTotal > 0) {
    const dailyAvg = Math.round(thisWeekTotal / 7);
    const upiCount = expenses.filter((e) => e.paymentMethod === 'UPI').length;
    const upiRatio = Math.round((upiCount / Math.max(1, expenses.length)) * 100);

    insights.push({
      id: 'tip-upi',
      type: 'tip',
      title: `${upiRatio}% of your expenses are via UPI`,
      message: `Your current daily pace is ${formatINR(dailyAvg)}/day. Micro-UPI spends under ₹150 add up quickly without feeling real.`,
      metric: `${formatINR(dailyAvg)}/day`,
      actionTip: 'Set a daily ₹200 UPI pocket-spend cap on busy canteen days to stay on target.',
    });
  }

  return insights;
}

export function getWeeklyTrendSeries(expenses: Expense[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets = [
    { label: '3 wks ago', min: 21, max: 27, amount: 0 },
    { label: '2 wks ago', min: 14, max: 20, amount: 0 },
    { label: 'Last week', min: 7, max: 13, amount: 0 },
    { label: 'This week', min: 0, max: 6, amount: 0 },
  ];

  for (const exp of expenses) {
    const d = new Date(`${exp.date}T00:00:00`);
    const diff = Math.floor((today.getTime() - d.getTime()) / 86_400_000);
    for (const b of buckets) {
      if (diff >= b.min && diff <= b.max) {
        b.amount += exp.amount;
        break;
      }
    }
  }

  return buckets.map((b) => ({ name: b.label, amount: Math.round(b.amount) }));
}
