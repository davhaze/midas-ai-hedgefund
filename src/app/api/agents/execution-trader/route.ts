import { NextRequest, NextResponse } from 'next/server';
import { ExecutionTraderAgent } from '@/lib/agents/execution-trader';
import { ExecutionPayloadSchema } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

const RequestSchema = z.object({
  transactionId: z.string(),
  asset: z.string(),
  assetClass: z.enum(['CRYPTO', 'FOREX', 'INDICES']),
  direction: z.enum(['LONG', 'SHORT']),
  executionPayload: ExecutionPayloadSchema,
  riskSignature: z.string(),
  riskStatus: z.enum(['APPROVED', 'REJECTED']),
  currentPrice: z.number().optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  try {
    const body = await request.json();
    const validation = RequestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid payload', details: validation.error.flatten() }, { status: 400 });
    }
    const agent = new ExecutionTraderAgent();
    const result = await agent.execute(validation.data);
    logger.info('[API/execution-trader] Completed', { success: result.success, timeMs: Date.now() - startTime });
    return result.success
      ? NextResponse.json({ success: true, data: result.data })
      : NextResponse.json({ error: result.error }, { status: 422 });
  } catch (error) {
    logger.error('[API/execution-trader] Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}