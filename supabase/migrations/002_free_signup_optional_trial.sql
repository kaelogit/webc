-- Signup = free. Premium trial is opt-in. Paid Premium = Paystack only.
-- Run once in Supabase SQL Editor.

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS premium_trial_used BOOLEAN DEFAULT false;

-- New signups: free plan (update trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, plan, status, trial_ends_at, premium_trial_used)
  VALUES (NEW.id, 'free', 'active', NULL, false);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Optional: reset accounts that were auto-trialed under the old trigger
-- UPDATE public.subscriptions
-- SET plan = 'free', status = 'active', trial_ends_at = NULL, premium_trial_used = false
-- WHERE status = 'trialing' AND paystack_subscription_code IS NULL;
