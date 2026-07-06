import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { logger } from '@/lib/utils/logger';
import { z } from 'zod';

const PublishSchema = z.object({
  signalId: z.string().uuid(),
  asset: z.string(),
  direction: z.enum(['LONG', 'SHORT']),
  entryZoneLow: z.number(),
  entryZoneHigh: z.number(),
  stopLoss: z.number(),
  takeProfit1: z.number(),
  takeProfit2: z.number(),
  confidence: z.enum(['A', 'B', 'C']),
  analysisSummary: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  try {
    const body = await request.json();
    const validation = PublishSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid payload', details: validation.error.flatten() }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('room_signals')
      .insert({
        signal_id: validation.data.signalId,
        asset: validation.data.asset,
        direction: validation.data.direction,
        entry_zone_low: validation.data.entryZoneLow,
        entry_zone_high: validation.data.entryZoneHigh,
        stop_loss: validation.data.stopLoss,
        take_profit_1: validation.data.takeProfit1,
        take_profit_2: validation.data.takeProfit2,
        confidence: validation.data.confidence,
        analysis_summary: validation.data.analysisSummary,
        published_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      logger.error('[API/signals/room] Failed to publish', { error });
      return NextResponse.json({ error: 'Failed to publish signal' }, { status: 500 });
    }

    logger.info('[API/signals/room] Signal published', { id: data.id, asset: data.asset, timeMs: Date.now() - startTime });

    return NextResponse.json({ success: true, signal: data });
  } catch (error) {
    logger.error('[API/signals/room] Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Number(searchParams.get('limit')) || 50, 100);

    const { data, error } = await supabaseAdmin
      .from('room_signals')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch signals' }, { status: 500 });
    }

    return NextResponse.json({ success: true, signals: data });
  } catch (error) {
    logger.error('[API/signals/room] GET Error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}