import { CIOAgent } from '@/lib/agents/cio';

describe('CIOAgent', () => {
  const mockSignal = {
    asset: 'BTCUSDT',
    direction: 'LONG' as const,
    timeframe: '1h',
    trend_primary: 'BULLISH' as const,
    liquidity_inflection: 45230.5,
    std_deviation_price: 1200,
    institutional_volume: 1250000,
    confidence_score: 0.87,
  };

  const mockMandate = {
    max_daily_var: 50000,
    max_position_size_pct: 20,
    allowed_asset_classes: ['CRYPTO'],
    trading_hours: { start: '00:00', end: '23:59', timezone: 'UTC' },
  };

  const mockCioOutput = {
    thesis_id: '123e4567-e89b-12d3-a456-426614174000',
    asset_class: 'CRYPTO' as const,
    direction: 'LONG' as const,
    midas_confluence: ['trend_primary bullish', 'volume spike', 'liquidity inflection'],
    entry_zone: { low: 44000, high: 45500 },
    stop_loss: 43500,
    take_profit_levels: [47000, 50000],
    risk_reward_ratio: 2.5,
    conviction: 'HIGH' as const,
  };

  it('uses MIDAS levels when provided', async () => {
    const agent = new CIOAgent();
    agent.setMockHandler(() => mockCioOutput);

    const result = await agent.execute({
      midasSignal: mockSignal,
      mandate: mockMandate,
      riskAppetite: 'MEDIUM',
      dailyVarLimit: 50000,
      midasLevels: {
        entryPrice: 45000,
        stopLoss: 44000,
        takeProfit1: 46000,
        takeProfit2: 47000,
        takeProfit3: 48000,
        winRate: 75,
      },
    });

    expect(result.success).toBe(true);
    expect(result.data?.asset_class).toBe('CRYPTO');
    expect(result.data?.direction).toBe('LONG');
  });

  it('works without MIDAS levels', async () => {
    const agent = new CIOAgent();
    agent.setMockHandler(() => mockCioOutput);

    const result = await agent.execute({
      midasSignal: mockSignal,
      mandate: mockMandate,
      riskAppetite: 'MEDIUM',
      dailyVarLimit: 50000,
    });

    expect(result.success).toBe(true);
    expect(result.data?.conviction).toBe('HIGH');
  });

  it('rejects invalid input', async () => {
    const agent = new CIOAgent();
    await expect(agent.execute({} as any)).rejects.toThrow();
  });

  it('validates output schema', async () => {
    const agent = new CIOAgent();
    agent.setMockHandler(() => ({ invalid: 'output' } as any));

    const result = await agent.execute({
      midasSignal: mockSignal,
      mandate: mockMandate,
      riskAppetite: 'MEDIUM',
      dailyVarLimit: 50000,
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('MOCK_VALIDATION_ERROR');
  });
});
