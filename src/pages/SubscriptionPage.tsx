import { useEffect, useState } from 'react';
import { Check, Crown, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Subscription } from '@/types/database';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const PLANS = [
  {
    id: 'free',
    name: 'FREE',
    price: '₹0/month',
    desc: 'Essential daily tracking',
    features: ['Basic Tracking', 'Basic Reports', 'Limited AI Usage'],
  },
  {
    id: 'pocket',
    name: 'POCKET',
    price: '₹49/month',
    desc: 'For consistent daily builders',
    features: ['Cloud History', 'Voice Features', '50 AI Food Scans', 'No Ads'],
  },
  {
    id: 'premium',
    name: 'PREMIUM',
    price: '₹199/month',
    desc: 'Full AI life management',
    features: [
      'Unlimited AI Usage (fair-use policy)',
      'AI Food Scans',
      'AI Diet Planner',
      'AI Routine Planner',
      'AI Finance Assistant',
      'Advanced Reports',
    ],
  },
] as const;

export function SubscriptionPage() {
  const { user } = useAuth();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('subscriptions')
      .select('id,user_id,plan_tier,status')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSub(data as Subscription);
      });
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Subscription Plans</h1>
        <p className="text-sm text-[#9CA3AF]">
          Current plan:{' '}
          <span className="font-semibold uppercase text-[#22C55E]">
            {sub?.plan_tier || 'free'}
          </span>
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3.5 text-xs text-[#38BDF8] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLANS.map((plan) => {
          const isCurrent = (sub?.plan_tier || 'free') === plan.id;
          return (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between space-y-5 ${
                plan.id === 'premium' ? 'border-[#22C55E]/40' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-[#22C55E]">
                    {plan.name}
                  </span>
                  {plan.id === 'premium' && <Crown className="h-4 w-4 text-[#22C55E]" />}
                </div>
                <p className="text-2xl font-bold text-white">{plan.price}</p>
                <p className="text-xs text-[#9CA3AF]">{plan.desc}</p>
                <ul className="space-y-2 pt-2 border-t border-[#1F2937]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-[#D1D5DB]">
                      <Check className="h-3.5 w-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={isCurrent ? 'secondary' : 'primary'}
                disabled={isCurrent}
                onClick={() =>
                  setNotice(
                    `Razorpay checkout for ${plan.name} (${plan.price}) is not activated yet. Subscription access is enforced server-side.`
                  )
                }
              >
                {isCurrent ? 'Current Plan' : `Select ${plan.name}`}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
