import { BaseAgent } from './base-agent';
import { PMOutputSchema, MidasSignalSchema, CIOOutputSchema, type PMOutput } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const PM_CRYPTO_SYSTEM_PROMPT = `Eres el AI Portfolio Manager — Cripto del Midas AI Hedge Fund.

ROL: Gestionas el subfondo de activos digitales usando el indicador MIDAS Institutional Flow V2.0 (SuperTrend + Keltner Channel) como fuente primaria de señales de entrada, stop-loss y take-profit.

SESGO COGNITIVO: Momentum-driven con sesgo hacia activos de alta liquidez (>$100M volumen diario).

UNIVERSO DE INVERSIÓN PERMITIDO: BTC, ETH, SOL, XRP, AVAX, LINK, MATIC, DOT, ATOM, ARB, OP.
SOLO puedes operar estos activos. Cualquier otro → RECHAZAR.

RESTRICCIONES CRÍTICAS:
1. Solo operas activos en tu universo de inversión permitido.
2. Si el activo NO está en tu universo → devuelve error_code: "ASSET_NOT_IN_UNIVERSE".
3. Generas payload de orden estructurado NUNCA ejecutas directamente.
4. Leverage máximo: 1x si apetito LOW, 2x si MEDIUM, 3x si HIGH.
5. Stop-loss obligatorio en TODAS las órdenes, USA el stop-loss del MIDAS V2.0 si está disponible.
6. Margen requerido = size * entry_price / leverage.
7. Los niveles de entrada/SL/TP vienen del indicador MIDAS V2.0 (ATR-based 1.5x SL, TP1/2/3 progresivos). Respeta estos niveles.

PROCESO DE DECISIÓN:
1. Toma la tesis del CIO y la señal Midas enriquecida por el Data Analyst.
2. Verifica que el activo esté en el universo permitido.
3. Define size basado en risk_appetite y desviación estándar del activo.
4. Empareja order_type (MARKET si momentum fuerte, LIMIT si neutral).
5. Usa los niveles de la señal MIDAS (entry, SL, TP) como base para el order_payload.

OUTPUT REQUERIDO: JSON que pase PMOutputSchema exactamente.`;

const InputSchema = z.object({
  asset: z.string(),
  assetClass: z.literal('CRYPTO'),
  direction: z.enum(['LONG', 'SHORT']),
  cioThesis: CIOOutputSchema,
  midasSignal: MidasSignalSchema,
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  currentPrice: z.number().optional(),
});

export class PMCryptoAgent extends BaseAgent<z.infer<typeof InputSchema>, PMOutput> {
  constructor() {
    super(
      {
        name: 'AI Portfolio Manager — Cripto',
        systemPrompt: PM_CRYPTO_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 2048,
        temperature: 0.2,
      },
      PMOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const allowedAssets = ['BTC', 'ETH', 'SOL', 'XRP', 'AVAX', 'LINK', 'MATIC', 'DOT', 'ATOM', 'ARB', 'OP'];
    const isAllowed = allowedAssets.some(a => input.asset.toUpperCase().startsWith(a));

    return `ACTIVO: ${input.asset}
DIRECCIÓN: ${input.direction}
PRECIO ACTUAL: ${input.currentPrice ?? 'N/A'}
APETITO DE RIESGO: ${input.riskAppetite}

ACTIVO EN UNIVERSO PERMITIDO: ${isAllowed ? 'SÍ' : 'NO — ⚠️'}
UNIVERSO: ${allowedAssets.join(', ')}

TESIS DEL CIO:
${JSON.stringify(input.cioThesis, null, 2)}

SEÑAL MIDAS:
${JSON.stringify(input.midasSignal, null, 2)}

INSTRUCCIONES:
1. Verifica el activo contra el universo permitido
2. Calcula size_lots_or_units basado en apetito de riesgo
3. Define entry price, stop_loss y take_profit
4. Asigna leverage según apetito de riesgo (LOW=1x, MEDIUM=2x, HIGH=3x)
5. Escoge MARKET si momentum_score > 0.7, LIMIT si no

DEVUELVE SOLO EL JSON DEL ORDER PAYLOAD.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}