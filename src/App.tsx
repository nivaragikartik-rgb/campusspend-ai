import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  LayoutDashboard,
  Lightbulb,
  Mic,
  Plus,
  ReceiptText,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ActiveTab,
  Expense,
  ExpenseCategory,
  LearnedKeywords,
  Roommate,
  Settlement,
  SplitBill,
  WeeklyBudgets,
} from './types';
import {
  computeBalances,
  createSampleExpenses,
  createSampleSplitBills,
  DEFAULT_WEEKLY_BUDGETS,
  SAMPLE_ROOMMATES,
  SAMPLE_SETTLEMENTS,
} from './data/sampleData';
import { exportExpensesToCSV, generateSpendingInsights } from './utils/analytics';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { SplitBillsView } from './components/SplitBillsView';
import { InsightsView } from './components/InsightsView';
import { AddExpenseModal } from './components/AddExpenseModal';

const STORAGE_KEYS = {
  expenses: 'campusspend_expenses_v1',
  roommates: 'campusspend_roommates_v1',
  bills: 'campusspend_bills_v1',
  settlements: 'campusspend_settlements_v1',
  budgets: 'campusspend_budgets_v1',
  learned: 'campusspend_learned_keywords_v1',
};

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

const ROOMMATE_COLORS = [
  '#4f46e5',
  '#0ea5e9',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#14b8a6',
  '#f43f5e',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  const [expenses, setExpenses] = useState<Expense[]>(() =>
    loadFromStorage(STORAGE_KEYS.expenses, createSampleExpenses)
  );
  const [roommates, setRoommates] = useState<Roommate[]>(() =>
    loadFromStorage(STORAGE_KEYS.roommates, () => SAMPLE_ROOMMATES)
  );
  const [bills, setBills] = useState<SplitBill[]>(() =>
    loadFromStorage(STORAGE_KEYS.bills, createSampleSplitBills)
  );
  const [settlements, setSettlements] = useState<Settlement[]>(() =>
    loadFromStorage(STORAGE_KEYS.settlements, () => SAMPLE_SETTLEMENTS)
  );
  const [budgets, setBudgets] = useState<WeeklyBudgets>(() =>
    loadFromStorage(STORAGE_KEYS.budgets, () => DEFAULT_WEEKLY_BUDGETS)
  );
  const [learnedKeywords, setLearnedKeywords] = useState<LearnedKeywords>(() =>
    loadFromStorage(STORAGE_KEYS.learned, () => ({}))
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'manual' | 'voice'>('manual');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
    } catch {
      // ignore quota errors
    }
  }, [expenses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.roommates, JSON.stringify(roommates));
    } catch {
      // ignore
    }
  }, [roommates]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bills, JSON.stringify(bills));
    } catch {
      // ignore
    }
  }, [bills]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settlements, JSON.stringify(settlements));
    } catch {
      // ignore
    }
  }, [settlements]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // ignore
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.learned, JSON.stringify(learnedKeywords));
    } catch {
      // ignore
    }
  }, [learnedKeywords]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const insights = useMemo(() => generateSpendingInsights(expenses), [expenses]);
  const alertCount = useMemo(
    () => insights.filter((i) => i.type === 'alert' || i.type === 'warning').length,
    [insights]
  );

  const balances = useMemo(
    () => computeBalances(roommates, bills, settlements),
    [roommates, bills, settlements]
  );
  const myBalance = useMemo(() => {
    const me = roommates.find((r) => r.isMe) ?? roommates[0];
    return me ? Math.round(balances[me.id] ?? 0) : 0;
  }, [roommates, balances]);

  const openAddModal = (mode: 'manual' | 'voice' = 'manual') => {
    setEditingExpense(null);
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const openEditModal = (exp: Expense) => {
    setEditingExpense(exp);
    setModalMode('manual');
    setIsModalOpen(true);
  };

  const handleSaveExpense = (
    data: Omit<Expense, 'id' | 'createdAt'>,
    learnedEntry?: { keyword: string; category: ExpenseCategory }
  ) => {
    if (learnedEntry) {
      setLearnedKeywords((prev) => ({
        ...prev,
        [learnedEntry.keyword]: learnedEntry.category,
      }));
    }

    if (editingExpense) {
      setExpenses((prev) =>
        prev.map((e) => (e.id === editingExpense.id ? { ...e, ...data } : e))
      );
      showToast(
        learnedEntry
          ? `Updated! AI learned “${learnedEntry.keyword}” → ${learnedEntry.category}`
          : 'Expense updated'
      );
    } else {
      const next: Expense = {
        ...data,
        id: `exp-${Date.now()}`,
        createdAt: Date.now(),
      };
      setExpenses((prev) => [next, ...prev]);
      showToast(
        learnedEntry
          ? `Logged! AI learned “${learnedEntry.keyword}” → ${learnedEntry.category}`
          : data.source === 'voice'
            ? `Voice expense logged: ${data.category} (₹${data.amount})`
            : `Expense logged: ${data.category} (₹${data.amount})`
      );
    }
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast('Expense removed');
  };

  const handleAddRoommate = (name: string) => {
    const color = ROOMMATE_COLORS[roommates.length % ROOMMATE_COLORS.length];
    setRoommates((prev) => [...prev, { id: `rm-${Date.now()}`, name, color }]);
    showToast(`Added roommate ${name}`);
  };

  const handleAddBill = (bill: Omit<SplitBill, 'id'>) => {
    const created: SplitBill = { ...bill, id: `sb-${Date.now()}` };
    setBills((prev) => [created, ...prev]);
    showToast(`Added shared bill “${bill.title}”`);
  };

  const handleDeleteBill = (id: string) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
    showToast('Shared bill deleted');
  };

  const handleSettleUp = (settlement: Omit<Settlement, 'id'>) => {
    setSettlements((prev) => [{ ...settlement, id: `st-${Date.now()}` }, ...prev]);
    showToast('Balance settled up!');
  };

  const handleUpdateBudget = (category: ExpenseCategory, value: number) => {
    setBudgets((prev) => ({ ...prev, [category]: value }));
  };

  const handleResetDemo = () => {
    setExpenses(createSampleExpenses());
    setRoommates(SAMPLE_ROOMMATES);
    setBills(createSampleSplitBills());
    setSettlements(SAMPLE_SETTLEMENTS);
    setBudgets(DEFAULT_WEEKLY_BUDGETS);
    setLearnedKeywords({});
    showToast('Reset to fresh sample student data');
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: ReceiptText },
    { id: 'split', label: 'Split Bills', icon: Users },
    { id: 'insights', label: 'Insights', icon: Lightbulb, badge: alertCount },
  ];

  const learnedCount = Object.keys(learnedKeywords).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900">
              CampusSpend <span className="text-indigo-600">AI</span>
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Smart Student Finance
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                  />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <div className="font-semibold text-slate-800">Local AI Memory</div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Saved locally in browser ·{' '}
              <span className="font-semibold text-indigo-600">
                {learnedCount} learned
              </span>{' '}
              {learnedCount === 1 ? 'keyword' : 'keywords'}
            </p>
          </div>
          <button
            onClick={handleResetDemo}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample Data
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight">
              CampusSpend <span className="text-indigo-600">AI</span>
            </span>
          </div>

          <div className="hidden lg:block">
            <h1 className="text-lg font-extrabold text-slate-900 capitalize">
              {activeTab === 'split' ? 'Split Bills Tracker' : activeTab}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                exportExpensesToCSV(expenses);
                showToast('Exported all expenses to CSV');
              }}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
              title="Export CSV"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              CSV
            </button>
            <button
              onClick={() => openAddModal('voice')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              title="Log expense with voice"
            >
              <Mic className="h-4 w-4" />
              <span className="hidden sm:inline">Voice Entry</span>
            </button>
            <button
              onClick={() => openAddModal('manual')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              expenses={expenses}
              insights={insights}
              netSplitBalance={myBalance}
              onOpenAdd={openAddModal}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              onEdit={openEditModal}
              onDelete={handleDeleteExpense}
              onOpenAdd={openAddModal}
            />
          )}
          {activeTab === 'split' && (
            <SplitBillsView
              roommates={roommates}
              bills={bills}
              settlements={settlements}
              onAddRoommate={handleAddRoommate}
              onAddBill={handleAddBill}
              onDeleteBill={handleDeleteBill}
              onSettleUp={handleSettleUp}
            />
          )}
          {activeTab === 'insights' && (
            <InsightsView
              expenses={expenses}
              insights={insights}
              budgets={budgets}
              onUpdateBudget={handleUpdateBudget}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur-md lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition ${
                active ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-0.5 right-4 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Add / Edit / Voice Modal */}
      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
        learnedKeywords={learnedKeywords}
        initialMode={modalMode}
        editingExpense={editingExpense}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
