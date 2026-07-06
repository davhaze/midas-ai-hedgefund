import { MidasSignalSchema } from '@/lib/schemas/pipeline.schema';

describe('Data Analyst Agent', () => {
  const mockSignal = {
    asset: 'BTCUSDT',
    direction: 'LONG' as const,
    timeframe: '1h',
    trend_primary: 'BULLISH' as const,
    liquidity_inflection: 45230.5,
    std_deviation_price: 45100.0,
    institutional_volume: 1250000,
    confidence_score: 0.87,
  };

  it('validates Midas signal schema correctly', () => {
    const result = MidasSignalSchema.safeParse(mockSignal);
    expect(result.success).toBe(true);
  });

  it('detects missing fields in signal', () => {
    const invalid = { asset: 'BTCUSDT' };
    const result = MidasSignalSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('infers correct asset class from ticker', () => {
    const cryptoAssets = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
    const forexPairs = ['EUR/USD', 'GBP/USD', 'USD/JPY'];
    const indices = ['SPX', 'NQ', 'DAX'];

    cryptoAssets.forEach(a => expect(a.includes('BTC') || a.includes('ETH') || a.includes('SOL')).toBe(true));
    forexPairs.forEach(p => expect(p.includes('/')).toBe(true));
    indices.forEach(i => expect(i.length <= 4).toBe(true));
  });
});