import { z } from 'zod';

export const MidasSignalSchema = z.object({
  asset: z.string(),
  direction: z.enum(['LONG', 'SHORT']),
  timeframe: z.string(),
  trend_primary: z.enum(['BULLISH', 'BEARISH', 'NEUTRAL']),
  liquidity_inflection: z.number(),
  std_deviation_price: z.number(),
  institutional_volume: z.number(),
  confidence_score: z.number().min(0).max(1),
});

export const RiskValidationSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
  max_drawdown_allowed: z.number(),
  calculated_var: z.number(),
  rejection_reason: z.string().nullable(),
  signature: z.string().nullable(),
});

export const ExecutionPayloadSchema = z.object({
  action: z.enum(['EXECUTE_ORDER', 'HOLD', 'ABORT']),
  order_type: z.enum(['MARKET', 'LIMIT']),
  size_lots_or_units: z.number(),
  price_target: z.number().nullable(),
  stop_loss: z.number().nullable(),
  take_profit: z.number().nullable(),
});

export const PipelineTransactionSchema = z.object({
  transaction_id: z.string().uuid(),
  origin_agent: z.string(),
  target_agent: z.string(),
  timestamp: z.string().datetime(),
  midas_signal_data: MidasSignalSchema,
  risk_validation: RiskValidationSchema,
  payload_execution: ExecutionPayloadSchema,
});

export const CEOOutputSchema = z.object({
  mandate: z.object({
    max_daily_var: z.number(),
    max_position_size_pct: z.number(),
    allowed_asset_classes: z.array(z.string()),
    trading_hours: z.object({
      start: z.string(),
      end: z.string(),
      timezone: z.string(),
    }),
  }),
  risk_appetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  daily_var_limit: z.number(),
});

export const CIOOutputSchema = z.object({
  thesis_id: z.string().uuid(),
  asset_class: z.string(),
  direction: z.enum(['LONG', 'SHORT']),
  midas_confluence: z.array(z.string()),
  entry_zone: z.object({
    low: z.number(),
    high: z.number(),
  }),
  stop_loss: z.number(),
  take_profit_levels: z.array(z.number()),
  risk_reward_ratio: z.number(),
  conviction: z.enum(['HIGH', 'MEDIUM', 'LOW']),
});

export const PMOutputSchema = z.object({
  order_payload: ExecutionPayloadSchema,
  asset: z.string(),
  asset_class: z.enum(['CRYPTO', 'FOREX', 'INDICES']),
  leverage: z.number().optional(),
  margin_required: z.number().optional(),
});

export const RiskSentinelOutputSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  calculated_var: z.number(),
  signature: z.string().nullable(),
  rejection_reason: z.string().nullable(),
  checks: z.object({
    var_within_limit: z.boolean(),
    liquidity_gap_ok: z.boolean(),
    correlation_risk_ok: z.boolean(),
    vix_threshold_ok: z.boolean(),
    drawdown_limit_ok: z.boolean(),
  }),
});

export const DataAnalystOutputSchema = z.object({
  enriched_signal: MidasSignalSchema.extend({
    alpha_factors: z.object({
      funding_rate: z.number().nullable(),
      open_interest_change: z.number().nullable(),
      order_flow_imbalance: z.number().nullable(),
      macro_correlation: z.number().nullable(),
      sentiment_score: z.number().nullable(),
    }),
    data_quality: z.object({
      completeness: z.number().min(0).max(1),
      freshness_seconds: z.number(),
      source_reliability: z.number().min(0).max(1),
    }),
    error_code: z.string().nullable(),
  }),
  processing_time_ms: z.number(),
});

// ═══════════════════════════════════════════════════════════
// MIDAS Institutional Flow V2.0 — Alertas desde TradingView
// ═══════════════════════════════════════════════════════════

export const MidasAlertEntrySchema = z.object({
  tipo: z.literal('ENTRADA'),
  accion: z.enum(['COMPRA', 'VENTA']),
  par: z.string(),
  precio: z.string(),
  tp1: z.string(),
  tp2: z.string(),
  tp3: z.string(),
  wr: z.string(),
  hora: z.string(),
  sl: z.string(),
});

export const MidasAlertTpSchema = z.object({
  tipo: z.literal('TP'),
  nivel: z.enum(['TP1', 'TP2', 'TP3']),
  par: z.string(),
  entry: z.string(),
  precio: z.string(),
  nivel_precio: z.string(),
  wr: z.string(),
  ratio: z.string(),
  hora: z.string(),
  pips: z.string(),
});

export const MidasAlertSlSchema = z.object({
  tipo: z.literal('SL'),
  nivel: z.literal('SL'),
  par: z.string(),
  entry: z.string(),
  precio: z.string(),
  nivel_precio: z.string(),
  wr: z.string(),
  hora: z.string(),
  pips: z.string(),
});

export const MidasAlertSchema = z.discriminatedUnion('tipo', [
  MidasAlertEntrySchema,
  MidasAlertTpSchema,
  MidasAlertSlSchema,
]);

export type MidasAlertEntry = z.infer<typeof MidasAlertEntrySchema>;
export type MidasAlertTp = z.infer<typeof MidasAlertTpSchema>;
export type MidasAlertSl = z.infer<typeof MidasAlertSlSchema>;
export type MidasAlert = z.infer<typeof MidasAlertSchema>;

export type MidasSignal = z.infer<typeof MidasSignalSchema>;
export type PipelineTransaction = z.infer<typeof PipelineTransactionSchema>;
export type RiskValidation = z.infer<typeof RiskValidationSchema>;
export type ExecutionPayload = z.infer<typeof ExecutionPayloadSchema>;
export type CEOOutput = z.infer<typeof CEOOutputSchema>;
export type CIOOutput = z.infer<typeof CIOOutputSchema>;
export type PMOutput = z.infer<typeof PMOutputSchema>;
export type RiskSentinelOutput = z.infer<typeof RiskSentinelOutputSchema>;
export type DataAnalystOutput = z.infer<typeof DataAnalystOutputSchema>;