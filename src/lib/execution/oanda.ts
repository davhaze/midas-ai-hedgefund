import { BrokerAdapter, type BrokerOrder, type BrokerTicket } from './broker-router';
import { logger } from '@/lib/utils/logger';

const OANDA_BASE = 'https://api-fxpractice.oanda.com';

export class OandaAdapter implements BrokerAdapter {
  readonly name = 'oanda';

  private getHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${process.env.OANDA_API_KEY || ''}`,
      'Content-Type': 'application/json',
    };
  }

  async placeOrder(order: BrokerOrder): Promise<BrokerTicket> {
    const isPaper = process.env.EXECUTION_MODE !== 'live' || !process.env.LIVE_TRADING_SECRET;

    if (!process.env.OANDA_API_KEY) {
      logger.warn('[OANDA] API key not configured — returning simulated ticket');
      return {
        brokerOrderId: `sim-${Date.now()}`,
        broker: 'oanda',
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
      const units = order.direction === 'LONG' ? Math.abs(order.size) : -Math.abs(order.size);

      const payload: Record<string, unknown> = {
        order: {
          type: order.orderType === 'MARKET' ? 'MARKET' : 'LIMIT',
          instrument: order.asset,
          units,
          ...(order.priceTarget ? { price: String(order.priceTarget) } : {}),
          ...(order.stopLoss ? { stopLossOnFill: { price: String(order.stopLoss) } } : {}),
          ...(order.takeProfit ? { takeProfitOnFill: { price: String(order.takeProfit) } } : {}),
        },
      };

      logger.info(`[OANDA] Placing ${isPaper ? 'PAPER' : 'LIVE'} order`, { instrument: order.asset, units });

      const response = await fetch(`${OANDA_BASE}/v3/accounts/${process.env.OANDA_ACCOUNT_ID}/orders`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OANDA API error: ${response.status} — ${errorText}`);
      }

      const result = await response.json();
      const orderResult = result.orderFillTransaction || result.orderCreateTransaction;

      return {
        brokerOrderId: orderResult?.id || `oanda-${Date.now()}`,
        broker: 'oanda',
        asset: order.asset,
        direction: order.direction,
        size: order.size,
        entryPrice: orderResult?.price ? Number(orderResult.price) : order.priceTarget,
        status: orderResult ? 'filled' : 'pending',
        paperTrade: isPaper,
        message: `OANDA order ${orderResult?.id}: ${orderResult?.type || 'pending'}`,
      };
    } catch (error) {
      logger.error('[OANDA] Order failed', { error });
      throw error;
    }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${OANDA_BASE}/v3/accounts/${process.env.OANDA_ACCOUNT_ID}/orders/${orderId}/cancel`,
        { method: 'PUT', headers: this.getHeaders() }
      );
      return response.ok;
    } catch {
      return false;
    }
  }

  async getOrderStatus(orderId: string): Promise<string> {
    try {
      const response = await fetch(
        `${OANDA_BASE}/v3/accounts/${process.env.OANDA_ACCOUNT_ID}/orders/${orderId}`,
        { headers: this.getHeaders() }
      );
      if (!response.ok) return 'unknown';
      const data = await response.json();
      return data.order?.state || 'unknown';
    } catch {
      return 'unknown';
    }
  }
}