import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

  const geminiKey = Deno.env.get('GEMINI_API_KEY');
  if (!geminiKey) {
    return new Response(JSON.stringify({ error: 'GEMINI_API_KEY not configured' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const { message } = await req.json();
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;

  const [profile, settings, tasks, food, water, sleep, expenses, budget, memory] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('daily_tasks').select('title,is_completed,priority,due_date').eq('user_id', user.id).eq('due_date', today),
    supabase.from('food_entries').select('food_name,calories,protein_g,meal_type').eq('user_id', user.id).eq('entry_date', today),
    supabase.from('water_entries').select('amount_ml').eq('user_id', user.id).eq('entry_date', today),
    supabase.from('sleep_entries').select('duration_minutes').eq('user_id', user.id).eq('entry_date', today).maybeSingle(),
    supabase.from('expense_entries').select('category,amount_inr').eq('user_id', user.id).gte('entry_date', monthStart),
    supabase.from('budgets').select('*').eq('user_id', user.id).eq('month_year', today.slice(0, 7)).maybeSingle(),
    supabase.from('ai_memory').select('memory_key,memory_value').eq('user_id', user.id),
  ]);

  const context = {
    today,
    profile: profile.data,
    settings: settings.data,
    tasksToday: tasks.data || [],
    foodToday: food.data || [],
    waterTodayMl: (water.data || []).reduce((s, w) => s + Number(w.amount_ml), 0),
    sleepTodayMinutes: sleep.data?.duration_minutes ?? null,
    expensesThisMonth: expenses.data || [],
    budget: budget.data,
    memory: memory.data || [],
  };

  const systemPrompt = `You are LIFEOS AI Coach. Answer practically and concisely using ONLY the user's actual stored data below. Never fabricate numbers; if data is missing, state what is missing and suggest logging it. Currency is INR (₹). Also return optional memoryToSave: { key, value } if the user states a lasting preference.
Return ONLY JSON: { "reply": string, "memoryToSave": { "key": string, "value": string } | null }.
User Data: ${JSON.stringify(context)}`;

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\nUser Question: ${message}` }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  const json = await resp.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return new Response(text, { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
});
