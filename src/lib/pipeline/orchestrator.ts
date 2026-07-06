import { supabaseAdmin } from '@/lib/supabase/server';
import { DataAnalystAgent } from '@/lib/agents/data-analyst';
import { CEOAgent } from '@/lib/agents/ceo';
import { CIOAgent } from '@/lib/agents/cio';
import { PMCryptoAgent } from '@/lib/agents/pm-crypto';
import { PMForexAgent } from '@/lib/agents/pm-forex';
import { PMIndicesAgent } from '@/lib/agents/pm-indices';
import { RiskSentinelAgent } from '@/lib/agents/risk-sentinel';
import { ExecutionTraderAgent } from '@/lib/agents/execution-trader';
import { MidasSignalSchema, type MidasSignal } from '@/lib/schemas/pipeline.schema';
import { logger } from '@/lib/utils/logger';
import { sendTelegramSignal } from '@/lib/delivery/telegram';
import { sendWhatsAppSignal } from '@/lib/delivery/whatsapp';
import { initBrokers } from '@/lib/execution/init-brokers';
import crypto from 'crypto';
import { z } from 'zod';

const PIPELINE_TIMEOUT_MS = 30000;
const MAX_DRAWDOWN_24H = Number(process.env.CEO_DAILY_VAR_LIMIT || 50000) * 3;

interface MidasContext {
  midasEntryPrice?: number;
  midasStopLoss?: number;
  midasTakeProfit1?: number;
  midasTakeProfit2?: number;
  midasTakeProfit3?: number;
  midasWinRate?: number;
  source?: string;
}

interface PipelineResult {
  success: boolean;
  signalId: string;
  transactionId: string;
  stages: PipelineStage[];
  totalTimeMs: number;
  error?: string;
  circuitBroken?: boolean;
  midasLevels?: MidasContext;
}

interface PipelineStage {
  name: string;
  status: 'pending' | 'processing' | 'approved' | 'rejected' | 'error' | 'skipped';
  input?: unknown;
  output?: unknown;
  error?: string;
  timeMs: number;
}

export class PipelineOrchestrator {
  private circuitOpen = false;
  private dailyDrawdown = 0;
  private stages: PipelineStage[] = [];
  private startTime = 0;

  constructor() {
    this.resetStages();
    initBrokers();
  }

  private resetStages() {
    this.stages = [
      { name: 'Data Analyst', status: 'pending', timeMs: 0 },
      { name: 'CEO (Managing Partner)', status: 'pending', timeMs: 0 },
      { name: 'CIO', status: 'pending', timeMs: 0 },
      { name: 'Portfolio Manager', status: 'pending', timeMs: 0 },
      { name: 'RiskSentinel', status: 'pending', timeMs: 0 },
      { name: 'Execution Trader', status: 'pending', timeMs: 0 },
      { name: 'Midas Room Publishing', status: 'pending', timeMs: 0 },
    ];
  }

  private updateStage(index: number, update: Partial<PipelineStage>) {
    this.stages[index] = { ...this.stages[index], ...update };
  }

  private generateTransactionId(): string {
    return crypto.randomUUID();
  }

