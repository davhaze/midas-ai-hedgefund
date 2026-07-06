import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { logger } from '@/lib/utils/logger';

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 500 });
    }

    const stripe = new Stripe(key, { apiVersion: '2026-06-24.dahlia' });
    const body = await request.json();
    const { priceId, customerEmail, successUrl, cancelUrl } = body;

    if (!priceId || !successUrl || !cancelUrl) {
      return NextResponse.json({ error: 'Missing required fields: priceId, successUrl, cancelUrl' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: customerEmail,
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        tier: body.tier || 'standard',
      },
    });

    logger.info('[API/stripe] Checkout session created', { sessionId: session.id, timeMs: Date.now() - startTime });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    logger.error('[API/stripe] Checkout error', { error });
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
