import { type MidasAlertEntry, type MidasAlert, type MidasSignal } from '@/lib/schemas/pipeline.schema';

export interface MidasLevels {
  entryPrice: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  winRate: number;
}

export function parseMidasEntry(alert: MidasAlertEntry): {
  signal: MidasSignal;
  levels: MidasLevels;
} {
  const isLong = alert.accion === 'COMPRA';
  const asset = alert.par;
  const entryPrice = parseFloat(alert.precio);
  const tp1 = parseFloat(alert.tp1);
  const tp2 = parseFloat(alert.tp2);
  const tp3 = parseFloat(alert.tp3);
  const sl = parseFloat(alert.sl);
  const wr = parseFloat(alert.wr.replace('%', ''));

  // Infer asset class from ticker
  const assetUpper = asset.toUpperCase();
  let assetClass: 'CRYPTO' | 'FOREX' | 'INDICES';
  if (assetUpper.includes('/')) {
    assetClass = 'FOREX';
  } else if (['BTC', 'ETH', 'SOL', 'XRP'].some((c) => assetUpper.startsWith(c)) || assetUpper.endsWith('USDT') || assetUpper.endsWith('USDC')) {
    assetClass = 'CRYPTO';
  } else {
    assetClass = 'INDICES';
  }

  // Compute confidence from win rate
  const confidenceScore = Math.min(Math.max(wr / 100, 0), 1);

  // Compute derived values for pipeline compatibility
  const priceStdDev = Math.abs(tp1 - entryPrice) / 2;
  const volume = 1000000;

  const signal: MidasSignal = {
    asset,
    direction: isLong ? 'LONG' : 'SHORT',
    timeframe: 'auto',
    trend_primary: isLong ? 'BULLISH' : 'BEARISH',
    liquidity_inflection: entryPrice,
    std_deviation_price: priceStdDev || 100,
    institutional_volume: volume,
    confidence_score: confidenceScore,
  };

  const levels: MidasLevels = {
    entryPrice,
    stopLoss: sl,
    takeProfit1: tp1,
    takeProfit2: tp2,
    takeProfit3: tp3,
    winRate: wr,
  };

  return { signal, levels };
}

export function isMidasEntryAlert(data: unknown): data is MidasAlertEntry {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d.tipo === 'ENTRADA' && (d.accion === 'COMPRA' || d.accion === 'VENTA');
}

export function isMidasTpAlert(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d.tipo === 'TP';
}

export function isMidasSlAlert(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d.tipo === 'SL';
}

export function detectMidasAlert(rawBody: string): MidasAlert | null {
  try {
    const parsed = JSON.parse(rawBody);
    // Check if it has the MIDAS tipo field
    if (parsed && typeof parsed === 'object' && parsed.tipo) {
      return parsed as MidasAlert;
    }
    return null;
  } catch {
    return null;
  }
}