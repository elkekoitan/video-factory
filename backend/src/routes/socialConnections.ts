import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';

const router = express.Router();

/**
 * Get all social media connections for the authenticated user
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const connections = db.prepare(`
      SELECT id, platform, platformUsername, followerCount, engagementRate,
             isActive, lastSyncedAt, createdAt
      FROM social_connections
      WHERE userId = ?
      ORDER BY createdAt DESC
    `).all(userId);

    res.json({ connections });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Add a new social media connection
 */
router.post('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const {
      platform,
      platformUserId,
      platformUsername,
      accessToken,
      refreshToken,
      followerCount
    } = req.body;

    // Validate required fields
    if (!platform || !platformUsername) {
      return res.status(400).json({ error: 'Platform and username are required' });
    }

    // Check if connection already exists
    const existing = db.prepare(`
      SELECT id FROM social_connections
      WHERE userId = ? AND platform = ?
    `).get(userId, platform);

    if (existing) {
      return res.status(400).json({ error: 'Connection already exists for this platform' });
    }

    const result = db.prepare(`
      INSERT INTO social_connections
      (userId, platform, platformUserId, platformUsername, accessToken, refreshToken, followerCount, lastSyncedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(
      userId,
      platform,
      platformUserId,
      platformUsername,
      accessToken,
      refreshToken,
      followerCount || 0
    );

    const connection = db.prepare(`
      SELECT id, platform, platformUsername, followerCount, engagementRate,
             isActive, lastSyncedAt, createdAt
      FROM social_connections
      WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ connection });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update a social media connection
 */
router.put('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const connectionId = req.params.id;
    const { platformUsername, accessToken, refreshToken, followerCount, engagementRate, isActive } = req.body;

    // Verify ownership
    const connection = db.prepare(`
      SELECT id FROM social_connections WHERE id = ? AND userId = ?
    `).get(connectionId, userId);

    if (!connection) {
      return res.status(404).json({ error: 'Connection not found' });
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];

    if (platformUsername !== undefined) {
      updates.push('platformUsername = ?');
      values.push(platformUsername);
    }
    if (accessToken !== undefined) {
      updates.push('accessToken = ?');
      values.push(accessToken);
    }
    if (refreshToken !== undefined) {
      updates.push('refreshToken = ?');
      values.push(refreshToken);
    }
    if (followerCount !== undefined) {
      updates.push('followerCount = ?');
      values.push(followerCount);
    }
    if (engagementRate !== undefined) {
      updates.push('engagementRate = ?');
      values.push(engagementRate);
    }
    if (isActive !== undefined) {
      updates.push('isActive = ?');
      values.push(isActive ? 1 : 0);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('lastSyncedAt = CURRENT_TIMESTAMP');
    values.push(connectionId, userId);

    db.prepare(`
      UPDATE social_connections
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare(`
      SELECT id, platform, platformUsername, followerCount, engagementRate,
             isActive, lastSyncedAt, createdAt
      FROM social_connections
      WHERE id = ?
    `).get(connectionId);

    res.json({ connection: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a social media connection
 */
router.delete('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const connectionId = req.params.id;

    const result = db.prepare(`
      DELETE FROM social_connections
      WHERE id = ? AND userId = ?
    `).run(connectionId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Connection not found' });
    }

    res.json({ message: 'Connection deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Sync data from a social media platform (mock implementation)
 */
router.post('/:id/sync', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const connectionId = req.params.id;

    // Verify ownership
    const connection = db.prepare(`
      SELECT * FROM social_connections WHERE id = ? AND userId = ?
    `).get(connectionId, userId) as any;

    if (!connection) {
      return res.status(404).json({ error: 'Connection not found' });
    }

    // Mock sync - in production, call actual platform APIs
    const mockData = {
      followerCount: Math.floor(Math.random() * 10000) + 1000,
      engagementRate: (Math.random() * 10).toFixed(2)
    };

    db.prepare(`
      UPDATE social_connections
      SET followerCount = ?, engagementRate = ?, lastSyncedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(mockData.followerCount, mockData.engagementRate, connectionId);

    const updated = db.prepare(`
      SELECT id, platform, platformUsername, followerCount, engagementRate,
             isActive, lastSyncedAt, createdAt
      FROM social_connections
      WHERE id = ?
    `).get(connectionId);

    res.json({
      connection: updated,
      syncedData: mockData
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get aggregated stats from all connections
 */
router.get('/stats', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const connections = db.prepare(`
      SELECT platform, followerCount, engagementRate, isActive
      FROM social_connections
      WHERE userId = ?
    `).all(userId) as any[];

    const totalFollowers = connections.reduce((sum, conn) => sum + (conn.followerCount || 0), 0);
    const avgEngagement = connections.length > 0
      ? connections.reduce((sum, conn) => sum + (conn.engagementRate || 0), 0) / connections.length
      : 0;
    const activeConnections = connections.filter(conn => conn.isActive).length;

    const platformBreakdown = connections.reduce((acc, conn) => {
      acc[conn.platform] = {
        followers: conn.followerCount,
        engagement: conn.engagementRate,
        active: conn.isActive
      };
      return acc;
    }, {} as Record<string, any>);

    res.json({
      stats: {
        totalConnections: connections.length,
        activeConnections,
        totalFollowers,
        averageEngagement: avgEngagement.toFixed(2),
        platformBreakdown
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
