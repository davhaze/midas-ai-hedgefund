import { NextRequest, NextResponse } from 'next/server';
import { handleStripeWebhook } from '@/lib/stripe/webhook-handler';
import { logger } from '@/lib/utils/logger';

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const rawBody = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
    }

    const result = await handleStripeWebhook(rawBody, signature);

    logger.info('[API/stripe] Webhook processed', {
      eventType: result.eventType,
      action: result.action,
      timeMs: Date.now() - startTime,
    });

    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Stripe webhook error';
    logger.error('[API/stripe] Webhook error', { error: msg });
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
