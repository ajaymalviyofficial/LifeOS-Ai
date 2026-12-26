# LIFEOS AI — Database Schema (`PostgreSQL` / `Supabase`)

All user-owned tables include `id`, `user_id` (FK to `auth.users`), `created_at`, and `updated_at` with an automatic `set_updated_at()` trigger and strict Row Level Security (RLS) policies (`auth.uid() = user_id`).

## Tables

| Table | Purpose |
|---|---|
| `profiles` | User personal info, onboarding status, body metrics, schedule, lifestyle |
| `goals` | User fitness/discipline goals (Weight Loss, Gain, Maintain, Fitness, Discipline) |
| `user_settings` | Daily targets (water ml, sleep hours, calories, protein, reminders, currency) |
| `subscriptions` | Plan tier (`free`, `pocket`, `premium`), status, Razorpay-ready fields, AI usage counters |
| `task_categories` | Default & custom task categories (Personal, Office, Health, Gym, Study, Finance, Other) |
| `daily_tasks` | Tasks with priority, due date/time, category, recurrence (`none`, `daily`, `weekly`), status |
| `food_items` | Global Indian nutrition catalog (`user_id IS NULL`) + user-created food items |
| `food_entries` | Logged meals (`breakfast`, `lunch`, `dinner`, `snacks`), macros, AI scan metadata |
| `diet_plans` | Personalized daily/weekly Indian diet plans, targets, grocery list |
| `water_entries` | Water intake logs in ml |
| `weight_entries` | Weight logs in kg + computed BMI |
| `sleep_entries` | Sleep start/wake timestamps, duration in minutes, wearable-ready source field |
| `habits` | Custom & preset habits (daily/weekly), reminder time, streaks |
| `habit_completions` | Date-stamped habit completion records |
| `income_entries` | Income logs in INR (₹) |
| `expense_entries` | Expense logs in INR (₹), category, receipt OCR metadata |
| `budgets` | Monthly food & personal spending budgets |
| `routines` | Daily routine plans by date |
| `routine_items` | Sectioned items (`morning`, `office`, `study`, `gym`, `personal`, `night`), order, completion |
| `ai_conversations` | AI Coach chat history (user/assistant messages) |
| `ai_memory` | Persistent user preferences & context learned by AI Coach |
| `daily_reports` | Cached daily summary & AI narrative |
| `weekly_reports` | Cached weekly summary & AI narrative |
| `monthly_reports` | Cached monthly summary & AI narrative |
| `notifications` | In-app notifications and reminders |

## Migration File
See [001_initial_schema.sql](file:///c:/Users/ajaym/OneDrive/Desktop/lifeos-ai/supabase/migrations/001_initial_schema.sql).
