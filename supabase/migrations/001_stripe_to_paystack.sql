-- Run once in Supabase SQL Editor if you already deployed the old Stripe schema.
-- Safe to re-run: skips columns that were already renamed.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'stripe_customer_id'
  ) THEN
    ALTER TABLE public.subscriptions RENAME COLUMN stripe_customer_id TO paystack_customer_code;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'stripe_subscription_id'
  ) THEN
    ALTER TABLE public.subscriptions RENAME COLUMN stripe_subscription_id TO paystack_subscription_code;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'purchased_proxies' AND column_name = 'stripe_subscription_id'
  ) THEN
    ALTER TABLE public.purchased_proxies RENAME COLUMN stripe_subscription_id TO payment_reference;
  END IF;
END $$;
