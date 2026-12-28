import { DebtEdge, Expense, Roommate, Settlement, SplitBill, WeeklyBudgets } from '../types';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_WEEKLY_BUDGETS: WeeklyBudgets = {
  Food: 1100,
  Travel: 400,
  'Hostel & Rent': 2200,
  Academics: 500,
  Entertainment: 450,
  Shopping: 600,
  Health: 300,
  Subscriptions: 350,
  Other: 300,
};

export function createSampleExpenses(): Expense[] {
  const now = Date.now();
  const rows: Array<Omit<Expense, 'id' | 'createdAt'>> = [
    // Current week (0–6 days ago) — Food intentionally high to showcase automated alert!
    { note: 'Canteen masala dosa & chai', amount: 85, category: 'Food', paymentMethod: 'UPI', date: daysAgo(0), source: 'manual' },
    { note: 'Metro card recharge', amount: 200, category: 'Travel', paymentMethod: 'UPI', date: daysAgo(0), source: 'manual' },
    { note: 'Zomato biryani night', amount: 340, category: 'Food', paymentMethod: 'UPI', date: daysAgo(1), source: 'voice' },
    { note: 'Lab manual printouts & binding', amount: 165, category: 'Academics', paymentMethod: 'Cash', date: daysAgo(1), source: 'manual' },
    { note: 'Hostel WiFi & electricity share', amount: 650, category: 'Hostel & Rent', paymentMethod: 'UPI', date: daysAgo(2), source: 'split' },
    { note: 'Evening momos & cold coffee', amount: 190, category: 'Food', paymentMethod: 'UPI', date: daysAgo(2), source: 'voice' },
    { note: 'Movie ticket - PVR evening show', amount: 320, category: 'Entertainment', paymentMethod: 'Card', date: daysAgo(3), source: 'manual' },
    { note: 'Cafe lunch with project team', amount: 460, category: 'Food', paymentMethod: 'UPI', date: daysAgo(3), source: 'manual' },
    { note: 'Auto rickshaw to station', amount: 75, category: 'Travel', paymentMethod: 'Cash', date: daysAgo(4), source: 'manual' },
    { note: 'Late night Maggi & snacks', amount: 140, category: 'Food', paymentMethod: 'UPI', date: daysAgo(4), source: 'manual' },
    { note: 'Spotify Student plan', amount: 59, category: 'Subscriptions', paymentMethod: 'Card', date: daysAgo(5), source: 'manual' },
    { note: 'Pizza slice & shakes at fest', amount: 295, category: 'Food', paymentMethod: 'UPI', date: daysAgo(5), source: 'voice' },
    { note: 'Vitamin D & paracetamol', amount: 145, category: 'Health', paymentMethod: 'Cash', date: daysAgo(6), source: 'manual' },

    // Week 2 (7–13 days ago)
    { note: 'Mess lunch thali', amount: 110, category: 'Food', paymentMethod: 'Cash', date: daysAgo(7), source: 'manual' },
    { note: 'Bus pass weekly top-up', amount: 150, category: 'Travel', paymentMethod: 'UPI', date: daysAgo(8), source: 'manual' },
    { note: 'DSA reference textbook', amount: 480, category: 'Academics', paymentMethod: 'Card', date: daysAgo(9), source: 'manual' },
    { note: 'Canteen breakfast idli', amount: 60, category: 'Food', paymentMethod: 'UPI', date: daysAgo(10), source: 'manual' },
    { note: 'Laundry & ironing', amount: 180, category: 'Hostel & Rent', paymentMethod: 'Cash', date: daysAgo(11), source: 'manual' },
    { note: 'Dominos weekend split', amount: 260, category: 'Food', paymentMethod: 'UPI', date: daysAgo(12), source: 'split' },
    { note: 'USB-C charging cable', amount: 349, category: 'Shopping', paymentMethod: 'Card', date: daysAgo(12), source: 'manual' },
    { note: 'Rapido bike ride to library', amount: 55, category: 'Travel', paymentMethod: 'UPI', date: daysAgo(13), source: 'manual' },

    // Week 3 (14–20 days ago)
    { note: 'Chai & samosa break', amount: 50, category: 'Food', paymentMethod: 'Cash', date: daysAgo(14), source: 'manual' },
    { note: 'Metro daily trips', amount: 120, category: 'Travel', paymentMethod: 'UPI', date: daysAgo(15), source: 'manual' },
    { note: 'Notebook & gel pens pack', amount: 195, category: 'Academics', paymentMethod: 'Cash', date: daysAgo(16), source: 'manual' },
    { note: 'Swiggy dinner bowl', amount: 240, category: 'Food', paymentMethod: 'UPI', date: daysAgo(17), source: 'manual' },
    { note: 'College fest concert pass', amount: 250, category: 'Entertainment', paymentMethod: 'UPI', date: daysAgo(18), source: 'manual' },
    { note: 'Jio prepaid mobile recharge', amount: 299, category: 'Subscriptions', paymentMethod: 'UPI', date: daysAgo(19), source: 'manual' },
    { note: 'Mess groceries & milk', amount: 220, category: 'Food', paymentMethod: 'UPI', date: daysAgo(20), source: 'manual' },

    // Week 4 (21–27 days ago)
    { note: 'Canteen lunch combo', amount: 130, category: 'Food', paymentMethod: 'UPI', date: daysAgo(21), source: 'manual' },
    { note: 'Auto to hostel', amount: 65, category: 'Travel', paymentMethod: 'Cash', date: daysAgo(22), source: 'manual' },
    { note: 'Hostel room maintenance', amount: 400, category: 'Hostel & Rent', paymentMethod: 'NetBanking', date: daysAgo(23), source: 'manual' },
    { note: 'Xerox previous year papers', amount: 90, category: 'Academics', paymentMethod: 'Cash', date: daysAgo(24), source: 'manual' },
    { note: 'Coffee & sandwich', amount: 175, category: 'Food', paymentMethod: 'UPI', date: daysAgo(25), source: 'manual' },
    { note: 'T-shirt sale order', amount: 499, category: 'Shopping', paymentMethod: 'Card', date: daysAgo(26), source: 'manual' },
    { note: 'Biryani treat share', amount: 220, category: 'Food', paymentMethod: 'UPI', date: daysAgo(27), source: 'split' },
  ];

  return rows.map((row, idx) => ({
    ...row,
    id: `exp-sample-${idx + 1}`,
    createdAt: now - idx * 3600_000,
  }));
}

