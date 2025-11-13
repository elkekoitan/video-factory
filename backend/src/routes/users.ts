import { Router, Response } from 'express';
import db from '../database/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { formatUser } from '../utils/helpers';
import { body, validationResult } from 'express-validator';

const router = Router();

// Get user by username
router.get('/:username', (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get stats
    const stats = {
      followers: (db.prepare('SELECT COUNT(*) as count FROM follows WHERE followingId = ?').get(user.id) as any).count,
      following: (db.prepare('SELECT COUNT(*) as count FROM follows WHERE followerId = ?').get(user.id) as any).count,
      posts: (db.prepare('SELECT COUNT(*) as count FROM posts WHERE userId = ?').get(user.id) as any).count,
    };

    // Check if current user is following
    let isFollowing = false;
    if (req.userId) {
      const follow = db.prepare('SELECT id FROM follows WHERE followerId = ? AND followingId = ?')
        .get(req.userId, user.id) as any;
      isFollowing = !!follow;
    }

    res.json({
      ...formatUser(user),
      stats,
      isFollowing
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update profile
router.put('/profile', authenticate,
  body('displayName').optional().trim().isLength({ min: 1, max: 50 }),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('subscriptionPrice').optional().isFloat({ min: 0 }),
  (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { displayName, bio, subscriptionPrice } = req.body;
      const updates: string[] = [];
      const values: any[] = [];

      if (displayName !== undefined) {
        updates.push('displayName = ?');
        values.push(displayName);
      }
      if (bio !== undefined) {
        updates.push('bio = ?');
        values.push(bio);
      }
      if (subscriptionPrice !== undefined) {
        updates.push('subscriptionPrice = ?');
        values.push(subscriptionPrice);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(req.userId);

      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as any;
      res.json(formatUser(user));
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Follow user
router.post('/:username/follow', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const targetUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (targetUser.id === req.userId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    // Check if already following
    const existing = db.prepare('SELECT id FROM follows WHERE followerId = ? AND followingId = ?')
      .get(req.userId, targetUser.id) as any;

    if (existing) {
      return res.status(400).json({ error: 'Already following' });
    }

    db.prepare('INSERT INTO follows (followerId, followingId) VALUES (?, ?)').run(req.userId, targetUser.id);

    // Update counts
    db.prepare('UPDATE users SET followersCount = followersCount + 1 WHERE id = ?').run(targetUser.id);
    db.prepare('UPDATE users SET followingCount = followingCount + 1 WHERE id = ?').run(req.userId);

    res.json({ message: 'Successfully followed' });
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Unfollow user
router.delete('/:username/follow', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const targetUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;

    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const result = db.prepare('DELETE FROM follows WHERE followerId = ? AND followingId = ?')
      .run(req.userId, targetUser.id);

    if (result.changes === 0) {
      return res.status(400).json({ error: 'Not following' });
    }

    // Update counts
    db.prepare('UPDATE users SET followersCount = followersCount - 1 WHERE id = ?').run(targetUser.id);
    db.prepare('UPDATE users SET followingCount = followingCount - 1 WHERE id = ?').run(req.userId);

    res.json({ message: 'Successfully unfollowed' });
  } catch (error) {
    console.error('Unfollow error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's followers
router.get('/:username/followers', (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const user = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const followers = db.prepare(`
      SELECT u.* FROM users u
      INNER JOIN follows f ON f.followerId = u.id
      WHERE f.followingId = ?
      ORDER BY f.createdAt DESC
      LIMIT 50
    `).all(user.id) as any;

    res.json(followers.map(formatUser));
  } catch (error) {
    console.error('Get followers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's following
router.get('/:username/following', (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const user = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const following = db.prepare(`
      SELECT u.* FROM users u
      INNER JOIN follows f ON f.followingId = u.id
      WHERE f.followerId = ?
      ORDER BY f.createdAt DESC
      LIMIT 50
    `).all(user.id) as any;

    res.json(following.map(formatUser));
  } catch (error) {
    console.error('Get following error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search users
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const { q, type } = req.query;
    let query = 'SELECT * FROM users';
    const params: any[] = [];

    if (q) {
      query += ' WHERE username LIKE ? OR displayName LIKE ?';
      params.push(`%${q}%`, `%${q}%`);
    }

    if (type === 'creators') {
      query += q ? ' AND isCreator = 1' : ' WHERE isCreator = 1';
    }

    query += ' ORDER BY followersCount DESC LIMIT 20';

    const users = db.prepare(query).all(...params) as any;
    res.json(users.map(formatUser));
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
