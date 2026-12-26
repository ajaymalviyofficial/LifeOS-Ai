import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Routine, RoutineItem, RoutineSection } from '@/types/database';
import { DietPlannerSection } from '@/components/routine/DietPlannerSection';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const SECTIONS: { id: RoutineSection; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'office', label: 'Office' },
  { id: 'study', label: 'Study' },
  { id: 'gym', label: 'Gym' },
  { id: 'personal', label: 'Personal Time' },
  { id: 'night', label: 'Night' },
];

export function RoutinePage() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState<'routine' | 'diet'>('routine');
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [section, setSection] = useState<RoutineSection>('morning');
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const loadRoutine = useCallback(async () => {
    if (!user) return;
    const { data: rData } = await supabase
      .from('routines')
      .select('*')
      .eq('user_id', user.id)
      .eq('routine_date', today)
      .maybeSingle();

    if (!rData) {
      setRoutine(null);
      setItems([]);
      return;
    }

    setRoutine(rData as Routine);
    const { data: iData } = await supabase
      .from('routine_items')
      .select('*')
      .eq('routine_id', rData.id)
      .order('sort_order', { ascending: true });
    if (iData) setItems(iData as RoutineItem[]);
  }, [user, today]);

  useEffect(() => {
    loadRoutine();
  }, [loadRoutine]);

  const ensureRoutine = async () => {
    if (routine) return routine.id;
    const { data, error } = await supabase
      .from('routines')
      .insert({ user_id: user!.id, routine_date: today, title: 'Daily Routine' })
      .select()
      .single();
    if (error || !data) return null;
    setRoutine(data as Routine);
    return data.id as string;
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    const routineId = await ensureRoutine();
    if (!routineId) return;

    await supabase.from('routine_items').insert({
      user_id: user.id,
      routine_id: routineId,
      section,
      title: title.trim(),
      start_time: startTime || null,
      end_time: endTime || null,
      sort_order: items.length,
    });
    setTitle('');
    setStartTime('');
    setEndTime('');
    loadRoutine();
  };

  const handleGenerateAI = async () => {
    if (!user) return;
    setGenerating(true);
    setAiStatus(null);
    const { data, error } = await supabase.functions.invoke('ai-routine-plan', {
      body: { date: today },
    });

    if (error || !Array.isArray(data?.items)) {
      setGenerating(false);
      setAiStatus(
        'AI Routine Generator requires the ai-routine-plan Edge Function with GEMINI_API_KEY configured. You can build your routine manually below.'
      );
      return;
    }

    const routineId = await ensureRoutine();
    if (routineId) {
      await supabase.from('routine_items').delete().eq('routine_id', routineId);
      const rows = data.items.map(
        (it: { section: RoutineSection; title: string; startTime?: string; endTime?: string }, idx: number) => ({
          user_id: user.id,
          routine_id: routineId,
          section: it.section || 'morning',
          title: it.title,
          start_time: it.startTime || null,
          end_time: it.endTime || null,
          sort_order: idx,
        })
      );
      await supabase.from('routine_items').insert(rows);
    }
    setGenerating(false);
    loadRoutine();
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const a = items[idx];
    const b = items[targetIdx];
    await Promise.all([
      supabase.from('routine_items').update({ sort_order: targetIdx }).eq('id', a.id),
      supabase.from('routine_items').update({ sort_order: idx }).eq('id', b.id),
    ]);
    loadRoutine();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Routine &amp; Diet</h1>
          <p className="text-sm text-[#9CA3AF]">Plan your day and Indian meal schedule</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('routine')}
            className={`rounded-xl px-4 py-2 text-xs font-medium ${
              tab === 'routine'
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937]'
            }`}
          >
            Daily Routine
          </button>
          <button
            type="button"
            onClick={() => setTab('diet')}
            className={`rounded-xl px-4 py-2 text-xs font-medium ${
              tab === 'diet'
                ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                : 'bg-[#111827] text-[#9CA3AF] border border-[#1F2937]'
            }`}
          >
            AI Diet Planner
          </button>
        </div>
      </div>

      {tab === 'diet' ? (
        <DietPlannerSection />
      ) : (
        <div className="space-y-4">
          <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">Today&apos;s Routine ({today})</h2>
              <p className="text-xs text-[#9CA3AF]">
                {items.filter((i) => i.is_completed).length}/{items.length} blocks completed
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={handleGenerateAI} disabled={generating}>
              <Sparkles className="h-4 w-4 text-[#38BDF8]" />
              {generating ? 'Generating...' : 'Generate AI Routine'}
            </Button>
          </Card>

          {aiStatus && (
            <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#38BDF8]">
              {aiStatus}
            </div>
          )}

          <Card>
            <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#9CA3AF]">Section</label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value as RoutineSection)}
                  className="h-11 w-full rounded-xl px-3 text-sm"
                >
                  {SECTIONS.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Activity"
                  required
                  placeholder="e.g., Morning walk & hydration"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <Input label="Start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              <Button type="submit">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </form>
          </Card>

          <div className="space-y-3">
            {items.length === 0 ? (
              <Card className="text-center py-8 text-sm text-[#9CA3AF]">
                No routine items for today yet. Add one above or generate with AI.
              </Card>
            ) : (
              items.map((item, idx) => (
                <Card key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from('routine_items')
                          .update({ is_completed: !item.is_completed })
                          .eq('id', item.id);
                        loadRoutine();
                      }}
                      className="text-[#9CA3AF] hover:text-[#22C55E]"
                    >
                      {item.is_completed ? (
                        <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${item.is_completed ? 'line-through text-[#6B7280]' : 'text-white'}`}>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#9CA3AF] capitalize">
                        {item.section} {item.start_time ? `· ${item.start_time.slice(0, 5)}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveItem(idx, -1)} className="p-1.5 text-[#9CA3AF] hover:text-white">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => moveItem(idx, 1)} className="p-1.5 text-[#9CA3AF] hover:text-white">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('routine_items').delete().eq('id', item.id);
                        loadRoutine();
                      }}
                      className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