export const SAMPLE_ROOMMATES: Roommate[] = [
  { id: 'rm-me', name: 'You', color: '#4f46e5', isMe: true },
  { id: 'rm-aarav', name: 'Aarav', color: '#0ea5e9' },
  { id: 'rm-priya', name: 'Priya', color: '#ec4899' },
  { id: 'rm-rohan', name: 'Rohan', color: '#10b981' },
];

export function createSampleSplitBills(): SplitBill[] {
  return [
    {
      id: 'sb-1',
      title: 'Hostel WiFi & Broadband',
      amount: 1200,
      paidById: 'rm-me',
      participantIds: ['rm-me', 'rm-aarav', 'rm-priya', 'rm-rohan'],
      date: daysAgo(2),
      category: 'Hostel & Rent',
    },
    {
      id: 'sb-2',
      title: 'Late-night Domino’s pizza',
      amount: 960,
      paidById: 'rm-aarav',
      participantIds: ['rm-me', 'rm-aarav', 'rm-rohan'],
      date: daysAgo(4),
      category: 'Food',
    },
    {
      id: 'sb-3',
      title: 'Electricity bill (Room 304)',
      amount: 1600,
      paidById: 'rm-priya',
      participantIds: ['rm-me', 'rm-aarav', 'rm-priya', 'rm-rohan'],
      date: daysAgo(6),
      category: 'Hostel & Rent',
    },
    {
      id: 'sb-4',
      title: 'Zepto snacks & cold drinks',
      amount: 600,
      paidById: 'rm-me',
      participantIds: ['rm-me', 'rm-priya', 'rm-rohan'],
      date: daysAgo(8),
      category: 'Food',
    },
  ];
}

export const SAMPLE_SETTLEMENTS: Settlement[] = [];

export function computeBalances(
  roommates: Roommate[],
  bills: SplitBill[],
  settlements: Settlement[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const r of roommates) {
    balances[r.id] = 0;
  }

  for (const bill of bills) {
    const count = bill.participantIds.length;
    if (count === 0) continue;
    const share = bill.amount / count;
    balances[bill.paidById] = (balances[bill.paidById] ?? 0) + bill.amount;
    for (const pid of bill.participantIds) {
      balances[pid] = (balances[pid] ?? 0) - share;
    }
  }

  for (const s of settlements) {
    balances[s.fromId] = (balances[s.fromId] ?? 0) + s.amount;
    balances[s.toId] = (balances[s.toId] ?? 0) - s.amount;
  }

  // Round to 2 decimals
  for (const id of Object.keys(balances)) {
    balances[id] = Math.round(balances[id] * 100) / 100;
  }
  return balances;
}

/**
 * Greedy minimum-cash-flow simplification to figure out "who owes whom"
 */
export function simplifyDebts(balances: Record<string, number>): DebtEdge[] {
  const debtors: Array<{ id: string; amount: number }> = [];
  const creditors: Array<{ id: string; amount: number }> = [];

  for (const [id, bal] of Object.entries(balances)) {
    if (bal < -0.5) debtors.push({ id, amount: -bal });
    else if (bal > 0.5) creditors.push({ id, amount: bal });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const edges: DebtEdge[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const settled = Math.min(d.amount, c.amount);

    if (settled >= 1) {
      edges.push({
        fromId: d.id,
        toId: c.id,
        amount: Math.round(settled),
      });
    }

    d.amount -= settled;
    c.amount -= settled;
    if (d.amount < 0.5) i++;
    if (c.amount < 0.5) j++;
  }

  return edges;
}
