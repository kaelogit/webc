-- WebCell SMS Shop — credit wallet + activations

CREATE TABLE IF NOT EXISTS sms_wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  credit_balance INTEGER NOT NULL DEFAULT 0 CHECK (credit_balance >= 0),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sms_credit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sms_ledger_user ON sms_credit_ledger(user_id);

CREATE TABLE IF NOT EXISTS sms_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  service TEXT NOT NULL,
  service_name TEXT NOT NULL,
  country TEXT NOT NULL,
  country_name TEXT NOT NULL,
  phone TEXT,
  fivesim_order_id BIGINT,
  sms_code TEXT,
  sms_text TEXT,
  credits_charged INTEGER NOT NULL DEFAULT 1,
  wholesale_usd NUMERIC(10, 4),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'cancelled', 'expired')),
  cancel_available_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sms_activations_user ON sms_activations(user_id);
CREATE INDEX IF NOT EXISTS idx_sms_activations_status ON sms_activations(status);
CREATE INDEX IF NOT EXISTS idx_sms_activations_pending ON sms_activations(expires_at) WHERE status = 'pending';

ALTER TABLE sms_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_activations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_sms_wallet" ON sms_wallets FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "own_sms_ledger_select" ON sms_credit_ledger FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_sms_activations" ON sms_activations FOR ALL USING (auth.uid() = user_id);
