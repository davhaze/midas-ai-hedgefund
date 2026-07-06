import { BrokerAdapter, type BrokerOrder, type BrokerTicket } from './broker-router';
import { logger } from '@/lib/utils/logger';

export class AlpacaAdapter implements BrokerAdapter {
  readonly name = 'alpaca';

  private getBaseUrl(): string {
    return process.env.EXECUTION_MODE === 'live'
      ? 'https://api.alpaca.markets'
      : 'https://paper-api.alpaca.markets';
  }

  private getHeaders(): Record<string, string> {
    return {
      'APCA-API-KEY-ID': process.env.ALPACA_API_KEY || '',
      'APCA-API-SECRET-KEY': process.env.ALPACA_API_SECRET || '',
      'Content-Type': 'application/json',
    };
  }

  async placeOrder(order: BrokerOrder): Promise<BrokerTicket> {
    const isPaper = process.env.EXECUTION_MODE !== 'live' || !process.env.LIVE_TRADING_SECRET;

    if (!process.env.ALPACA_API_KEY) {
      logger.warn('[Alpaca] API key not configured — returning simulated ticket');
      return {
        brokerOrderId: `sim-${Date.now()}`,
        broker: 'alpaca',
        asset: order.asset,
        direction: order.direction,
        size: order.size,
        entryPrice: order.priceTarget,
        status: 'filled',
        paperTrade: true,
        message: `[SIM] ${order.direction} ${order.size} ${order.asset}`,
      };
    }

    try {
      const alpacaSymbol = order.asset.replace('USDT', 'USD').replace('USDC', 'USD');
      const side = order.direction === 'LONG' ? 'buy' : 'sell';

      const payload = {
        symbol: alpacaSymbol,
        qty: Math.abs(order.size),
        side,
        type: order.orderType.toLowerCase(),
        time_in_force: 'day',
        ...(order.priceTarget ? { limit_price: String(order.priceTarget) } : {}),
        ...(order.stopLoss ? { stop_loss: { stop_price: String(order.stopLoss) } } : {}),
        ...(order.takeProfit ? { take_profit: { limit_price: String(order.takeProfit) } } : {}),
      };

      logger.info(`[Alpaca] Placing ${isPaper ? 'PAPER' : 'LIVE'} order`, { payload });

      const response = await fetch(`${this.getBaseUrl()}/v2/orders`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Alpaca API error: ${response.status} — ${errorText}`);
      }

      const result = await response.json();
      return {
        brokerOrderId: result.id || `alpaca-${Date.now()}`,
        broker: 'alpaca',
        asset: order.asset,
        direction: order.direction,
        size: order.size,
        entryPrice: result.filled_avg_price ? Number(result.filled_avg_price) : order.priceTarget,
        status: result.status as BrokerTicket['status'],
        paperTrade: isPaper,
        message: `Alpaca order ${result.id}: ${result.status}`,
      };
    } catch (error) {
      logger.error('[Alpaca] Order failed', { error });
      throw error;
    }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/v2/orders/${orderId}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async getOrderStatus(orderId: string): Promise<string> {
    try {
      const response = await fetch(`${this.getBaseUrl()}/v2/orders/${orderId}`, {
        headers: this.getHeaders(),
      });
      if (!response.ok) return 'unknown';
      const data = await response.json();
      return data.status || 'unknown';
    } catch {
      return 'unknown';
    }
  }
}