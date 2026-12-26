import { useCallback, useEffect, useMemo, useState } from 'react';
import { Droplets, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { WaterEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MiniBarChart } from '@/components/ui/MiniChart';

export function WaterSection() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [entries, setEntries] = useState<WaterEntry[]>([]);
  const [goalMl, setGoalMl] = useState(2500);
  const [customMl, setCustomMl] = useState('250');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState('');
  const [chartRange, setChartRange] = useState<'week' | 'month'>('week');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWater = useCallback(async () => {
    if (!user) return;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [entriesRes, settingsRes] = await Promise.all([
      supabase
        .from('water_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('entry_date', thirtyDaysAgo.toISOString().slice(0, 10))
        .order('logged_at', { ascending: false }),
      supabase.from('user_settings').select('daily_water_goal_ml, water_reminder_enabled').eq('user_id', user.id).maybeSingle(),
    ]);

    if (entriesRes.data) setEntries(entriesRes.data as WaterEntry[]);
    if (settingsRes.data) {
      setGoalMl(settingsRes.data.daily_water_goal_ml || 2500);
      setReminderEnabled(Boolean(settingsRes.data.water_reminder_enabled));
    }
  }, [user]);

  useEffect(() => {
    loadWater();
  }, [loadWater]);

  const addWater = async (ml: number) => {
    if (!user || ml <= 0 || ml > 5000) return;
    setError(null);
    const { error: err } = await supabase.from('water_entries').insert({
      user_id: user.id,
      entry_date: today,
      amount_ml: ml,
    });
    if (err) setError(err.message);
    else loadWater();
  };

  const handleSaveEdit = async (id: string) => {
    if (!user) return;
    const val = Number(editVal);
    if (val <= 0 || val > 5000) return;
    await supabase.from('water_entries').update({ amount_ml: val }).eq('id', id).eq('user_id', user.id);
    setEditingId(null);
    loadWater();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('water_entries').delete().eq('id', id).eq('user_id', user.id);
    loadWater();
  };

  const updateSettings = async (nextGoal: number, nextReminder: boolean) => {
    if (!user || nextGoal <= 0) return;
    setGoalMl(nextGoal);
    setReminderEnabled(nextReminder);
    await supabase
      .from('user_settings')
      .update({ daily_water_goal_ml: nextGoal, water_reminder_enabled: nextReminder })
      .eq('user_id', user.id);
  };

  const todayEntries = useMemo(() => entries.filter((e) => e.entry_date === today), [entries, today]);
  const consumedMl = useMemo(() => todayEntries.reduce((sum, e) => sum + e.amount_ml, 0), [todayEntries]);
  const remainingMl = Math.max(0, goalMl - consumedMl);
  const progressPct = Math.min(100, Math.round((consumedMl / Math.max(goalMl, 1)) * 100));

  const chartData = useMemo(() => {
    const days = chartRange === 'week' ? 7 : 30;
    const byDate = new Map<string, number>();
    entries.forEach((e) => {
      byDate.set(e.entry_date, (byDate.get(e.entry_date) || 0) + e.amount_ml);
    });
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push({
        label: chartRange === 'week' ? d.toLocaleDateString('en-IN', { weekday: 'short' }) : key.slice(8),
        value: byDate.get(key) || 0,
      });
    }
    return out;
  }, [entries, chartRange]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      <Card className="flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="relative h-28 w-28 shrink-0">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r={radius} stroke="#1F2937" strokeWidth="8" fill="none" />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#38BDF8"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-white">{progressPct}%</span>
              <Droplets className="h-3.5 w-3.5 text-[#38BDF8]" />
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">Water Tracking</h2>
            <p className="text-sm text-[#D1D5DB]">
              Consumed: <span className="font-semibold text-[#38BDF8]">{consumedMl} ml</span>
            </p>
            <p className="text-xs text-[#9CA3AF]">
              Remaining: {remainingMl} ml · Goal: {goalMl} ml
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[250, 500, 750].map((ml) => (
            <Button key={ml} size="sm" variant="secondary" onClick={() => addWater(ml)}>
              +{ml} ml
            </Button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Custom Add & Settings</h3>
          <div className="flex gap-2">
            <Input
              type="number"
              min={10}
              max={5000}
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              placeholder="ml"
            />
            <Button onClick={() => addWater(Number(customMl))}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[#1F2937]">
            <label className="text-xs text-[#9CA3AF]">Daily Goal (ml)</label>
            <input
              type="number"
              min={500}
              max={10000}
              step={100}
              value={goalMl}
              onChange={(e) => updateSettings(Number(e.target.value), reminderEnabled)}
              className="h-9 w-24 rounded-lg px-2.5 text-xs text-right"
            />
          </div>
          <label className="flex items-center justify-between text-xs text-[#9CA3AF] cursor-pointer">
            <span>Hydration reminders</span>
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => updateSettings(goalMl, e.target.checked)}
            />
          </label>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Intake Graph</h3>
            <div className="flex gap-1">
              {(['week', 'month'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setChartRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs capitalize ${
                    chartRange === r ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <MiniBarChart data={chartData} unit="ml" color="#38BDF8" goal={goalMl} />
        </Card>
      </div>

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-white">Today&apos;s History</h3>
        {todayEntries.length === 0 ? (
          <p className="text-xs text-[#9CA3AF]">No water entries logged today.</p>
        ) : (
          <div className="space-y-2">
            {todayEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3.5 py-2.5"
              >
                {editingId === entry.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={editVal}
                      onChange={(e) => setEditVal(e.target.value)}
                      className="h-8 w-24 rounded-lg px-2 text-xs"
                    />
                    <Button size="sm" onClick={() => handleSaveEdit(entry.id)}>
                      Save
                    </Button>
                  </div>
                ) : (
                  <div>
                    <span className="text-sm font-medium text-white">{entry.amount_ml} ml</span>
                    <span className="ml-2 text-xs text-[#6B7280]">
                      {new Date(entry.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditVal(String(entry.amount_ml));
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-white"
                    aria-label="Edit water entry"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    aria-label="Delete water entry"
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
