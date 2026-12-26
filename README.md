# LIFEOS AI — Track Less. Live Better.

An AI-powered personal life management platform built with **React, TypeScript, Vite, Tailwind CSS, PWA, and Supabase (PostgreSQL + Auth + RLS + Edge Functions)**.

## Features
- **Authentication & Onboarding:** Email/Password, Google OAuth-ready, Password Reset, 4-step Onboarding, Editable Profile.
- **Home Dashboard & Life Score:** Transparent 0–100 Life Score computed strictly from real database records, Today's Mission, and Daily Summary cards.
- **Track Hub (`/track`):** Daily Tasks (CRUD, Priority, Categories, Recurring, Overdue, Confirmation & Restore), Water Tracking, Weight Tracking (with BMI), Sleep Tracking, Food & Nutrition, Habit Tracker.
- **Finance (`/finance`):** INR (₹) Income, Expense, Monthly Budget, Savings, Category Breakdown, Receipt OCR flow.
- **Routine & Diet (`/routine`):** Daily Routine Planner & AI Indian Diet Planner.
- **AI Coach & Reports (`/ai`):** Context-aware AI Coach with persistent `ai_memory`, Daily/Weekly/Monthly Reports, and PDF Export.
- **Subscriptions (`/plans`):** Server-verified FREE, POCKET (₹49/mo), and PREMIUM (₹199/mo) plan definitions (Razorpay-ready; payments not activated).

## Local Setup
1. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.
3. Install and run:
   ```bash
   npm install
   npm run dev -- --host --port 5173
   ```

## Production Build & Tests
```bash
npm run build
npm test
```

## Deploying Server-Side AI (Supabase Edge Functions)
Set `GEMINI_API_KEY` in Supabase Secrets and deploy functions in `supabase/functions/`:
```bash
npx supabase secrets set GEMINI_API_KEY=your-key
npx supabase functions deploy ai-coach ai-food-scan ai-diet-plan ai-receipt-scan ai-routine-plan ai-report-summary
```
