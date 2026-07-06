import { logger } from '@/lib/utils/logger';

export async function sendWhatsAppSignal(params: {
  to: string;
  asset: string;
  direction: string;
  entryZone: string;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  confidence: string;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    logger.warn('[WhatsApp] Twilio not configured');
    return { success: false, error: 'Twilio not configured' };
  }

  try {
    const body = new URLSearchParams({
      From: from,
      To: `whatsapp:+${params.to.replace(/[^0-9]/g, '')}`,
      Body: [
        `🚀 MIDAS AI SIGNAL 🚀`,
        ``,
        `${params.direction} — ${params.asset}`,
        `Zona: ${params.entryZone}`,
        `SL: ${params.stopLoss}`,
        `TP1: ${params.takeProfit1} | TP2: ${params.takeProfit2}`,
        `Confianza: ${params.confidence}`,
        ``,
        `— Midas AI Hedge Fund`,
      ].join('\n'),
    });

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Twilio API error: ${response.status} — ${errorText}`);
    }

    const result = await response.json();
    logger.info('[WhatsApp] Signal sent', { to: params.to, sid: result.sid });
    return { success: true, messageId: result.sid };
  } catch (error) {
    logger.error('[WhatsApp] Failed', { error });
    return { success: false, error: error instanceof Error ? error.message : 'Twilio error' };
  }
}