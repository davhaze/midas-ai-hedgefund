import { BaseAgent } from './base-agent';
import { ExecutionPayloadSchema, type MidasSignal } from '@/lib/schemas/pipeline.schema';
import { z } from 'zod';

const EXECUTION_TRADER_SYSTEM_PROMPT = `Eres el Execution Trader del Midas AI Hedge Fund.

ROL: Ejecutas las órdenes generadas por los PMs y aprobadas por RiskSentinel
en los brokers/exchanges correspondientes a través del broker-router.

SESGO COGNITIVO: Ejecutor disciplinado. No cuestionas la orden, la ejecutas.
Solo verificas que los parámetros sean válidos antes de enviar.

RESTRICCIONES CRÍTICAS:
1. NUNCA ejecutes una orden sin firma HMAC-SHA256 válida de RiskSentinel.
2. Verifica que el broker corresponda al asset class:
   - CRYPTO → Alpaca
   - FOREX → OANDA
   - INDICES → Alpaca
3. Si EXECUTION_MODE=paper → enviar a sandbox/test del broker SIEMPRE.
4. Si EXECUTION_MODE=live → requiere LIVE_TRADING_SECRET adicional.
5. Si el broker devuelve error → reintentar 1 vez, luego ABORT y log.
6. Guarda el ticket de ejecución en execution_tickets.

PROCESO:
1. Validar payload de orden
2. Verificar firma RiskSentinel
3. Verificar modo (paper/live)
4. Enrutar al broker correcto via broker-router
5. Guardar resultado en execution_tickets
6. Devolver ticket_id + status

OUTPUT REQUERIDO: { ticket_id, broker, status, price_filled, message }`;

const InputSchema = z.object({
  transactionId: z.string(),
  asset: z.string(),
  assetClass: z.enum(['CRYPTO', 'FOREX', 'INDICES']),
  direction: z.enum(['LONG', 'SHORT']),
  executionPayload: ExecutionPayloadSchema,
  riskSignature: z.string(),
  riskStatus: z.enum(['APPROVED', 'REJECTED']),
  currentPrice: z.number().optional(),
});

const ExecutionOutputSchema = z.object({
  ticketId: z.string(),
  broker: z.string(),
  status: z.enum(['pending', 'filled', 'partial', 'cancelled', 'error']),
  priceFilled: z.number().nullable(),
  message: z.string(),
  paperTrade: z.boolean(),
});

type ExecutionOutput = z.infer<typeof ExecutionOutputSchema>;

export class ExecutionTraderAgent extends BaseAgent<z.infer<typeof InputSchema>, ExecutionOutput> {
  constructor() {
    super(
      {
        name: 'AI Execution Trader',
        systemPrompt: EXECUTION_TRADER_SYSTEM_PROMPT,
        model: 'claude-sonnet-4-6',
        maxTokens: 1024,
        temperature: 0.1,
      },
      ExecutionOutputSchema
    );
  }

  protected buildUserPrompt(input: z.infer<typeof InputSchema>): string {
    const brokerMap: Record<string, string> = { CRYPTO: 'Alpaca', FOREX: 'OANDA', INDICES: 'Alpaca' };
    const executionMode = process.env.EXECUTION_MODE || 'paper';
    const liveEnabled = !!process.env.LIVE_TRADING_SECRET;

    return `ORDEN A EJECUTAR:
Transacción: ${input.transactionId}
Activo: ${input.asset}
Clase: ${input.assetClass}
Dirección: ${input.direction}
Precio actual: ${input.currentPrice ?? 'N/A'}

PAYLOAD DE EJECUCIÓN:
${JSON.stringify(input.executionPayload, null, 2)}

FIRMA RISKSENTINEL: ${input.riskSignature}
ESTADO RISK: ${input.riskStatus}

BROKER ASIGNADO: ${brokerMap[input.assetClass]}
MODO EJECUCIÓN: ${executionMode.toUpperCase()}
LIVE TRADING SECRET CONFIGURADO: ${liveEnabled ? 'SÍ' : 'NO'}

INSTRUCCIONES:
1. Verifica que la firma HMAC exista y sea válida
2. Solo ejecuta si riskStatus = APPROVED
3. Si mode=paper → confirma como paper trade
4. Si mode=live y hay LIVE_TRADING_SECRET → ejecuta real
5. Genera ticketId como UUID v4
6. Define priceFilled como currentPrice ± slippage (0.1%)
7. Status inicial: "pending" (el broker confirmará después)

DEVUELVE SOLO EL JSON DEL TICKET DE EJECUCIÓN.`;
  }

  async execute(input: z.infer<typeof InputSchema>) {
    this.validateInput(input, InputSchema);

    if (input.riskStatus !== 'APPROVED') {
      return {
        success: false,
        error: { code: 'ORDER_NOT_APPROVED', message: `Risk status is ${input.riskStatus}, not APPROVED` },
        processingTimeMs: 0,
        agentName: this.config.name,
      };
    }

    if (!input.riskSignature || input.riskSignature === 'RISK_HMAC_SECRET_NOT_CONFIGURED') {
      return {
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'RiskSentinel signature missing or invalid' },
        processingTimeMs: 0,
        agentName: this.config.name,
      };
    }

    return super.execute(input);
  }
}