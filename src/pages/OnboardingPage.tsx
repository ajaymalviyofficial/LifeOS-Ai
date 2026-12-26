import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { ActivityLevel, DietaryPreference, GenderOption, GoalType } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

const GOAL_OPTIONS: { value: GoalType; label: string; desc: string }[] = [
  { value: 'weight_loss', label: 'Weight Loss', desc: 'Steady, sustainable fat loss' },
  { value: 'weight_gain', label: 'Weight Gain', desc: 'Healthy lean mass & strength' },
  { value: 'maintain_weight', label: 'Maintain Weight', desc: 'Stay consistent and energized' },
  { value: 'improve_fitness', label: 'Improve Fitness', desc: 'Better stamina and daily movement' },
  { value: 'build_discipline', label: 'Build Discipline', desc: 'Consistent habits & routines' },
];

const DIET_OPTIONS: { value: DietaryPreference; label: string }[] = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'non_vegetarian', label: 'Non-Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary (Desk job)' },
  { value: 'light', label: 'Light (1-2 days/wk)' },
  { value: 'moderate', label: 'Moderate (3-4 days/wk)' },
  { value: 'active', label: 'Active (5-6 days/wk)' },
  { value: 'very_active', label: 'Very Active (Daily intense)' },
];

export function OnboardingPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Personal
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [age, setAge] = useState(profile?.age?.toString() || '');
  const [gender, setGender] = useState<GenderOption>(profile?.gender || 'prefer_not_to_say');
  const [heightCm, setHeightCm] = useState(profile?.height_cm?.toString() || '');
  const [currentWeight, setCurrentWeight] = useState(profile?.current_weight_kg?.toString() || '');
  const [targetWeight, setTargetWeight] = useState(profile?.target_weight_kg?.toString() || '');

  // Step 2: Goals
  const [selectedGoals, setSelectedGoals] = useState<GoalType[]>(['improve_fitness']);

  // Step 3: Lifestyle
  const [dietaryPref, setDietaryPref] = useState<DietaryPreference>(
    profile?.dietary_preference || 'vegetarian'
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activity_level || 'moderate'
  );
  const [wakeUpTime, setWakeUpTime] = useState(profile?.wake_up_time || '06:30');
  const [sleepTime, setSleepTime] = useState(profile?.sleep_time || '22:30');
  const [workSchedule, setWorkSchedule] = useState(profile?.work_schedule || '');
  const [collegeSchedule, setCollegeSchedule] = useState(profile?.college_schedule || '');
  const [gymSchedule, setGymSchedule] = useState(profile?.gym_schedule || '');

  // Step 4: Budget (INR)
  const [foodBudget, setFoodBudget] = useState('6000');
  const [personalBudget, setPersonalBudget] = useState('5000');

  const toggleGoal = (goal: GoalType) => {
    setSelectedGoals((prev) =>
      prev.includes(goal) ? (prev.length > 1 ? prev.filter((g) => g !== goal) : prev) : [...prev, goal]
    );
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!fullName.trim() || !age || !heightCm || !currentWeight || !targetWeight) {
        setError('Please fill in your name, age, height, current weight, and target weight.');
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSaving(true);

    try {
      const weightNum = Number(currentWeight);
      const heightNum = Number(heightCm);
      const currentMonth = new Date().toISOString().slice(0, 7);

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert(
          {
            user_id: user.id,
            full_name: fullName.trim(),
            age: Number(age),
            gender,
            height_cm: heightNum,
            starting_weight_kg: weightNum,
            current_weight_kg: weightNum,
            target_weight_kg: Number(targetWeight),
            dietary_preference: dietaryPref,
            activity_level: activityLevel,
            wake_up_time: wakeUpTime,
            sleep_time: sleepTime,
            work_schedule: workSchedule.trim() || null,
            college_schedule: collegeSchedule.trim() || null,
            gym_schedule: gymSchedule.trim() || null,
            onboarding_completed: true,
          },
          { onConflict: 'user_id' }
        );

      if (profileError) throw profileError;

      // Replace goals for clean initial setup
      await supabase.from('goals').delete().eq('user_id', user.id);
      const goalRows = selectedGoals.map((g, idx) => ({
        user_id: user.id,
        goal_type: g,
        is_primary: idx === 0,
        status: 'active',
      }));
      const { error: goalsError } = await supabase.from('goals').insert(goalRows);
      if (goalsError) throw goalsError;

      // Save monthly budget in INR
      const { error: budgetError } = await supabase.from('budgets').upsert(
        {
          user_id: user.id,
          month_year: currentMonth,
          food_budget_inr: Number(foodBudget) || 0,
          personal_budget_inr: Number(personalBudget) || 0,
        },
        { onConflict: 'user_id,month_year' }
      );
      if (budgetError) throw budgetError;

      // Log initial weight entry for real weight tracking
      const heightM = heightNum / 100;
      const bmi = heightM > 0 ? Number((weightNum / (heightM * heightM)).toFixed(1)) : null;
      await supabase.from('weight_entries').insert({
        user_id: user.id,
        weight_kg: weightNum,
        bmi,
        note: 'Initial onboarding weight',
      });

      await refreshProfile();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="LifeOS"
              className="h-9 w-auto object-contain"
            />
            <div>
              <h1 className="text-lg font-bold text-white">Setup LIFEOS AI</h1>
              <p className="text-xs text-[#9CA3AF]">Step {step} of 4</p>
            </div>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={cn(
                  'h-1.5 w-8 rounded-full transition-colors',
                  s <= step ? 'bg-[#22C55E]' : 'bg-[#1F2937]'
                )}
              />
            ))}
          </div>
        </div>

        <Card>
          <form onSubmit={handleComplete} className="space-y-5">
            {error && (
              <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white">Personal Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                  />
                  <Input
                    label="Age"
                    type="number"
                    min={10}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="25"
                  />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#9CA3AF]">
                      Gender (Optional)
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as GenderOption)}
                      className="h-11 w-full rounded-xl px-3.5 text-sm"
                    >
                      <option value="prefer_not_to_say">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <Input
                    label="Height (cm)"
                    type="number"
                    min={50}
                    max={300}
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="172"
                  />
                  <Input
                    label="Current Weight (kg)"
                    type="number"
                    step="0.1"
                    min={20}
                    max={400}
                    required
                    value={currentWeight}
                    onChange={(e) => setCurrentWeight(e.target.value)}
                    placeholder="72.5"
                  />
                  <Input
                    label="Target Weight (kg)"
                    type="number"
                    step="0.1"
                    min={20}
                    max={400}
                    required
                    value={targetWeight}
                    onChange={(e) => setTargetWeight(e.target.value)}
                    placeholder="68.0"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white">Your Goals</h2>
                <p className="text-xs text-[#9CA3AF]">Select one or more goals to personalize your plan.</p>
                <div className="grid grid-cols-1 gap-2.5">
                  {GOAL_OPTIONS.map((item) => {
                    const active = selectedGoals.includes(item.value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => toggleGoal(item.value)}
                        className={cn(
                          'flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors',
                          active
                            ? 'border-[#22C55E] bg-[#22C55E]/10'
                            : 'border-[#1F2937] bg-[#0B111E] hover:border-[#374151]'
                        )}
                      >
                        <div>
                          <p className="text-sm font-medium text-white">{item.label}</p>
                          <p className="text-xs text-[#9CA3AF]">{item.desc}</p>
                        </div>
                        {active && <Check className="h-4 w-4 text-[#22C55E]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white">Lifestyle & Schedule</h2>
                <div className="grid grid-cols-3 gap-2">
                  {DIET_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDietaryPref(opt.value)}
                      className={cn(
                        'rounded-xl border py-2.5 px-2 text-xs font-medium transition-colors',
                        dietaryPref === opt.value
                          ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#22C55E]'
                          : 'border-[#1F2937] bg-[#0B111E] text-[#9CA3AF]'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#9CA3AF]">Activity Level</label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                    className="h-11 w-full rounded-xl px-3.5 text-sm"
                  >
                    {ACTIVITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Wake-up Time"
                    type="time"
                    value={wakeUpTime}
                    onChange={(e) => setWakeUpTime(e.target.value)}
                  />
                  <Input
                    label="Sleep Time"
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Work Schedule"
                    placeholder="9:30 AM - 6:30 PM"
                    value={workSchedule}
                    onChange={(e) => setWorkSchedule(e.target.value)}
                  />
                  <Input
                    label="College Schedule"
                    placeholder="Optional"
                    value={collegeSchedule}
                    onChange={(e) => setCollegeSchedule(e.target.value)}
                  />
                  <Input
                    label="Gym Schedule"
                    placeholder="7:00 PM - 8:00 PM"
                    value={gymSchedule}
                    onChange={(e) => setGymSchedule(e.target.value)}
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-white">Monthly Budget (INR ₹)</h2>
                <p className="text-xs text-[#9CA3AF]">
                  Used to build practical, affordable meal plans and track monthly spending.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Monthly Food Budget (₹)"
                    type="number"
                    min={0}
                    required
                    value={foodBudget}
                    onChange={(e) => setFoodBudget(e.target.value)}
                  />
                  <Input
                    label="Monthly Personal Budget (₹)"
                    type="number"
                    min={0}
                    required
                    value={personalBudget}
                    onChange={(e) => setPersonalBudget(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              {step > 1 ? (
                <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Complete Setup'}
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
