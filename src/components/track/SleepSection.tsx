import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { SleepEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MiniBarChart } from '@/components/ui/MiniChart';

export function SleepSection() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [entries, setEntries] = useState<SleepEntry[]>([]);
  const [sleepGoalHours, setSleepGoalHours] = useState(8);
  const [entryDate, setEntryDate] = useState(today);
  const [sleepStart, setSleepStart] = useState('22:30');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [note, setNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [range, setRange] = useState<'week' | 'month'>('week');
  const [error, setError] = useState<string | null>(null);

  const loadSleep = useCallback(async () => {
    if (!user) return;
    const [sleepRes, settingsRes] = await Promise.all([
      supabase
        .from('sleep_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('entry_date', { ascending: false })
        .limit(30),
      supabase.from('user_settings').select('daily_sleep_goal_hours').eq('user_id', user.id).maybeSingle(),
    ]);
    if (sleepRes.data) setEntries(sleepRes.data as SleepEntry[]);
    if (settingsRes.data?.daily_sleep_goal_hours) {
      setSleepGoalHours(Number(settingsRes.data.daily_sleep_goal_hours));
    }
  }, [user]);

  useEffect(() => {
    loadSleep();
  }, [loadSleep]);

  const computeDuration = (dateStr: string, startHHMM: string, wakeHHMM: string) => {
    const start = new Date(`${dateStr}T${startHHMM}:00`);
    const wake = new Date(`${dateStr}T${wakeHHMM}:00`);
    if (wake <= start) {
      // Sleep started the previous night or crossed midnight
      wake.setDate(wake.getDate() + 1);
    }
    const mins = Math.round((wake.getTime() - start.getTime()) / 60000);
    return { startIso: start.toISOString(), wakeIso: wake.toISOString(), mins };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const { startIso, wakeIso, mins } = computeDuration(entryDate, sleepStart, wakeTime);
    if (mins <= 0 || mins > 1440) {
      setError('Sleep duration must be between 1 minute and 24 hours.');
      return;
    }

    const payload = {
      user_id: user.id,
      entry_date: entryDate,
      sleep_start: startIso,
      wake_time: wakeIso,
      duration_minutes: mins,
      source: 'manual' as const,
      note: note.trim() || null,
    };

    const res = editingId
      ? await supabase.from('sleep_entries').update(payload).eq('id', editingId).eq('user_id', user.id)
      : await supabase.from('sleep_entries').insert(payload);

    if (res.error) {
      setError(res.error.message);
      return;
    }

    setEditingId(null);
    setNote('');
    loadSleep();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('sleep_entries').delete().eq('id', id).eq('user_id', user.id);
    loadSleep();
  };

  const latestSleep = entries[0];
  const latestHours = latestSleep ? (latestSleep.duration_minutes / 60).toFixed(1) : null;

  const chartData = useMemo(() => {
    const limit = range === 'week' ? 7 : 30;
    return entries
      .slice(0, limit)
      .reverse()
      .map((e) => ({
        label: e.entry_date.slice(5),
        value: Number((e.duration_minutes / 60).toFixed(1)),
      }));
  }, [entries, range]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#38BDF8]/15 border border-[#38BDF8]/30">
            <Moon className="h-6 w-6 text-[#38BDF8]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Sleep Tracking</h2>
            <p className="text-xs text-[#9CA3AF]">
              Latest: {latestHours ? `${latestHours} hrs` : 'No sleep logged'} · Goal: {sleepGoalHours} hrs
            </p>
          </div>
        </div>
        <span className="rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-[11px] text-[#9CA3AF]">
          Manual tracking (Wearable sync ready)
        </span>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <form onSubmit={handleSubmit} className="space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {editingId ? 'Edit Sleep Log' : 'Log Sleep'}
            </h3>
            <Input
              label="Date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Sleep Start"
                type="time"
                required
                value={sleepStart}
                onChange={(e) => setSleepStart(e.target.value)}
              />
              <Input
                label="Wake-up Time"
                type="time"
                required
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
              />
            </div>
            <Input
              label="Note (Optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Restful sleep"
            />
            <div className="flex justify-end gap-2">
              {editingId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingId(null);
                    setNote('');
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                {editingId ? 'Update' : 'Save Sleep'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Sleep Duration (hrs)</h3>
            <div className="flex gap-1">
              {(['week', 'month'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs capitalize ${
                    range === r ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <MiniBarChart data={chartData} unit="hrs" color="#38BDF8" goal={sleepGoalHours} />
        </Card>
      </div>

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-white">Sleep History</h3>
        {entries.length === 0 ? (
          <p className="text-xs text-[#9CA3AF]">No sleep entries recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {entries.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3.5 py-2.5"
              >
                <div>
                  <span className="text-sm font-medium text-white">
                    {(e.duration_minutes / 60).toFixed(1)} hrs
                  </span>
                  <span className="ml-2 text-xs text-[#9CA3AF]">{e.entry_date}</span>
                  {e.note && <p className="text-[11px] text-[#6B7280]">{e.note}</p>}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(e.id);
                      setEntryDate(e.entry_date);
                      setSleepStart(new Date(e.sleep_start).toTimeString().slice(0, 5));
                      setWakeTime(new Date(e.wake_time).toTimeString().slice(0, 5));
                      setNote(e.note || '');
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-white"
                    aria-label="Edit sleep entry"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(e.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    aria-label="Delete sleep entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
