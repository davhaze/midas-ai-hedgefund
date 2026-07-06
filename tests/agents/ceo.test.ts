import { CEOAgent } from '@/lib/agents/ceo';

describe('CEOAgent', () => {
  const validInput = {
    midasSignal: {
      asset: 'BTCUSDT',
      direction: 'LONG' as const,
      timeframe: '1h',
      trend_primary: 'BULLISH' as const,
      liquidity_inflection: 45230.5,
      std_deviation_price: 1200,
      institutional_volume: 1250000,
      confidence_score: 0.87,
    },
    confidenceScore: 0.87,
    assetClass: 'CRYPTO' as const,
  };

  const mockCeoOutput = {
    mandate: {
      max_daily_var: 50000,
      max_position_size_pct: 20,
      allowed_asset_classes: ['CRYPTO'],
      trading_hours: { start: '00:00', end: '23:59', timezone: 'UTC' },
    },
    risk_appetite: 'MEDIUM' as const,
    daily_var_limit: 50000,
  };

  it('generates mandate from high-confidence signal', async () => {
    const agent = new CEOAgent();
    agent.setMockHandler(() => mockCeoOutput);

    const result = await agent.execute(validInput);
    expect(result.success).toBe(true);
    expect(result.data?.risk_appetite).toBe('MEDIUM');
    expect(result.data?.mandate.max_position_size_pct).toBe(20);
  });

  it('adjusts risk for low confidence', async () => {
    const agent = new CEOAgent();
    agent.setMockHandler(() => ({
      ...mockCeoOutput,
      risk_appetite: 'LOW' as const,
      mandate: { ...mockCeoOutput.mandate, max_position_size_pct: 10 },
    }));

    const result = await agent.execute({
      ...validInput,
      confidenceScore: 0.3,
    });

    expect(result.success).toBe(true);
    expect(result.data?.risk_appetite).toBe('LOW');
  });

  it('verifies output schema', async () => {
    const agent = new CEOAgent();
    agent.setMockHandler(() => mockCeoOutput);

    const result = await agent.execute(validInput);
    expect(result.success).toBe(true);
    expect(result.data?.daily_var_limit).toBeGreaterThan(0);
  });
});
