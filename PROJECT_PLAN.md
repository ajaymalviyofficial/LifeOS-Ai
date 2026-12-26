# LIFEOS AI — Project Plan & Architecture

**Tagline:** Track Less. Live Better.  
**Target Stack:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide Icons, Supabase (Auth, PostgreSQL, Storage, Edge Functions, RLS), Gemini API (Server-side).

---

## 1. Architecture Overview (Plain-Language Summary)

LIFEOS AI is structured as a **mobile-first, installable web app (PWA)** backed by **Supabase**:
- **Frontend (React + TypeScript + Vite + Tailwind):** Runs in the browser, works on phone and desktop, and uses a Dark-First minimal design (deep navy/near-black background, dark charcoal cards, fresh green primary accent, soft blue secondary accent).
- **Database & Auth (Supabase PostgreSQL + Auth + RLS):** Every user gets a private account (Google Login or Email/Password). Row Level Security (RLS) ensures User A can never read or write User B's data—enforced at the database level, not just in the UI.
- **Server-Side AI (Supabase Edge Functions + Gemini API):** API keys never touch the browser. All AI features (Food Image Analysis, AI Diet Planner, Daily Routine Generator, AI Coach, Report Summaries) run through authenticated Supabase Edge Functions that read the user's real database records and check their subscription tier.

---

## 2. Strictly Excluded Features (Never Implement)

- Mood Tracker
- Community / Social Feed / Leaderboard
- Family Mode
- Investment Tracker
- Meditation
- Corporate Dashboard / Executive Coach
- Biology Budget / Neuroplastic Alignment / High Performance Timeline
- Quick Add Insights

---

## 3. Navigation Structure

- **Mobile Bottom Navigation (5 tabs):**
  1. `Home` — Dashboard, Life Score (0–100), Today's Mission, Daily Summary
  2. `Track` — Hub for Food, Water, Weight, Sleep, Habits, Daily Tasks
  3. `Finance` — Income, Expense, Monthly Budget, Savings, Receipt Scanner
  4. `Routine` — Daily Routine Planner & AI Diet Planner
  5. `AI` — ChatGPT-style AI Coach & Reports
- **Desktop Navigation:** Clean collapsible sidebar with direct access to Home, Track (and sub-modules), Finance, Routine & Diet, AI Coach, Reports, Profile, and Subscription Plans.

---

## 4. Phased Delivery Roadmap

### Phase 1: Foundation, Auth, Onboarding & Profile (Current)
- [x] Environment inspection & project plan
- [ ] Project scaffolding (Vite + React + TypeScript + Tailwind + shadcn/ui)
- [ ] Design system tokens (Deep Navy `#090D16`, Charcoal `#111827`, Fresh Green `#22C55E`, Soft Blue `#38BDF8`)
- [ ] Complete PostgreSQL schema & RLS migration (`supabase/migrations/001_initial_schema.sql`)
- [ ] Supabase client & Auth context (Google OAuth, Email Sign Up/Login, Forgot/Reset Password, Logout, Protected Routes)
- [ ] Multi-step Onboarding flow (Personal, Goals, Lifestyle, Budget) persisted to `profiles`, `goals`, `budgets`, `user_settings`
- [ ] User Profile & Settings editor (edit onboarding data anytime without re-prompting)
- [ ] Unit/integration tests & production build verification

### Phase 2: Home Dashboard, Life Score & Core Daily Trackers
- [ ] Home Dashboard (Greeting, Date, Notifications, Today's Mission, Daily Summary cards from live DB)
- [ ] Life Score engine (0–100 computed transparently from Nutrition, Water, Sleep, Habits, Daily Tasks, Finance)
- [ ] Daily Task Manager (CRUD, Priority, Due Date/Time, Categories, Today/Upcoming/Completed/Pending views, Recurring daily/weekly, Overdue indicators)
- [ ] Water Tracking (Progress ring, Add/Edit/Delete, Daily goal, History, Weekly/Monthly charts)
- [ ] Weight Tracking (Current/Start/Target, BMI, History, Weekly/Monthly trend charts)
- [ ] Sleep Tracking (Start/Wake time, Duration, Goal, History, Weekly/Monthly charts, wearable-ready schema)

### Phase 3: Food, AI Diet Planner, Finance, Habits & Routine
- [ ] Food & Nutrition (Meals: Breakfast/Lunch/Dinner/Snacks, Manual Search/Entry, Camera/Voice/Barcode-ready UI, Server-side AI Food Image Analysis with user review before save)
- [ ] AI Diet Planner (Practical affordable Indian meal plans, Daily/Weekly, Alternatives, Grocery List, Protein/Calorie targets)
- [ ] Finance Management (INR ₹ default, Income/Expense/Budget/Savings, Categories, Monthly reports, Receipt OCR confirmation flow)
- [ ] Habit Tracker (Custom habits, Daily/Weekly, Streaks, Completion history)
- [ ] Daily Routine Planner (Morning/Office/Study/Gym/Personal/Night, AI-generated realistic schedules, Reorder, Mark complete)

### Phase 4: AI Coach, Memory, Reports & PDF Export
- [ ] AI Coach (Context-aware chat using real DB records + `ai_memory` preferences, server-side Edge Function)
- [ ] Reports (Daily, Weekly, Monthly summaries with AI narrative & PDF export)

### Phase 5: Subscription Architecture, PWA, Security & QA
- [ ] Subscription tiers (FREE, POCKET ₹49/mo, PREMIUM ₹199/mo) enforced server-side, Razorpay-ready schema (no fake payments)
- [ ] PWA manifest, service worker, installable app
- [ ] Security audit, rate limiting, full CRUD & isolation QA
