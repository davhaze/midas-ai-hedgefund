-- Midas AI Hedge Fund - Seed Data for Development

-- Insert admin profile (UUID must match auth.users entry)
INSERT INTO profiles (id, role, full_name, subscription_tier)
VALUES ('00000000-0000-0000-0000-000000000001', 'admin', 'Midas Admin', NULL)
ON CONFLICT (id) DO NOTHING;

-- Insert subscriber profile
INSERT INTO profiles (id, role, full_name, subscription_tier, whatsapp_number, telegram_chat_id)
VALUES ('00000000-0000-0000-0000-000000000002', 'subscriber', 'Trader Premium', 'pro', '+14155551234', '123456789')
ON CONFLICT (id) DO NOTHING;

-- Insert sample Midas signals
INSERT INTO midas_signals (id, asset, direction, timeframe, trend_primary, liquidity_inflection, std_deviation_price, institutional_volume, confidence_score, raw_payload)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'BTCUSDT', 'LONG', '1h', 'BULLISH', 45230.5, 45100.0, 1250000, 0.87, '{"ticker": "BTC/USD", "exchange": "BINANCE", "price": 45150.0}'),
  ('a0000000-0000-0000-0000-000000000002', 'ETHUSDT', 'SHORT', '4h', 'BEARISH', 3100.0, 3050.0, 850000, 0.72, '{"ticker": "ETH/USD", "exchange": "BINANCE", "price": 3080.0}'),
  ('a0000000-0000-0000-0000-000000000003', 'EUR/USD', 'LONG', '1h', 'BULLISH', 1.0850, 1.0820, 2500000, 0.65, '{"ticker": "EUR/USD", "exchange": "FOREX", "price": 1.0840}')
ON CONFLICT (id) DO NOTHING;

-- Insert sample pipeline transactions
INSERT INTO pipeline_transactions (id, signal_id, transaction_payload, current_stage, status, risk_signature)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001',
   '{"stages":[{"name":"Data Analyst","status":"approved","timeMs":1200},{"name":"CEO","status":"approved","timeMs":5},{"name":"CIO","status":"approved","timeMs":1800},{"name":"Portfolio Manager","status":"approved","timeMs":900},{"name":"RiskSentinel","status":"approved","timeMs":3},{"name":"Execution Trader","status":"approved","timeMs":400},{"name":"Midas Room","status":"approved","timeMs":50}]}',
   'completed', 'executed', 'abcd1234hmacsignature'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002',
   '{"stages":[{"name":"Data Analyst","status":"approved","timeMs":1100},{"name":"CEO","status":"approved","timeMs":3},{"name":"CIO","status":"approved","timeMs":1500},{"name":"Portfolio Manager","status":"approved","timeMs":800},{"name":"RiskSentinel","status":"rejected","error":"VaR exceeds limit: $52000 > $50000"}]}',
   'risk-sentinel', 'rejected', NULL)
ON CONFLICT (id) DO NOTHING;

-- Insert sample execution tickets
INSERT INTO execution_tickets (id, transaction_id, broker, broker_order_id, asset, direction, size, entry_price, stop_loss, take_profit, status, paper_trade)
VALUES
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'alpaca', 'alpaca-order-001', 'BTCUSDT', 'LONG', 1.5, 45150.0, 43500.0, 47000.0, 'filled', true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample room signals
INSERT INTO room_signals (id, signal_id, asset, direction, entry_zone_low, entry_zone_high, stop_loss, take_profit_1, take_profit_2, confidence, analysis_summary, published_at)
VALUES
  ('d0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'BTCUSDT', 'LONG', 44800.0, 45500.0, 43500.0, 47000.0, 50000.0, 'A', 'Señal LONG en BTC/USD con confluencia Midas bullish en 1h. Volumen institucional elevado respalda el movimiento.', NOW() - INTERVAL '2 hours'),
  ('d0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'EUR/USD', 'LONG', 1.0820, 1.0860, 1.0780, 1.0920, 1.0980, 'B', 'Señal LONG en EUR/USD con tendencia alcista en 1h. DXY en modo neutral, favorable para el euro.', NOW() - INTERVAL '30 minutes')
ON CONFLICT (id) DO NOTHING;

-- Insert sample signal deliveries
INSERT INTO signal_deliveries (id, room_signal_id, subscriber_id, channel, delivered_at, status)
VALUES
  ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'portal', NOW() - INTERVAL '2 hours', 'sent'),
  ('e0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'whatsapp', NOW() - INTERVAL '2 hours', 'sent'),
  ('e0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'portal', NOW() - INTERVAL '30 minutes', 'sent')
ON CONFLICT (id) DO NOTHING;