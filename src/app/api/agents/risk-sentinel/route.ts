import { NextRequest, NextResponse } from 'next/server';
import { RiskSentinelAgent } from '@/lib/agents/risk-sentinel';
import { logger } from '@/lib/utils/logger';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  try {
    const body = await request.json();
    const agent = new RiskSentinelAgent();
    const result = agent.execute(body);
    logger.info('[API/risk-sentinel] Completed', {
      status: result.data?.status,
      timeMs: Date.now() - startTime,
    });
    return NextResponse.json(result);
  } catch (error) {
    logger.error('[API/risk-sentinel] Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}