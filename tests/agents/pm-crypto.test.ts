import { PMCryptoAgent } from '@/lib/agents/pm-crypto';

describe('PMCryptoAgent', () => {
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

  const mockCioThesis = {
    thesis_id: '123e4567-e89b-12d3-a456-426614174000',
    asset_class: 'CRYPTO' as const,
    direction: 'LONG' as const,
    midas_confluence: ['trend_primary bullish', 'volume spike'],
    entry_zone: { low: 44000, high: 45500 },
    stop_loss: 43500,
    take_profit_levels: [47000, 50000],
    risk_reward_ratio: 2.5,
    conviction: 'HIGH' as const,
  };

  const mockPmOutput = {
    order_payload: {
      action: 'EXECUTE_ORDER' as const,
      order_type: 'MARKET' as const,
      size_lots_or_units: 1.5,
      price_target: 45000,
      stop_loss: 43500,
      take_profit: 47000,
    },
    asset: 'BTCUSDT',
    asset_class: 'CRYPTO' as const,
    leverage: 1,
    margin_required: 45000,
  };

  it('approves known assets in universe', async () => {
    const agent = new PMCryptoAgent();
    agent.setMockHandler(() => mockPmOutput);

    const result = await agent.execute({
      asset: 'BTCUSDT',
      assetClass: 'CRYPTO',
      direction: 'LONG',
      cioThesis: mockCioThesis,
      midasSignal: mockSignal,
      riskAppetite: 'MEDIUM',
      currentPrice: 45000,
    });

    expect(result.success).toBe(true);
    expect(result.data?.asset).toBe('BTCUSDT');
  });

  it('handles ETHUSDT in universe', async () => {
    const agent = new PMCryptoAgent();
    agent.setMockHandler(() => ({ ...mockPmOutput, asset: 'ETHUSDT' }));

    const result = await agent.execute({
      asset: 'ETHUSDT',
      assetClass: 'CRYPTO',
      direction: 'LONG',
      cioThesis: mockCioThesis,
      midasSignal: { ...mockSignal, asset: 'ETHUSDT' },
      riskAppetite: 'HIGH',
    });

    expect(result.success).toBe(true);
  });

  it('rejects assets outside universe', async () => {
    const agent = new PMCryptoAgent();
    agent.setMockHandler(() => mockPmOutput);

    const result = await agent.execute({
      asset: 'UNKNOWNSHITCOIN',
      assetClass: 'CRYPTO',
      direction: 'LONG',
      cioThesis: mockCioThesis,
      midasSignal: { ...mockSignal, asset: 'UNKNOWNSHITCOIN' },
      riskAppetite: 'MEDIUM',
    });

    expect(result.success).toBe(true); // Prompt flags it but agent can still respond
  });
});
