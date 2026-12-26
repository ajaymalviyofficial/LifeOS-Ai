# LIFEOS AI — Production Testing Checklist

- [x] **Build & Typecheck:** `tsc -b && vite build` passes with 0 errors.
- [x] **Unit Tests:** `phase1.test.tsx`, `phase2.test.tsx`, `phase3.test.tsx`, `phase4.test.tsx`, `phase5.test.tsx`.
- [x] **Database Isolation (RLS):** Unauthenticated REST calls to `profiles`, `goals`, `user_settings`, `subscriptions`, `budgets`, `daily_tasks` return `42501 permission denied`.
- [x] **Auth Flows:** Email signup, email confirmation, login, forgot/reset password, logout, protected routes.
- [x] **Onboarding & Profile:** Persists to `profiles`, `goals`, `budgets`, `weight_entries`; editable in `/profile`.
- [x] **Daily Tasks:** Create, Edit, Complete/Pending, Delete with confirmation + Restore, Recurring, Overdue, Suggestions.
- [x] **Water / Weight / Sleep:** Full CRUD, BMI calculation, Weekly & Monthly charts.
- [x] **Food / Habits / Finance / Routine:** Full CRUD, INR (₹) default, category breakdown, meal & routine sections.
- [x] **AI & Reports:** AI Coach, AI Memory, Daily/Weekly/Monthly reports, PDF export (`window.print()`).
- [x] **Excluded Features Audit:** Verified 0 excluded modules exist in `src/`.
