import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '';

if (!stripeSecretKey) {
  throw new Error('Missing STRIPE_SECRET_KEY environment variable');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2024-11-20.acacia',
  typescript: true,
});

export const stripeService = {
  // Create or retrieve Stripe customer
  async createOrGetCustomer(userId: string, email: string, name: string): Promise<string> {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        userId,
      },
    });

    return customer.id;
  },

  // Create subscription for a creator
  async createSubscription(
    customerId: string,
    priceId: string,
    metadata: {
      subscriberId: string;
      creatorId: string;
      tier: string;
    }
  ): Promise<Stripe.Subscription> {
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: 'default_incomplete',
      payment_settings: {
        save_default_payment_method: 'on_subscription',
      },
      expand: ['latest_invoice.payment_intent'],
      metadata,
    });

    return subscription;
  },

  // Cancel subscription
  async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    const subscription = await stripe.subscriptions.cancel(subscriptionId);
    return subscription;
  },

  // Create price for creator subscription tier
  async createPrice(
    amount: number,
    currency: string = 'usd',
    creatorId: string,
    tier: string
  ): Promise<Stripe.Price> {
    const price = await stripe.prices.create({
      unit_amount: Math.round(amount * 100), // Convert to cents
      currency,
      recurring: {
        interval: 'month',
      },
      metadata: {
        creatorId,
        tier,
      },
    });

    return price;
  },

  // Create payment intent for tips
  async createPaymentIntent(
    amount: number,
    currency: string = 'usd',
    metadata: {
      fromUserId: string;
      toUserId: string;
      tipId: string;
    },
    destinationAccountId?: string
  ): Promise<Stripe.PaymentIntent> {
    const paymentIntentData: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata,
      automatic_payment_methods: {
        enabled: true,
      },
    };

    // If creator has connected account, use transfer
    if (destinationAccountId) {
      paymentIntentData.transfer_data = {
        destination: destinationAccountId,
      };
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);
    return paymentIntent;
  },

  // Create connected account for creators
  async createConnectedAccount(
    email: string,
    metadata: { userId: string }
  ): Promise<Stripe.Account> {
    const account = await stripe.accounts.create({
      type: 'express',
      email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      metadata,
    });

    return account;
  },

  // Create account link for onboarding
  async createAccountLink(
    accountId: string,
    refreshUrl: string,
    returnUrl: string
  ): Promise<Stripe.AccountLink> {
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding',
    });

    return accountLink;
  },

  // Get account details
  async getAccount(accountId: string): Promise<Stripe.Account> {
    const account = await stripe.accounts.retrieve(accountId);
    return account;
  },

  // Create checkout session for subscription
  async createCheckoutSession(
    customerId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string,
    metadata: {
      subscriberId: string;
      creatorId: string;
      tier: string;
    }
  ): Promise<Stripe.Checkout.Session> {
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata,
    });

    return session;
  },

  // Retrieve subscription
  async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription;
  },

  // Update subscription
  async updateSubscription(
    subscriptionId: string,
    updates: Stripe.SubscriptionUpdateParams
  ): Promise<Stripe.Subscription> {
    const subscription = await stripe.subscriptions.update(subscriptionId, updates);
    return subscription;
  },

  // Construct webhook event
  constructWebhookEvent(
    payload: string | Buffer,
    signature: string,
    webhookSecret: string
  ): Stripe.Event {
    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  },
};

export default stripeService;
