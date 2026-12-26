import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { WeightEntry } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MiniBarChart } from '@/components/ui/MiniChart';

export function WeightSection() {
  const { user, profile, refreshProfile } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [weightKg, setWeightKg] = useState('');
  const [entryDate, setEntryDate] = useState(today);
  const [note, setNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [range, setRange] = useState<'week' | 'month'>('week');
  const [error, setError] = useState<string | null>(null);

  const loadWeight = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from('weight_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('entry_date', { ascending: false })
      .limit(60);
    if (err) setError(err.message);
    if (data) setEntries(data as WeightEntry[]);
  }, [user]);

  useEffect(() => {
    loadWeight();
  }, [loadWeight]);

  const computeBmi = (kg: number) => {
    if (!profile?.height_cm || profile.height_cm <= 0) return null;
    const m = profile.height_cm / 100;
    return Number((kg / (m * m)).toFixed(1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weightKg) return;
    setError(null);
    const kg = Number(weightKg);
    const bmi = computeBmi(kg);

    if (editingId) {
      const { error: err } = await supabase
        .from('weight_entries')
        .update({ weight_kg: kg, entry_date: entryDate, bmi, note: note.trim() || null })
        .eq('id', editingId)
        .eq('user_id', user.id);
      if (err) {
        setError(err.message);
        return;
      }
      setEditingId(null);
    } else {
      const { error: err } = await supabase.from('weight_entries').insert({
        user_id: user.id,
        weight_kg: kg,
        entry_date: entryDate,
        bmi,
        note: note.trim() || null,
      });
      if (err) {
        setError(err.message);
        return;
      }
      // Keep profile's current_weight_kg synced with latest log
      await supabase.from('profiles').update({ current_weight_kg: kg }).eq('user_id', user.id);
      await refreshProfile();
    }

    setWeightKg('');
    setNote('');
    loadWeight();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('weight_entries').delete().eq('id', id).eq('user_id', user.id);
    loadWeight();
  };

  const latestWeight = entries[0]?.weight_kg ?? profile?.current_weight_kg ?? null;
  const startingWeight = profile?.starting_weight_kg ?? entries[entries.length - 1]?.weight_kg ?? null;
  const targetWeight = profile?.target_weight_kg ?? null;
  const latestBmi = latestWeight ? computeBmi(Number(latestWeight)) : null;

  const deltaFromStart =
    latestWeight !== null && startingWeight !== null
      ? Number((Number(latestWeight) - Number(startingWeight)).toFixed(1))
      : null;

  const chartData = useMemo(() => {
    const limit = range === 'week' ? 7 : 30;
    return entries
      .slice(0, limit)
      .reverse()
      .map((e) => ({
        label: e.entry_date.slice(5),
        value: Number(e.weight_kg),
      }));
  }, [entries, range]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="space-y-1">
          <span className="text-xs text-[#9CA3AF]">Current</span>
          <p className="text-xl font-bold text-white">{latestWeight ? `${latestWeight} kg` : '—'}</p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[#9CA3AF]">Starting</span>
          <p className="text-xl font-bold text-white">{startingWeight ? `${startingWeight} kg` : '—'}</p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[#9CA3AF]">Target</span>
          <p className="text-xl font-bold text-[#22C55E]">{targetWeight ? `${targetWeight} kg` : '—'}</p>
        </Card>
        <Card className="space-y-1">
          <span className="text-xs text-[#9CA3AF]">BMI / Change</span>
          <p className="text-xl font-bold text-[#38BDF8]">{latestBmi ?? '—'}</p>
          {deltaFromStart !== null && (
            <p className="text-[11px] text-[#9CA3AF]">
              {deltaFromStart > 0 ? `+${deltaFromStart}` : deltaFromStart} kg vs start
            </p>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <form onSubmit={handleSubmit} className="space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#22C55E]" />
              {editingId ? 'Edit Weight Entry' : 'Log Weight'}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Weight (kg)"
                type="number"
                step="0.1"
                min={20}
                max={400}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="70.5"
              />
              <Input
                label="Date"
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
              />
            </div>
            <Input
              label="Note (Optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Morning empty stomach"
            />
            <div className="flex justify-end gap-2">
              {editingId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingId(null);
                    setWeightKg('');
                    setNote('');
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                {editingId ? 'Update' : 'Save Weight'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Weight Trend</h3>
            <div className="flex gap-1">
              {(['week', 'month'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs capitalize ${
                    range === r ? 'bg-[#22C55E]/20 text-[#22C55E]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <MiniBarChart data={chartData} unit="kg" color="#22C55E" goal={targetWeight ?? undefined} />
        </Card>
      </div>

      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-white">Weight History</h3>
        {entries.length === 0 ? (
          <p className="text-xs text-[#9CA3AF]">No weight entries recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {entries.slice(0, 15).map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3.5 py-2.5"
              >
                <div>
                  <span className="text-sm font-medium text-white">{e.weight_kg} kg</span>
                  {e.bmi && <span className="ml-2 text-xs text-[#38BDF8]">BMI {e.bmi}</span>}
                  <span className="ml-2 text-xs text-[#9CA3AF]">{e.entry_date}</span>
                  {e.note && <p className="text-[11px] text-[#6B7280]">{e.note}</p>}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(e.id);
                      setWeightKg(String(e.weight_kg));
                      setEntryDate(e.entry_date);
                      setNote(e.note || '');
                    }}
                    className="p-1.5 text-[#9CA3AF] hover:text-white"
                    aria-label="Edit weight"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(e.id)}
                    className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                    aria-label="Delete weight"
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
