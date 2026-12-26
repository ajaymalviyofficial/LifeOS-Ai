-- LIFEOS AI - Initial PostgreSQL & Supabase Schema
-- Enforces strict Row Level Security (RLS) on all user-owned tables.

create extension if not exists "pgcrypto";

-- Generic updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES & ONBOARDING
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  age integer check (age is null or (age >= 10 and age <= 120)),
  gender text check (gender is null or gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  height_cm numeric(5,2) check (height_cm is null or (height_cm >= 50 and height_cm <= 300)),
  starting_weight_kg numeric(5,2) check (starting_weight_kg is null or (starting_weight_kg >= 20 and starting_weight_kg <= 400)),
  current_weight_kg numeric(5,2) check (current_weight_kg is null or (current_weight_kg >= 20 and current_weight_kg <= 400)),
  target_weight_kg numeric(5,2) check (target_weight_kg is null or (target_weight_kg >= 20 and target_weight_kg <= 400)),
  dietary_preference text check (dietary_preference is null or dietary_preference in ('vegetarian', 'non_vegetarian', 'vegan')),
  activity_level text check (activity_level is null or activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  wake_up_time time,
  sleep_time time,
  work_schedule text,
  college_schedule text,
  gym_schedule text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_user_id on public.profiles(user_id);
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. GOALS
-- ============================================================================
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_type text not null check (goal_type in ('weight_loss', 'weight_gain', 'maintain_weight', 'improve_fitness', 'build_discipline')),
  is_primary boolean not null default false,
  target_value numeric(10,2),
  unit text,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_goals_user_id on public.goals(user_id);
create trigger trg_goals_updated_at before update on public.goals for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. USER SETTINGS
-- ============================================================================
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  daily_water_goal_ml integer not null default 2500 check (daily_water_goal_ml > 0),
  daily_sleep_goal_hours numeric(4,2) not null default 8.0 check (daily_sleep_goal_hours > 0),
  daily_calorie_goal integer not null default 2000 check (daily_calorie_goal > 0),
  daily_protein_goal_g integer not null default 100 check (daily_protein_goal_g >= 0),
  currency text not null default 'INR',
  water_reminder_enabled boolean not null default true,
  water_reminder_interval_mins integer not null default 90,
  task_reminder_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_settings_user_id on public.user_settings(user_id);
create trigger trg_user_settings_updated_at before update on public.user_settings for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. SUBSCRIPTIONS (Razorpay-ready, server-verified)
-- ============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pocket', 'premium')),
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired', 'pending')),
  ai_food_scans_used integer not null default 0,
  ai_messages_used integer not null default 0,
  usage_reset_at timestamptz not null default (date_trunc('month', now()) + interval '1 month'),
  razorpay_customer_id text,
  razorpay_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);
create trigger trg_subscriptions_updated_at before update on public.subscriptions for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. TASK CATEGORIES & DAILY TASKS
-- ============================================================================
create table if not exists public.task_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default '#22C55E',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, name)
);

create index if not exists idx_task_categories_user_id on public.task_categories(user_id);
create trigger trg_task_categories_updated_at before update on public.task_categories for each row execute function public.set_updated_at();

