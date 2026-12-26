import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Receipt, Trash2, Wallet, TrendingUp, TrendingDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Budget, ExpenseCategory, ExpenseEntry, IncomeEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Other',
];

export function FinancePage() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);

  const [incomes, setIncomes] = useState<IncomeEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [budget, setBudget] = useState<Budget | null>(null);

  // Forms
  const [tab, setTab] = useState<'expense' | 'income' | 'budget'>('expense');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(today);
  const [note, setNote] = useState('');
  const [incomeSource, setIncomeSource] = useState('');
  const [foodBudgetInr, setFoodBudgetInr] = useState('');
  const [personalBudgetInr, setPersonalBudgetInr] = useState('');
  const [savingsTargetInr, setSavingsTargetInr] = useState('');
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFinance = useCallback(async () => {
    if (!user) return;
    const monthStart = `${currentMonth}-01`;
    const [incRes, expRes, budRes] = await Promise.all([
      supabase
        .from('income_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_date', monthStart)
        .order('entry_date', { ascending: false }),
      supabase
        .from('expense_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_date', monthStart)
        .order('entry_date', { ascending: false }),
      supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .eq('month_year', currentMonth)
        .maybeSingle(),
    ]);

    if (incRes.data) setIncomes(incRes.data as IncomeEntry[]);
    if (expRes.data) setExpenses(expRes.data as ExpenseEntry[]);
    if (budRes.data) {
      const b = budRes.data as Budget;
      setBudget(b);
      setFoodBudgetInr(String(b.food_budget_inr));
      setPersonalBudgetInr(String(b.personal_budget_inr));
      setSavingsTargetInr(String(b.savings_target_inr));
    }
  }, [user, currentMonth]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const totalIncome = useMemo(
    () => incomes.reduce((s, i) => s + Number(i.amount_inr), 0),
    [incomes]
  );
  const totalExpense = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.amount_inr), 0),
    [expenses]
  );
  const monthlyBudget = budget
    ? Number(budget.food_budget_inr) + Number(budget.personal_budget_inr)
    : 0;
  const remainingBudget = monthlyBudget - totalExpense;
  const savings = totalIncome - totalExpense;

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    expenses.forEach((e) => {
      map.set(e.category, (map.get(e.category) || 0) + Number(e.amount_inr));
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !amount) return;
    setError(null);
    const { error: err } = await supabase.from('expense_entries').insert({
      user_id: user.id,
      entry_date: entryDate,
      merchant: merchant.trim() || null,
      category,
      amount_inr: Number(amount),
      note: note.trim() || null,
      ocr_verified: Boolean(ocrMessage),
    });
    if (err) {
      setError(err.message);
      return;
    }
    setMerchant('');
    setAmount('');
    setNote('');
    setOcrMessage(null);
    loadFinance();
  };

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !incomeSource.trim() || !amount) return;
    setError(null);
    const { error: err } = await supabase.from('income_entries').insert({
      user_id: user.id,
      entry_date: entryDate,
      source: incomeSource.trim(),
      amount_inr: Number(amount),
      note: note.trim() || null,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setIncomeSource('');
    setAmount('');
    setNote('');
    loadFinance();
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const { error: err } = await supabase.from('budgets').upsert(
      {
        user_id: user.id,
        month_year: currentMonth,
        food_budget_inr: Number(foodBudgetInr) || 0,
        personal_budget_inr: Number(personalBudgetInr) || 0,
        savings_target_inr: Number(savingsTargetInr) || 0,
      },
      { onConflict: 'user_id,month_year' }
    );
    if (err) setError(err.message);
    else loadFinance();
  };

  const handleReceiptScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrMessage('Scanning receipt...');
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || '').split(',')[1] || '';
      const { data, error: fnErr } = await supabase.functions.invoke('ai-receipt-scan', {
        body: { imageBase64: base64, mimeType: file.type },
      });
      if (fnErr || !data?.amount) {
        setOcrMessage(
          'Receipt OCR requires the ai-receipt-scan Edge Function with GEMINI_API_KEY. Please enter the expense manually below.'
        );
        return;
      }
      setMerchant(data.merchant || '');
      setAmount(String(data.amount || ''));
      if (data.date) setEntryDate(data.date);
      if (EXPENSE_CATEGORIES.includes(data.category)) setCategory(data.category);
      setOcrMessage('Receipt detected — please confirm details before saving.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Finance Management (₹)</h1>
        <p className="text-sm text-[#9CA3AF]">Monthly overview for {currentMonth}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <TrendingUp className="h-3.5 w-3.5 text-[#22C55E]" /> Income
          </div>
          <p className="text-xl font-bold text-[#22C55E]">₹{totalIncome.toLocaleString('en-IN')}</p>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <TrendingDown className="h-3.5 w-3.5 text-[#F87171]" /> Expenses
          </div>
          <p className="text-xl font-bold text-white">₹{totalExpense.toLocaleString('en-IN')}</p>
        </Card>
        <Card className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <Wallet className="h-3.5 w-3.5 text-[#38BDF8]" /> Remaining Budget
          </div>
          <p className={`text-xl font-bold ${remainingBudget >= 0 ? 'text-[#38BDF8]' : 'text-[#F87171]'}`}>
            ₹{remainingBudget.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[#9CA3AF]">Net Savings</span>
          <p className={`text-xl font-bold ${savings >= 0 ? 'text-[#22C55E]' : 'text-[#F87171]'}`}>
            ₹{savings.toLocaleString('en-IN')}
          </p>
        </Card>
      </div>

      {/* Action Tabs */}
      <div className="flex gap-2">
        {(['expense', 'income', 'budget'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-xs font-medium capitalize ${
              tab === t
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'expense' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Add Expense</h2>
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-xs text-[#38BDF8] cursor-pointer">
              <Receipt className="h-3.5 w-3.5" />
              Scan Receipt
              <input type="file" accept="image/*" onChange={handleReceiptScan} className="hidden" />
            </label>
          </div>
          {ocrMessage && (
            <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#38BDF8]">
              {ocrMessage}
            </div>
          )}
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
            <Input
              label="Amount (₹)"
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#9CA3AF]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="h-11 w-full rounded-xl px-3.5 text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <Input
              label="Merchant / Title"
              placeholder="e.g., Zomato, Metro"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
            />
            <Input label="Date" type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
            <div className="sm:col-span-2 lg:col-span-3">
              <Input label="Note (Optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add Expense
            </Button>
          </form>
        </Card>
      )}

      {tab === 'income' && (
        <Card>
          <form onSubmit={handleAddIncome} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Input
              label="Source"
              required
              placeholder="Salary, Freelance"
              value={incomeSource}
              onChange={(e) => setIncomeSource(e.target.value)}
            />
            <Input
              label="Amount (₹)"
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Input label="Date" type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add Income
            </Button>
          </form>
        </Card>
      )}

      {tab === 'budget' && (
        <Card>
          <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Input
              label="Food Budget (₹)"
              type="number"
              min={0}
              value={foodBudgetInr}
              onChange={(e) => setFoodBudgetInr(e.target.value)}
            />
            <Input
              label="Personal Budget (₹)"
              type="number"
              min={0}
              value={personalBudgetInr}
              onChange={(e) => setPersonalBudgetInr(e.target.value)}
            />
            <Input
              label="Savings Target (₹)"
              type="number"
              min={0}
              value={savingsTargetInr}
              onChange={(e) => setSavingsTargetInr(e.target.value)}
            />
            <Button type="submit">Save Budget</Button>
          </form>
        </Card>
      )}

      {/* Category Breakdown & History */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Category Breakdown</h3>
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No expenses recorded this month.</p>
          ) : (
            <div className="space-y-2.5">
              {categoryBreakdown.map(([cat, amt]) => {
                const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-white">{cat}</span>
                      <span className="text-[#9CA3AF]">₹{amt.toLocaleString('en-IN')} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#1F2937] overflow-hidden">
                      <div className="h-full bg-[#22C55E]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Recent Expenses</h3>
          {expenses.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No expenses logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {expenses.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      ₹{Number(e.amount_inr).toLocaleString('en-IN')} ·{' '}
                      <span className="text-[#22C55E]">{e.category}</span>
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {e.merchant || 'Expense'} · {e.entry_date}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('expense_entries').delete().eq('id', e.id).eq('user_id', user!.id);
                      loadFinance();
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
