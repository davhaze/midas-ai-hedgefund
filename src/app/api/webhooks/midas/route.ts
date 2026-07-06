import { NextRequest, NextResponse } from 'next/server';
import { MidasSignalSchema, MidasAlertSchema, type MidasAlertEntry } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase/server';
import { logger } from '@/lib/utils/logger';
import { PipelineOrchestrator } from '@/lib/pipeline/orchestrator';
import { parseMidasEntry, detectMidasAlert } from '@/lib/midas/parser';
import crypto from 'crypto';

const WebhookPayloadSchema = z.object({
  asset: z.string(),
  direction: z.enum(['LONG', 'SHORT']),
  timeframe: z.string(),
  trend_primary: z.enum(['BULLISH', 'BEARISH', 'NEUTRAL']),
  liquidity_inflection: z.number(),
  std_deviation_price: z.number(),
  institutional_volume: z.number(),
  confidence_score: z.number().min(0).max(1),
  ticker: z.string().optional(),
  exchange: z.string().optional(),
  price: z.number().optional(),
  timestamp: z.string().optional(),
});

const WEBHOOK_SECRET = process.env.TRADINGVIEW_WEBHOOK_SECRET;

function verifySignature(payload: string, signature: string): boolean {
  if (!WEBHOOK_SECRET) {
    logger.warn('[Webhook/midas] TRADINGVIEW_WEBHOOK_SECRET not configured');
    return process.env.NODE_ENV !== 'production';
  }
  const expectedSignature = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}

async function storeMidasSignal(data: Record<string, unknown>): Promise<string> {
  const { data: signal, error } = await supabaseAdmin
    .from('midas_signals')
    .insert({
      asset: data.asset as string,
      direction: data.direction as string,
      timeframe: (data.timeframe as string) || 'auto',
      trend_primary: (data.trend_primary as string) || 'NEUTRAL',
      liquidity_inflection: (data.liquidity_inflection as number) || 0,
      std_deviation_price: (data.std_deviation_price as number) || 0,
      institutional_volume: (data.institutional_volume as number) || 0,
      confidence_score: (data.confidence_score as number) || 0.5,
      raw_payload: data,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to store signal: ${error.message}`);
  return signal.id;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const signature = request.headers.get('x-tradingview-signature');
    const rawBody = await request.text();

    // Verify webhook signature
    if (signature) {
      if (!verifySignature(rawBody, signature)) {
        logger.warn('[Webhook/midas] Invalid signature');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    } else if (process.env.NODE_ENV === 'production') {
      logger.warn('[Webhook/midas] Missing signature in production');
      return NextResponse.json({ error: 'Missing signature' }, { status: 401 });
    }

    // ── Check if this is a MIDAS Institutional Flow V2.0 alert ──
    const midasAlert = detectMidasAlert(rawBody);
    if (midasAlert) {
      logger.info('[Webhook/midas] MIDAS alert detected', { tipo: midasAlert.tipo, accion: 'accion' in midasAlert ? midasAlert.accion : undefined });

      const alertValidation = MidasAlertSchema.safeParse(midasAlert);
      if (!alertValidation.success) {
        logger.warn('[Webhook/midas] Invalid MIDAS alert', { errors: alertValidation.error.flatten() });
        return NextResponse.json({ error: 'Invalid MIDAS alert format' }, { status: 400 });
      }

      // Handle ENTRADA alerts (buy/sell signals)
      if (midasAlert.tipo === 'ENTRADA') {
        const entryAlert = midasAlert as MidasAlertEntry;
        const { signal, levels } = parseMidasEntry(entryAlert);

        // Store signal in Supabase
        const signalId = await storeMidasSignal({
          ...signal,
          source: 'MIDAS_V2',
          midas_entry_price: levels.entryPrice,
          midas_stop_loss: levels.stopLoss,
          midas_tp1: levels.takeProfit1,
          midas_tp2: levels.takeProfit2,
          midas_tp3: levels.takeProfit3,
          midas_win_rate: levels.winRate,
        });

        // Trigger pipeline with MIDAS levels
        const orchestrator = new PipelineOrchestrator();
        const pipelineResult = await orchestrator.execute({
          ...signal,
          price: levels.entryPrice,
          midasEntryPrice: levels.entryPrice,
          midasStopLoss: levels.stopLoss,
          midasTakeProfit1: levels.takeProfit1,
          midasTakeProfit2: levels.takeProfit2,
          midasTakeProfit3: levels.takeProfit3,
          midasWinRate: levels.winRate,
          source: 'MIDAS_V2',
        });

        logger.info('[Webhook/midas] MIDAS ENTRADA processed', {
          signalId,
          pipelineSuccess: pipelineResult.success,
          timeMs: Date.now() - startTime,
        });

        return NextResponse.json({
          success: true,
          signalId,
          source: 'MIDAS_V2',
          tipo: 'ENTRADA',
          asset: entryAlert.par,
          accion: entryAlert.accion,
          levels: {
            entry: levels.entryPrice,
            sl: levels.stopLoss,
            tp1: levels.takeProfit1,
            tp2: levels.takeProfit2,
            tp3: levels.takeProfit3,
          },
          pipeline: {
            success: pipelineResult.success,
            transactionId: pipelineResult.transactionId,
            stages: pipelineResult.stages,
          },
          message: 'MIDAS signal processed through pipeline',
        });
      }

      // Handle TP/SL alerts — log for tracking
      if (midasAlert.tipo === 'TP') {
        logger.info('[Webhook/midas] TP hit', {
          nivel: midasAlert.nivel,
          par: midasAlert.par,
          pips: midasAlert.pips,
        });
        return NextResponse.json({ success: true, tipo: 'TP', nivel: midasAlert.nivel });
      }

      if (midasAlert.tipo === 'SL') {
        logger.info('[Webhook/midas] SL hit', {
          par: midasAlert.par,
          pips: midasAlert.pips,
        });
        return NextResponse.json({ success: true, tipo: 'SL' });
      }
    }

    // ── Traditional TradingView webhook signal ──
    const body = JSON.parse(rawBody);
    const validation = WebhookPayloadSchema.safeParse(body);

    if (!validation.success) {
      logger.warn('[Webhook/midas] Invalid payload', { errors: validation.error.flatten() });
      return NextResponse.json(
        { error: 'Invalid payload', details: validation.error.flatten() },
        { status: 400 }
      );
    }

    const midasSignal = validation.data;
    const signalId = await storeMidasSignal(midasSignal as unknown as Record<string, unknown>);

    logger.info('[Webhook/midas] Signal received', {
      signalId,
      asset: midasSignal.asset,
      direction: midasSignal.direction,
      timeMs: Date.now() - startTime,
    });

    return NextResponse.json({
      success: true,
      signalId,
      message: 'Signal received',
    });
  } catch (error) {
    logger.error('[Webhook/midas] Error', { error, timeMs: Date.now() - startTime });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}