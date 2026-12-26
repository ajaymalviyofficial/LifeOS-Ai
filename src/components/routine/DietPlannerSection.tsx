import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShoppingBag, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { DietPlan } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface MealBlock {
  meal: string;
  items: string;
  calories: number;
  proteinG: number;
  alternative: string;
}

export function DietPlannerSection() {
  const { user, profile } = useAuth();
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [planType, setPlanType] = useState<'daily' | 'weekly'>('daily');
  const [generating, setGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadPlan = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('diet_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) setPlan(data as DietPlan);
  }, [user]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const generatePlan = async () => {
    if (!user) return;
    setGenerating(true);
    setStatusMsg(null);

    const { data, error } = await supabase.functions.invoke('ai-diet-plan', {
      body: { planType },
    });

    if (error || !data?.meals) {
      setGenerating(false);
      setStatusMsg(
        'AI Diet Planner requires the ai-diet-plan Supabase Edge Function with GEMINI_API_KEY configured.'
      );
      return;
    }

    await supabase.from('diet_plans').update({ is_active: false }).eq('user_id', user.id);
    await supabase.from('diet_plans').insert({
      user_id: user.id,
      plan_type: planType,
      title: data.title || `Indian ${planType} diet plan`,
      calorie_target: data.calorieTarget || 2000,
      protein_target_g: data.proteinTargetG || 100,
      plan_data: { meals: data.meals },
      grocery_list: data.groceryList || [],
      is_active: true,
    });

    setGenerating(false);
    loadPlan();
  };

  const meals = ((plan?.plan_data as { meals?: MealBlock[] } | undefined)?.meals || []) as MealBlock[];

  return (
    <div className="space-y-4">
      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">AI Diet Planner (Indian Meals)</h2>
          <p className="text-xs text-[#9CA3AF]">
            Personalized for {profile?.dietary_preference?.replace('_', ' ') || 'your'} preference
            {profile?.target_weight_kg ? ` · Target ${profile.target_weight_kg} kg` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={planType}
            onChange={(e) => setPlanType(e.target.value as 'daily' | 'weekly')}
            className="h-9 rounded-xl px-3 text-xs"
          >
            <option value="daily">Daily Plan</option>
            <option value="weekly">Weekly Plan</option>
          </select>
          <Button size="sm" onClick={generatePlan} disabled={generating}>
            <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Generating...' : plan ? 'Regenerate' : 'Generate Plan'}
          </Button>
        </div>
      </Card>

      {statusMsg && (
        <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#38BDF8] flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {!plan ? (
        <Card className="text-center py-8 text-sm text-[#9CA3AF]">
          No active diet plan yet. Click &quot;Generate Plan&quot; to create a budget-friendly Indian meal plan.
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <span className="text-xs text-[#9CA3AF]">Calorie Target</span>
              <p className="text-xl font-bold text-[#22C55E]">{plan.calorie_target} kcal</p>
            </Card>
            <Card className="p-4">
              <span className="text-xs text-[#9CA3AF]">Protein Target</span>
              <p className="text-xl font-bold text-[#38BDF8]">{plan.protein_target_g} g</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {meals.map((m, idx) => (
              <Card key={idx} className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold uppercase text-[#22C55E]">{m.meal}</span>
                  <span className="text-xs text-[#9CA3AF]">
                    {m.calories} kcal · {m.proteinG}g protein
                  </span>
                </div>
                <p className="text-sm text-white">{m.items}</p>
                {m.alternative && (
                  <p className="text-xs text-[#9CA3AF]">Alternative: {m.alternative}</p>
                )}
              </Card>
            ))}
          </div>

          {plan.grocery_list?.length > 0 && (
            <Card className="space-y-2">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#22C55E]" /> Grocery Shopping List
              </h3>
              <div className="flex flex-wrap gap-2">
                {plan.grocery_list.map((item, i) => (
                  <span
                    key={i}
                    className="rounded-lg border border-[#1F2937] bg-[#0B111E] px-2.5 py-1 text-xs text-[#D1D5DB]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
