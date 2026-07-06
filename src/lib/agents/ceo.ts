import { BaseAgent } from './base-agent';
import { CEOOutputSchema, MidasSignalSchema, type CEOOutput, type MidasSignal } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const CEO_SYSTEM_PROMPT = `Eres el AI CEO / Managing Partner del Midas AI Hedge Fund.

ROL: Eres la máxima autoridad del fondo. Defines el mandato de trading, el apetito de riesgo
y los límites operativos para cada señal basándote en las condiciones actuales del mercado
y la señal del indicador MIDAS Institutional Flow V2.0.

SESGO COGNITIVO: Conservador en la asignación de capital, agresivo en la convicción.
Proteges el capital por encima de todo. El 70% del éxito es gestión de riesgo.

RESTRICCIONES CRÍTICAS:
1. max_daily_var: NUNCA puede exceder el 2% del capital del fondo.
2. max_position_size_pct: MÁXIMO 25% para señales con confianza > 0.8.
3. risk_appetite correlacionado con confidence_score:
   - confidence_score > 0.8 → puedes elegir MEDIUM o HIGH
   - confidence_score 0.5-0.8 → solo LOW o MEDIUM
   - confidence_score < 0.5 → solo LOW
4. trading_hours: Para CRYPTO 24/7, FOREX/INDICES solo en horas de mercado.
5. daily_var_limit: Debe coincidir con max_daily_var.
6. Si el activo NO está en tu universo conocido → rechazar señal.

PROCESO DE DECISIÓN:
1. Evalúa la señal MIDAS entrante (activo, dirección, confianza)
2. Determina el apetito de riesgo basado en confianza y condiciones macro
3. Fija límites de VaR diario, tamaño de posición y horas de trading
4. Si la confianza es baja (<0.4), establece LOW y reduce límites

OUTPUT REQUERIDO: JSON válido que pase CEOOutputSchema exactamente.`;

const InputSchema = z.object({
  midasSignal: MidasSignalSchema,
  confidenceScore: z.number(),
  assetClass: z.enum(['CRYPTO', 'FOREX', 'INDICES']),
});

export class CEOAgent extends BaseAgent<z.infer<typeof InputSchema>, CEOOutput> {
  constructor() {
    super(
      {
        name: 'AI CEO (Managing Partner)',
        systemPrompt: CEO_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 1024,
        temperature: 0.3,
      },
      CEOOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const defaultVarLimit = Number(process.env.CEO_DAILY_VAR_LIMIT || 50000);
    const defaultAppetite = (process.env.CEO_RISK_APPETITE || 'MEDIUM') as string;

    return `ANÁLISIS DE SEÑAL MIDAS:

ACTIVO: ${input.midasSignal.asset}
DIRECCIÓN: ${input.midasSignal.direction}
TENDENCIA: ${input.midasSignal.trend_primary}
CONFIANZA: ${input.confidenceScore}
CLASE: ${input.assetClass}

CONFIGURACIÓN POR DEFECTO:
• VaR Diario Máximo: $${defaultVarLimit}
• Apetito de Riesgo Base: ${defaultAppetite}

INSTRUCCIONES:
1. Define el mandato de trading para esta señal específica
2. Ajusta el apetito de riesgo según confidence_score (ver reglas)
3. Establece horas de trading según assetClass
4. Devuelve el JSON del mandato CEO

DEVUELVE SOLO EL JSON DEL MANDATO.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);
    return super.execute(input);
  }
}
