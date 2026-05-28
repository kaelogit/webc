-- WebCell Supabase Schema (Phase 2)
-- Run this in Supabase SQL Editor

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  paystack_customer_code TEXT,
  paystack_subscription_code TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'cancelled', 'past_due')),
  trial_ends_at TIMESTAMPTZ,
  premium_trial_used BOOLEAN DEFAULT false,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Spaces
CREATE TABLE IF NOT EXISTS spaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '🗂️',
  color TEXT DEFAULT '#6366f1',
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Installed apps (synced from desktop)
CREATE TABLE IF NOT EXISTS installed_apps (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  space_id UUID REFERENCES spaces(id) ON DELETE SET NULL,
  catalog_id TEXT,
  catalog_revision INTEGER DEFAULT 1,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  icon_url TEXT,
  proxy_mode TEXT DEFAULT 'none',
  proxy_server TEXT,
  proxy_port TEXT,
  proxy_username TEXT,
  proxy_password TEXT,
  proxy_purchase_id UUID,
  lock_pin_hash TEXT,
  fingerprint_profile JSONB,
  layout_configured BOOLEAN DEFAULT false,
  window_preset TEXT DEFAULT 'classic',
  window_width INTEGER DEFAULT 1280,
  window_height INTEGER DEFAULT 800,
  instance_number INTEGER DEFAULT 1,
  last_opened TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Purchased proxies (Proxy Store add-on)
CREATE TABLE IF NOT EXISTS purchased_proxies (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  plan_id TEXT NOT NULL,
  webshare_proxy_id TEXT,
  label TEXT NOT NULL,
  server TEXT NOT NULL,
  port TEXT NOT NULL,
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  country TEXT,
  type TEXT DEFAULT 'residential',
  status TEXT DEFAULT 'active',
  retail_price NUMERIC(10,2) DEFAULT 2000.00,
  payment_reference TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_webshare_proxy_unique ON purchased_proxies(webshare_proxy_id) WHERE webshare_proxy_id IS NOT NULL;

-- Proxy issue reports (customer → admin)
CREATE TABLE IF NOT EXISTS proxy_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  user_email TEXT,
  purchased_proxy_id UUID NOT NULL,
  webshare_proxy_id TEXT,
  proxy_label TEXT NOT NULL,
  issue TEXT DEFAULT 'Proxy not working',
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'replacing', 'resolved', 'dismissed')),
  admin_note TEXT,
  replaced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proxy_reports_status ON proxy_reports(status);
CREATE INDEX IF NOT EXISTS idx_proxy_reports_user ON proxy_reports(user_id);

-- Auto-create free subscription on signup (Premium trial is opt-in; paid Premium via Paystack)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.subscriptions (user_id, plan, status, trial_ends_at, premium_trial_used)
  VALUES (NEW.id, 'free', 'active', NULL, false);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE installed_apps ENABLE ROW LEVEL SECURITY;

ALTER TABLE purchased_proxies ENABLE ROW LEVEL SECURITY;
ALTER TABLE proxy_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_sub" ON subscriptions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "own_spaces" ON spaces FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "own_apps" ON installed_apps FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "own_proxies" ON purchased_proxies FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "own_reports_select" ON proxy_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_reports_insert" ON proxy_reports FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_installed_apps_user ON installed_apps(user_id);
CREATE INDEX IF NOT EXISTS idx_purchased_proxies_user ON purchased_proxies(user_id);
CREATE INDEX IF NOT EXISTS idx_purchased_proxies_expires ON purchased_proxies(expires_at) WHERE status = 'active';

-- SMS Shop (see supabase/migrations/003_sms_shop.sql)
-- sms_wallets, sms_credit_ledger, sms_activations

-- Already deployed the old Stripe schema? Run: supabase/migrations/001_stripe_to_paystack.sql
