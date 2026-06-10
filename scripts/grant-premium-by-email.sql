-- Grant 1 month WebCell Premium to a user by email (run in Supabase SQL Editor)
-- Replace the email below, then run the whole script.

-- 1) Grant paid Premium (unlimited apps + cloud sync)
UPDATE public.subscriptions s
SET
  plan = 'premium',
  status = 'active',
  trial_ends_at = NULL,
  current_period_end = NOW() + INTERVAL '1 month',
  premium_trial_used = true,
  updated_at = NOW()
FROM auth.users u
WHERE s.user_id = u.id
  AND LOWER(u.email) = LOWER('Melindagray550@gmail.com');

-- 2) Verify (should show plan=premium, status=active)
SELECT
  u.id,
  u.email,
  s.plan,
  s.status,
  s.trial_ends_at,
  s.current_period_end,
  s.updated_at
FROM auth.users u
LEFT JOIN public.subscriptions s ON s.user_id = u.id
WHERE LOWER(u.email) = LOWER('Melindagray550@gmail.com');

-- If the SELECT returns no rows → they have not registered in WebCell yet.
-- Ask them to sign up first, then run step 1 again.

-- After current_period_end passes, Premium auto-downgrades:
--   • App open → expire-subscriptions edge function + client date checks
--   • Daily 03:00 UTC → expire_stale_subscriptions() via pg_cron (migration 004)
-- Paystack subscribers are not affected.