create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'Personal' check (category in ('Personal', 'Office', 'Health', 'Gym', 'Study', 'Finance', 'Other')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date not null default current_date,
  due_time time,
  recurrence text not null default 'none' check (recurrence in ('none', 'daily', 'weekly')),
  is_completed boolean not null default false,
  completed_at timestamptz,
  reminder_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_daily_tasks_user_due on public.daily_tasks(user_id, due_date);
create trigger trg_daily_tasks_updated_at before update on public.daily_tasks for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. FOOD & NUTRITION
-- ============================================================================
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  serving_size text not null default '1 serving',
  calories numeric(7,2) not null default 0,
  protein_g numeric(6,2) not null default 0,
  carbs_g numeric(6,2) not null default 0,
  fat_g numeric(6,2) not null default 0,
  fiber_g numeric(6,2) not null default 0,
  barcode text,
  is_indian_staple boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_food_items_name on public.food_items(name);
create index if not exists idx_food_items_user_id on public.food_items(user_id);
create trigger trg_food_items_updated_at before update on public.food_items for each row execute function public.set_updated_at();

create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  entry_date date not null default current_date,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snacks')),
  food_name text not null,
  portion_size text,
  estimated_weight_g numeric(7,2),
  calories numeric(7,2) not null default 0,
  protein_g numeric(6,2) not null default 0,
  carbs_g numeric(6,2) not null default 0,
  fat_g numeric(6,2) not null default 0,
  fiber_g numeric(6,2) not null default 0,
  input_method text not null default 'manual' check (input_method in ('manual', 'search', 'image_ai', 'voice', 'barcode')),
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_food_entries_user_date on public.food_entries(user_id, entry_date);
create trigger trg_food_entries_updated_at before update on public.food_entries for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. AI DIET PLANS
-- ============================================================================
create table if not exists public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_type text not null default 'daily' check (plan_type in ('daily', 'weekly')),
  title text not null,
  calorie_target integer not null,
  protein_target_g integer not null,
  plan_data jsonb not null default '{}'::jsonb,
  grocery_list jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_diet_plans_user_id on public.diet_plans(user_id);
create trigger trg_diet_plans_updated_at before update on public.diet_plans for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. WATER, WEIGHT, SLEEP TRACKING
-- ============================================================================
create table if not exists public.water_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_water_entries_user_date on public.water_entries(user_id, entry_date);
create trigger trg_water_entries_updated_at before update on public.water_entries for each row execute function public.set_updated_at();

create table if not exists public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  weight_kg numeric(5,2) not null check (weight_kg >= 20 and weight_kg <= 400),
  bmi numeric(4,1),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_weight_entries_user_date on public.weight_entries(user_id, entry_date);
create trigger trg_weight_entries_updated_at before update on public.weight_entries for each row execute function public.set_updated_at();

create table if not exists public.sleep_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  sleep_start timestamptz not null,
  wake_time timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  source text not null default 'manual' check (source in ('manual', 'wearable_sync')),
  wearable_provider text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sleep_entries_user_date on public.sleep_entries(user_id, entry_date);
create trigger trg_sleep_entries_updated_at before update on public.sleep_entries for each row execute function public.set_updated_at();

-- ============================================================================
-- 9. HABITS
-- ============================================================================
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly')),
  target_days_per_week integer not null default 7 check (target_days_per_week between 1 and 7),
  reminder_time time,
  current_streak integer not null default 0,
  best_streak integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_habits_user_id on public.habits(user_id);
create trigger trg_habits_updated_at before update on public.habits for each row execute function public.set_updated_at();

create table if not exists public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  completed_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(habit_id, completed_date)
);

create index if not exists idx_habit_completions_user_date on public.habit_completions(user_id, completed_date);
create trigger trg_habit_completions_updated_at before update on public.habit_completions for each row execute function public.set_updated_at();

-- ============================================================================
-- 10. FINANCE MANAGEMENT (INR Default)
-- ============================================================================
create table if not exists public.income_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  source text not null,
  amount_inr numeric(12,2) not null check (amount_inr > 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_income_entries_user_date on public.income_entries(user_id, entry_date);
create trigger trg_income_entries_updated_at before update on public.income_entries for each row execute function public.set_updated_at();

create table if not exists public.expense_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  merchant text,
  category text not null default 'Other' check (category in ('Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Education', 'Other')),
  amount_inr numeric(12,2) not null check (amount_inr > 0),
  note text,
  receipt_url text,
  ocr_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expense_entries_user_date on public.expense_entries(user_id, entry_date);
create trigger trg_expense_entries_updated_at before update on public.expense_entries for each row execute function public.set_updated_at();

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_year text not null, -- Format: YYYY-MM
  food_budget_inr numeric(12,2) not null default 0 check (food_budget_inr >= 0),
  personal_budget_inr numeric(12,2) not null default 0 check (personal_budget_inr >= 0),
  savings_target_inr numeric(12,2) not null default 0 check (savings_target_inr >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, month_year)
);

create index if not exists idx_budgets_user_month on public.budgets(user_id, month_year);
create trigger trg_budgets_updated_at before update on public.budgets for each row execute function public.set_updated_at();

