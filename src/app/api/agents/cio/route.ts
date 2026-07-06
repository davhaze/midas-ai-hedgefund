import { NextRequest, NextResponse } from 'next/server';
import { CIOAgent } from '@/lib/agents/cio';
import { MidasSignalSchema } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

const RequestSchema = z.object({
  midasSignal: MidasSignalSchema,
  mandate: z.object({
    max_daily_var: z.number(),
    max_position_size_pct: z.number(),
    allowed_asset_classes: z.array(z.string()),
    trading_hours: z.object({ start: z.string(), end: z.string(), timezone: z.string() }),
  }),
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dailyVarLimit: z.number(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  try {
    const body = await request.json();
    const validation = RequestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid payload', details: validation.error.flatten() }, { status: 400 });
    }
    const agent = new CIOAgent();
    const result = await agent.execute(validation.data);
    logger.info('[API/cio] Completed', { success: result.success, timeMs: Date.now() - startTime });
    return result.success
      ? NextResponse.json({ success: true, data: result.data })
      : NextResponse.json({ error: result.error }, { status: 422 });
  } catch (error) {
    logger.error('[API/cio] Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}