  async execute(rawSignal: Record<string, unknown>): Promise<PipelineResult> {
    this.startTime = Date.now();
    this.resetStages();
    const transactionId = this.generateTransactionId();

    if (this.circuitOpen) {
      logger.warn('[Pipeline] Circuit BREAKER OPEN — rejecting all orders');
      return {
        success: false,
        signalId: '',
        transactionId,
        stages: this.stages,
        totalTimeMs: Date.now() - this.startTime,
        error: 'Circuit breaker open — daily drawdown limit exceeded',
        circuitBroken: true,
      };
    }

    try {
      // ── Stage 0: Validate incoming signal ──
      const signalValidation = MidasSignalSchema.safeParse(rawSignal);
      if (!signalValidation.success) {
        throw new Error(`Invalid Midas signal: ${signalValidation.error.message}`);
      }
      const signal = signalValidation.data;

      // Extract MIDAS indicator levels if present (from MIDAS V2.0 Pine Script)
      const midasCtx: MidasContext = {
        midasEntryPrice: rawSignal.midasEntryPrice as number | undefined,
        midasStopLoss: rawSignal.midasStopLoss as number | undefined,
        midasTakeProfit1: rawSignal.midasTakeProfit1 as number | undefined,
        midasTakeProfit2: rawSignal.midasTakeProfit2 as number | undefined,
        midasTakeProfit3: rawSignal.midasTakeProfit3 as number | undefined,
        midasWinRate: rawSignal.midasWinRate as number | undefined,
        source: rawSignal.source as string | undefined,
      };

      const { data: dbSignal, error: dbError } = await supabaseAdmin
        .from('midas_signals')
        .insert({
          asset: signal.asset,
          direction: signal.direction,
          timeframe: signal.timeframe,
          trend_primary: signal.trend_primary,
          liquidity_inflection: signal.liquidity_inflection,
          std_deviation_price: signal.std_deviation_price,
          institutional_volume: signal.institutional_volume,
          confidence_score: signal.confidence_score,
          raw_payload: { ...rawSignal, ...midasCtx },
        })
        .select()
        .single();

      if (dbError) throw new Error(`Failed to store signal: ${dbError.message}`);
      const signalId = dbSignal.id;

      await this.saveTransaction(transactionId, signalId, 'processing', signal);

      // ── Stage 1: Data Analyst ──
      this.updateStage(0, { status: 'processing' });
      const analystAgent = new DataAnalystAgent();
      const analystInput = {
        midasSignal: signal,
        assetClass: this.inferAssetClass(signal.asset),
        marketData: {},
      };
      const analystResult = await this.runWithTimeout(analystAgent.execute.bind(analystAgent), [analystInput]);
      this.updateStage(0, {
        status: analystResult.success ? 'approved' : 'error',
        output: analystResult.data,
        error: analystResult.error?.message,
        timeMs: analystResult.processingTimeMs,
      });
      if (!analystResult.success) throw new Error(`Data Analyst failed: ${analystResult.error?.message}`);

      // ── Stage 2: CEO (Managing Partner) ──
      this.updateStage(1, { status: 'processing' });
      const ceoAgent = new CEOAgent();
      const ceoResult = await this.runWithTimeout(ceoAgent.execute.bind(ceoAgent), [{
        midasSignal: signal,
        confidenceScore: signal.confidence_score,
        assetClass: this.inferAssetClass(signal.asset),
      }]);

      let ceoMandate: {
        max_daily_var: number;
        max_position_size_pct: number;
        allowed_asset_classes: string[];
        trading_hours: { start: string; end: string; timezone: string };
      };
      let riskAppetite: 'LOW' | 'MEDIUM' | 'HIGH';

      if (ceoResult.success && ceoResult.data) {
        ceoMandate = {
          max_daily_var: ceoResult.data.daily_var_limit,
          max_position_size_pct: ceoResult.data.mandate.max_position_size_pct,
          allowed_asset_classes: ceoResult.data.mandate.allowed_asset_classes,
          trading_hours: ceoResult.data.mandate.trading_hours,
        };
        riskAppetite = ceoResult.data.risk_appetite;
        this.updateStage(1, { status: 'approved', output: ceoResult.data, timeMs: ceoResult.processingTimeMs });
      } else {
        // Fallback to env defaults if CEO agent fails
        ceoMandate = {
          max_daily_var: Number(process.env.CEO_DAILY_VAR_LIMIT || 50000),
          max_position_size_pct: 20,
          allowed_asset_classes: this.getAllowedClasses(signal.asset),
          trading_hours: { start: '00:00', end: '23:59', timezone: 'UTC' },
        };
        riskAppetite = (process.env.CEO_RISK_APPETITE || 'MEDIUM') as 'LOW' | 'MEDIUM' | 'HIGH';
        this.updateStage(1, { status: 'approved', output: { mandate: ceoMandate, riskAppetite, note: 'USING_ENV_FALLBACK' }, timeMs: 1 });
      }

      // ── Stage 3: CIO ──
      this.updateStage(2, { status: 'processing' });
      const cioAgent = new CIOAgent();
      const cioInput = {
        midasSignal: signal,
        mandate: ceoMandate,
        riskAppetite,
        dailyVarLimit: ceoMandate.max_daily_var,
        midasLevels: midasCtx.source === 'MIDAS_V2' ? {
          entryPrice: midasCtx.midasEntryPrice,
          stopLoss: midasCtx.midasStopLoss,
          takeProfit1: midasCtx.midasTakeProfit1,
          takeProfit2: midasCtx.midasTakeProfit2,
          takeProfit3: midasCtx.midasTakeProfit3,
          winRate: midasCtx.midasWinRate,
        } : undefined,
      };
      const cioResult = await this.runWithTimeout(cioAgent.execute.bind(cioAgent), [cioInput]);
      this.updateStage(2, {
        status: cioResult.success ? 'approved' : 'error',
        output: cioResult.data,
        error: cioResult.error?.message,
        timeMs: cioResult.processingTimeMs,
      });
      if (!cioResult.success) throw new Error(`CIO failed: ${cioResult.error?.message}`);

      // ── Stage 4: Portfolio Manager (routed by asset class) ──
      this.updateStage(3, { status: 'processing' });
      const assetClass = this.inferAssetClass(signal.asset);
      let pmResult;
      const pmInput = {
        asset: signal.asset,
        direction: signal.direction,
        cioThesis: cioResult.data,
        midasSignal: signal,
        riskAppetite,
        currentPrice: (rawSignal.price as number) || signal.std_deviation_price,
      };

      switch (assetClass) {
        case 'CRYPTO':
          const cryptoAgent = new PMCryptoAgent();
          pmResult = await this.runWithTimeout(cryptoAgent.execute.bind(cryptoAgent), [{ ...pmInput, assetClass: 'CRYPTO' as const }]);
          break;
        case 'FOREX':
          const forexAgent = new PMForexAgent();
          pmResult = await this.runWithTimeout(forexAgent.execute.bind(forexAgent), [{ ...pmInput, assetClass: 'FOREX' as const }]);
          break;
        case 'INDICES':
          const indicesAgent = new PMIndicesAgent();
          pmResult = await this.runWithTimeout(indicesAgent.execute.bind(indicesAgent), [{ ...pmInput, assetClass: 'INDICES' as const }]);
          break;
      }
      this.updateStage(3, {
        status: pmResult!.success ? 'approved' : 'error',
        output: pmResult!.data,
        error: pmResult!.error?.message,
        timeMs: pmResult!.processingTimeMs,
      });
      if (!pmResult!.success) throw new Error(`PM failed: ${pmResult!.error?.message}`);

      // ── Stage 5: RiskSentinel ──
      this.updateStage(4, { status: 'processing' });
      const sentinelAgent = new RiskSentinelAgent();
      const sentinelInput = {
        transactionId,
        asset: signal.asset,
        direction: signal.direction,
        size: pmResult!.data?.order_payload?.size_lots_or_units || 1,
        entryPrice: pmResult!.data?.order_payload?.price_target || (rawSignal.price as number) || signal.std_deviation_price,
        maxPositionSizePct: ceoMandate.max_position_size_pct,
        dailyVarLimit: ceoMandate.max_daily_var,
        maxDrawdownAllowed: MAX_DRAWDOWN_24H,
        stdDeviationPrice: signal.std_deviation_price,
        liquidityInflection: signal.liquidity_inflection,
        institutionalVolume: signal.institutional_volume,
        currentDrawdown: this.dailyDrawdown,
        riskAppetite,
        vixValue: (rawSignal.vix as number) || undefined,
        assetClass,
        confidenceScore: signal.confidence_score,
      };
      const sentinelResult = sentinelAgent.execute(sentinelInput);
      this.updateStage(4, {
        status: sentinelResult.data?.status === 'APPROVED' ? 'approved' : 'rejected',
        output: sentinelResult.data,
        timeMs: sentinelResult.processingTimeMs,
      });

      if (sentinelResult.data?.status === 'REJECTED') {
        await this.saveTransaction(transactionId, signalId, 'rejected', signal, sentinelResult.data);
        logger.warn('[Pipeline] RiskSentinel REJECTED', { reason: sentinelResult.data.rejection_reason });
        return {
          success: false,
          signalId,
          transactionId,
          stages: this.stages,
          totalTimeMs: Date.now() - this.startTime,
          error: sentinelResult.data.rejection_reason || 'Risk check failed',
        };
      }

      // ── Stage 6: Execution Trader ──
      this.updateStage(5, { status: 'processing' });
      const execAgent = new ExecutionTraderAgent();
      const execInput = {
        transactionId,
        asset: signal.asset,
        assetClass,
        direction: signal.direction,
        executionPayload: pmResult!.data!.order_payload,
        riskSignature: sentinelResult.data!.signature!,
        riskStatus: 'APPROVED' as const,
        currentPrice: sentinelInput.entryPrice,
      };
      const execResult = await this.runWithTimeout(execAgent.execute.bind(execAgent), [execInput]);
      this.updateStage(5, {
        status: execResult.success ? 'approved' : 'error',
        output: execResult.data,
        error: execResult.error?.message,
        timeMs: execResult.processingTimeMs,
      });

      if (!execResult.success) throw new Error(`Execution failed: ${execResult.error?.message}`);

      // ── Stage 7: Publish to Midas Room ──
      this.updateStage(6, { status: 'processing' });
      const { data: roomSignal } = await supabaseAdmin
        .from('room_signals')
        .insert({
          signal_id: signalId,
          asset: signal.asset,
          direction: signal.direction,
          entry_zone_low: cioResult.data!.entry_zone.low,
          entry_zone_high: cioResult.data!.entry_zone.high,
          stop_loss: cioResult.data!.stop_loss,
          take_profit_1: cioResult.data!.take_profit_levels[0] || 0,
          take_profit_2: cioResult.data!.take_profit_levels[1] || 0,
          confidence: signal.confidence_score > 0.7 ? 'A' : signal.confidence_score > 0.5 ? 'B' : 'C',
          analysis_summary: `Señal ${signal.direction} en ${signal.asset} basada en confluencia Midas. Confianza: ${(signal.confidence_score * 100).toFixed(0)}%`,
          published_at: new Date().toISOString(),
        })
        .select()
        .single();

      this.updateStage(6, { status: 'approved', output: roomSignal, timeMs: 5 });

      // ── Notify subscribers (fire-and-forget) ──
      const confidenceLabel = signal.confidence_score > 0.7 ? 'A' : signal.confidence_score > 0.5 ? 'B' : 'C';
      this.notifySubscribers({
        asset: signal.asset,
        direction: signal.direction,
        entryZone: `${cioResult.data!.entry_zone.low} – ${cioResult.data!.entry_zone.high}`,
        stopLoss: cioResult.data!.stop_loss,
        takeProfit1: cioResult.data!.take_profit_levels[0] || 0,
        takeProfit2: cioResult.data!.take_profit_levels[1] || 0,
        confidence: confidenceLabel,
      });

      // ── Finalize ──
      await this.saveTransaction(transactionId, signalId, 'executed', signal, sentinelResult.data, execResult.data);

      const totalTime = Date.now() - this.startTime;
      logger.info(`[Pipeline] ✅ Pipeline completed in ${totalTime}ms`, { signalId, asset: signal.asset });

      return {
        success: true,
        signalId,
        transactionId,
        stages: this.stages,
        totalTimeMs: totalTime,
      };
    } catch (error) {
      const totalTime = Date.now() - this.startTime;
      const msg = error instanceof Error ? error.message : 'Unknown pipeline error';
      logger.error('[Pipeline] ❌ Pipeline failed', { error: msg, totalTimeMs: totalTime });
      return {
        success: false,
        signalId: '',
        transactionId,
        stages: this.stages,
        totalTimeMs: totalTime,
        error: msg,
      };
    }
  }

