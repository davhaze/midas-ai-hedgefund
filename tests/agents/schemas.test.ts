import { MidasSignalSchema, CEOOutputSchema, CIOOutputSchema, PMOutputSchema, RiskSentinelOutputSchema, DataAnalystOutputSchema, ExecutionPayloadSchema } from '@/lib/schemas/pipeline.schema';

describe('Pipeline Schemas', () => {
  describe('MidasSignalSchema', () => {
    it('validates a correct signal', () => {
      const signal = {
        asset: 'BTCUSDT',
        direction: 'LONG',
        timeframe: '1h',
        trend_primary: 'BULLISH',
        liquidity_inflection: 45230.5,
        std_deviation_price: 45100.0,
        institutional_volume: 1250000,
        confidence_score: 0.87,
      };
      const result = MidasSignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
    });

    it('rejects invalid direction', () => {
      const result = MidasSignalSchema.safeParse({
        asset: 'BTCUSDT', direction: 'INVALID', timeframe: '1h', trend_primary: 'BULLISH',
        liquidity_inflection: 0, std_deviation_price: 0, institutional_volume: 0, confidence_score: 0.5,
      });
      expect(result.success).toBe(false);
    });

    it('rejects confidence_score out of range', () => {
      const result = MidasSignalSchema.safeParse({
        asset: 'BTCUSDT', direction: 'LONG', timeframe: '1h', trend_primary: 'BULLISH',
        liquidity_inflection: 0, std_deviation_price: 0, institutional_volume: 0, confidence_score: 1.5,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('CEOOutputSchema', () => {
    it('validates CEO output', () => {
      const result = CEOOutputSchema.safeParse({
        mandate: {
          max_daily_var: 50000,
          max_position_size_pct: 20,
          allowed_asset_classes: ['CRYPTO', 'FOREX'],
          trading_hours: { start: '00:00', end: '23:59', timezone: 'UTC' },
        },
        risk_appetite: 'MEDIUM',
        daily_var_limit: 50000,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('CIOOutputSchema', () => {
    it('validates CIO output', () => {
      const result = CIOOutputSchema.safeParse({
        thesis_id: '123e4567-e89b-12d3-a456-426614174000',
        asset_class: 'CRYPTO',
        direction: 'LONG',
        midas_confluence: ['trend_primary bullish', 'volume spike', 'liquidity inflection'],
        entry_zone: { low: 44000, high: 45500 },
        stop_loss: 43500,
        take_profit_levels: [47000, 50000],
        risk_reward_ratio: 2.5,
        conviction: 'HIGH',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('RiskSentinelOutputSchema', () => {
    it('validates approved output', () => {
      const result = RiskSentinelOutputSchema.safeParse({
        status: 'APPROVED',
        calculated_var: 12500,
        signature: 'abc123def456',
        rejection_reason: null,
        checks: {
          var_within_limit: true,
          liquidity_gap_ok: true,
          correlation_risk_ok: true,
          vix_threshold_ok: true,
          drawdown_limit_ok: true,
        },
      });
      expect(result.success).toBe(true);
    });

    it('validates rejected output with reason', () => {
      const result = RiskSentinelOutputSchema.safeParse({
        status: 'REJECTED',
        calculated_var: 12500,
        signature: null,
        rejection_reason: 'VaR exceeds limit',
        checks: {
          var_within_limit: false,
          liquidity_gap_ok: true,
          correlation_risk_ok: true,
          vix_threshold_ok: true,
          drawdown_limit_ok: true,
        },
      });
      expect(result.success).toBe(true);
    });
  });

  describe('ExecutionPayloadSchema', () => {
    it('validates market order', () => {
      const result = ExecutionPayloadSchema.safeParse({
        action: 'EXECUTE_ORDER',
        order_type: 'MARKET',
        size_lots_or_units: 1.5,
        price_target: null,
        stop_loss: 43500,
        take_profit: 47000,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('DataAnalystOutputSchema', () => {
    it('validates enriched signal', () => {
      const result = DataAnalystOutputSchema.safeParse({
        enriched_signal: {
          asset: 'BTCUSDT', direction: 'LONG', timeframe: '1h', trend_primary: 'BULLISH',
          liquidity_inflection: 45230.5, std_deviation_price: 45100, institutional_volume: 1250000,
          confidence_score: 0.87,
          alpha_factors: {
            funding_rate: 0.0001, open_interest_change: 0.05, order_flow_imbalance: 0.12,
            macro_correlation: -0.3, sentiment_score: 0.65,
          },
          data_quality: { completeness: 1.0, freshness_seconds: 60, source_reliability: 0.95 },
          error_code: null,
        },
        processing_time_ms: 1420,
      });
      expect(result.success).toBe(true);
    });
  });
});