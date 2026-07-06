import { ExecutionTraderAgent } from '@/lib/agents/execution-trader';

describe('ExecutionTraderAgent', () => {
  const validInput = {
    transactionId: '123e4567-e89b-12d3-a456-426614174000',
    asset: 'BTCUSDT',
    assetClass: 'CRYPTO' as const,
    direction: 'LONG' as const,
    executionPayload: {
      action: 'EXECUTE_ORDER' as const,
      order_type: 'MARKET' as const,
      size_lots_or_units: 1.5,
      price_target: 45000,
      stop_loss: 43500,
      take_profit: 47000,
    },
    riskSignature: 'abc123def456signature',
    riskStatus: 'APPROVED' as const,
    currentPrice: 45100,
  };

  const mockExecOutput = {
    ticketId: 'mock-ticket-uuid',
    broker: 'alpaca',
    status: 'filled' as const,
    priceFilled: 45000,
    message: 'Order filled successfully',
    paperTrade: true,
  };

  it('executes approved order with valid signature', async () => {
    const agent = new ExecutionTraderAgent();
    agent.setMockHandler(() => mockExecOutput);

    const result = await agent.execute(validInput);
    expect(result.success).toBe(true);
    expect(result.data?.broker).toBe('alpaca');
    expect(result.data?.paperTrade).toBe(true);
  });

  it('rejects order when riskStatus is not APPROVED', async () => {
    const agent = new ExecutionTraderAgent();
    const result = await agent.execute({
      ...validInput,
      riskStatus: 'REJECTED' as const,
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('ORDER_NOT_APPROVED');
  });

  it('rejects order without valid HMAC signature', async () => {
    const agent = new ExecutionTraderAgent();
    const result = await agent.execute({
      ...validInput,
      riskSignature: '',
    });

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('INVALID_SIGNATURE');
  });

  it('routes CRYPTO to Alpaca', async () => {
    const agent = new ExecutionTraderAgent();
    agent.setMockHandler(() => mockExecOutput);

    const result = await agent.execute(validInput);
    expect(result.data?.broker).toBe('alpaca');
  });
});
