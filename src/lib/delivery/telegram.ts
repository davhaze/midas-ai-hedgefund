import { logger } from '@/lib/utils/logger';

export async function sendTelegramSignal(params: {
  chatId: string;
  asset: string;
  direction: string;
  entryZone: string;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  confidence: string;
}): Promise<{ success: boolean; messageId?: number; error?: string }> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  if (!botToken) {
    logger.warn('[Telegram] Bot token not configured');
    return { success: false, error: 'Telegram not configured' };
  }

  const directionEmoji = params.direction === 'LONG' ? '🟢' : '🔴';

  try {
    const text = [
      `${directionEmoji} *MIDAS AI SIGNAL* ${directionEmoji}`,
      ``,
      `*${params.direction}* — ${params.asset}`,
      `📊 Zona de entrada: \`${params.entryZone}\``,
      `🛑 Stop Loss: \`${params.stopLoss}\``,
      `✅ TP1: \`${params.takeProfit1}\``,
      `✅ TP2: \`${params.takeProfit2}\``,
      `⭐ Confianza: ${params.confidence}`,
      ``,
      `#MidasAI #${params.asset} #${params.direction}`,
    ].join('\n');

    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: params.chatId,
          text,
          parse_mode: 'Markdown',
          disable_web_page_preview: true,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Telegram API error: ${response.status} — ${errorText}`);
    }

    const result = await response.json();
    logger.info('[Telegram] Signal sent', { chatId: params.chatId, messageId: result.result?.message_id });
    return { success: true, messageId: result.result?.message_id };
  } catch (error) {
    logger.error('[Telegram] Failed', { error });
    return { success: false, error: error instanceof Error ? error.message : 'Telegram error' };
  }
}