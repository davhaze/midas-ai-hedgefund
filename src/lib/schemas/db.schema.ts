export interface Profile {
  id: string;
  role: 'admin' | 'analyst' | 'subscriber';
  full_name: string | null;
  subscription_tier: 'basic' | 'pro' | 'institutional' | null;
  stripe_customer_id: string | null;
  whatsapp_number: string | null;
  telegram_chat_id: string | null;
  created_at: string;
}

export interface MidasSignal {
  id: string;
  asset: string;
  direction: 'LONG' | 'SHORT';
  timeframe: string;
  trend_primary: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | null;
  liquidity_inflection: number | null;
  std_deviation_price: number | null;
  institutional_volume: number | null;
  confidence_score: number | null;
  raw_payload: Record<string, unknown> | null;
  received_at: string;
}

export interface PipelineTransaction {
  id: string;
  signal_id: string | null;
  transaction_payload: Record<string, unknown>;
  current_stage: string;
  status: 'processing' | 'approved' | 'rejected' | 'executed' | 'error';
  risk_signature: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExecutionTicket {
  id: string;
  transaction_id: string | null;
  broker: string;
  broker_order_id: string | null;
  asset: string;
  direction: string;
  size: number;
  entry_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  status: 'pending' | 'filled' | 'partial' | 'cancelled' | 'error';
  paper_trade: boolean;
  created_at: string;
}

export interface RoomSignal {
  id: string;
  signal_id: string | null;
  asset: string;
  direction: string;
  entry_zone_low: number;
  entry_zone_high: number;
  stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;
  confidence: 'A' | 'B' | 'C';
  analysis_summary: string | null;
  published_at: string;
  delivered_whatsapp: boolean;
  delivered_telegram: boolean;
}

export interface SignalDelivery {
  id: string;
  room_signal_id: string;
  subscriber_id: string;
  channel: 'whatsapp' | 'telegram' | 'portal';
  delivered_at: string;
  status: 'sent' | 'failed';
}