export type GenderOption = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type DietaryPreference = 'vegetarian' | 'non_vegetarian' | 'vegan';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType =
  | 'weight_loss'
  | 'weight_gain'
  | 'maintain_weight'
  | 'improve_fitness'
  | 'build_discipline';

export type TaskCategory =
  | 'Personal'
  | 'Office'
  | 'Health'
  | 'Gym'
  | 'Study'
  | 'Finance'
  | 'Other';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrence = 'none' | 'daily' | 'weekly';

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  age: number | null;
  gender: GenderOption | null;
  height_cm: number | null;
  starting_weight_kg: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  dietary_preference: DietaryPreference | null;
  activity_level: ActivityLevel | null;
  wake_up_time: string | null;
  sleep_time: string | null;
  work_schedule: string | null;
  college_schedule: string | null;
  gym_schedule: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  goal_type: GoalType;
  is_primary: boolean;
  target_value: number | null;
  unit: string | null;
  status: 'active' | 'completed' | 'paused';
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  daily_water_goal_ml: number;
  daily_sleep_goal_hours: number;
  daily_calorie_goal: number;
  daily_protein_goal_g: number;
  currency: string;
  water_reminder_enabled: boolean;
  water_reminder_interval_mins: number;
  task_reminder_enabled: boolean;
}

export interface Budget {
  id: string;
  user_id: string;
  month_year: string;
  food_budget_inr: number;
  personal_budget_inr: number;
  savings_target_inr: number;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_tier: 'free' | 'pocket' | 'premium';
  status: 'active' | 'cancelled' | 'expired' | 'pending';
}

export interface DailyTask {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: TaskPriority;
  due_date: string;
  due_time: string | null;
  recurrence: TaskRecurrence;
  is_completed: boolean;
  completed_at: string | null;
  reminder_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface WaterEntry {
  id: string;
  user_id: string;
  entry_date: string;
  amount_ml: number;
  logged_at: string;
  created_at: string;
  updated_at: string;
}

export interface WeightEntry {
  id: string;
  user_id: string;
  entry_date: string;
  weight_kg: number;
  bmi: number | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface SleepEntry {
  id: string;
  user_id: string;
  entry_date: string;
  sleep_start: string;
  wake_time: string;
  duration_minutes: number;
  source: 'manual' | 'wearable_sync';
  wearable_provider: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export type FoodInputMethod = 'manual' | 'search' | 'image_ai' | 'voice' | 'barcode';
export type ExpenseCategory =
  | 'Food'
  | 'Transport'
  | 'Shopping'
  | 'Bills'
  | 'Entertainment'
  | 'Health'
  | 'Education'
  | 'Other';
export type RoutineSection = 'morning' | 'office' | 'study' | 'gym' | 'personal' | 'night';

export interface FoodItem {
  id: string;
  user_id: string | null;
  name: string;
  serving_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  barcode: string | null;
  is_indian_staple: boolean;
}

export interface FoodEntry {
  id: string;
  user_id: string;
  food_item_id: string | null;
  entry_date: string;
  meal_type: MealType;
  food_name: string;
  portion_size: string | null;
  estimated_weight_g: number | null;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  input_method: FoodInputMethod;
  created_at: string;
}

export interface DietPlan {
  id: string;
  user_id: string;
  plan_type: 'daily' | 'weekly';
  title: string;
  calorie_target: number;
  protein_target_g: number;
  plan_data: Record<string, unknown>;
  grocery_list: string[];
  is_active: boolean;
  created_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  frequency: 'daily' | 'weekly';
  target_days_per_week: number;
  reminder_time: string | null;
  current_streak: number;
  best_streak: number;
  is_active: boolean;
  created_at: string;
}

export interface HabitCompletion {
  id: string;
  user_id: string;
  habit_id: string;
  completed_date: string;
}

export interface IncomeEntry {
  id: string;
  user_id: string;
  entry_date: string;
  source: string;
  amount_inr: number;
  note: string | null;
}

export interface ExpenseEntry {
  id: string;
  user_id: string;
  entry_date: string;
  merchant: string | null;
  category: ExpenseCategory;
  amount_inr: number;
  note: string | null;
  ocr_verified: boolean;
}

export interface Routine {
  id: string;
  user_id: string;
  routine_date: string;
  title: string;
  generated_by_ai: boolean;
}

export interface RoutineItem {
  id: string;
  user_id: string;
  routine_id: string;
  section: RoutineSection;
  title: string;
  start_time: string | null;
  end_time: string | null;
  sort_order: number;
  is_completed: boolean;
}
