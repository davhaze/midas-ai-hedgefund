import { brokerRouter } from './broker-router';
import { AlpacaAdapter } from './alpaca';
import { OandaAdapter } from './oanda';
import { logger } from '@/lib/utils/logger';

let initialized = false;

export function initBrokers(): void {
  if (initialized) return;
  initialized = true;

  const alpacaKey = process.env.ALPACA_API_KEY;
  const oandaKey = process.env.OANDA_API_KEY;

  if (alpacaKey) {
    brokerRouter.registerAdapter('alpaca', new AlpacaAdapter());
    logger.info('[Brokers] AlpacaAdapter registered');
  } else {
    logger.warn('[Brokers] ALPACA_API_KEY not set — Alpaca paper simulation only');
  }

  if (oandaKey) {
    brokerRouter.registerAdapter('oanda', new OandaAdapter());
    logger.info('[Brokers] OandaAdapter registered');
  } else {
    logger.warn('[Brokers] OANDA_API_KEY not set — Oanda paper simulation only');
  }
}