import { logger } from './logger';

export interface EnvValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  configured: Record<string, boolean>;
}

const REQUIRED_PROD: string[] = [
  'ANTHROPIC_API_KEY',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
];

const REQUIRED_ALWAYS: string[] = [
  'RISK_HMAC_SECRET',
];

const OPTIONAL: string[] = [
  'TELEGRAM_BOT_TOKEN',
  'TELEGRAM_CHANNEL_ID',
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_WHATSAPP_FROM',
  'TWILIO_TO_NUMBER',
  'ALPACA_API_KEY',
  'ALPACA_API_SECRET',
  'OANDA_API_KEY',
  'OANDA_ACCOUNT_ID',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'TRADINGVIEW_WEBHOOK_SECRET',
  'MIDAS_API_KEY',
  'N8N_WEBHOOK_URL',
  'LIVE_TRADING_SECRET',
];

const SECRET_PATTERNS = [
  { key: 'ANTHROPIC_API_KEY', pattern: /^sk-ant/, hint: 'Should start with sk-ant-' },
  { key: 'RISK_HMAC_SECRET', pattern: /^.{32,}$/, hint: 'Must be at least 32 characters' },
  { key: 'TRADINGVIEW_WEBHOOK_SECRET', pattern: /^.{16,}$/, hint: 'Should be at least 16 characters' },
];

export function validateEnvironment(): EnvValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const configured: Record<string, boolean> = {};
  const isProduction = process.env.NODE_ENV === 'production';

  // Check required for production
  if (isProduction) {
    for (const key of REQUIRED_PROD) {
      const exists = !!process.env[key];
      configured[key] = exists;
      if (!exists) errors.push(`MISSING PRODUCTION ENV: ${key}`);
    }
  }

  // Check always-required
  for (const key of REQUIRED_ALWAYS) {
    const exists = !!process.env[key];
    configured[key] = exists;
    if (!exists) warnings.push(`MISSING: ${key} — HMAC security will be disabled`);
  }

  // Check optional
  for (const key of OPTIONAL) {
    configured[key] = !!process.env[key];
  }

  // Validate secret patterns
  for (const { key, pattern, hint } of SECRET_PATTERNS) {
    const value = process.env[key];
    if (value && !pattern.test(value)) {
      warnings.push(`${key}: ${hint}`);
    }
  }

  // Check execution mode consistency
  if (process.env.EXECUTION_MODE === 'live' && !process.env.LIVE_TRADING_SECRET) {
    errors.push('EXECUTION_MODE=live but LIVE_TRADING_SECRET not set — cannot enable live trading');
  }

  if (process.env.EXECUTION_MODE !== 'live' && process.env.LIVE_TRADING_SECRET) {
    warnings.push('LIVE_TRADING_SECRET is set but EXECUTION_MODE is not "live" — will not use live trading');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    configured,
  };
}

export function logEnvStatus(): void {
  const env = validateEnvironment();

  if (env.errors.length > 0) {
    env.errors.forEach(e => logger.error(`[EnvValidator] ${e}`));
  }

  if (env.warnings.length > 0) {
    env.warnings.forEach(w => logger.warn(`[EnvValidator] ${w}`));
  }

  const configuredCount = Object.values(env.configured).filter(Boolean).length;
  const totalCount = Object.keys(env.configured).length;

  logger.info(`[EnvValidator] ${configuredCount}/${totalCount} env vars configured`);

  if (!env.valid) {
    logger.error(`[EnvValidator] ❌ ${env.errors.length} critical errors — check configuration`);
  }
}
