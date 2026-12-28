import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  ExpenseCategory,
  Roommate,
  Settlement,
  SplitBill,
} from '../types';
import { computeBalances, simplifyDebts } from '../data/sampleData';
import { formatINR, formatShortDate } from '../utils/analytics';
import { CategoryBadge } from './CategoryBadge';

interface SplitBillsViewProps {
  roommates: Roommate[];
  bills: SplitBill[];
  settlements: Settlement[];
  onAddRoommate: (name: string) => void;
  onAddBill: (bill: Omit<SplitBill, 'id'>) => void;
  onDeleteBill: (id: string) => void;
  onSettleUp: (settlement: Omit<Settlement, 'id'>) => void;
}

export const SplitBillsView: React.FC<SplitBillsViewProps> = ({
  roommates,
  bills,
  settlements,
  onAddRoommate,
  onAddBill,
  onDeleteBill,
  onSettleUp,
}) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidById, setPaidById] = useState(roommates[0]?.id ?? 'rm-me');
  const [participantIds, setParticipantIds] = useState<string[]>(roommates.map((r) => r.id));
  const [category, setCategory] = useState<ExpenseCategory>('Hostel & Rent');
  const [newRoommateName, setNewRoommateName] = useState('');
  const [showAddRoommate, setShowAddRoommate] = useState(false);

  const roommateMap = useMemo(
    () => Object.fromEntries(roommates.map((r) => [r.id, r])),
    [roommates]
  );

  const balances = useMemo(
    () => computeBalances(roommates, bills, settlements),
    [roommates, bills, settlements]
  );

  const debts = useMemo(() => simplifyDebts(balances), [balances]);

  const totalShared = useMemo(
    () => bills.reduce((sum, b) => sum + b.amount, 0),
    [bills]
  );

  const toggleParticipant = (id: string) => {
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!title.trim() || Number.isNaN(num) || num <= 0 || participantIds.length === 0) return;

    onAddBill({
      title: title.trim(),
      amount: Math.round(num * 100) / 100,
      paidById,
      participantIds,
      date: new Date().toISOString().slice(0, 10),
      category,
    });

    setTitle('');
    setAmount('');
    setParticipantIds(roommates.map((r) => r.id));
  };

  const handleAddRoommate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoommateName.trim()) return;
    onAddRoommate(newRoommateName.trim());
    setNewRoommateName('');
    setShowAddRoommate(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Split Bills Tracker</h2>
          <p className="text-xs text-slate-500">
            Track shared hostel/roommate bills with automatic debt simplification
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="tabular-nums rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
            Total shared: {formatINR(totalShared)}
          </span>
          <button
            onClick={() => setShowAddRoommate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <UserPlus className="h-4 w-4" />
            Add Roommate
          </button>
        </div>
      </div>

      {showAddRoommate && (
        <form
          onSubmit={handleAddRoommate}
          className="flex items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3"
        >
          <input
            type="text"
            value={newRoommateName}
            onChange={(e) => setNewRoommateName(e.target.value)}
            placeholder="Roommate name (e.g. Kabir)"
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            autoFocus
          />
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Add
          </button>
        </form>
      )}

      {/* Roommate Balances */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {roommates.map((rm) => {
          const bal = balances[rm.id] ?? 0;
          return (
            <div
              key={rm.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: rm.color }}
                >
                  {rm.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    {rm.name}
                    {rm.isMe && (
                      <span className="ml-1 text-[10px] font-semibold text-indigo-600">(me)</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {bal > 0.5 ? 'Gets back' : bal < -0.5 ? 'Owes' : 'Settled'}
                  </div>
                </div>
              </div>
              <div
                className={`tabular-nums mt-3 text-lg font-extrabold ${
                  bal > 0.5
                    ? 'text-emerald-600'
                    : bal < -0.5
                      ? 'text-red-600'
                      : 'text-slate-400'
                }`}
              >
                {bal > 0.5 ? `+${formatINR(bal)}` : formatINR(bal)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Who Owes Whom */}
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Who Owes Whom</h3>
            </div>
            {debts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl bg-emerald-50/70 px-4 py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-bold text-emerald-800">All settled up!</p>
                <p className="mt-0.5 text-xs text-emerald-600">
                  No pending hostel balances right now.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {debts.map((edge, idx) => {
                  const from = roommateMap[edge.fromId];
                  const to = roommateMap[edge.toId];
                  if (!from || !to) return null;
                  return (
                    <div
                      key={`${edge.fromId}-${edge.toId}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2 text-xs">
                        <span className="truncate font-bold text-slate-900">{from.name}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate font-bold text-slate-900">{to.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="tabular-nums text-sm font-extrabold text-indigo-700">
                          {formatINR(edge.amount)}
                        </span>
                        <button
                          onClick={() =>
                            onSettleUp({
                              fromId: edge.fromId,
                              toId: edge.toId,
                              amount: edge.amount,
                              date: new Date().toISOString().slice(0, 10),
                              note: 'Settled via CampusSpend',
                            })
                          }
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Settle
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add Shared Bill Form */}
          <form
            onSubmit={handleAddBill}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Add Shared Bill</h3>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='e.g. "Room 304 WiFi bill" or "Dinner"'
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
              required
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                required
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Paid by</label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {roommates.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Split equally between ({participantIds.length} selected)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {roommates.map((r) => {
                  const selected = participantIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleParticipant(r.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {r.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add & Split Bill
            </button>
          </form>
        </div>

        {/* Shared Bills & Settlements History */}
        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">Shared Hostel Bills</h3>
              <p className="text-xs text-slate-500">{bills.length} bills tracked</p>
            </div>
            <div className="divide-y divide-slate-100">
              {bills.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-slate-400">
                  No shared bills yet. Add one on the left!
                </div>
              ) : (
                bills.map((bill) => {
                  const payer = roommateMap[bill.paidById];
                  const share = Math.round(bill.amount / Math.max(1, bill.participantIds.length));
                  return (
                    <div
                      key={bill.id}
                      className="flex items-start justify-between gap-3 px-5 py-4 transition hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{bill.title}</span>
                          <CategoryBadge category={bill.category} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Paid by{' '}
                          <span className="font-semibold text-slate-700">
                            {payer?.name ?? 'Unknown'}
                          </span>{' '}
                          · {formatShortDate(bill.date)} · Split between{' '}
                          {bill.participantIds
                            .map((id) => roommateMap[id]?.name)
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="text-right">
                          <div className="tabular-nums text-sm font-extrabold text-slate-900">
                            {formatINR(bill.amount)}
                          </div>
                          <div className="tabular-nums text-[11px] text-slate-400">
                            {formatINR(share)}/person
                          </div>
                        </div>
                        <button
                          onClick={() => onDeleteBill(bill.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          title="Delete bill"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {settlements.length > 0 && (
            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-4">
              <h4 className="mb-2 text-xs font-bold tracking-wide text-emerald-800 uppercase">
                Recent Settlements
              </h4>
              <div className="space-y-1.5">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs text-emerald-900"
                  >
                    <span>
                      <strong>{roommateMap[s.fromId]?.name}</strong> paid{' '}
                      <strong>{roommateMap[s.toId]?.name}</strong> · {formatShortDate(s.date)}
                    </span>
                    <span className="tabular-nums font-bold">{formatINR(s.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
