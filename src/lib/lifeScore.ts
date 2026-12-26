export interface LifeScoreInput {
  tasksTotal: number;
  tasksCompleted: number;
  waterConsumedMl: number;
  waterGoalMl: number;
  sleepMinutes: number | null;
  sleepGoalHours: number;
  caloriesConsumed: number | null;
  calorieGoal: number;
  habitsTotal: number;
  habitsCompleted: number;
  monthlySpentInr: number | null;
  monthlyBudgetInr: number | null;
}

export interface LifeScoreComponent {
  key: 'tasks' | 'water' | 'sleep' | 'nutrition' | 'habits' | 'finance';
  label: string;
  score: number | null;
  detail: string;
}

export interface LifeScoreResult {
  totalScore: number | null;
  activeComponentsCount: number;
  components: LifeScoreComponent[];
}

export function calculateLifeScore(input: LifeScoreInput): LifeScoreResult {
  const components: LifeScoreComponent[] = [];

  // 1. Daily Tasks
  if (input.tasksTotal > 0) {
    const pct = Math.round((input.tasksCompleted / input.tasksTotal) * 100);
    components.push({
      key: 'tasks',
      label: 'Daily Tasks',
      score: Math.min(100, pct),
      detail: `${input.tasksCompleted}/${input.tasksTotal} tasks completed`,
    });
  } else {
    components.push({
      key: 'tasks',
      label: 'Daily Tasks',
      score: null,
      detail: 'No tasks scheduled today',
    });
  }

  // 2. Water
  if (input.waterConsumedMl > 0 && input.waterGoalMl > 0) {
    const pct = Math.round((input.waterConsumedMl / input.waterGoalMl) * 100);
    components.push({
      key: 'water',
      label: 'Water',
      score: Math.min(100, pct),
      detail: `${input.waterConsumedMl} / ${input.waterGoalMl} ml`,
    });
  } else {
    components.push({
      key: 'water',
      label: 'Water',
      score: null,
      detail: 'No water logged today',
    });
  }

  // 3. Sleep
  if (input.sleepMinutes !== null && input.sleepMinutes > 0 && input.sleepGoalHours > 0) {
    const goalMinutes = input.sleepGoalHours * 60;
    const pct = Math.round((input.sleepMinutes / goalMinutes) * 100);
    const hrs = (input.sleepMinutes / 60).toFixed(1);
    components.push({
      key: 'sleep',
      label: 'Sleep',
      score: Math.min(100, pct),
      detail: `${hrs}h / ${input.sleepGoalHours}h goal`,
    });
  } else {
    components.push({
      key: 'sleep',
      label: 'Sleep',
      score: null,
      detail: 'No sleep logged today',
    });
  }

  // 4. Nutrition
  if (input.caloriesConsumed !== null && input.caloriesConsumed > 0 && input.calorieGoal > 0) {
    const ratio = input.caloriesConsumed / input.calorieGoal;
    const deviation = Math.abs(1 - ratio);
    const score = Math.max(0, Math.round((1 - deviation) * 100));
    components.push({
      key: 'nutrition',
      label: 'Nutrition',
      score,
      detail: `${Math.round(input.caloriesConsumed)} / ${input.calorieGoal} kcal`,
    });
  } else {
    components.push({
      key: 'nutrition',
      label: 'Nutrition',
      score: null,
      detail: 'No meals logged today',
    });
  }

  // 5. Habits
  if (input.habitsTotal > 0) {
    const pct = Math.round((input.habitsCompleted / input.habitsTotal) * 100);
    components.push({
      key: 'habits',
      label: 'Habits',
      score: Math.min(100, pct),
      detail: `${input.habitsCompleted}/${input.habitsTotal} habits done`,
    });
  } else {
    components.push({
      key: 'habits',
      label: 'Habits',
      score: null,
      detail: 'No active habits yet',
    });
  }

  // 6. Finance
  if (
    input.monthlySpentInr !== null &&
    input.monthlyBudgetInr !== null &&
    input.monthlyBudgetInr > 0
  ) {
    const ratio = input.monthlySpentInr / input.monthlyBudgetInr;
    const score = ratio <= 1 ? 100 : Math.max(0, Math.round((2 - ratio) * 100));
    components.push({
      key: 'finance',
      label: 'Finance',
      score,
      detail: `₹${Math.round(input.monthlySpentInr).toLocaleString('en-IN')} / ₹${Math.round(input.monthlyBudgetInr).toLocaleString('en-IN')}`,
    });
  } else {
    components.push({
      key: 'finance',
      label: 'Finance',
      score: null,
      detail: 'No expenses logged this month',
    });
  }

  const scored = components.filter((c): c is LifeScoreComponent & { score: number } => c.score !== null);
  const totalScore =
    scored.length > 0
      ? Math.round(scored.reduce((acc, c) => acc + c.score, 0) / scored.length)
      : null;

  return {
    totalScore,
    activeComponentsCount: scored.length,
    components,
  };
}
