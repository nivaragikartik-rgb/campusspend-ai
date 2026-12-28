import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Mic,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CATEGORY_META,
  Expense,
  SpendingInsight,
  ActiveTab,
} from '../types';
import {
  computeCategoryWeeklyStats,
  formatINR,
  formatShortDate,
  getWeeklyTrendSeries,
} from '../utils/analytics';
import { CategoryBadge } from './CategoryBadge';

interface DashboardViewProps {
  expenses: Expense[];
  insights: SpendingInsight[];
  netSplitBalance: number;
  onOpenAdd: (mode: 'manual' | 'voice') => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  expenses,
  insights,
  netSplitBalance,
  onOpenAdd,
  onNavigate,
}) => {
  const { thisWeekTotal, lastWeekTotal, monthTotal, weekDeltaPct, topCategory } =
    useMemo(() => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let thisW = 0;
      let lastW = 0;
      let month = 0;
      const catTotals: Record<string, number> = {};

      for (const exp of expenses) {
        const d = new Date(`${exp.date}T00:00:00`);
        const diff = Math.floor((today.getTime() - d.getTime()) / 86_400_000);
        if (diff >= 0 && diff < 7) {
          thisW += exp.amount;
          catTotals[exp.category] = (catTotals[exp.category] ?? 0) + exp.amount;
        } else if (diff >= 7 && diff < 14) {
          lastW += exp.amount;
        }
        if (diff >= 0 && diff < 30) {
          month += exp.amount;
        }
      }

      const top = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
      const pct = lastW > 0 ? Math.round(((thisW - lastW) / lastW) * 100) : 0;

      return {
        thisWeekTotal: Math.round(thisW),
        lastWeekTotal: Math.round(lastW),
        monthTotal: Math.round(month),
        weekDeltaPct: pct,
        topCategory: top ? { name: top[0], amount: Math.round(top[1]) } : null,
      };
    }, [expenses]);

  const weeklyTrend = useMemo(() => getWeeklyTrendSeries(expenses), [expenses]);

  const pieData = useMemo(() => {
    const stats = computeCategoryWeeklyStats(expenses);
    return stats
      .filter((s) => s.thisWeek > 0)
      .map((s) => ({
        name: s.category,
        value: s.thisWeek,
        color: CATEGORY_META[s.category].color,
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const topAlert = insights.find((i) => i.type === 'alert' || i.type === 'warning');
  const recentExpenses = useMemo(() => expenses.slice(0, 6), [expenses]);

  return (
    <div className="space-y-6">
      {/* Alert Banner if spending exceeds weekly average */}
      {topAlert && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            topAlert.type === 'alert'
              ? 'border-red-200 bg-gradient-to-r from-red-50 to-orange-50'
              : 'border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                topAlert.type === 'alert'
                  ? 'bg-red-100 text-red-600'
                  : 'bg-amber-100 text-amber-600'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">{topAlert.title}</h3>
                {topAlert.metric && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      topAlert.type === 'alert'
                        ? 'bg-red-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {topAlert.metric}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-600">{topAlert.message}</p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('insights')}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 sm:self-center"
          >
            View AI Insights
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Quick Action Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-5 text-white shadow-lg shadow-indigo-200/60 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
            <Sparkles className="h-3 w-3" />
            AI Smart Entry Ready
          </div>
          <h2 className="mt-2 text-lg font-bold sm:text-xl">
            Track expenses in 2 seconds with voice or smart notes
          </h2>
          <p className="mt-0.5 text-xs text-indigo-100 sm:text-sm">
            Try saying “Spent 120 on lunch via UPI” or typing “Metro card recharge”.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            onClick={() => onOpenAdd('voice')}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            <Mic className="h-4 w-4" />
            Voice Entry
          </button>
          <button
            onClick={() => onOpenAdd('manual')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500/40 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-indigo-500/60"
          >
            <Plus className="h-4 w-4" />
            Add Note
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">This Week</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900">
            {formatINR(thisWeekTotal)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs">
            {weekDeltaPct > 0 ? (
              <span className="inline-flex items-center gap-0.5 font-semibold text-red-600">
                <TrendingUp className="h-3.5 w-3.5" />+{weekDeltaPct}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                <TrendingDown className="h-3.5 w-3.5" />
                {weekDeltaPct}%
              </span>
            )}
            <span className="text-slate-400">vs last week ({formatINR(lastWeekTotal)})</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Last 30 Days</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900">
            {formatINR(monthTotal)}
          </div>
          <div className="mt-1.5 text-xs text-slate-400">
            Avg {formatINR(Math.round(monthTotal / 30))}/day across {expenses.length} entries
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Top Category (Week)</span>
            <span className="text-lg">
              {topCategory
                ? CATEGORY_META[topCategory.name as keyof typeof CATEGORY_META]?.emoji
                : '📊'}
            </span>
          </div>
          <div className="mt-2 truncate text-2xl font-extrabold text-slate-900">
            {topCategory ? topCategory.name : '—'}
          </div>
          <div className="tabular-nums mt-1.5 text-xs text-slate-500">
            {topCategory
              ? `${formatINR(topCategory.amount)} (${Math.round(
                  (topCategory.amount / Math.max(1, thisWeekTotal)) * 100
                )}% of week)`
              : 'No expenses logged yet'}
          </div>
        </div>

        <button
          onClick={() => onNavigate('split')}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-xs transition hover:border-indigo-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Hostel Split Balance</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div
            className={`tabular-nums mt-2 text-2xl font-extrabold ${
              netSplitBalance > 0
                ? 'text-emerald-600'
                : netSplitBalance < 0
                  ? 'text-red-600'
                  : 'text-slate-900'
            }`}
          >
            {netSplitBalance > 0 ? `+${formatINR(netSplitBalance)}` : formatINR(netSplitBalance)}
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-indigo-600">
            {netSplitBalance > 0
              ? 'Roommates owe you'
              : netSplitBalance < 0
                ? 'You owe roommates'
                : 'All settled up!'}
            <ArrowRight className="h-3 w-3" />
          </div>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Weekly Trend Area Chart */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">4-Week Spending Trend</h3>
              <p className="text-xs text-slate-500">Compare weekly totals at a glance</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              Last 28 days
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrend} margin={{ top: 8, right: 28, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  formatter={(value: number) => [formatINR(value), 'Spent']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fill="url(#spendGradient)"
                  activeDot={{ r: 5, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Donut */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900">This Week by Category</h3>
            <p className="text-xs text-slate-500">Where your allowance went</p>
          </div>
          {pieData.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-400">
              No spending this week yet
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2.5}
                      strokeWidth={0}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => [formatINR(value), 'Spent']}
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {pieData.slice(0, 4).map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {formatINR(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Expenses</h3>
            <p className="text-xs text-slate-500">Latest entries logged by note, voice, or split</p>
          </div>
          <button
            onClick={() => onNavigate('expenses')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentExpenses.map((exp) => (
            <div
              key={exp.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50/70"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                  style={{ backgroundColor: `${CATEGORY_META[exp.category].color}18` }}
                >
                  {CATEGORY_META[exp.category].emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{exp.note}</p>
                    {exp.source === 'voice' && (
                      <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 sm:inline-flex">
                        🎙 Voice
                      </span>
                    )}
                    {exp.source === 'split' && (
                      <span className="hidden rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-600 sm:inline-flex">
                        Split
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                    <span>{formatShortDate(exp.date)}</span>
                    <span>•</span>
                    <span>{exp.paymentMethod}</span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <div className="hidden sm:block">
                  <CategoryBadge category={exp.category} />
                </div>
                <span className="tabular-nums text-sm font-bold text-slate-900">
                  -{formatINR(exp.amount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
