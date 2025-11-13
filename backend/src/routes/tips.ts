import { Router, Response } from 'express';
import db from '../database/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { body, validationResult } from 'express-validator';

const router = Router();

// Send tip
router.post('/', authenticate,
  body('toUsername').trim().notEmpty(),
  body('amount').isFloat({ min: 1, max: 10000 }),
  body('message').optional().trim().isLength({ max: 500 }),
  (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { toUsername, amount, message } = req.body;

      const toUser = db.prepare('SELECT id FROM users WHERE username = ?').get(toUsername) as any;
      if (!toUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (toUser.id === req.userId) {
        return res.status(400).json({ error: 'Cannot tip yourself' });
      }

      const result = db.prepare(`
        INSERT INTO tips (fromUserId, toUserId, amount, message)
        VALUES (?, ?, ?, ?)
      `).run(req.userId, toUser.id, amount, message || null);

      // Update recipient's earnings
      db.prepare('UPDATE users SET totalEarnings = totalEarnings + ? WHERE id = ?').run(amount, toUser.id);

      const tip = db.prepare(`
        SELECT t.*,
               u1.username as fromUsername, u1.displayName as fromDisplayName,
               u2.username as toUsername, u2.displayName as toDisplayName
        FROM tips t
        INNER JOIN users u1 ON t.fromUserId = u1.id
        INNER JOIN users u2 ON t.toUserId = u2.id
        WHERE t.id = ?
      `).get(result.lastInsertRowid) as any;

      res.status(201).json(tip);
    } catch (error) {
      console.error('Send tip error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get received tips
router.get('/received', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tips = db.prepare(`
      SELECT t.*, u.username as fromUsername, u.displayName as fromDisplayName, u.avatar as fromAvatar
      FROM tips t
      INNER JOIN users u ON t.fromUserId = u.id
      WHERE t.toUserId = ?
      ORDER BY t.createdAt DESC
      LIMIT 50
    `).all(req.userId) as any;

    const total = db.prepare('SELECT SUM(amount) as total FROM tips WHERE toUserId = ?').get(req.userId) as any;

    res.json({
      tips,
      total: total.total || 0
    });
  } catch (error) {
    console.error('Get received tips error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get sent tips
router.get('/sent', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tips = db.prepare(`
      SELECT t.*, u.username as toUsername, u.displayName as toDisplayName, u.avatar as toAvatar
      FROM tips t
      INNER JOIN users u ON t.toUserId = u.id
      WHERE t.fromUserId = ?
      ORDER BY t.createdAt DESC
      LIMIT 50
    `).all(req.userId) as any;

    const total = db.prepare('SELECT SUM(amount) as total FROM tips WHERE fromUserId = ?').get(req.userId) as any;

    res.json({
      tips,
      total: total.total || 0
    });
  } catch (error) {
    console.error('Get sent tips error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