  private async runWithTimeout<T>(
    fn: (...args: any[]) => Promise<T>,
    args: any[]
  ): Promise<T> {
    const result = await Promise.race([
      fn(...args) as Promise<T>,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Pipeline stage timed out')), PIPELINE_TIMEOUT_MS / this.stages.length)
      ),
    ]);
    return result;
  }

  private notifySubscribers(params: {
    asset: string;
    direction: string;
    entryZone: string;
    stopLoss: number;
    takeProfit1: number;
    takeProfit2: number;
    confidence: string;
  }): void {
    Promise.all([
      sendTelegramSignal({
        chatId: process.env.TELEGRAM_CHANNEL_ID || '',
        asset: params.asset,
        direction: params.direction,
        entryZone: params.entryZone,
        stopLoss: params.stopLoss,
        takeProfit1: params.takeProfit1,
        takeProfit2: params.takeProfit2,
        confidence: params.confidence,
      }),
      sendWhatsAppSignal({
        to: process.env.TWILIO_TO_NUMBER || '',
        asset: params.asset,
        direction: params.direction,
        entryZone: params.entryZone,
        stopLoss: params.stopLoss,
        takeProfit1: params.takeProfit1,
        takeProfit2: params.takeProfit2,
        confidence: params.confidence,
      }),
    ]).then((results) => {
      results.forEach((r, i) => {
        const channel = i === 0 ? 'Telegram' : 'WhatsApp';
        if (!r.success) logger.warn(`[Pipeline] ${channel} delivery failed`, { error: r.error });
      });
    });
  }

  private inferAssetClass(asset: string): 'CRYPTO' | 'FOREX' | 'INDICES' {
    const upper = asset.toUpperCase().replace(/\s/g, '');

    // Check forex first (pairs contain '/')
    if (upper.includes('/')) return 'FOREX';
    // Check forex without slash (e.g. EURJPY) — must not match crypto tickers
    const forexBase = ['EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'NZD'];
    if (forexBase.some((f) => upper.startsWith(f) && upper.length > 3 && !upper.includes('USDT') && !upper.includes('USDC'))) {
      return 'FOREX';
    }

    // Indices: short names, no number prefix
    const indicesAssets = ['SPX', 'NQ', 'DJI', 'DAX', 'FTSE', 'NKY', 'HSX', 'SP500', 'NASDAQ'];
    if (indicesAssets.some((i) => upper === i || upper.startsWith(i))) return 'INDICES';

    // Crypto: known tickers or USDT/USDC/BNB/ADA/DOGE pairs
    const cryptoAssets = ['BTC', 'ETH', 'SOL', 'XRP', 'AVAX', 'LINK', 'MATIC', 'DOT', 'ATOM', 'ARB', 'OP', 'BNB', 'ADA', 'DOGE'];
    if (cryptoAssets.some((c) => upper.startsWith(c)) || upper.endsWith('USDT') || upper.endsWith('USDC')) return 'CRYPTO';

    throw new Error(`Unknown asset class for: ${asset}`);
  }

  private getAllowedClasses(asset: string): string[] {
    const cls = this.inferAssetClass(asset);
    return [cls, ...(cls !== 'CRYPTO' ? ['CRYPTO'] : [])];
  }

  openCircuitBreaker(): void {
    this.circuitOpen = true;
    logger.warn('[Pipeline] Circuit BREAKER OPENED');
  }

  closeCircuitBreaker(): void {
    this.circuitOpen = false;
    logger.info('[Pipeline] Circuit BREAKER CLOSED');
  }

  updateDailyDrawdown(amount: number): void {
    this.dailyDrawdown += amount;
    if (this.dailyDrawdown >= MAX_DRAWDOWN_24H) {
      this.openCircuitBreaker();
    }
  }

  private async saveTransaction(
    transactionId: string,
    signalId: string,
    status: string,
    signal: MidasSignal,
    riskValidation?: unknown,
    executionResult?: unknown
  ): Promise<void> {
    try {
      await supabaseAdmin.from('pipeline_transactions').upsert({
        id: transactionId,
        signal_id: signalId,
        transaction_payload: {
          signal,
          riskValidation,
          executionResult,
          stages: this.stages,
        },
        current_stage: this.stages.find(s => s.status === 'processing' || s.status === 'pending')?.name || 'completed',
        status,
        risk_signature: (riskValidation as { signature?: string })?.signature || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    } catch (error) {
      logger.error('[Pipeline] Failed to save transaction', { error, transactionId });
    }
  }
}