# LIFEOS AI — API & Edge Functions Documentation

All AI endpoints run server-side as **Supabase Edge Functions** and require a valid Supabase user JWT (`Authorization: Bearer <token>`). `GEMINI_API_KEY` is read strictly from server environment secrets.

| Function | Purpose | Input | Output |
|---|---|---|---|
| `ai-coach` | Context-aware coach using real DB data + `ai_memory` | `{ message: string }` | `{ reply: string, memoryToSave?: { key, value } }` |
| `ai-food-scan` | Estimates nutrition from food photo for user review | `{ imageBase64: string, mimeType: string }` | `{ foodName, portionSize, estimatedWeightG, calories, proteinG, carbsG, fatG, fiberG }` |
| `ai-diet-plan` | Generates affordable Indian meal plan & grocery list | `{ planType: 'daily' \| 'weekly' }` | `{ title, calorieTarget, proteinTargetG, meals, groceryList }` |
| `ai-receipt-scan` | Extracts merchant, amount, date, category for confirmation | `{ imageBase64: string, mimeType: string }` | `{ merchant, amount, date, category }` |
| `ai-routine-plan` | Generates realistic daily schedule from user profile | `{ date: string }` | `{ items: [{ section, title, startTime, endTime }] }` |
| `ai-report-summary` | Summarizes daily/weekly/monthly metrics | `{ period, summaryData }` | `{ summary: string }` |
