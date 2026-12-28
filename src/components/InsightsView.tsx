import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  Expense,
  ExpenseCategory,
  SpendingInsight,
  WeeklyBudgets,
} from '../types';
import { computeCategoryWeeklyStats, formatINR } from '../utils/analytics';

interface InsightsViewProps {
  expenses: Expense[];
  insights: SpendingInsight[];
  budgets: WeeklyBudgets;
  onUpdateBudget: (category: ExpenseCategory, value: number) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  expenses,
  insights,
  budgets,
  onUpdateBudget,
}) => {
  const stats = useMemo(() => computeCategoryWeeklyStats(expenses), [expenses]);

  const chartData = useMemo(
    () =>
      stats.map((s) => ({
        name: s.category === 'Hostel & Rent' ? 'Hostel' : s.category,
        'This Week': s.thisWeek,
        'Weekly Avg': s.weeklyAverage,
      })),
    [stats]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">AI Spending Insights</h2>
        <p className="text-xs text-slate-500">
          Automated alerts & personalized student tips comparing this week against your 3-week
          average
        </p>
      </div>

      {/* Insight Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {insights.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            Log a few more expenses to unlock automated weekly insights!
          </div>
        ) : (
          insights.map((item) => {
            const style =
              item.type === 'alert'
                ? {
                    card: 'border-red-200 bg-red-50/50',
                    iconBg: 'bg-red-100 text-red-600',
                    badge: 'bg-red-600 text-white',
                    Icon: AlertTriangle,
                  }
                : item.type === 'warning'
                  ? {
                      card: 'border-amber-200 bg-amber-50/50',
                      iconBg: 'bg-amber-100 text-amber-600',
                      badge: 'bg-amber-500 text-white',
                      Icon: TrendingUp,
                    }
                  : item.type === 'positive'
                    ? {
                        card: 'border-emerald-200 bg-emerald-50/50',
                        iconBg: 'bg-emerald-100 text-emerald-600',
                        badge: 'bg-emerald-600 text-white',
                        Icon: CheckCircle2,
                      }
                    : {
                        card: 'border-indigo-200 bg-indigo-50/50',
                        iconBg: 'bg-indigo-100 text-indigo-600',
                        badge: 'bg-indigo-600 text-white',
                        Icon: Sparkles,
                      };
            const Icon = style.Icon;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 shadow-xs ${style.card}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.message}
                      </p>
                    </div>
                  </div>
                  {item.metric && (
                    <span
                      className={`tabular-nums shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
                    >
                      {item.metric}
                    </span>
                  )}
                </div>
                <div className="mt-3.5 flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200/60">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{item.actionTip}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Grouped Bar Chart: This Week vs Weekly Average */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">This Week vs. Weekly Average</h3>
          <p className="text-xs text-slate-500">
            Spot which categories are running hotter than your usual pace
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
                formatter={(value: number) => formatINR(value)}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="This Week" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Weekly Avg" fill="#cbd5e1" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Editable Weekly Budgets */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Weekly Category Budgets</h3>
          <p className="text-xs text-slate-500">
            Click any budget limit to customize your student spending target (auto-saved)
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_CATEGORIES.filter((c) => c !== 'Other').map((cat) => {
            const stat = stats.find((s) => s.category === cat);
            const spent = stat?.thisWeek ?? 0;
            const limit = budgets[cat] ?? 500;
            const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
            const over = spent > limit;

            return (
              <div key={cat} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <span>{CATEGORY_META[cat].emoji}</span>
                    {cat}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <span>₹</span>
                    <input
                      type="number"
                      min="50"
                      step="50"
                      value={limit}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val) && val >= 0) onUpdateBudget(cat, val);
                      }}
                      className="tabular-nums w-16 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-right font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="tabular-nums font-medium text-slate-600">
                    {formatINR(spent)} spent
                  </span>
                  <span
                    className={`tabular-nums font-semibold ${
                      over ? 'text-red-600' : 'text-slate-500'
                    }`}
                  >
                    {over ? `Over by ${formatINR(spent - limit)}` : `${pct}% used`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
