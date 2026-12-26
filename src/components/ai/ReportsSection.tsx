import { useCallback, useEffect, useState } from 'react';
import { FileDown, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

interface ReportSummary {
  tasksCompleted: number;
  tasksPending: number;
  caloriesTotal: number;
  proteinTotal: number;
  waterTotalMl: number;
  avgSleepHours: number;
  habitsDone: number;
  incomeInr: number;
  expenseInr: number;
  latestWeightKg: number | null;
}

export function ReportsSection() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [aiNarrative, setAiNarrative] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadReport = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setAiNarrative(null);

    const end = new Date();
    const start = new Date();
    if (period === 'weekly') start.setDate(end.getDate() - 6);
    else if (period === 'monthly') start.setDate(1);

    const startStr = start.toISOString().slice(0, 10);
    const endStr = end.toISOString().slice(0, 10);

    const [tasks, food, water, sleep, habits, income, expense, weight] = await Promise.all([
      supabase.from('daily_tasks').select('is_completed').eq('user_id', user.id).gte('due_date', startStr).lte('due_date', endStr),
      supabase.from('food_entries').select('calories,protein_g').eq('user_id', user.id).gte('entry_date', startStr).lte('entry_date', endStr),
      supabase.from('water_entries').select('amount_ml').eq('user_id', user.id).gte('entry_date', startStr).lte('entry_date', endStr),
      supabase.from('sleep_entries').select('duration_minutes').eq('user_id', user.id).gte('entry_date', startStr).lte('entry_date', endStr),
      supabase.from('habit_completions').select('id').eq('user_id', user.id).gte('completed_date', startStr).lte('completed_date', endStr),
      supabase.from('income_entries').select('amount_inr').eq('user_id', user.id).gte('entry_date', startStr).lte('entry_date', endStr),
      supabase.from('expense_entries').select('amount_inr').eq('user_id', user.id).gte('entry_date', startStr).lte('entry_date', endStr),
      supabase.from('weight_entries').select('weight_kg').eq('user_id', user.id).order('entry_date', { ascending: false }).limit(1).maybeSingle(),
    ]);

    const tList = tasks.data || [];
    const sList = sleep.data || [];
    const avgSleep =
      sList.length > 0
        ? Number((sList.reduce((a, b) => a + b.duration_minutes, 0) / sList.length / 60).toFixed(1))
        : 0;

    setSummary({
      tasksCompleted: tList.filter((t) => t.is_completed).length,
      tasksPending: tList.filter((t) => !t.is_completed).length,
      caloriesTotal: Math.round((food.data || []).reduce((a, b) => a + Number(b.calories), 0)),
      proteinTotal: Math.round((food.data || []).reduce((a, b) => a + Number(b.protein_g), 0)),
      waterTotalMl: (water.data || []).reduce((a, b) => a + Number(b.amount_ml), 0),
      avgSleepHours: avgSleep,
      habitsDone: (habits.data || []).length,
      incomeInr: Math.round((income.data || []).reduce((a, b) => a + Number(b.amount_inr), 0)),
      expenseInr: Math.round((expense.data || []).reduce((a, b) => a + Number(b.amount_inr), 0)),
      latestWeightKg: weight.data?.weight_kg ? Number(weight.data.weight_kg) : null,
    });
    setLoading(false);
  }, [user, period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const generateAiSummary = async () => {
    if (!summary) return;
    setGenerating(true);
    const { data, error } = await supabase.functions.invoke('ai-report-summary', {
      body: { period, summaryData: summary },
    });
    setGenerating(false);
    if (error || !data?.summary) {
      setAiNarrative(
        'AI Report Summary requires the ai-report-summary Edge Function with GEMINI_API_KEY configured.'
      );
      return;
    }
    setAiNarrative(String(data.summary));
  };

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium capitalize ${
                period === p
                  ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                  : 'bg-[#0B111E] text-[#9CA3AF] border border-[#1F2937]'
              }`}
            >
              {p} Report
            </button>
          ))}
        </div>

        <div className="flex gap-2 print:hidden">
          <Button size="sm" variant="secondary" onClick={generateAiSummary} disabled={generating || !summary}>
            <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
            {generating ? 'Summarizing...' : 'AI Summary'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <FileDown className="h-3.5 w-3.5" />
            Export PDF
          </Button>
        </div>
      </Card>

      {aiNarrative && (
        <Card className="border-[#38BDF8]/30 bg-[#38BDF8]/5 space-y-1.5">
          <span className="text-xs font-semibold uppercase text-[#38BDF8]">AI Summary</span>
          <p className="text-sm text-[#E5E7EB] whitespace-pre-wrap">{aiNarrative}</p>
        </Card>
      )}

      {loading || !summary ? (
        <Card className="text-sm text-[#9CA3AF]">Loading report...</Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Tasks</span>
            <p className="text-lg font-bold text-white">
              {summary.tasksCompleted} done / {summary.tasksPending} pending
            </p>
          </Card>
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Food &amp; Protein</span>
            <p className="text-lg font-bold text-white">
              {summary.caloriesTotal} kcal · {summary.proteinTotal}g
            </p>
          </Card>
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Water</span>
            <p className="text-lg font-bold text-[#38BDF8]">{summary.waterTotalMl} ml</p>
          </Card>
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Avg Sleep</span>
            <p className="text-lg font-bold text-white">{summary.avgSleepHours} hrs</p>
          </Card>
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Habits Completed</span>
            <p className="text-lg font-bold text-[#22C55E]">{summary.habitsDone}</p>
          </Card>
          <Card className="p-4">
            <span className="text-xs text-[#9CA3AF]">Finance (₹)</span>
            <p className="text-lg font-bold text-white">
              +₹{summary.incomeInr.toLocaleString('en-IN')} / -₹{summary.expenseInr.toLocaleString('en-IN')}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
