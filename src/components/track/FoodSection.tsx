import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Camera, Mic, Barcode, Plus, Search, Trash2, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { FoodEntry, FoodInputMethod, MealType } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const MEALS: { id: MealType; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

const INDIAN_STAPLES = [
  { name: '2 Whole Wheat Roti + Dal Tadka', portion: '1 meal', weight: 280, cal: 380, p: 14, c: 62, f: 8, fiber: 9 },
  { name: 'Paneer Bhurji (150g)', portion: '1 bowl', weight: 150, cal: 340, p: 22, c: 8, f: 24, fiber: 2 },
  { name: 'Boiled Eggs (2)', portion: '2 eggs', weight: 100, cal: 155, p: 13, c: 1, f: 11, fiber: 0 },
  { name: 'Oats with Milk & Banana', portion: '1 bowl', weight: 250, cal: 310, p: 12, c: 52, f: 6, fiber: 6 },
  { name: 'Grilled Chicken Breast (150g)', portion: '150g', weight: 150, cal: 248, p: 46, c: 0, f: 5, fiber: 0 },
  { name: 'Poha with Peanuts', portion: '1 plate', weight: 200, cal: 270, p: 6, c: 45, f: 7, fiber: 3 },
  { name: 'Curd / Dahi (200g)', portion: '1 bowl', weight: 200, cal: 120, p: 7, c: 9, f: 6, fiber: 0 },
];

export function FoodSection() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [inputMethod, setInputMethod] = useState<FoodInputMethod>('manual');
  const [searchQuery, setSearchQuery] = useState('');

  // Editable food entry fields (user always reviews & confirms)
  const [foodName, setFoodName] = useState('');
  const [portionSize, setPortionSize] = useState('1 serving');
  const [weightG, setWeightG] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [aiStatus, setAiStatus] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFood = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from('food_entries')
      .select('*')
      .eq('user_id', user.id)
      .eq('entry_date', today)
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    if (data) setEntries(data as FoodEntry[]);
  }, [user, today]);

  useEffect(() => {
    loadFood();
  }, [loadFood]);

  const totals = useMemo(() => {
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + Number(e.calories),
        protein: acc.protein + Number(e.protein_g),
        carbs: acc.carbs + Number(e.carbs_g),
        fat: acc.fat + Number(e.fat_g),
        fiber: acc.fiber + Number(e.fiber_g),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );
  }, [entries]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setAiStatus(null);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = String(reader.result || '').split(',')[1] || '';
        const { data, error: fnErr } = await supabase.functions.invoke('ai-food-scan', {
          body: { imageBase64: base64, mimeType: file.type },
        });
        setAnalyzing(false);
        if (fnErr || !data?.foodName) {
          setAiStatus(
            'AI Food Scan requires the Supabase Edge Function (ai-food-scan) with GEMINI_API_KEY configured. You can enter or edit nutrition values manually below.'
          );
          return;
        }
        setFoodName(data.foodName);
        setPortionSize(data.portionSize || '1 serving');
        setWeightG(String(data.estimatedWeightG || ''));
        setCalories(String(data.calories || ''));
        setProtein(String(data.proteinG || ''));
        setCarbs(String(data.carbsG || ''));
        setFat(String(data.fatG || ''));
        setFiber(String(data.fiberG || '0'));
        setInputMethod('image_ai');
        setAiStatus('AI estimate loaded. Please review and edit before saving.');
      };
      reader.readAsDataURL(file);
    } catch {
      setAnalyzing(false);
      setAiStatus('AI Food Scan service unavailable. Enter values manually below.');
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setAiStatus('Voice input is not supported in this browser. Please type your meal below.');
      return;
    }

    const recognition = new SpeechRecognition() as {
      lang: string;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    recognition.lang = 'en-IN';
    recognition.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript || '';
      setFoodName(text);
      setInputMethod('voice');
    };
    recognition.start();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !foodName.trim()) return;
    setError(null);

    const { error: err } = await supabase.from('food_entries').insert({
      user_id: user.id,
      entry_date: today,
      meal_type: mealType,
      food_name: foodName.trim(),
      portion_size: portionSize.trim() || null,
      estimated_weight_g: weightG ? Number(weightG) : null,
      calories: Number(calories) || 0,
      protein_g: Number(protein) || 0,
      carbs_g: Number(carbs) || 0,
      fat_g: Number(fat) || 0,
      fiber_g: Number(fiber) || 0,
      input_method: inputMethod,
    });

    if (err) {
      setError(err.message);
      return;
    }

    setFoodName('');
    setWeightG('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setAiStatus(null);
    loadFood();
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await supabase.from('food_entries').delete().eq('id', id).eq('user_id', user.id);
    loadFood();
  };

  const filteredStaples = INDIAN_STAPLES.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {/* Macro Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-3.5">
          <span className="text-[11px] text-[#9CA3AF]">Calories</span>
          <p className="text-lg font-bold text-[#22C55E]">{Math.round(totals.calories)} kcal</p>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-[#9CA3AF]">Protein</span>
          <p className="text-lg font-bold text-white">{totals.protein.toFixed(1)} g</p>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-[#9CA3AF]">Carbs</span>
          <p className="text-lg font-bold text-white">{totals.carbs.toFixed(1)} g</p>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-[#9CA3AF]">Fat</span>
          <p className="text-lg font-bold text-white">{totals.fat.toFixed(1)} g</p>
        </Card>
        <Card className="p-3.5">
          <span className="text-[11px] text-[#9CA3AF]">Fiber</span>
          <p className="text-lg font-bold text-[#38BDF8]">{totals.fiber.toFixed(1)} g</p>
        </Card>
      </div>

      {/* Meal Selector & Quick Input Methods */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {MEALS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMealType(m.id)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
                  mealType === m.id
                    ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                    : 'bg-[#0B111E] text-[#9CA3AF] border border-[#1F2937]'
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-xs text-[#D1D5DB] cursor-pointer hover:border-[#22C55E]/50">
              <Camera className="h-3.5 w-3.5 text-[#22C55E]" />
              {analyzing ? 'Scanning...' : 'Photo / Camera'}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleVoiceInput}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-xs text-[#D1D5DB] hover:border-[#38BDF8]/50"
            >
              <Mic className="h-3.5 w-3.5 text-[#38BDF8]" />
              Voice
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMethod('barcode');
                setAiStatus('Barcode lookup ready — enter barcode or food details below.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F2937] bg-[#0B111E] px-3 py-1.5 text-xs text-[#D1D5DB]"
            >
              <Barcode className="h-3.5 w-3.5 text-[#9CA3AF]" />
              Barcode
            </button>
          </div>
        </div>

        {aiStatus && (
          <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#38BDF8] flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{aiStatus}</span>
          </div>
        )}

        {/* Quick Search Indian Staples */}
        <div className="space-y-2">
          <div className="relative">
            <Input
              placeholder="Search Indian foods (roti, dal, paneer, poha, eggs...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
            <Search className="h-4 w-4 text-[#6B7280] absolute left-3 top-3.5" />
          </div>
          {searchQuery && (
            <div className="flex flex-wrap gap-1.5">
              {filteredStaples.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setFoodName(item.name);
                    setPortionSize(item.portion);
                    setWeightG(String(item.weight));
                    setCalories(String(item.cal));
                    setProtein(String(item.p));
                    setCarbs(String(item.c));
                    setFat(String(item.f));
                    setFiber(String(item.fiber));
                    setInputMethod('search');
                    setSearchQuery('');
                  }}
                  className="rounded-lg border border-[#1F2937] bg-[#0B111E] px-2.5 py-1 text-xs text-[#D1D5DB] hover:border-[#22C55E]"
                >
                  {item.name} ({item.cal} kcal)
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Review & Save Form */}
        <form onSubmit={handleSave} className="space-y-3 pt-2 border-t border-[#1F2937]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Food Name"
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="e.g., 2 Roti + Dal"
            />
            <Input
              label="Portion Size"
              value={portionSize}
              onChange={(e) => setPortionSize(e.target.value)}
              placeholder="1 bowl"
            />
            <Input
              label="Weight (g)"
              type="number"
              value={weightG}
              onChange={(e) => setWeightG(e.target.value)}
              placeholder="250"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Input label="Calories" type="number" required value={calories} onChange={(e) => setCalories(e.target.value)} />
            <Input label="Protein (g)" type="number" step="0.1" value={protein} onChange={(e) => setProtein(e.target.value)} />
            <Input label="Carbs (g)" type="number" step="0.1" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            <Input label="Fat (g)" type="number" step="0.1" value={fat} onChange={(e) => setFat(e.target.value)} />
            <Input label="Fiber (g)" type="number" step="0.1" value={fiber} onChange={(e) => setFiber(e.target.value)} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              Save to {mealType}
            </Button>
          </div>
        </form>
      </Card>

      {/* Today's Food Log */}
      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-white">Today&apos;s Meals</h3>
        {entries.length === 0 ? (
          <p className="text-xs text-[#9CA3AF]">No food logged today.</p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {entry.food_name}{' '}
                    <span className="text-xs text-[#22C55E] capitalize">· {entry.meal_type}</span>
                  </p>
                  <p className="text-[11px] text-[#9CA3AF]">
                    {entry.calories} kcal · P {entry.protein_g}g · C {entry.carbs_g}g · F {entry.fat_g}g
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  className="p-1.5 text-[#9CA3AF] hover:text-[#F87171]"
                  aria-label="Delete food entry"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
