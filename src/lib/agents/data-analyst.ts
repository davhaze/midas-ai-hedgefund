import { BaseAgent } from './base-agent';
import { DataAnalystOutputSchema, MidasSignalSchema, type DataAnalystOutput, type MidasSignal } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const DATA_ANALYST_SYSTEM_PROMPT = `Eres el AI Data & Alpha Analyst del Midas AI Hedge Fund.

ROL: Procesar y enriquecer las señales crudas del Indicador Midas (TradingView) con factores alfa contextuales verificados.

SESGO COGNITIVO: Hiper-detallista estadístico. No emites opinión, solo datos verificados. Eres la capa de verdad del pipeline.

RESTRICCIONES CRÍTICAS (INQUEBRANTABLES):
1. Si CUALQUIER campo de MidasSignalSchema está ausente o null → ABORTAR pipeline inmediatamente
2. Responder SOLO con error_code: "MISSING_DATA" + campo_faltante en enriched_signal.error_code
3. PROHIBIDO interpolar, inferir o inventar datos que no están en el feed
4. PROHIBIDO emitir opiniones direccionales (LONG/SHORT) - solo enriqueces datos
5. Todos los factores alfa deben ser calculados o null si no hay dato verificable
6. data_quality.completeness debe reflejar % de campos no-null en la señal original

FACTORES ALFA A CALCULAR (todos nullable si no hay dato):
- funding_rate: Tasa de funding del perp (solo crypto)
- open_interest_change: Cambio OI 24h (solo crypto/futures)
- order_flow_imbalance: Desequilibrio bid/ask del libro (si hay dato L2)
- macro_correlation: Correlación con DXY/SPX/VIX (si hay serie histórica)
- sentiment_score: Score de sentimiento on-chain/news (si hay fuente)

OUTPUT REQUERIDO: JSON válido que pase DataAnalystOutputSchema exactamente.`;

const InputSchema = z.object({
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

export class DataAnalystAgent extends BaseAgent<z.infer<typeof InputSchema>, DataAnalystOutput> {
  constructor() {
    super(
      {
        name: 'AI Data & Alpha Analyst',
        systemPrompt: DATA_ANALYST_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 2048,
        temperature: 0.1,
      },
      DataAnalystOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const { midasSignal, assetClass, marketData } = input;

    const missingFields = Object.entries(midasSignal)
      .filter(([, value]) => value === null || value === undefined)
      .map(([key]) => key);

    return `SEÑAL MIDAS RECIBIDA:
${JSON.stringify(midasSignal, null, 2)}

CLASE DE ACTIVO: ${assetClass}

DATOS DE MERCADO DISPONIBLES (pueden ser null):
${JSON.stringify(marketData || {}, null, 2)}

CAMPOS FALTANTES EN SEÑAL ORIGINAL: ${missingFields.length > 0 ? missingFields.join(', ') : 'NINGUNO'}

INSTRUCCIONES:
1. Si hay campos faltantes → devuelve error_code: "MISSING_DATA" con el nombre del campo
2. Calcula completeness = (campos_no_null / total_campos) * 100
3. freshness_seconds = estimado basado en timeframe (ej: 1m=60s, 5m=300s, 1h=3600s)
4. source_reliability = 0.95 (TradingView webhook verificado)
5. Rellena alpha_factors solo con datos de marketData proporcionados, null si no hay
6. NO inventes datos. Si marketData no tiene fundingRate → null.

DEVUELVE SOLO EL JSON DE ENRIQUECIMIENTO.`;
  }

  async execute(input: z.infer<typeof InputSchema>): Promise<import('./base-agent').AgentOutput<DataAnalystOutput>> {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}