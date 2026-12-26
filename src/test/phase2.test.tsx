import { describe, it, expect } from 'vitest';
import { calculateLifeScore } from '@/lib/lifeScore';

describe('Phase 2: Life Score Engine', () => {
  it('returns null totalScore when no data is logged (never invents scores)', () => {
    const res = calculateLifeScore({
      tasksTotal: 0,
      tasksCompleted: 0,
      waterConsumedMl: 0,
      waterGoalMl: 2500,
      sleepMinutes: null,
      sleepGoalHours: 8,
      caloriesConsumed: null,
      calorieGoal: 2000,
      habitsTotal: 0,
      habitsCompleted: 0,
      monthlySpentInr: null,
      monthlyBudgetInr: null,
    });
    expect(res.totalScore).toBeNull();
    expect(res.activeComponentsCount).toBe(0);
  });

  it('computes accurate average score from logged tasks, water, and sleep', () => {
    const res = calculateLifeScore({
      tasksTotal: 4,
      tasksCompleted: 2, // 50
      waterConsumedMl: 2500,
      waterGoalMl: 2500, // 100
      sleepMinutes: 480,
      sleepGoalHours: 8, // 100
      caloriesConsumed: null,
      calorieGoal: 2000,
      habitsTotal: 0,
      habitsCompleted: 0,
      monthlySpentInr: null,
      monthlyBudgetInr: null,
    });
    expect(res.activeComponentsCount).toBe(3);
    expect(res.totalScore).toBe(83);
  });
});
