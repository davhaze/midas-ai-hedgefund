import Stripe from 'stripe';
import { logger } from '@/lib/utils/logger';
import { supabaseAdmin } from '@/lib/supabase/server';

export type StripeEventType =
  | 'checkout.session.completed'
  | 'customer.subscription.updated'
  | 'customer.subscription.deleted'
  | 'invoice.payment_succeeded'
  | 'invoice.payment_failed';

export interface StripeWebhookResult {
  processed: boolean;
  eventType: string;
  action: string;
  details?: Record<string, unknown>;
}

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY not configured');
  return new Stripe(key, { apiVersion: '2026-06-24.dahlia' });
}

export async function handleStripeWebhook(
  rawBody: string,
  signature: string
): Promise<StripeWebhookResult> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    logger.warn('[Stripe] Webhook secret not configured');
    return { processed: false, eventType: 'unknown', action: 'skipped' };
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch (error) {
    logger.error('[Stripe] Webhook signature verification failed', { error });
    throw new Error('Invalid Stripe webhook signature');
  }

  logger.info('[Stripe] Webhook received', { type: event.type, id: event.id });

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const customerEmail = session.customer_details?.email;
      const subscriptionId = session.subscription as string;
      const customerId = session.customer as string;

      if (customerEmail) {
        await supabaseAdmin.from('profiles').upsert({
          email: customerEmail,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          subscription_status: 'active',
          subscription_tier: session.metadata?.tier || 'standard',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'email' });
      }

      return {
        processed: true,
        eventType: event.type,
        action: 'subscription_created',
        details: { customerEmail, subscriptionId, tier: session.metadata?.tier || 'standard' },
      };
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      const status = subscription.status;
      const items = subscription.items.data[0];
      const tier = items?.price?.metadata?.tier || 'standard';

      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('email')
        .eq('stripe_customer_id', subscription.customer as string)
        .limit(1);

      if (profiles && profiles.length > 0) {
        await supabaseAdmin
          .from('profiles')
          .update({
            subscription_status: status === 'active' ? 'active' : status === 'past_due' ? 'past_due' : 'inactive',
            subscription_tier: tier,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', subscription.customer as string);
      }

      return {
        processed: true,
        eventType: event.type,
        action: 'subscription_updated',
        details: { status, tier },
      };
    }

    case 'customer.subscription.deleted': {
      const deletedSub = event.data.object as Stripe.Subscription;
      await supabaseAdmin
        .from('profiles')
        .update({
          subscription_status: 'cancelled',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_customer_id', deletedSub.customer as string);

      return {
        processed: true,
        eventType: event.type,
        action: 'subscription_cancelled',
      };
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice;
      return {
        processed: true,
        eventType: event.type,
        action: 'payment_received',
        details: { amount: invoice.amount_paid, currency: invoice.currency },
      };
    }

    case 'invoice.payment_failed': {
      const failedInvoice = event.data.object as Stripe.Invoice;
      logger.warn('[Stripe] Payment failed', { invoiceId: failedInvoice.id, customer: failedInvoice.customer });

      await supabaseAdmin
        .from('profiles')
        .update({ subscription_status: 'past_due', updated_at: new Date().toISOString() })
        .eq('stripe_customer_id', failedInvoice.customer as string);

      return {
        processed: true,
        eventType: event.type,
        action: 'payment_failed',
        details: { invoiceId: failedInvoice.id },
      };
    }

    default:
      logger.info('[Stripe] Unhandled event type', { type: event.type });
      return { processed: false, eventType: event.type, action: 'unhandled' };
  }
}