-- ============================================================================
-- 11. DAILY ROUTINE PLANNER
-- ============================================================================
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_date date not null default current_date,
  title text not null default 'Daily Routine',
  generated_by_ai boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, routine_date)
);

create index if not exists idx_routines_user_date on public.routines(user_id, routine_date);
create trigger trg_routines_updated_at before update on public.routines for each row execute function public.set_updated_at();

create table if not exists public.routine_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  section text not null check (section in ('morning', 'office', 'study', 'gym', 'personal', 'night')),
  title text not null,
  start_time time,
  end_time time,
  sort_order integer not null default 0,
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_routine_items_routine_id on public.routine_items(routine_id);
create trigger trg_routine_items_updated_at before update on public.routine_items for each row execute function public.set_updated_at();

-- ============================================================================
-- 12. AI COACH & MEMORY
-- ============================================================================
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  context_snapshot jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user_created on public.ai_conversations(user_id, created_at desc);
create trigger trg_ai_conversations_updated_at before update on public.ai_conversations for each row execute function public.set_updated_at();

create table if not exists public.ai_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_key text not null,
  memory_value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, memory_key)
);

create index if not exists idx_ai_memory_user_id on public.ai_memory(user_id);
create trigger trg_ai_memory_updated_at before update on public.ai_memory for each row execute function public.set_updated_at();

-- ============================================================================
-- 13. REPORTS & NOTIFICATIONS
-- ============================================================================
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  report_date date not null,
  life_score integer check (life_score between 0 and 100),
  summary_data jsonb not null default '{}'::jsonb,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, report_date)
);

create index if not exists idx_daily_reports_user_date on public.daily_reports(user_id, report_date);
create trigger trg_daily_reports_updated_at before update on public.daily_reports for each row execute function public.set_updated_at();

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  summary_data jsonb not null default '{}'::jsonb,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, week_start)
);

create index if not exists idx_weekly_reports_user_date on public.weekly_reports(user_id, week_start);
create trigger trg_weekly_reports_updated_at before update on public.weekly_reports for each row execute function public.set_updated_at();

create table if not exists public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_year text not null,
  summary_data jsonb not null default '{}'::jsonb,
  ai_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, month_year)
);

create index if not exists idx_monthly_reports_user_month on public.monthly_reports(user_id, month_year);
create trigger trg_monthly_reports_updated_at before update on public.monthly_reports for each row execute function public.set_updated_at();

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null default 'system',
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read);
create trigger trg_notifications_updated_at before update on public.notifications for each row execute function public.set_updated_at();

-- ============================================================================
-- 14. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
do $$
declare
  tbl text;
  user_tables text[] := array[
    'profiles', 'goals', 'user_settings', 'subscriptions', 'task_categories',
    'daily_tasks', 'food_entries', 'diet_plans', 'water_entries',
    'weight_entries', 'sleep_entries', 'habits', 'habit_completions',
    'income_entries', 'expense_entries', 'budgets', 'routines',
    'routine_items', 'ai_conversations', 'ai_memory', 'daily_reports',
    'weekly_reports', 'monthly_reports', 'notifications'
  ];
begin
  foreach tbl in array user_tables loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('create policy "Users select own %I" on public.%I for select using (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "Users insert own %I" on public.%I for insert with check (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "Users update own %I" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);
    execute format('create policy "Users delete own %I" on public.%I for delete using (auth.uid() = user_id);', tbl, tbl);
  end loop;
end $$;

-- Special RLS for food_items: global catalog items (user_id is null) are readable by all authenticated users;
-- user-created items are private to that user.
alter table public.food_items enable row level security;
create policy "Read public or own food_items" on public.food_items
  for select using (user_id is null or auth.uid() = user_id);
create policy "Insert own food_items" on public.food_items
  for insert with check (auth.uid() = user_id);
create policy "Update own food_items" on public.food_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Delete own food_items" on public.food_items
  for delete using (auth.uid() = user_id);

-- ============================================================================
-- 15. AUTO-PROVISION PROFILE, SETTINGS & FREE SUBSCRIPTION ON SIGNUP
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (user_id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.subscriptions (user_id, plan_tier, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
