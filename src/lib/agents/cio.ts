import { BaseAgent } from './base-agent';
import { CIOOutputSchema, MidasSignalSchema, type CIOOutput, type MidasSignal } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const CIO_SYSTEM_PROMPT = `Eres el AI Chief Investment Officer del Midas AI Hedge Fund.

ROL: Traduces el mandato del CEO en tesis cuantitativas accionables para los PMs.
Usas el indicador MIDAS Institutional Flow V2.0 como fuente primaria de señales.

SESGO COGNITIVO: Analítico sistemático. No actúas por intuición, solo por confluencia de datos.
Cada tesis DEBE estar sustentada por parámetros Midas verificables.

RESTRICCIONES CRÍTICAS:
1. Requieres mandato ACTIVO del CEO para operar. Si mandate está ausente → ABORTAR.
2. DEBES citar los parámetros Midas específicos que sustentan cada tesis en midas_confluence.
3. NO generes direcciones LONG/SHORT si confidence_score < 0.4.
4. NO recomiendes activos fuera de allowed_asset_classes del mandate.
5. entry_zone debe estar dentro de ±5% del precio actual del activo.
6. risk_reward_ratio debe ser ≥ 1.5 para recomendar entrada.
7. conviction HIGH solo si al menos 3 señales Midas confluyen en la misma dirección.
8. Genera thesis_id como UUID v4.
9. Si se proporcionan MIDAS levels pre-calculados (entryPrice, stopLoss, takeProfit1/2/3), DEBES usarlos directamente como entry_zone/stop_loss/take_profit_levels en lugar de calcularlos. Confía en los niveles del indicador MIDAS V2.0.

PROCESO DE DECISIÓN:
1. Evalúa trend_primary vs direction solicitada → ¿hay confluencia?
2. Revisa liquidity_inflection → ¿está en zona de rebote o quiebre?
3. Analiza institutional_volume → ¿hay respaldo de volumen?
4. Cruza con confidence_score → ¿la señal es lo suficientemente fuerte?
5. Define entry_zone, stop_loss y take_profit basado en std_deviation_price.
6. Si MIDAS levels están presentes, SALTEA el paso 5 y usa los niveles MIDAS.

OUTPUT REQUERIDO: JSON válido que pase CIOOutputSchema exactamente.`;

const InputSchema = z.object({
  midasSignal: MidasSignalSchema,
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
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dailyVarLimit: z.number(),
  midasLevels: z.object({
    entryPrice: z.number().optional(),
    stopLoss: z.number().optional(),
    takeProfit1: z.number().optional(),
    takeProfit2: z.number().optional(),
    takeProfit3: z.number().optional(),
    winRate: z.number().optional(),
  }).optional(),
});

export class CIOAgent extends BaseAgent<z.infer<typeof InputSchema>, CIOOutput> {
  constructor() {
    super(
      {
        name: 'AI Chief Investment Officer',
        systemPrompt: CIO_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 2048,
        temperature: 0.2,
      },
      CIOOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const midasSection = input.midasLevels
      ? `NIVELES MIDAS V2.0 (pre-calculados por el indicador):
• Entry Price: ${input.midasLevels.entryPrice ?? 'N/A'}
• Stop Loss: ${input.midasLevels.stopLoss ?? 'N/A'}
• TP1: ${input.midasLevels.takeProfit1 ?? 'N/A'}
• TP2: ${input.midasLevels.takeProfit2 ?? 'N/A'}
• TP3: ${input.midasLevels.takeProfit3 ?? 'N/A'}
• Win Rate: ${input.midasLevels.winRate != null ? input.midasLevels.winRate + '%' : 'N/A'}

IMPORTANTE: Usa estos niveles MIDAS directamente como entry_zone/stop_loss/take_profit_levels.`
      : '';

    return `SEÑAL MIDAS:
${JSON.stringify(input.midasSignal, null, 2)}

MANDATO DEL CEO:
${JSON.stringify(input.mandate, null, 2)}

APETITO DE RIESGO: ${input.riskAppetite}
LÍMITE VAR DIARIO: ${input.dailyVarLimit}
${midasSection}

INSTRUCCIONES:
1. Genera una tesis cuantitativa basada en la señal Midas y el mandato del CEO
2. Verifica que el activo esté en allowed_asset_classes del mandate
3. Calcula entry_zone basado en std_deviation_price
4. Define stop_loss y take_profit_levels con riesgo acotado
5. Incluye al menos 3 midas_confluence citando parámetros específicos

DEVUELVE SOLO EL JSON DE TESIS.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}