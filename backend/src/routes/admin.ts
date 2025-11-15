import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';

const router = express.Router();

/**
 * Middleware to check if user is admin
 */
const isAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const userId = req.user!.userId;

  const user = db.prepare('SELECT isAdmin FROM users WHERE id = ?').get(userId) as any;

  if (!user || !user.isAdmin) {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }

  next();
};

/**
 * Log admin action
 */
function logAdminAction(adminId: number, action: string, targetType?: string, targetId?: number, details?: any) {
  db.prepare(`
    INSERT INTO admin_logs (adminId, action, targetType, targetId, details)
    VALUES (?, ?, ?, ?, ?)
  `).run(adminId, action, targetType, targetId, details ? JSON.stringify(details) : null);
}

/**
 * Get platform statistics
 */
router.get('/stats/platform', authenticate, isAdmin, (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
    const totalCreators = db.prepare('SELECT COUNT(*) as count FROM users WHERE isCreator = 1').get() as any;
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM posts').get() as any;
    const totalContent = db.prepare('SELECT COUNT(*) as count FROM content_history').get() as any;
    const totalSponsorships = db.prepare('SELECT COUNT(*) as count FROM sponsorships').get() as any;
    const activeConnections = db.prepare('SELECT COUNT(*) as count FROM social_connections WHERE isActive = 1').get() as any;

    const recentUsers = db.prepare(`
      SELECT COUNT(*) as count FROM users
      WHERE createdAt >= datetime('now', '-7 days')
    `).get() as any;

    const recentContent = db.prepare(`
      SELECT COUNT(*) as count FROM content_history
      WHERE createdAt >= datetime('now', '-7 days')
    `).get() as any;

    const totalEarnings = db.prepare(`
      SELECT SUM(dealAmount) as total FROM sponsorships
      WHERE status IN ('active', 'completed')
    `).get() as any;

    res.json({
      stats: {
        users: {
          total: totalUsers.count,
          creators: totalCreators.count,
          newLastWeek: recentUsers.count
        },
        content: {
          totalPosts: totalPosts.count,
          totalGeneratedContent: totalContent.count,
          newLastWeek: recentContent.count
        },
        sponsorships: {
          total: totalSponsorships.count,
          totalValue: totalEarnings.total || 0
        },
        socialConnections: activeConnections.count
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all users (with pagination)
 */
router.get('/users', authenticate, isAdmin, (req, res) => {
  try {
    const { limit = 50, offset = 0, search, isCreator } = req.query;

    let query = 'SELECT id, username, email, displayName, isCreator, isVerified, isAdmin, createdAt FROM users WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (username LIKE ? OR email LIKE ? OR displayName LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (isCreator !== undefined) {
      query += ' AND isCreator = ?';
      params.push(isCreator === 'true' ? 1 : 0);
    }

    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const users = db.prepare(query).all(...params);

    const totalCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;

    res.json({
      users,
      pagination: {
        total: totalCount.count,
        limit: Number(limit),
        offset: Number(offset)
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get user details
 */
router.get('/users/:id', authenticate, isAdmin, (req, res) => {
  try {
    const userId = req.params.id;

    const user = db.prepare(`
      SELECT id, username, email, displayName, bio, avatar, isCreator, isVerified, isAdmin,
             followersCount, followingCount, postsCount, totalEarnings, createdAt
      FROM users WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's social connections
    const connections = db.prepare(`
      SELECT platform, platformUsername, followerCount, isActive
      FROM social_connections WHERE userId = ?
    `).all(userId);

    // Get user's content stats
    const contentStats = db.prepare(`
      SELECT
        COUNT(*) as totalContent,
        SUM(views) as totalViews,
        AVG(engagementRate) as avgEngagement
      FROM content_history WHERE userId = ?
    `).get(userId);

    // Get user's sponsorships
    const sponsorships = db.prepare(`
      SELECT COUNT(*) as count, SUM(dealAmount) as totalValue
      FROM sponsorships WHERE userId = ?
    `).get(userId);

    res.json({
      user,
      connections,
      contentStats,
      sponsorships
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update user
 */
router.put('/users/:id', authenticate, isAdmin, (req, res) => {
  try {
    const adminId = req.user!.userId;
    const userId = req.params.id;
    const { isCreator, isVerified, isAdmin: makeAdmin } = req.body;

    const updates: string[] = [];
    const values: any[] = [];

    if (isCreator !== undefined) {
      updates.push('isCreator = ?');
      values.push(isCreator ? 1 : 0);
    }

    if (isVerified !== undefined) {
      updates.push('isVerified = ?');
      values.push(isVerified ? 1 : 0);
    }

    if (makeAdmin !== undefined) {
      updates.push('isAdmin = ?');
      values.push(makeAdmin ? 1 : 0);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(userId);

    db.prepare(`
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = ?
    `).run(...values);

    logAdminAction(adminId, 'UPDATE_USER', 'user', Number(userId), { isCreator, isVerified, isAdmin: makeAdmin });

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    res.json({ user: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete user
 */
router.delete('/users/:id', authenticate, isAdmin, (req, res) => {
  try {
    const adminId = req.user!.userId;
    const userId = req.params.id;

    // Don't allow deleting self
    if (adminId === Number(userId)) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    const result = db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    logAdminAction(adminId, 'DELETE_USER', 'user', Number(userId));

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all content (with moderation)
 */
router.get('/content', authenticate, isAdmin, (req, res) => {
  try {
    const { limit = 50, offset = 0, platform, status } = req.query;

    let query = `
      SELECT ch.*, u.username, u.displayName
      FROM content_history ch
      JOIN users u ON ch.userId = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (platform) {
      query += ' AND ch.platform = ?';
      params.push(platform);
    }

    if (status) {
      query += ' AND ch.status = ?';
      params.push(status);
    }

    query += ' ORDER BY ch.createdAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const content = db.prepare(query).all(...params);

    res.json({ content });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete content
 */
router.delete('/content/:id', authenticate, isAdmin, (req, res) => {
  try {
    const adminId = req.user!.userId;
    const contentId = req.params.id;

    const result = db.prepare('DELETE FROM content_history WHERE id = ?').run(contentId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Content not found' });
    }

    logAdminAction(adminId, 'DELETE_CONTENT', 'content', Number(contentId));

    res.json({ message: 'Content deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all sponsorships
 */
router.get('/sponsorships', authenticate, isAdmin, (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const sponsorships = db.prepare(`
      SELECT s.*, u.username, u.displayName
      FROM sponsorships s
      JOIN users u ON s.userId = u.id
      ORDER BY s.createdAt DESC
      LIMIT ? OFFSET ?
    `).all(Number(limit), Number(offset));

    res.json({ sponsorships });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get admin activity logs
 */
router.get('/logs', authenticate, isAdmin, (req, res) => {
  try {
    const { limit = 100, offset = 0, action } = req.query;

    let query = `
      SELECT al.*, u.username as adminUsername
      FROM admin_logs al
      JOIN users u ON al.adminId = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (action) {
      query += ' AND al.action = ?';
      params.push(action);
    }

    query += ' ORDER BY al.createdAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const logs = db.prepare(query).all(...params);

    // Parse details JSON
    const formattedLogs = logs.map((log: any) => ({
      ...log,
      details: log.details ? JSON.parse(log.details) : null
    }));

    res.json({ logs: formattedLogs });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content analytics overview
 */
router.get('/analytics/content', authenticate, isAdmin, (req, res) => {
  try {
    const byPlatform = db.prepare(`
      SELECT
        platform,
        COUNT(*) as count,
        AVG(engagementRate) as avgEngagement,
        SUM(views) as totalViews
      FROM content_history
      GROUP BY platform
    `).all();

    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM content_history
      GROUP BY status
    `).all();

    const topPerformers = db.prepare(`
      SELECT ch.*, u.username
      FROM content_history ch
      JOIN users u ON ch.userId = u.id
      ORDER BY ch.engagementRate DESC
      LIMIT 10
    `).all();

    res.json({
      analytics: {
        byPlatform,
        byStatus,
        topPerformers
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get revenue analytics
 */
router.get('/analytics/revenue', authenticate, isAdmin, (req, res) => {
  try {
    const totalRevenue = db.prepare(`
      SELECT SUM(dealAmount) as total
      FROM sponsorships
      WHERE status IN ('active', 'completed')
    `).get() as any;

    const byDealType = db.prepare(`
      SELECT
        dealType,
        COUNT(*) as count,
        SUM(dealAmount) as total,
        AVG(dealAmount) as average
      FROM sponsorships
      WHERE status IN ('active', 'completed')
      GROUP BY dealType
    `).all();

    const monthlyRevenue = db.prepare(`
      SELECT
        strftime('%Y-%m', createdAt) as month,
        SUM(dealAmount) as revenue,
        COUNT(*) as deals
      FROM sponsorships
      WHERE status IN ('active', 'completed')
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `).all();

    const topEarners = db.prepare(`
      SELECT
        u.id,
        u.username,
        u.displayName,
        SUM(s.dealAmount) as totalEarnings,
        COUNT(s.id) as totalDeals
      FROM users u
      JOIN sponsorships s ON u.id = s.userId
      WHERE s.status IN ('active', 'completed')
      GROUP BY u.id
      ORDER BY totalEarnings DESC
      LIMIT 10
    `).all();

    res.json({
      analytics: {
        totalRevenue: totalRevenue.total || 0,
        byDealType,
        monthlyRevenue,
        topEarners
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
