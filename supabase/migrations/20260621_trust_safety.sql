-- ================================================================
-- Sellora Trust & Safety Migration v2
-- Run this in: Supabase Dashboard → SQL Editor
-- https://supabase.com/dashboard/project/<YOUR_PROJECT_REF>/sql
-- ================================================================

-- Extend profiles table with trust, i18n, and admin fields
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS trust_score        numeric DEFAULT 50,
  ADD COLUMN IF NOT EXISTS verification_level integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS language_preference text    DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS preferred_currency text    DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS is_admin           boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS risk_score         numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS warning_count      integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS post_count_today   integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_post_date     date,
  ADD COLUMN IF NOT EXISTS business_name      text,
  ADD COLUMN IF NOT EXISTS business_address   text,
  ADD COLUMN IF NOT EXISTS tax_id             text;

-- Add constraints
ALTER TABLE profiles
  ADD CONSTRAINT IF NOT EXISTS profiles_trust_score_range  CHECK (trust_score  >= 0 AND trust_score  <= 100),
  ADD CONSTRAINT IF NOT EXISTS profiles_risk_score_range   CHECK (risk_score   >= 0 AND risk_score   <= 100),
  ADD CONSTRAINT IF NOT EXISTS profiles_verif_level_range  CHECK (verification_level IN (1, 2, 3));

-- KYC verification_requests enhancements
ALTER TABLE verification_requests
  ADD COLUMN IF NOT EXISTS kyc_level        integer    DEFAULT 2,
  ADD COLUMN IF NOT EXISTS business_info    jsonb,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_at      timestamptz;

-- Risk events table (fraud/abuse signals)
CREATE TABLE IF NOT EXISTS risk_events (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        REFERENCES profiles(id) ON DELETE CASCADE,
  event_type  text        NOT NULL,
  severity    text        NOT NULL DEFAULT 'low',
  details     jsonb,
  ip_address  text,
  user_agent  text,
  created_at  timestamptz DEFAULT now()
);
ALTER TABLE risk_events ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='risk_events' AND policyname='Service manage risk events') THEN
    CREATE POLICY "Service manage risk events" ON risk_events FOR ALL USING (true);
  END IF;
END $$;

-- Appeal enhancements
ALTER TABLE suspension_appeals
  ADD COLUMN IF NOT EXISTS evidence_urls  text[],
  ADD COLUMN IF NOT EXISTS contact_email  text,
  ADD COLUMN IF NOT EXISTS admin_response text,
  ADD COLUMN IF NOT EXISTS reviewed_at    timestamptz;

-- Audit log for admin actions
ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS admin_id       uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS action         text,
  ADD COLUMN IF NOT EXISTS target_user_id uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS details        jsonb;

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_profiles_trust_score  ON profiles(trust_score  DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_risk_score   ON profiles(risk_score   DESC);
CREATE INDEX IF NOT EXISTS idx_risk_events_user      ON risk_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_risk_events_type      ON risk_events(event_type, created_at DESC);

-- Reset daily post counts (run daily via cron or manually)
-- UPDATE profiles SET post_count_today = 0 WHERE last_post_date < CURRENT_DATE;

-- Notify: migration complete
DO $$ BEGIN RAISE NOTICE 'Trust & Safety migration complete.'; END $$;
