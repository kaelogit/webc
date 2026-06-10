-- Auto-downgrade expired trials and comp Premium grants (not Paystack-billed).
-- Paystack subscribers keep Premium until webhook cancellation.

CREATE OR REPLACE FUNCTION public.expire_stale_subscriptions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expired_count integer;
BEGIN
  UPDATE public.subscriptions
  SET
    plan = 'free',
    status = 'active',
    trial_ends_at = NULL,
    current_period_end = NULL,
    updated_at = NOW()
  WHERE
  (
    status = 'trialing'
    AND trial_ends_at IS NOT NULL
    AND trial_ends_at <= NOW()
  )
  OR
  (
    plan = 'premium'
    AND status = 'active'
    AND COALESCE(paystack_subscription_code, '') = ''
    AND current_period_end IS NOT NULL
    AND current_period_end <= NOW()
  );

  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$;

-- Daily cleanup at 03:00 UTC (requires pg_cron — enable in Dashboard → Database → Extensions).
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

DO $cron$
BEGIN
  PERFORM cron.unschedule(jobid)
  FROM cron.job
  WHERE jobname = 'expire-stale-subscriptions';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN OTHERS THEN NULL;
END;
$cron$;

SELECT cron.schedule(
  'expire-stale-subscriptions',
  '0 3 * * *',
  $$SELECT public.expire_stale_subscriptions()$$
);
