import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Flame, Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Habit, HabitCompletion } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const PRESET_HABITS = ['Drink Water', 'Read Books', 'Exercise', 'Walk', 'Study', 'Sleep Early'];

export function HabitsSection() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [name, setName] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [targetDays, setTargetDays] = useState('7');
  const [reminderTime, setReminderTime] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHabits = useCallback(async () => {
    if (!user) return;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [hRes, cRes] = await Promise.all([
      supabase.from('habits').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at'),
      supabase
        .from('habit_completions')
        .select('*')
        .eq('user_id', user.id)
        .gte('completed_date', sevenDaysAgo.toISOString().slice(0, 10)),
    ]);

    if (hRes.data) setHabits(hRes.data as Habit[]);
    if (cRes.data) setCompletions(cRes.data as HabitCompletion[]);
  }, [user]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setError(null);
    const payload = {
      user_id: user.id,
      name: name.trim(),
      frequency,
      target_days_per_week: frequency === 'daily' ? 7 : Math.min(7, Math.max(1, Number(targetDays) || 3)),
      reminder_time: reminderTime || null,
    };

    const res = editingId
      ? await supabase.from('habits').update(payload).eq('id', editingId).eq('user_id', user.id)
      : await supabase.from('habits').insert(payload);

    if (res.error) {
      setError(res.error.message);
      return;
    }
    setEditingId(null);
    setName('');
    setReminderTime('');
    loadHabits();
  };

  const toggleToday = async (habit: Habit) => {
    if (!user) return;
    const existing = completions.find((c) => c.habit_id === habit.id && c.completed_date === today);

    if (existing) {
      await supabase.from('habit_completions').delete().eq('id', existing.id).eq('user_id', user.id);
      const nextStreak = Math.max(0, habit.current_streak - 1);
      await supabase.from('habits').update({ current_streak: nextStreak }).eq('id', habit.id);
    } else {
      await supabase.from('habit_completions').insert({
        user_id: user.id,
        habit_id: habit.id,
        completed_date: today,
      });
      const nextStreak = habit.current_streak + 1;
      const nextBest = Math.max(habit.best_streak, nextStreak);
      await supabase
        .from('habits')
        .update({ current_streak: nextStreak, best_streak: nextBest })
        .eq('id', habit.id);
    }
    loadHabits();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('habits').delete().eq('id', id).eq('user_id', user.id);
    loadHabits();
  };

  const weeklyProgressPct = useMemo(() => {
    if (habits.length === 0) return 0;
    const totalTarget = habits.reduce((sum, h) => sum + h.target_days_per_week, 0);
    return Math.min(100, Math.round((completions.length / Math.max(totalTarget, 1)) * 100));
  }, [habits, completions]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Habit Tracker</h2>
          <p className="text-xs text-[#9CA3AF]">
            Weekly consistency: {weeklyProgressPct}% ({completions.length} check-ins in last 7 days)
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_HABITS.filter((p) => !habits.some((h) => h.name.toLowerCase() === p.toLowerCase()))
            .slice(0, 3)
            .map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setName(preset)}
                className="rounded-lg border border-[#1F2937] bg-[#0B111E] px-2.5 py-1 text-xs text-[#9CA3AF] hover:text-white"
              >
                + {preset}
              </button>
            ))}
        </div>
      </Card>

      <Card>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Input
            label={editingId ? 'Edit Habit' : 'New Habit'}
            required
            placeholder="e.g., Read 20 pages"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#9CA3AF]">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly')}
              className="h-11 w-full rounded-xl px-3.5 text-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          {frequency === 'weekly' ? (
            <Input
              label="Days / Week"
              type="number"
              min={1}
              max={7}
              value={targetDays}
              onChange={(e) => setTargetDays(e.target.value)}
            />
          ) : (
            <Input
              label="Reminder (Optional)"
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
            />
          )}
          <Button type="submit" className="w-full">
            <Plus className="h-4 w-4" />
            {editingId ? 'Update' : 'Add Habit'}
          </Button>
        </form>
      </Card>

      <div className="space-y-2.5">
        {habits.length === 0 ? (
          <Card className="text-center py-8 text-sm text-[#9CA3AF]">
            No habits yet. Add one above or pick a quick preset.
          </Card>
        ) : (
          habits.map((habit) => {
            const doneToday = completions.some(
              (c) => c.habit_id === habit.id && c.completed_date === today
            );
            const weekCount = completions.filter((c) => c.habit_id === habit.id).length;

            return (
              <Card key={habit.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleToday(habit)}
                    className="text-[#9CA3AF] hover:text-[#22C55E] shrink-0"
                    aria-label="Toggle habit"
                  >
                    {doneToday ? (
                      <CheckCircle2 className="h-6 w-6 text-[#22C55E]" />
                    ) : (
                      <Circle className="h-6 w-6" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{habit.name}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9CA3AF] mt-0.5">
                      <span className="inline-flex items-center gap-1 text-[#22C55E]">
                        <Flame className="h-3 w-3" /> {habit.current_streak}d streak
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                        <Trophy className="h-3 w-3" /> Best {habit.best_streak}d
                      </span>
                      <span>
                        {weekCount}/{habit.target_days_per_week} this week
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(habit.id);
                      setName(habit.name);
                      setFrequency(habit.frequency);
                      setTargetDays(String(habit.target_days_per_week));
                      setReminderTime(habit.reminder_time || '');
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-white"
                    aria-label="Edit habit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(habit.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    aria-label="Delete habit"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
