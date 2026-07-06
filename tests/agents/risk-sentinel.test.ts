import { RiskSentinelAgent } from '@/lib/agents/risk-sentinel';

describe('RiskSentinelAgent', () => {
  const baseInput = {
    transactionId: '123e4567-e89b-12d3-a456-426614174000',
    asset: 'BTCUSDT',
    direction: 'LONG' as const,
    size: 1.5,
    entryPrice: 45000,
    maxPositionSizePct: 20,
    dailyVarLimit: 50000,
    maxDrawdownAllowed: 150000,
    stdDeviationPrice: 1200,
    liquidityInflection: 45000,
    institutionalVolume: 1250000,
    currentDrawdown: 0,
    riskAppetite: 'MEDIUM' as const,
    confidenceScore: 0.87,
  };

  describe('VaR Calculation', () => {
    it('approves when all checks pass', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute(baseInput);
      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('APPROVED');
      expect(result.data?.signature).toBeTruthy();
      expect(result.data?.rejection_reason).toBeNull();
    });

    it('rejects when VaR exceeds limit', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute({
        ...baseInput,
        size: 100,
        entryPrice: 1000000,
        dailyVarLimit: 50000,
        stdDeviationPrice: 50000,
      });
      expect(result.data?.status).toBe('REJECTED');
      expect(result.data?.rejection_reason).toContain('VaR');
    });

    it('rejects when position size exceeds max allowed', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute({
        ...baseInput,
        size: 999999,
        entryPrice: 1000000,
        maxPositionSizePct: 1,
      });
      expect(result.data?.status).toBe('REJECTED');
      expect(result.data?.signature).toBeNull();
    });
  });

  describe('VIX Threshold', () => {
    it('rejects indices when VIX > 30', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute({
        ...baseInput,
        asset: 'SPX',
        assetClass: 'INDICES' as const,
        vixValue: 35,
      });
      expect(result.data?.status).toBe('REJECTED');
      expect(result.data?.rejection_reason).toContain('VIX');
    });

    it('allows crypto when VIX > 30', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute({
        ...baseInput,
        assetClass: 'CRYPTO' as const,
        vixValue: 35,
      });
      expect(result.data?.status).toBe('APPROVED');
    });
  });

  describe('Drawdown Check', () => {
    it('rejects when current drawdown + VaR exceeds limit', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute({
        ...baseInput,
        currentDrawdown: 140000,
        maxDrawdownAllowed: 140100,
        size: 10,
        entryPrice: 500000,
        stdDeviationPrice: 50000,
      });
      expect(result.data?.status).toBe('REJECTED');
      expect(result.data?.rejection_reason).toContain('Drawdown');
    });
  });

  describe('HMAC Signature', () => {
    beforeEach(() => {
      process.env.RISK_HMAC_SECRET = 'test-secret-key-for-hmac-signing-32chr';
    });

    afterEach(() => {
      delete process.env.RISK_HMAC_SECRET;
    });

    it('generates signature on approval', () => {
      const agent = new RiskSentinelAgent();
      const result = agent.execute(baseInput);
      expect(result.data?.signature).toBeTruthy();
      expect(typeof result.data?.signature).toBe('string');
      expect((result.data?.signature || '').length).toBeGreaterThan(10);
    });

    it('returns fallback signature when secret not configured', () => {
      delete process.env.RISK_HMAC_SECRET;
      const agent = new RiskSentinelAgent();
      const result = agent.execute(baseInput);
      expect(result.data?.signature).toBe('RISK_HMAC_SECRET_NOT_CONFIGURED');
    });
  });
});