import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface SubscriptionAccess {
  planTier: 'free' | 'pocket' | 'premium';
  allowed: boolean;
  reason?: string;
}

export async function checkServerSubscription(
  supabase: SupabaseClient,
  userId: string,
  feature: 'ai_food_scan' | 'ai_diet_plan' | 'ai_routine_plan' | 'ai_coach'
): Promise<SubscriptionAccess> {
  const { data } = await supabase
    .from('subscriptions')
    .select('plan_tier,status,ai_food_scans_used,ai_messages_used')
    .eq('user_id', userId)
    .maybeSingle();

  const tier = (data?.plan_tier || 'free') as 'free' | 'pocket' | 'premium';
  if (data?.status && data.status !== 'active') {
    return { planTier: tier, allowed: false, reason: 'Subscription is not active.' };
  }

  if (tier === 'free') {
    if (feature === 'ai_food_scan' && (data?.ai_food_scans_used || 0) >= 5) {
      return { planTier: tier, allowed: false, reason: 'Free tier monthly AI food scan limit reached.' };
    }
    if (feature === 'ai_coach' && (data?.ai_messages_used || 0) >= 20) {
      return { planTier: tier, allowed: false, reason: 'Free tier monthly AI Coach limit reached.' };
    }
  }

  if (tier === 'pocket' && feature === 'ai_food_scan' && (data?.ai_food_scans_used || 0) >= 50) {
    return { planTier: tier, allowed: false, reason: 'Pocket tier 50 AI food scan limit reached.' };
  }

  return { planTier: tier, allowed: true };
}
