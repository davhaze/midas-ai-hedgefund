import { NextRequest, NextResponse } from 'next/server';
import { DataAnalystAgent } from '@/lib/agents/data-analyst';
import { MidasSignalSchema } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

const RequestSchema = z.object({
  midasSignal: MidasSignalSchema,
  assetClass: z.enum(['CRYPTO', 'FOREX', 'INDICES']),
  marketData: z.object({
    fundingRate: z.number().nullable().optional(),
    openInterestChange24h: z.number().nullable().optional(),
    orderFlowImbalance: z.number().nullable().optional(),
    macroCorrelation: z.number().nullable().optional(),
    sentimentScore: z.number().nullable().optional(),
  }).optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await request.json();
    const validation = RequestSchema.safeParse(body);

    if (!validation.success) {
      logger.warn('[API/data-analyst] Invalid request payload', { errors: validation.error.flatten() });
      return NextResponse.json(
        { error: 'Invalid payload', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const agent = new DataAnalystAgent();
    const result = await agent.execute(validation.data);

    const totalTime = Date.now() - startTime;
    logger.info('[API/data-analyst] Request completed', { totalTimeMs: totalTime, success: result.success });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      meta: {
        processingTimeMs: result.processingTimeMs,
        totalTimeMs: totalTime,
      },
    });
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error('[API/data-analyst] Unexpected error', { error, totalTimeMs: totalTime });
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}