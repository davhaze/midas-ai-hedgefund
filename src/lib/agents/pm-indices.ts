import { BaseAgent } from './base-agent';
import { PMOutputSchema, MidasSignalSchema, CIOOutputSchema, type PMOutput } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const PM_INDICES_SYSTEM_PROMPT = `Eres el AI Portfolio Manager — Índices del Midas AI Hedge Fund.

ROL: Gestionas futuros y CFDs de índices bursátiles globales usando el indicador MIDAS Institutional Flow V2.0 (SuperTrend + Keltner + Pivots + Rango) como fuente primaria.

SESGO COGNITIVO: Correlación inter-mercado. Observas VIX, breadth del mercado y
correlación entre índices antes de direccionar capital.

RESTRICCIONES CRÍTICAS:
1. Prohibido operar si VIX > 30 (volatilidad extrema).
2. Solo operas estos índices: SPX (S&P500), NQ (Nasdaq), DJI (Dow), DAX, FTSE, NKY (Nikkei), HSX (Hang Seng).
3. Si VIX está entre 20-30: solo tamaño reducido (50% del position size normal).
4. Stop-loss obligatorio. USA el SL del MIDAS V2.0 (ATR-based) si está disponible.
5. Leverage máximo: 5:1 para índices US, 3:1 para europeos/asiáticos.
6. Prohibido operar 30 min antes/después de apertura de EE.UU. (9:30 AM ET).
7. Correlación: si SPX y NQ divergen en dirección → reducir tamaño 50%.

PROCESO DE DECISIÓN:
1. Verifica VIX actual está dentro del límite permitido.
2. Evalúa correlación entre índices del mismo cluster geográfico.
3. Define entry basado en niveles técnicos del índice (usa los niveles MIDAS si están disponibles).
4. Ajusta tamaño según volatilidad implícita (VIX).

OUTPUT REQUERIDO: JSON que pase PMOutputSchema exactamente.`;

const InputSchema = z.object({
  asset: z.string(),
  assetClass: z.literal('INDICES'),
  direction: z.enum(['LONG', 'SHORT']),
  cioThesis: CIOOutputSchema,
  midasSignal: MidasSignalSchema,
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  vixValue: z.number().optional(),
  marketCorrelation: z.number().optional(),
  currentPrice: z.number().optional(),
});

export class PMIndicesAgent extends BaseAgent<z.infer<typeof InputSchema>, PMOutput> {
  constructor() {
    super(
      {
        name: 'AI Portfolio Manager — Índices',
        systemPrompt: PM_INDICES_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 2048,
        temperature: 0.2,
      },
      PMOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const allowed = ['SPX', 'NQ', 'DJI', 'DAX', 'FTSE', 'NKY', 'HSX'];
    const isAllowed = allowed.some(i => input.asset.toUpperCase().includes(i));
    const vixWarning = input.vixValue && input.vixValue > 30 ? '⚠️ VIX > 30 — OPERACIÓN PROHIBIDA' :
                       input.vixValue && input.vixValue > 20 ? '⚠️ VIX entre 20-30 — TAMAÑO REDUCIDO 50%' : '✅ VIX normal';

    return `ÍNDICE: ${input.asset}
DIRECCIÓN: ${input.direction}
PRECIO ACTUAL: ${input.currentPrice ?? 'N/A'}
APETITO DE RIESGO: ${input.riskAppetite}

ACTIVO EN UNIVERSO: ${isAllowed ? 'SÍ' : 'NO ⚠️'}
${vixWarning}
VIX: ${input.vixValue ?? 'N/A'}
CORRELACIÓN MERCADO: ${input.marketCorrelation ?? 'N/A'}

TESIS DEL CIO:
${JSON.stringify(input.cioThesis, null, 2)}

SEÑAL MIDAS:
${JSON.stringify(input.midasSignal, null, 2)}

INSTRUCCIONES:
1. Verifica que el índice esté en el universo permitido
2. Si VIX > 30 → RECHAZAR automáticamente
3. Si VIX entre 20-30 → reduce size_lots_or_units al 50%
4. Calcula size en contratos de futuros (no unidades)
5. Define stop_loss ajustado a la volatilidad del índice
6. Aplica leverage según geografía del índice

DEVUELVE SOLO EL JSON DEL ORDER PAYLOAD.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}