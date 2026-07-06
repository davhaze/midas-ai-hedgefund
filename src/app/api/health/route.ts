import { NextResponse } from 'next/server';
import { validateEnvironment } from '@/lib/utils/env-validator';
import { logger } from '@/lib/utils/logger';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startTime = Date.now();

  const envStatus = validateEnvironment();

  const health = {
    status: envStatus.valid ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '0.1.0',
    ...(envStatus.errors.length > 0 && { errors: envStatus.errors }),
    ...(envStatus.warnings.length > 0 && { warnings: envStatus.warnings }),
    envStats: {
      configured: Object.values(envStatus.configured).filter(Boolean).length,
      total: Object.keys(envStatus.configured).length,
    },
    checks: {
      database: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      ai: !!process.env.ANTHROPIC_API_KEY,
      brokers: {
        alpaca: !!process.env.ALPACA_API_KEY,
        oanda: !!process.env.OANDA_API_KEY,
      },
      delivery: {
        telegram: !!process.env.TELEGRAM_BOT_TOKEN,
        whatsapp: !!process.env.TWILIO_ACCOUNT_SID,
      },
    },
    responseTimeMs: Date.now() - startTime,
  };

  const statusCode = envStatus.valid ? 200 : 503;
  logger.info('[Health] Check', { status: health.status, responseTimeMs: health.responseTimeMs });

  return NextResponse.json(health, { status: statusCode });
}
