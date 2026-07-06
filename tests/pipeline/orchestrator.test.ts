import { PipelineOrchestrator } from '@/lib/pipeline/orchestrator';

jest.mock('@/lib/supabase/server', () => ({
  supabaseAdmin: {
    from: () => ({
      insert: () => ({ select: () => ({ single: () => Promise.resolve({ data: { id: 'mock-signal-id' }, error: null }) }) }),
      upsert: () => Promise.resolve({ error: null }),
    }),
  },
}));

jest.mock('@/lib/agents/cio', () => ({
  CIOAgent: jest.fn().mockImplementation(() => ({
    execute: () => Promise.resolve({
      success: true,
      data: {
        thesis_id: '123e4567-e89b-12d3-a456-426614174000',
        asset_class: 'CRYPTO',
        direction: 'LONG',
        midas_confluence: ['trend bullish', 'volume spike'],
        entry_zone: { low: 44000, high: 45500 },
        stop_loss: 43500,
        take_profit_levels: [47000, 50000],
        risk_reward_ratio: 2.5,
        conviction: 'HIGH',
      },
      processingTimeMs: 100,
      agentName: 'CIO',
    }),
    setMockHandler: jest.fn(),
    setExecutionTimeout: jest.fn(),
  })),
}));

jest.mock('@/lib/agents/data-analyst', () => ({
  DataAnalystAgent: jest.fn().mockImplementation(() => ({
    execute: () => Promise.resolve({
      success: true,
      data: {
        enriched_signal: {
          asset: 'BTCUSDT', direction: 'LONG', timeframe: '1h', trend_primary: 'BULLISH',
          liquidity_inflection: 45000, std_deviation_price: 1200, institutional_volume: 1250000,
          confidence_score: 0.87,
          alpha_factors: { funding_rate: 0.0001, open_interest_change: 0.05, order_flow_imbalance: 0.12, macro_correlation: -0.3, sentiment_score: 0.65 },
          data_quality: { completeness: 1.0, freshness_seconds: 60, source_reliability: 0.95 },
          error_code: null,
        },
        processing_time_ms: 500,
      },
      processingTimeMs: 500,
      agentName: 'DataAnalyst',
    }),
    setMockHandler: jest.fn(),
    setExecutionTimeout: jest.fn(),
  })),
}));

jest.mock('@/lib/agents/pm-crypto', () => ({
  PMCryptoAgent: jest.fn().mockImplementation(() => ({
    execute: () => Promise.resolve({
      success: true,
      data: {
        order_payload: { action: 'EXECUTE_ORDER', order_type: 'MARKET', size_lots_or_units: 1.5, price_target: 45000, stop_loss: 43500, take_profit: 47000 },
        asset: 'BTCUSDT', asset_class: 'CRYPTO', leverage: 1,
      },
      processingTimeMs: 200,
      agentName: 'PM-Crypto',
    }),
    setMockHandler: jest.fn(),
    setExecutionTimeout: jest.fn(),
  })),
}));

jest.mock('@/lib/agents/execution-trader', () => ({
  ExecutionTraderAgent: jest.fn().mockImplementation(() => ({
    execute: () => Promise.resolve({
      success: true,
      data: { ticketId: 'mock-ticket', broker: 'alpaca', status: 'filled', priceFilled: 45000, message: 'Order filled', paperTrade: true },
      processingTimeMs: 100,
      agentName: 'ExecutionTrader',
    }),
    setMockHandler: jest.fn(),
    setExecutionTimeout: jest.fn(),
  })),
}));

describe('PipelineOrchestrator', () => {
  let orchestrator: PipelineOrchestrator;

  beforeEach(() => {
    orchestrator = new PipelineOrchestrator();
    process.env.CEO_DAILY_VAR_LIMIT = '50000';
    process.env.CEO_RISK_APPETITE = 'MEDIUM';
  });

  it('completes full pipeline successfully', async () => {
    const mockSignal = {
      asset: 'BTCUSDT',
      direction: 'LONG',
      timeframe: '1h',
      trend_primary: 'BULLISH',
      liquidity_inflection: 45230.5,
      std_deviation_price: 1200,
      institutional_volume: 1250000,
      confidence_score: 0.87,
      price: 45000,
    };

    const result = await orchestrator.execute(mockSignal);
    expect(result.success).toBe(true);
    expect(result.signalId).toBeTruthy();
    expect(result.transactionId).toBeTruthy();
    expect(result.totalTimeMs).toBeLessThan(30000);
    expect(result.stages.length).toBe(7);
    expect(result.stages[5].status).toBe('approved');
    expect(result.stages[6].status).toBe('approved');
  });

  it('rejects invalid signal at validation', async () => {
    const result = await orchestrator.execute({ asset: 123 } as unknown as Record<string, unknown>);
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('tracks all pipeline stages', async () => {
    const result = await orchestrator.execute({
      asset: 'ETHUSDT', direction: 'LONG', timeframe: '1h', trend_primary: 'BULLISH',
      liquidity_inflection: 3000, std_deviation_price: 500, institutional_volume: 750000,
      confidence_score: 0.75, price: 3000,
    });

    expect(result.stages.length).toBe(7);
    result.stages.forEach(stage => {
      expect(stage.name).toBeDefined();
      expect(stage.status).toBeDefined();
    });
  });
});