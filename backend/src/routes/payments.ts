import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { stripeService } from '../services/stripe';
import { db } from '../database/supabase';

const router = Router();

// Create Stripe checkout session for subscription
router.post('/checkout/subscription', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { creatorId, tier, priceId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!creatorId || !tier || !priceId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get user details
    const user = await db.getUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create or get Stripe customer
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      customerId = await stripeService.createOrGetCustomer(
        userId,
        user.email,
        user.display_name
      );
      await db.updateUser(userId, { stripe_customer_id: customerId });
    }

    // Create checkout session
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const session = await stripeService.createCheckoutSession(
      customerId,
      priceId,
      `${frontendUrl}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      `${frontendUrl}/profile/${creatorId}`,
      {
        subscriberId: userId,
        creatorId,
        tier,
      }
    );

    res.json({ sessionId: session.id, url: session.url });
  } catch (error: any) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create payment intent for tip
router.post('/create-tip-intent', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { toUserId, amount, message } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!toUserId || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid request' });
    }

    // Get recipient user
    const recipient = await db.getUser(toUserId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient not found' });
    }

    // Create tip record
    const tip = await db.createTip({
      from_user_id: userId,
      to_user_id: toUserId,
      amount,
      message: message || null,
      status: 'pending',
    });

    // Create payment intent
    const paymentIntent = await stripeService.createPaymentIntent(
      amount,
      'usd',
      {
        fromUserId: userId,
        toUserId,
        tipId: tip.id,
      },
      recipient.stripe_account_id // Transfer to creator's connected account if available
    );

    // Update tip with payment intent ID
    await db.updateTip(tip.id, {
      stripe_payment_intent_id: paymentIntent.id,
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      tipId: tip.id,
    });
  } catch (error: any) {
    console.error('Tip intent error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Cancel subscription
router.post('/cancel-subscription', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { subscriptionId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get subscription from database
    const { data: subscription } = await db.supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .eq('subscriber_id', userId)
      .single();

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    // Cancel in Stripe
    if (subscription.stripe_subscription_id) {
      await stripeService.cancelSubscription(subscription.stripe_subscription_id);
    }

    // Update in database
    await db.updateSubscription(subscriptionId, {
      is_active: false,
    });

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error: any) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create connected account for creator
router.post('/create-connected-account', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await db.getUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.is_creator) {
      return res.status(403).json({ error: 'Only creators can create connected accounts' });
    }

    // Check if already has account
    if (user.stripe_account_id) {
      const account = await stripeService.getAccount(user.stripe_account_id);
      if (account.details_submitted) {
        return res.json({ accountId: user.stripe_account_id, onboarded: true });
      }
    }

    // Create new account
    const account = await stripeService.createConnectedAccount(user.email, {
      userId,
    });

    // Update user
    await db.updateUser(userId, {
      stripe_account_id: account.id,
    });

    // Create account link for onboarding
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const accountLink = await stripeService.createAccountLink(
      account.id,
      `${frontendUrl}/settings/payments`,
      `${frontendUrl}/settings/payments?onboarding=success`
    );

    res.json({
      accountId: account.id,
      onboardingUrl: accountLink.url,
    });
  } catch (error: any) {
    console.error('Connected account error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get connected account status
router.get('/connected-account-status', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await db.getUser(userId);
    if (!user || !user.stripe_account_id) {
      return res.json({ connected: false });
    }

    const account = await stripeService.getAccount(user.stripe_account_id);

    res.json({
      connected: true,
      accountId: account.id,
      detailsSubmitted: account.details_submitted,
      payoutsEnabled: account.payouts_enabled,
      chargesEnabled: account.charges_enabled,
    });
  } catch (error: any) {
    console.error('Account status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create price for creator's subscription tier
router.post('/create-subscription-price', authenticate, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { amount, tier } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await db.getUser(userId);
    if (!user || !user.is_creator) {
      return res.status(403).json({ error: 'Only creators can create prices' });
    }

    if (!amount || !tier || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount or tier' });
    }

    const price = await stripeService.createPrice(amount, 'usd', userId, tier);

    res.json({
      priceId: price.id,
      amount: price.unit_amount,
      tier,
    });
  } catch (error: any) {
    console.error('Create price error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
