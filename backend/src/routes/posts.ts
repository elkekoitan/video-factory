import { Router, Response } from 'express';
import db from '../database/db';
import { authenticate, AuthRequest, optionalAuth } from '../middleware/auth';
import { body, validationResult } from 'express-validator';

const router = Router();

// Create post
router.post('/', authenticate,
  body('content').trim().isLength({ min: 1, max: 5000 }),
  body('isExclusive').optional().isBoolean(),
  body('price').optional().isFloat({ min: 0 }),
  (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { content, mediaUrl, mediaType, isExclusive, price } = req.body;

      const result = db.prepare(`
        INSERT INTO posts (userId, content, mediaUrl, mediaType, isExclusive, price)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(req.userId, content, mediaUrl || null, mediaType || null, isExclusive ? 1 : 0, price || null);

      // Update user's posts count
      db.prepare('UPDATE users SET postsCount = postsCount + 1 WHERE id = ?').run(req.userId);

      const post = db.prepare(`
        SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
        FROM posts p
        INNER JOIN users u ON p.userId = u.id
        WHERE p.id = ?
      `).get(result.lastInsertRowid) as any;

      res.status(201).json(post);
    } catch (error) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get feed (posts from followed users)
router.get('/feed', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.userId IN (
        SELECT followingId FROM follows WHERE followerId = ?
      ) OR p.userId = ?
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(req.userId, req.userId, limit, offset) as any;

    res.json(posts);
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get explore posts (all public posts)
router.get('/explore', optionalAuth, (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.isExclusive = 0
      ORDER BY p.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset) as any;

    res.json(posts);
  } catch (error) {
    console.error('Get explore error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get post by ID
router.get('/:id', optionalAuth, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const post = db.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.id = ?
    `).get(id) as any;

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if user can access exclusive content
    if (post.isExclusive && post.userId !== req.userId) {
      if (!req.userId) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const subscription = db.prepare(`
        SELECT id FROM subscriptions
        WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
      `).get(req.userId, post.userId) as any;

      if (!subscription) {
        return res.status(403).json({ error: 'Subscription required' });
      }
    }

    // Check if current user liked
    if (req.userId) {
      const like = db.prepare('SELECT id FROM likes WHERE postId = ? AND userId = ?').get(id, req.userId) as any;
      post.isLiked = !!like;
    }

    res.json(post);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user posts
router.get('/user/:username', optionalAuth, (req: AuthRequest, res: Response) => {
  try {
    const { username } = req.params;
    const user = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check subscription for exclusive content
    let canSeeExclusive = false;
    if (req.userId) {
      if (req.userId === user.id) {
        canSeeExclusive = true;
      } else {
        const subscription = db.prepare(`
          SELECT id FROM subscriptions
          WHERE subscriberId = ? AND creatorId = ? AND isActive = 1
        `).get(req.userId, user.id) as any;
        canSeeExclusive = !!subscription;
      }
    }

    const posts = db.prepare(`
      SELECT p.*, u.username, u.displayName, u.avatar, u.isVerified
      FROM posts p
      INNER JOIN users u ON p.userId = u.id
      WHERE p.userId = ? ${!canSeeExclusive ? 'AND p.isExclusive = 0' : ''}
      ORDER BY p.createdAt DESC
      LIMIT 50
    `).all(user.id) as any;

    res.json(posts);
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Like post
router.post('/:id/like', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id) as any;
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if already liked
    const existing = db.prepare('SELECT id FROM likes WHERE postId = ? AND userId = ?').get(id, req.userId) as any;
    if (existing) {
      return res.status(400).json({ error: 'Already liked' });
    }

    db.prepare('INSERT INTO likes (postId, userId) VALUES (?, ?)').run(id, req.userId);
    db.prepare('UPDATE posts SET likesCount = likesCount + 1 WHERE id = ?').run(id);

    res.json({ message: 'Post liked' });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Unlike post
router.delete('/:id/like', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = db.prepare('DELETE FROM likes WHERE postId = ? AND userId = ?').run(id, req.userId);

    if (result.changes === 0) {
      return res.status(400).json({ error: 'Not liked' });
    }

    db.prepare('UPDATE posts SET likesCount = likesCount - 1 WHERE id = ?').run(id);

    res.json({ message: 'Post unliked' });
  } catch (error) {
    console.error('Unlike post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Comment on post
router.post('/:id/comments', authenticate,
  body('content').trim().isLength({ min: 1, max: 1000 }),
  (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { content } = req.body;

      const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id) as any;
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const result = db.prepare(`
        INSERT INTO comments (postId, userId, content) VALUES (?, ?, ?)
      `).run(id, req.userId, content);

      db.prepare('UPDATE posts SET commentsCount = commentsCount + 1 WHERE id = ?').run(id);

      const comment = db.prepare(`
        SELECT c.*, u.username, u.displayName, u.avatar
        FROM comments c
        INNER JOIN users u ON c.userId = u.id
        WHERE c.id = ?
      `).get(result.lastInsertRowid) as any;

      res.status(201).json(comment);
    } catch (error) {
      console.error('Comment error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get post comments
router.get('/:id/comments', (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const comments = db.prepare(`
      SELECT c.*, u.username, u.displayName, u.avatar
      FROM comments c
      INNER JOIN users u ON c.userId = u.id
      WHERE c.postId = ?
      ORDER BY c.createdAt DESC
      LIMIT 100
    `).all(id) as any;

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete post
router.delete('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT userId FROM posts WHERE id = ?').get(id) as any;
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.userId !== req.userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    db.prepare('UPDATE users SET postsCount = postsCount - 1 WHERE id = ?').run(req.userId);

    res.json({ message: 'Post deleted' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
