import { Router, Request, Response } from 'express';
import { stripeService } from '../services/stripe';
import { db, supabase } from '../database/supabase';
import Stripe from 'stripe';

const router = Router();

// Stripe webhook endpoint
router.post(
  '/stripe',
  async (req: Request, res: Response) => {
    const signature = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

    if (!webhookSecret) {
      console.error('Missing STRIPE_WEBHOOK_SECRET');
      return res.status(500).json({ error: 'Webhook secret not configured' });
    }

    let event: Stripe.Event;

    try {
      // Verify webhook signature and construct event
      event = stripeService.constructWebhookEvent(
        req.body,
        signature,
        webhookSecret
      );
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ error: 'Webhook signature verification failed' });
    }

    console.log('Stripe webhook event:', event.type);

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          await handleCheckoutSessionCompleted(session);
          break;
        }

        case 'customer.subscription.created': {
          const subscription = event.data.object as Stripe.Subscription;
          await handleSubscriptionCreated(subscription);
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          await handleSubscriptionUpdated(subscription);
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          await handleSubscriptionDeleted(subscription);
          break;
        }

        case 'payment_intent.succeeded': {
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          await handlePaymentIntentSucceeded(paymentIntent);
          break;
        }

        case 'payment_intent.payment_failed': {
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          await handlePaymentIntentFailed(paymentIntent);
          break;
        }

        case 'invoice.payment_succeeded': {
          const invoice = event.data.object as Stripe.Invoice;
          await handleInvoicePaymentSucceeded(invoice);
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          await handleInvoicePaymentFailed(invoice);
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ error: 'Webhook handler failed' });
    }
  }
);

// Handler functions
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const metadata = session.metadata;
  if (!metadata) return;

  const { subscriberId, creatorId, tier } = metadata;

  if (session.mode === 'subscription' && session.subscription) {
    const subscription = await stripeService.getSubscription(session.subscription as string);

    // Calculate end date (1 month from now)
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    // Create or update subscription in database
    const { data: existingSub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('subscriber_id', subscriberId)
      .eq('creator_id', creatorId)
      .single();

    if (existingSub) {
      await db.updateSubscription(existingSub.id, {
        tier,
        price: (subscription.items.data[0].price.unit_amount || 0) / 100,
        is_active: true,
        stripe_subscription_id: subscription.id,
        stripe_price_id: subscription.items.data[0].price.id,
        end_date: endDate.toISOString(),
      });
    } else {
      await db.createSubscription({
        subscriber_id: subscriberId,
        creator_id: creatorId,
        tier,
        price: (subscription.items.data[0].price.unit_amount || 0) / 100,
        is_active: true,
        stripe_subscription_id: subscription.id,
        stripe_price_id: subscription.items.data[0].price.id,
        end_date: endDate.toISOString(),
      });
    }

    console.log('Subscription created/updated for:', subscriberId);
  }
}

async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
  console.log('Subscription created:', subscription.id);
  // Additional handling if needed
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  // Find subscription in database by Stripe subscription ID
  const { data: dbSubscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (dbSubscription) {
    const isActive = subscription.status === 'active' || subscription.status === 'trialing';

    await db.updateSubscription(dbSubscription.id, {
      is_active: isActive,
    });

    console.log('Subscription updated:', subscription.id, 'Status:', subscription.status);
  }
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  // Find subscription in database
  const { data: dbSubscription } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('stripe_subscription_id', subscription.id)
    .single();

  if (dbSubscription) {
    await db.updateSubscription(dbSubscription.id, {
      is_active: false,
    });

    console.log('Subscription deleted:', subscription.id);
  }
}

async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const metadata = paymentIntent.metadata;
  if (!metadata || !metadata.tipId) return;

  const { tipId, toUserId } = metadata;
  const amount = paymentIntent.amount / 100;

  // Update tip status
  await db.updateTip(tipId, {
    status: 'succeeded',
  });

  // Update creator's total earnings
  const creator = await db.getUser(toUserId);
  if (creator) {
    await db.updateUser(toUserId, {
      total_earnings: (creator.total_earnings || 0) + amount,
    });
  }

  console.log('Tip payment succeeded:', tipId, 'Amount:', amount);
}

async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const metadata = paymentIntent.metadata;
  if (!metadata || !metadata.tipId) return;

  const { tipId } = metadata;

  // Update tip status
  await db.updateTip(tipId, {
    status: 'failed',
  });

  console.log('Tip payment failed:', tipId);
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  console.log('Invoice payment succeeded:', invoice.id);

  if (invoice.subscription) {
    const subscription = await stripeService.getSubscription(invoice.subscription as string);

    // Find subscription in database
    const { data: dbSubscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('stripe_subscription_id', subscription.id)
      .single();

    if (dbSubscription) {
      // Extend subscription end date
      const endDate = new Date(dbSubscription.end_date);
      endDate.setMonth(endDate.getMonth() + 1);

      await db.updateSubscription(dbSubscription.id, {
        end_date: endDate.toISOString(),
        is_active: true,
      });

      // Update creator earnings
      const amount = invoice.amount_paid / 100;
      const creator = await db.getUser(dbSubscription.creator_id);
      if (creator) {
        await db.updateUser(dbSubscription.creator_id, {
          total_earnings: (creator.total_earnings || 0) + amount,
        });
      }
    }
  }
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  console.log('Invoice payment failed:', invoice.id);

  // Optionally notify the user or handle failed payment
}

export default router;
