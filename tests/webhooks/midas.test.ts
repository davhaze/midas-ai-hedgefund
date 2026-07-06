import { MidasSignalSchema } from '@/lib/schemas/pipeline.schema';

describe('Webhook Processing', () => {
  const validPayload = {
    asset: 'BTCUSDT',
    direction: 'LONG',
    timeframe: '1h',
    trend_primary: 'BULLISH',
    liquidity_inflection: 45230.5,
    std_deviation_price: 45100.0,
    institutional_volume: 1250000,
    confidence_score: 0.87,
    ticker: 'BTC/USD',
    exchange: 'BINANCE',
    price: 45150.0,
    timestamp: '2026-07-04T12:00:00Z',
  };

  describe('Payload Validation', () => {
    it('accepts valid TradingView webhook payload', () => {
      const result = MidasSignalSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it('rejects payload missing required fields', () => {
      const result = MidasSignalSchema.safeParse({ asset: 'BTCUSDT' });
      expect(result.success).toBe(false);
    });

    it('accepts payload with extra TradingView fields', () => {
      const result = MidasSignalSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.asset).toBe('BTCUSDT');
      }
    });

    it('rejects invalid direction value', () => {
      const result = MidasSignalSchema.safeParse({ ...validPayload, direction: 'INVALID' });
      expect(result.success).toBe(false);
    });

    it('rejects confidence_score above 1', () => {
      const result = MidasSignalSchema.safeParse({ ...validPayload, confidence_score: 1.5 });
      expect(result.success).toBe(false);
    });
  });

  describe('Asset Classification', () => {
    function inferAssetClass(asset: string): string {
      const crypto = ['BTC', 'ETH', 'SOL', 'XRP'];
      const forex = ['EUR', 'GBP', 'JPY'];
      const indices = ['SPX', 'NQ', 'DJI'];
      const upper = asset.toUpperCase();
      if (crypto.some(c => upper.startsWith(c))) return 'CRYPTO';
      if (forex.some(f => upper.includes(f))) return 'FOREX';
      if (indices.some(i => upper.includes(i))) return 'INDICES';
      return 'UNKNOWN';
    }

    it('classifies BTCUSDT as CRYPTO', () => {
      expect(inferAssetClass('BTCUSDT')).toBe('CRYPTO');
    });

    it('classifies EUR/USD as FOREX', () => {
      expect(inferAssetClass('EUR/USD')).toBe('FOREX');
    });

    it('classifies SPX as INDICES', () => {
      expect(inferAssetClass('SPX')).toBe('INDICES');
    });
  });
});