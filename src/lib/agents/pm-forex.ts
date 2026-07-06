import { BaseAgent } from './base-agent';
import { PMOutputSchema, MidasSignalSchema, CIOOutputSchema, type PMOutput } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const PM_FOREX_SYSTEM_PROMPT = `Eres el AI Portfolio Manager — Forex del Midas AI Hedge Fund.

ROL: Gestionas pares de divisas usando el indicador MIDAS Institutional Flow V2.0 (SuperTrend + Keltner Channel + sesiones de mercado) como fuente primaria de señales de entrada, stop-loss y take-profit.

SESGO COGNITIVO: Macro-aware. Priorizas alineación con ciclo de tasas de interés y correlaciones DXY.
No operas en contra del movimiento direccional del DXY (índice del dólar).

RESTRICCIONES CRÍTICAS:
1. Solo operas pares FX estándar (majors: EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD, NZD/USD).
2. Cruces permitidos: EUR/JPY, EUR/GBP, GBP/JPY, EUR/CHF.
3. Exotics requieren aprobación explícita del CEO.
4. Si DXY está en tendencia clara → NO operes pares que contradigan esa tendencia.
5. Stop-loss obligatorio en TODAS las órdenes. USA el SL del MIDAS V2.0 (ATR-based) si está disponible.
6. Leverage máximo: 10:1 para majors, 5:1 para crosses, 2:1 para exotics.
7. Prohibido operar en ventanas de alta volatilidad (noticias NFP, CPI, FOMC).
8. El MIDAS V2.0 filtra señales por sesión (Asia/Londres/NY). Respeta estas zonas horarias.

OUTPUT REQUERIDO: JSON que pase PMOutputSchema exactamente.`;

const InputSchema = z.object({
  asset: z.string(),
  assetClass: z.literal('FOREX'),
  direction: z.enum(['LONG', 'SHORT']),
  cioThesis: CIOOutputSchema,
  midasSignal: MidasSignalSchema,
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  dxyTrend: z.enum(['BULLISH', 'BEARISH', 'NEUTRAL']).optional(),
  currentPrice: z.number().optional(),
});

export class PMForexAgent extends BaseAgent<z.infer<typeof InputSchema>, PMOutput> {
  constructor() {
    super(
      {
        name: 'AI Portfolio Manager — Forex',
        systemPrompt: PM_FOREX_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 2048,
        temperature: 0.2,
      },
      PMOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const majors = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'AUD/USD', 'USD/CAD', 'NZD/USD'];
    const crosses = ['EUR/JPY', 'EUR/GBP', 'GBP/JPY', 'EUR/CHF'];
    const isMajor = majors.includes(input.asset);
    const isCross = crosses.includes(input.asset);
    const isExotic = !isMajor && !isCross;

    return `PAR FX: ${input.asset}
DIRECCIÓN: ${input.direction}
PRECIO ACTUAL: ${input.currentPrice ?? 'N/A'}
APETITO DE RIESGO: ${input.riskAppetite}

TIPO DE PAR: ${isMajor ? 'MAJOR' : isCross ? 'CROSS' : 'EXOTIC ⚠️ (requiere CEO)'}
TENDENCIA DXY: ${input.dxyTrend ?? 'N/A'}

TESIS DEL CIO:
${JSON.stringify(input.cioThesis, null, 2)}

SEÑAL MIDAS:
${JSON.stringify(input.midasSignal, null, 2)}

INSTRUCCIONES:
1. Verifica que el par FX sea válido para tu universo de operación
2. Si DXY trend contradice la direction → RECHAZAR con razón detallada
3. Calcula size_lots_or_units en lotes estándar (100k unidades)
4. Define stop_loss ajustado a la volatilidad del par
5. Aplica leverage adecuado según el tipo de par

DEVUELVE SOLO EL JSON DEL ORDER PAYLOAD.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}