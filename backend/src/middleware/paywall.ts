import { Request, Response, NextFunction } from 'express';
import { db } from '../database/supabase';

// Middleware to check if user has access to exclusive content
export async function checkContentAccess(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;
    const { postId } = req.params;

    if (!postId) {
      return res.status(400).json({ error: 'Post ID is required' });
    }

    // Get post details
    const post = await db.getPost(postId);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // If post is not exclusive, allow access
    if (!post.is_exclusive) {
      return next();
    }

    // If user is not authenticated, deny access
    if (!userId) {
      return res.status(401).json({
        error: 'Authentication required',
        paywall: true,
        message: 'This is exclusive content. Please subscribe to view.',
      });
    }

    // If user is the creator, allow access
    if (post.user_id === userId) {
      return next();
    }

    // Check if user has active subscription
    const subscription = await db.getSubscription(userId, post.user_id);

    if (!subscription || !subscription.is_active) {
      return res.status(403).json({
        error: 'Subscription required',
        paywall: true,
        message: 'This is exclusive content. Subscribe to this creator to view.',
        creatorId: post.user_id,
      });
    }

    // Check if subscription has expired
    const now = new Date();
    const endDate = new Date(subscription.end_date);

    if (endDate < now) {
      return res.status(403).json({
        error: 'Subscription expired',
        paywall: true,
        message: 'Your subscription has expired. Please renew to continue accessing exclusive content.',
        creatorId: post.user_id,
      });
    }

    // User has access
    next();
  } catch (error: any) {
    console.error('Paywall check error:', error);
    res.status(500).json({ error: 'Failed to check content access' });
  }
}

// Middleware to check subscription status for a creator
export async function checkSubscriptionStatus(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;
    const { creatorId } = req.params;

    if (!userId) {
      req.subscriptionStatus = {
        subscribed: false,
        subscription: null,
      };
      return next();
    }

    if (!creatorId) {
      return res.status(400).json({ error: 'Creator ID is required' });
    }

    // Check if user has active subscription
    const subscription = await db.getSubscription(userId, creatorId);

    if (!subscription) {
      req.subscriptionStatus = {
        subscribed: false,
        subscription: null,
      };
      return next();
    }

    // Check if subscription has expired
    const now = new Date();
    const endDate = new Date(subscription.end_date);

    if (endDate < now || !subscription.is_active) {
      req.subscriptionStatus = {
        subscribed: false,
        subscription: subscription,
        expired: true,
      };
      return next();
    }

    req.subscriptionStatus = {
      subscribed: true,
      subscription: subscription,
      tier: subscription.tier,
    };

    next();
  } catch (error: any) {
    console.error('Subscription status check error:', error);
    res.status(500).json({ error: 'Failed to check subscription status' });
  }
}

// Middleware to filter exclusive posts based on subscription
export async function filterExclusivePosts(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user?.id;

    // Store user's subscriptions in request for later use
    if (userId) {
      const subscriptions = await db.getUserSubscriptions(userId);
      req.userSubscriptions = subscriptions;
    } else {
      req.userSubscriptions = [];
    }

    next();
  } catch (error: any) {
    console.error('Filter exclusive posts error:', error);
    res.status(500).json({ error: 'Failed to filter posts' });
  }
}

// Helper function to check if user can view post
export async function canViewPost(userId: string | undefined, post: any): Promise<boolean> {
  // Public posts are always viewable
  if (!post.is_exclusive) {
    return true;
  }

  // Not authenticated users cannot view exclusive posts
  if (!userId) {
    return false;
  }

  // Creator can always view their own posts
  if (post.user_id === userId) {
    return true;
  }

  // Check subscription
  const subscription = await db.getSubscription(userId, post.user_id);

  if (!subscription || !subscription.is_active) {
    return false;
  }

  // Check expiration
  const now = new Date();
  const endDate = new Date(subscription.end_date);

  return endDate >= now;
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      subscriptionStatus?: {
        subscribed: boolean;
        subscription: any;
        tier?: string;
        expired?: boolean;
      };
      userSubscriptions?: any[];
    }
  }
}

export default {
  checkContentAccess,
  checkSubscriptionStatus,
  filterExclusivePosts,
  canViewPost,
};
