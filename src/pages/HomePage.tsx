import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  User,
  Droplets,
  Scale,
  Moon,
  CheckSquare,
  Utensils,
  Wallet,
  Flame,
  CalendarClock,
  Info,
  CheckCircle2,
  Circle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { calculateLifeScore } from '@/lib/lifeScore';
import type {
  Budget,
  DailyTask,
  ExpenseEntry,
  FoodEntry,
  Habit,
  HabitCompletion,
  RoutineItem,
  SleepEntry,
  UserSettings,
  WaterEntry,
  WeightEntry,
} from '@/types/database';
import { Card } from '@/components/ui/Card';

export function HomePage() {
  const { user, profile, signOut } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);

  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [latestWeight, setLatestWeight] = useState<WeightEntry | null>(null);
  const [todaySleep, setTodaySleep] = useState<SleepEntry | null>(null);
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitCompletions, setHabitCompletions] = useState<HabitCompletion[]>([]);
  const [routineItems, setRoutineItems] = useState<RoutineItem[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [showScoreDetails, setShowScoreDetails] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const monthStart = `${currentMonth}-01`;

    Promise.all([
      supabase.from('daily_tasks').select('*').eq('user_id', user.id).eq('due_date', today),
      supabase.from('water_entries').select('*').eq('user_id', user.id).eq('entry_date', today),
      supabase
        .from('weight_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('entry_date', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('sleep_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('entry_date', today)
        .maybeSingle(),
      supabase.from('food_entries').select('*').eq('user_id', user.id).eq('entry_date', today),
      supabase.from('expense_entries').select('*').eq('user_id', user.id).gte('entry_date', monthStart),
      supabase.from('habits').select('*').eq('user_id', user.id).eq('is_active', true),
      supabase.from('habit_completions').select('*').eq('user_id', user.id).eq('completed_date', today),
      supabase.from('routines').select('id').eq('user_id', user.id).eq('routine_date', today).maybeSingle(),
      supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
      supabase
        .from('budgets')
        .select('*')
        .eq('user_id', user.id)
        .eq('month_year', currentMonth)
        .maybeSingle(),
    ]).then(
      async ([
        tasksRes,
        waterRes,
        weightRes,
        sleepRes,
        foodRes,
        expRes,
        habRes,
        habCompRes,
        routineRes,
        settingsRes,
        budgetRes,
      ]) => {
        if (tasksRes.data) setTasks(tasksRes.data as DailyTask[]);
        if (waterRes.data) setWaterEntries(waterRes.data as WaterEntry[]);
        if (weightRes.data) setLatestWeight(weightRes.data as WeightEntry);
        if (sleepRes.data) setTodaySleep(sleepRes.data as SleepEntry);
        if (foodRes.data) setFoodEntries(foodRes.data as FoodEntry[]);
        if (expRes.data) setExpenses(expRes.data as ExpenseEntry[]);
        if (habRes.data) setHabits(habRes.data as Habit[]);
        if (habCompRes.data) setHabitCompletions(habCompRes.data as HabitCompletion[]);
        if (settingsRes.data) setSettings(settingsRes.data as UserSettings);
        if (budgetRes.data) setBudget(budgetRes.data as Budget);

        if (routineRes.data?.id) {
          const { data: rItems } = await supabase
            .from('routine_items')
            .select('*')
            .eq('routine_id', routineRes.data.id);
          if (rItems) setRoutineItems(rItems as RoutineItem[]);
        }
        setLoading(false);
      }
    );
  }, [user, today, currentMonth]);

  const waterGoalMl = settings?.daily_water_goal_ml ?? 2500;
  const sleepGoalHours = settings?.daily_sleep_goal_hours ?? 8;
  const calorieGoal = settings?.daily_calorie_goal ?? 2000;
  const waterConsumedMl = useMemo(
    () => waterEntries.reduce((sum, w) => sum + w.amount_ml, 0),
    [waterEntries]
  );
  const caloriesConsumed = useMemo(
    () => foodEntries.reduce((sum, f) => sum + Number(f.calories), 0),
    [foodEntries]
  );
  const monthlySpentInr = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount_inr), 0),
    [expenses]
  );
  const monthlyBudgetInr = budget
    ? Number(budget.food_budget_inr) + Number(budget.personal_budget_inr)
    : null;
  const tasksDone = useMemo(() => tasks.filter((t) => t.is_completed).length, [tasks]);
  const habitsDone = habitCompletions.length;
  const routineDone = useMemo(() => routineItems.filter((r) => r.is_completed).length, [routineItems]);

  const lifeScore = useMemo(
    () =>
      calculateLifeScore({
        tasksTotal: tasks.length,
        tasksCompleted: tasksDone,
        waterConsumedMl,
        waterGoalMl,
        sleepMinutes: todaySleep?.duration_minutes ?? null,
        sleepGoalHours,
        caloriesConsumed: foodEntries.length > 0 ? caloriesConsumed : null,
        calorieGoal,
        habitsTotal: habits.length,
        habitsCompleted: habitsDone,
        monthlySpentInr: expenses.length > 0 ? monthlySpentInr : null,
        monthlyBudgetInr,
      }),
    [
      tasks.length,
      tasksDone,
      waterConsumedMl,
      waterGoalMl,
      todaySleep,
      sleepGoalHours,
      foodEntries.length,
      caloriesConsumed,
      calorieGoal,
      habits.length,
      habitsDone,
      expenses.length,
      monthlySpentInr,
      monthlyBudgetInr,
    ]
  );

  const missions = useMemo(() => {
    return [
      {
        label:
          tasks.length > 0
            ? `Complete daily tasks (${tasksDone}/${tasks.length})`
            : 'Add and complete your daily tasks',
        done: tasks.length > 0 && tasksDone === tasks.length,
        to: '/track?tab=tasks',
      },
      {
        label: `Drink ${(waterGoalMl / 1000).toFixed(1)}L of water (${waterConsumedMl} ml logged)`,
        done: waterConsumedMl >= waterGoalMl,
        to: '/track?tab=water',
      },
      {
        label:
          foodEntries.length > 0
            ? `Follow nutrition target (${Math.round(caloriesConsumed)}/${calorieGoal} kcal)`
            : 'Log your meals for today',
        done: foodEntries.length > 0 && caloriesConsumed >= calorieGoal * 0.85,
        to: '/track?tab=food',
      },
      {
        label:
          monthlyBudgetInr !== null
            ? `Stay within budget (₹${Math.round(monthlySpentInr).toLocaleString('en-IN')} / ₹${Math.round(monthlyBudgetInr).toLocaleString('en-IN')})`
            : 'Set your monthly budget in Finance',
        done: monthlyBudgetInr !== null && monthlySpentInr <= monthlyBudgetInr,
        to: '/finance',
      },
    ];
  }, [
    tasks.length,
    tasksDone,
    waterGoalMl,
    waterConsumedMl,
    foodEntries.length,
    caloriesConsumed,
    calorieGoal,
    monthlyBudgetInr,
    monthlySpentInr,
  ]);

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const greetingName = profile?.full_name?.trim() || 'there';

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#9CA3AF]">{todayLabel}</p>
          <h1 className="text-2xl font-bold tracking-tight text-white">Hi, {greetingName}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Notifications"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1F2937] bg-[#111827] text-[#9CA3AF] hover:text-white"
          >
            <Bell className="h-4 w-4" />
          </button>
          <Link
            to="/profile"
            aria-label="Profile"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1F2937] bg-[#111827] text-[#22C55E] hover:border-[#22C55E]/50"
          >
            <User className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign Out"
            title="Sign Out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1F2937] bg-[#111827] text-[#9CA3AF] hover:text-[#F87171] hover:border-[#EF4444]/40"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* A. LIFE SCORE */}
      <Card className="border-[#22C55E]/20 bg-gradient-to-br from-[#111827] to-[#0B111E] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
                Life Score
              </span>
              <button
                type="button"
                onClick={() => setShowScoreDetails((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8] hover:underline"
              >
                <Info className="h-3 w-3" />
                {showScoreDetails ? 'Hide breakdown' : 'How it is calculated'}
              </button>
            </div>
            <h2 className="text-xl font-bold text-white">
              {loading
                ? 'Calculating...'
                : lifeScore.totalScore !== null
                  ? `${lifeScore.totalScore} / 100`
                  : 'No daily logs recorded yet'}
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              {lifeScore.activeComponentsCount > 0
                ? `Calculated from ${lifeScore.activeComponentsCount} tracked area(s) today.`
                : 'Log tasks, food, water, sleep, habits, or expenses to calculate your real-time score.'}
            </p>
          </div>

          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#22C55E]/30 bg-[#090D16] text-2xl font-bold text-[#22C55E]">
            {loading ? '...' : lifeScore.totalScore ?? '—'}
          </div>
        </div>

        {showScoreDetails && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3 border-t border-[#1F2937]">
            {lifeScore.components.map((c) => (
              <div key={c.key} className="rounded-xl border border-[#1F2937] bg-[#090D16] p-3">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-white">{c.label}</span>
                  <span className={c.score !== null ? 'text-[#22C55E]' : 'text-[#6B7280]'}>
                    {c.score !== null ? `${c.score}/100` : 'No data'}
                  </span>
                </div>
                <p className="text-[11px] text-[#9CA3AF] mt-1">{c.detail}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* B. TODAY'S MISSION */}
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold text-white">Today&apos;s Mission</h2>
        <div className="space-y-2">
          {missions.map((m) => (
            <Link
              key={m.label}
              to={m.to}
              className="flex items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B111E] px-3.5 py-2.5 hover:border-[#22C55E]/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                {m.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[#6B7280] shrink-0" />
                )}
                <span className="text-sm text-[#E5E7EB]">{m.label}</span>
              </div>
              <span className="text-xs text-[#38BDF8]">Open</span>
            </Link>
          ))}
        </div>
      </Card>

      {/* C. DAILY SUMMARY */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">Daily Summary</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link to="/track?tab=food">
            <Card className="hover:border-[#22C55E]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Utensils className="h-4 w-4 text-[#22C55E]" />
                <span>Food</span>
              </div>
              <p className="text-lg font-bold text-white">{Math.round(caloriesConsumed)} kcal</p>
              <p className="text-[11px] text-[#9CA3AF]">{foodEntries.length} meal(s) today</p>
            </Card>
          </Link>

          <Link to="/track?tab=water">
            <Card className="hover:border-[#38BDF8]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Droplets className="h-4 w-4 text-[#38BDF8]" />
                <span>Water</span>
              </div>
              <p className="text-lg font-bold text-white">{waterConsumedMl} ml</p>
              <p className="text-[11px] text-[#9CA3AF]">Goal {waterGoalMl} ml</p>
            </Card>
          </Link>

          <Link to="/track?tab=weight">
            <Card className="hover:border-[#22C55E]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Scale className="h-4 w-4 text-[#22C55E]" />
                <span>Weight</span>
              </div>
              <p className="text-lg font-bold text-white">
                {latestWeight?.weight_kg ?? profile?.current_weight_kg ?? '—'} kg
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                Target {profile?.target_weight_kg ?? '—'} kg
              </p>
            </Card>
          </Link>

          <Link to="/track?tab=sleep">
            <Card className="hover:border-[#38BDF8]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Moon className="h-4 w-4 text-[#38BDF8]" />
                <span>Sleep</span>
              </div>
              <p className="text-lg font-bold text-white">
                {todaySleep ? `${(todaySleep.duration_minutes / 60).toFixed(1)}h` : '—'}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">Goal {sleepGoalHours}h</p>
            </Card>
          </Link>

          <Link to="/finance">
            <Card className="hover:border-[#22C55E]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Wallet className="h-4 w-4 text-[#22C55E]" />
                <span>Finance</span>
              </div>
              <p className="text-lg font-bold text-white">
                ₹{Math.round(monthlySpentInr).toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                {monthlyBudgetInr !== null
                  ? `of ₹${Math.round(monthlyBudgetInr).toLocaleString('en-IN')}`
                  : 'Spent this month'}
              </p>
            </Card>
          </Link>

          <Link to="/track?tab=habits">
            <Card className="hover:border-[#38BDF8]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <Flame className="h-4 w-4 text-[#38BDF8]" />
                <span>Habits</span>
              </div>
              <p className="text-lg font-bold text-white">
                {habitsDone}/{habits.length}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">Done today</p>
            </Card>
          </Link>

          <Link to="/track?tab=tasks">
            <Card className="hover:border-[#22C55E]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <CheckSquare className="h-4 w-4 text-[#22C55E]" />
                <span>Daily Tasks</span>
              </div>
              <p className="text-lg font-bold text-white">
                {tasksDone}/{tasks.length}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">Completed today</p>
            </Card>
          </Link>

          <Link to="/routine">
            <Card className="hover:border-[#38BDF8]/40 transition-colors space-y-1.5 h-full">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <CalendarClock className="h-4 w-4 text-[#38BDF8]" />
                <span>Routine</span>
              </div>
              <p className="text-lg font-bold text-white">
                {routineDone}/{routineItems.length}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">Blocks done</p>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
