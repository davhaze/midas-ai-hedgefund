import { logger } from '@/lib/utils/logger';

export interface BrokerOrder {
  asset: string;
  direction: 'LONG' | 'SHORT';
  orderType: 'MARKET' | 'LIMIT';
  size: number;
  priceTarget: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
}

export interface BrokerTicket {
  brokerOrderId: string;
  broker: string;
  asset: string;
  direction: string;
  size: number;
  entryPrice: number | null;
  status: 'pending' | 'filled' | 'partial' | 'cancelled' | 'error';
  paperTrade: boolean;
  message: string;
}

export interface BrokerAdapter {
  name: string;
  placeOrder(order: BrokerOrder): Promise<BrokerTicket>;
  cancelOrder(orderId: string): Promise<boolean>;
  getOrderStatus(orderId: string): Promise<string>;
}

const BROKER_ASSET_MAP: Record<string, string> = {
  CRYPTO: 'alpaca',
  FOREX: 'oanda',
  INDICES: 'alpaca',
};

export class BrokerRouter {
  private adapters: Map<string, BrokerAdapter> = new Map();

  registerAdapter(name: string, adapter: BrokerAdapter): void {
    this.adapters.set(name.toLowerCase(), adapter);
    logger.info(`[BrokerRouter] Registered adapter: ${name}`);
  }

  getBrokerForAsset(assetClass: string): string {
    return BROKER_ASSET_MAP[assetClass] || 'alpaca';
  }

  async placeOrder(assetClass: string, order: BrokerOrder): Promise<BrokerTicket> {
    const brokerName = this.getBrokerForAsset(assetClass);
    const adapter = this.adapters.get(brokerName);

    const isPaper = process.env.EXECUTION_MODE !== 'live' || !process.env.LIVE_TRADING_SECRET;

    if (!adapter) {
      logger.warn(`[BrokerRouter] No adapter for ${brokerName} — simulating paper trade`);
      return {
        brokerOrderId: `paper-${Date.now()}`,
        broker: brokerName,
        asset: order.asset,
        direction: order.direction,
        size: order.size,
        entryPrice: order.priceTarget,
        status: 'filled',
        paperTrade: true,
        message: `[PAPER] ${order.direction} ${order.size} ${order.asset} @ ${order.priceTarget || 'MARKET'}`,
      };
    }

    if (isPaper && adapter.name === 'alpaca') {
      logger.info(`[BrokerRouter] PAPER MODE — routing through Alpaca paper endpoint`);
    }

    try {
      const ticket = await adapter.placeOrder(order);
      logger.info(`[BrokerRouter] Order via ${brokerName}`, { ticketId: ticket.brokerOrderId, status: ticket.status });
      return { ...ticket, paperTrade: isPaper };
    } catch (error) {
      logger.error(`[BrokerRouter] ${brokerName} error`, { error });
      return {
        brokerOrderId: '',
        broker: brokerName,
        asset: order.asset,
        direction: order.direction,
        size: order.size,
        entryPrice: null,
        status: 'error',
        paperTrade: isPaper,
        message: error instanceof Error ? error.message : 'Broker error',
      };
    }
  }
}

export const brokerRouter = new BrokerRouter();