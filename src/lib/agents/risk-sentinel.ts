import { RiskSentinelOutputSchema, type RiskSentinelOutput } from '@/lib/schemas/pipeline.schema';
import crypto from 'crypto';
import { z } from 'zod';
import { logger } from '@/lib/utils/logger';

const InputSchema = z.object({
  transactionId: z.string(),
  asset: z.string(),
  direction: z.enum(['LONG', 'SHORT']),
  size: z.number(),
  entryPrice: z.number().optional().default(0),
  maxPositionSizePct: z.number(),
  dailyVarLimit: z.number(),
  maxDrawdownAllowed: z.number(),
  stdDeviationPrice: z.number(),
  liquidityInflection: z.number(),
  institutionalVolume: z.number(),
  currentDrawdown: z.number().default(0),
  riskAppetite: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  vixValue: z.number().optional(),
  assetClass: z.enum(['CRYPTO', 'FOREX', 'INDICES']).optional(),
  confidenceScore: z.number(),
});

export type RiskSentinelInput = z.infer<typeof InputSchema>;

interface CheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

export class RiskSentinelAgent {
  readonly name = 'AI RiskSentinel';

  private getZScore(riskAppetite: string): number {
    const scores: Record<string, number> = { LOW: 2.33, MEDIUM: 1.96, HIGH: 1.65 };
    return scores[riskAppetite] || 1.96;
  }

  private calculateVar(
    stdDev: number,
    entryPrice: number,
    holdingDays: number,
    riskAppetite: string,
    positionValue: number
  ): number {
    const z = this.getZScore(riskAppetite);
    const returnStdDev = entryPrice > 0 ? stdDev / entryPrice : stdDev / 100;
    return z * returnStdDev * Math.sqrt(holdingDays) * positionValue;
  }

  private generateHmacSignature(payload: Record<string, unknown>): string {
    const secret = process.env.RISK_HMAC_SECRET;
    if (!secret) {
      logger.warn('[RiskSentinel] RISK_HMAC_SECRET not configured');
      return 'RISK_HMAC_SECRET_NOT_CONFIGURED';
    }
    const data = JSON.stringify(payload, Object.keys(payload).sort());
    return crypto.createHmac('sha256', secret).update(data).digest('hex');
  }

  execute(input: RiskSentinelInput): { success: true; data: RiskSentinelOutput; processingTimeMs: number; agentName: string } {
    const startTime = Date.now();
    this.validateInput(input);

    const positionValue = (input.entryPrice || 0) * Math.abs(input.size);
    const portfolioEstimate = input.dailyVarLimit * 10;
    const notionalExposurePct = portfolioEstimate > 0 ? (positionValue / portfolioEstimate) * 100 : 0;
    const entryPrice = input.entryPrice || 100;
    const varAmount = this.calculateVar(input.stdDeviationPrice, entryPrice, 1, input.riskAppetite, positionValue || 1);
    const maxLiquidityGap = input.institutionalVolume * 0.1;

    const checks: CheckResult[] = [
      {
        name: 'position_size',
        passed: notionalExposurePct <= input.maxPositionSizePct,
        detail: `Exposición ${notionalExposurePct.toFixed(1)}% vs límite ${input.maxPositionSizePct}%`,
      },
      {
        name: 'var_limit',
        passed: varAmount <= input.dailyVarLimit,
        detail: `VaR $${varAmount.toFixed(2)} vs límite $${input.dailyVarLimit}`,
      },
      {
        name: 'liquidity_gap',
        passed: positionValue <= maxLiquidityGap || maxLiquidityGap <= 0,
        detail: `Posición $${positionValue.toFixed(2)} vs gap máx $${maxLiquidityGap.toFixed(2)}`,
      },
      {
        name: 'drawdown_limit',
        passed: (input.currentDrawdown + varAmount) <= input.maxDrawdownAllowed,
        detail: `Drawdown proyectado $${(input.currentDrawdown + varAmount).toFixed(2)} vs límite $${input.maxDrawdownAllowed}`,
      },
      {
        name: 'vix_threshold',
        passed: !(input.vixValue && input.vixValue > 30 && input.assetClass === 'INDICES'),
        detail: input.vixValue && input.vixValue > 30 && input.assetClass === 'INDICES'
          ? `VIX ${input.vixValue} > 30 — prohibido en índices`
          : `VIX ${input.vixValue ?? 'N/A'} OK`,
      },
    ];

    const allPassed = checks.every(c => c.passed);
    const rejectionReason = allPassed
      ? null
      : checks.filter(c => !c.passed).map(c => c.detail).join('; ');

    const signaturePayload = {
      transactionId: input.transactionId,
      asset: input.asset,
      direction: input.direction,
      size: input.size,
      calculatedVar: varAmount,
      timestamp: new Date().toISOString(),
      checks: checks.map(c => ({ name: c.name, passed: c.passed })),
    };

    const signature = allPassed ? this.generateHmacSignature(signaturePayload) : null;

    const output: RiskSentinelOutput = {
      status: allPassed ? 'APPROVED' : 'REJECTED',
      calculated_var: varAmount,
      signature,
      rejection_reason: rejectionReason,
      checks: {
        var_within_limit: checks[1].passed,
        liquidity_gap_ok: checks[2].passed,
        correlation_risk_ok: checks[0].passed,
        vix_threshold_ok: checks[4].passed,
        drawdown_limit_ok: checks[3].passed,
      },
    };

    const validation = RiskSentinelOutputSchema.safeParse(output);
    if (!validation.success) {
      throw new Error(`RiskSentinel generated invalid output: ${validation.error.message}`);
    }

    logger.info(`[RiskSentinel] ${allPassed ? '✅ APPROVED' : '❌ REJECTED'} — VaR: $${varAmount.toFixed(2)} / $${input.dailyVarLimit}`, {
      checks: checks.map(c => ({ [c.name]: c.passed })),
    });

    return {
      success: true,
      data: validation.data,
      processingTimeMs: Date.now() - startTime,
      agentName: this.name,
    };
  }

  private validateInput(input: unknown): asserts input is RiskSentinelInput {
    const result = InputSchema.safeParse(input);
    if (!result.success) {
      throw new Error(`RiskSentinel input validation failed: ${result.error.message}`);
    }
  }
}