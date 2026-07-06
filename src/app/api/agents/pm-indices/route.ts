import { NextRequest, NextResponse } from 'next/server';
import { PMIndicesAgent } from '@/lib/agents/pm-indices';
import { MidasSignalSchema } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

const RequestSchema = z.object({
  asset: z.string(),
  assetClass: z.literal('INDICES'),
  direction: z.enum(['LONG', 'SHORT']),
  cioThesis: z.object({
    thesis_id: z.string().uuid(),
    asset_class: z.string(),
    direction: z.enum(['LONG', 'SHORT']),
    midas_confluence: z.array(z.string()),
    entry_zone: z.object({ low: z.number(), high: z.number() }),
    stop_loss: z.number(),
    take_profit_levels: z.array(z.number()),
    risk_reward_ratio: z.number(),
    conviction: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  }),
  midasSignal: MidasSignalSchema,
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  vixValue: z.number().optional(),
  marketCorrelation: z.number().optional(),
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
    const agent = new PMIndicesAgent();
    const result = await agent.execute(validation.data);
    logger.info('[API/pm-indices] Completed', { success: result.success, timeMs: Date.now() - startTime });
    return result.success
      ? NextResponse.json({ success: true, data: result.data })
      : NextResponse.json({ error: result.error }, { status: 422 });
  } catch (error) {
    logger.error('[API/pm-indices] Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}