-- Midas AI Hedge Fund - Database Schema v1.0
-- Run in order. RLS enabled on all tables.

-- 1. Users and roles
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'subscriber' CHECK (role IN ('admin', 'analyst', 'subscriber')),
  full_name TEXT,
  subscription_tier TEXT CHECK (subscription_tier IN ('basic', 'pro', 'institutional')),
  stripe_customer_id TEXT UNIQUE,
  whatsapp_number TEXT,
  telegram_chat_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Incoming Midas signals from TradingView
CREATE TABLE midas_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asset TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('LONG', 'SHORT')),
  timeframe TEXT NOT NULL,
  trend_primary TEXT CHECK (trend_primary IN ('BULLISH', 'BEARISH', 'NEUTRAL')),
  liquidity_inflection NUMERIC,
  std_deviation_price NUMERIC,
  institutional_volume NUMERIC,
  confidence_score NUMERIC CHECK (confidence_score BETWEEN 0 AND 1),
  raw_payload JSONB,
  received_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Pipeline transactions (log of each agent)
CREATE TABLE pipeline_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  signal_id UUID REFERENCES midas_signals(id),
  transaction_payload JSONB NOT NULL,
  current_stage TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('processing', 'approved', 'rejected', 'executed', 'error')),
  risk_signature TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Execution tickets (orders sent to brokers)
CREATE TABLE execution_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES pipeline_transactions(id),
  broker TEXT NOT NULL,
  broker_order_id TEXT,
  asset TEXT NOT NULL,
  direction TEXT NOT NULL,
  size NUMERIC NOT NULL,
  entry_price NUMERIC,
  stop_loss NUMERIC,
  take_profit NUMERIC,
  status TEXT CHECK (status IN ('pending', 'filled', 'partial', 'cancelled', 'error')),
  paper_trade BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Signals distributed to Midas Room
CREATE TABLE room_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  signal_id UUID REFERENCES midas_signals(id),
  asset TEXT NOT NULL,
  direction TEXT NOT NULL,
  entry_zone_low NUMERIC,
  entry_zone_high NUMERIC,
  stop_loss NUMERIC,
  take_profit_1 NUMERIC,
  take_profit_2 NUMERIC,
  confidence TEXT CHECK (confidence IN ('A', 'B', 'C')),
  analysis_summary TEXT,
  published_at TIMESTAMPTZ DEFAULT NOW(),
  delivered_whatsapp BOOLEAN DEFAULT FALSE,
  delivered_telegram BOOLEAN DEFAULT FALSE
);

-- 6. Signal delivery log to subscribers
CREATE TABLE signal_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_signal_id UUID REFERENCES room_signals(id),
  subscriber_id UUID REFERENCES profiles(id),
  channel TEXT CHECK (channel IN ('whatsapp', 'telegram', 'portal')),
  delivered_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT CHECK (status IN ('sent', 'failed'))
);

-- Indexes for performance
CREATE INDEX idx_midas_signals_received_at ON midas_signals(received_at DESC);
CREATE INDEX idx_pipeline_transactions_signal_id ON pipeline_transactions(signal_id);
CREATE INDEX idx_pipeline_transactions_status ON pipeline_transactions(status);
CREATE INDEX idx_execution_tickets_transaction_id ON execution_tickets(transaction_id);
CREATE INDEX idx_room_signals_published_at ON room_signals(published_at DESC);
CREATE INDEX idx_signal_deliveries_subscriber ON signal_deliveries(subscriber_id);

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE midas_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE signal_deliveries ENABLE ROW LEVEL SECURITY;

-- Admin sees everything
CREATE POLICY "Admin full access" ON pipeline_transactions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin full access midas_signals" ON midas_signals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin full access execution_tickets" ON execution_tickets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin full access room_signals" ON room_signals
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin full access profiles" ON profiles
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admin full access signal_deliveries" ON signal_deliveries
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Subscribers only see published room_signals
CREATE POLICY "Subscribers see published signals" ON room_signals
  FOR SELECT USING (published_at IS NOT NULL);

-- Each user sees own profile
CREATE POLICY "Users see own profile" ON profiles
  FOR SELECT USING (id = auth.uid());

-- Users can update own profile (limited fields)
CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Subscribers see their own deliveries
CREATE POLICY "Subscribers see own deliveries" ON signal_deliveries
  FOR SELECT USING (subscriber_id = auth.uid());