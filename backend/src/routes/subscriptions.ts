import { Router, Response } from 'express';
import db from '../database/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { body, validationResult } from 'express-validator';
import { calculateSubscriptionEndDate } from '../utils/helpers';

const router = Router();

// Subscribe to creator
router.post('/', authenticate,
  body('creatorUsername').trim().notEmpty(),
  body('tier').isIn(['bronze', 'silver', 'gold']),
  body('months').optional().isInt({ min: 1, max: 12 }),
  (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { creatorUsername, tier, months = 1 } = req.body;

      // Get creator
      const creator = db.prepare('SELECT * FROM users WHERE username = ? AND isCreator = 1').get(creatorUsername) as any;
      if (!creator) {
        return res.status(404).json({ error: 'Creator not found' });
      }

      if (creator.id === req.userId) {
        return res.status(400).json({ error: 'Cannot subscribe to yourself' });
      }

      // Check if already subscribed
      const existing = db.prepare(`
        SELECT id FROM subscriptions
        WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
      `).get(req.userId, creator.id) as any;

      if (existing) {
        return res.status(400).json({ error: 'Already subscribed' });
      }

      // Calculate price based on tier
      const tierMultipliers = { bronze: 1, silver: 2, gold: 3 };
      const basePrice = creator.subscriptionPrice || 9.99;
      const price = basePrice * tierMultipliers[tier as keyof typeof tierMultipliers] * months;

      const endDate = calculateSubscriptionEndDate(months);

      // Create subscription
      const result = db.prepare(`
        INSERT INTO subscriptions (subscriberId, creatorId, tier, price, endDate)
        VALUES (?, ?, ?, ?, ?)
      `).run(req.userId, creator.id, tier, price, endDate);

      // Update creator's earnings
      db.prepare('UPDATE users SET totalEarnings = totalEarnings + ? WHERE id = ?').run(price, creator.id);

      const subscription = db.prepare(`
        SELECT s.*, u.username as creatorUsername, u.displayName as creatorName
        FROM subscriptions s
        INNER JOIN users u ON s.creatorId = u.id
        WHERE s.id = ?
      `).get(result.lastInsertRowid) as any;

      res.status(201).json(subscription);
    } catch (error) {
      console.error('Subscribe error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get user's subscriptions
router.get('/my', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const subscriptions = db.prepare(`
      SELECT s.*, u.username as creatorUsername, u.displayName as creatorName, u.avatar as creatorAvatar
      FROM subscriptions s
      INNER JOIN users u ON s.creatorId = u.id
      WHERE s.subscriberId = ?
      ORDER BY s.createdAt DESC
    `).all(req.userId) as any;

    res.json(subscriptions);
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get creator's subscribers
router.get('/subscribers', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const subscribers = db.prepare(`
      SELECT s.*, u.username as subscriberUsername, u.displayName as subscriberName, u.avatar as subscriberAvatar
      FROM subscriptions s
      INNER JOIN users u ON s.subscriberId = u.id
      WHERE s.creatorId = ? AND s.isActive = 1
      ORDER BY s.createdAt DESC
    `).all(req.userId) as any;

    res.json(subscribers);
  } catch (error) {
    console.error('Get subscribers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Cancel subscription
router.delete('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const subscription = db.prepare('SELECT * FROM subscriptions WHERE id = ? AND subscriberId = ?')
      .get(id, req.userId) as any;

    if (!subscription) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    db.prepare('UPDATE subscriptions SET isActive = 0 WHERE id = ?').run(id);

    res.json({ message: 'Subscription cancelled' });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check subscription status
router.get('/check/:creatorUsername', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { creatorUsername } = req.params;
    const creator = db.prepare('SELECT id FROM users WHERE username = ?').get(creatorUsername) as any;

    if (!creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    const subscription = db.prepare(`
      SELECT * FROM subscriptions
      WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
    `).get(req.userId, creator.id) as any;

    res.json({
      isSubscribed: !!subscription,
      subscription: subscription || null
    });
  } catch (error) {
    console.error('Check subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
