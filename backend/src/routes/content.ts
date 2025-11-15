import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';
import aiService from '../services/aiService';

const router = express.Router();

/**
 * Generate content using AI
 */
router.post('/generate', authenticate, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { platform, contentType, topic, tone, keywords, targetAudience, length } = req.body;

    if (!platform || !contentType) {
      return res.status(400).json({ error: 'Platform and content type are required' });
    }

    // Generate content using AI service
    const result = await aiService.generateContent({
      platform,
      contentType,
      topic,
      tone,
      keywords,
      targetAudience,
      length
    });

    // Save to content history
    const insertResult = db.prepare(`
      INSERT INTO content_history
      (userId, platform, contentType, title, content, hashtags, status, aiGenerated, aiPrompt)
      VALUES (?, ?, ?, ?, ?, ?, 'draft', 1, ?)
    `).run(
      userId,
      platform,
      contentType,
      topic || 'AI Generated Content',
      result.content,
      JSON.stringify(result.hashtags),
      JSON.stringify({ topic, tone, keywords, targetAudience, length })
    );

    res.json({
      contentId: insertResult.lastInsertRowid,
      ...result
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Optimize content for a specific platform
 */
router.post('/optimize', authenticate, async (req, res) => {
  try {
    const { content, platform } = req.body;

    if (!content || !platform) {
      return res.status(400).json({ error: 'Content and platform are required' });
    }

    const result = await aiService.optimizeForPlatform(content, platform);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content history
 */
router.get('/history', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { platform, status, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT * FROM content_history
      WHERE userId = ?
    `;
    const params: any[] = [userId];

    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const history = db.prepare(query).all(...params);

    // Parse JSON fields
    const formattedHistory = history.map((item: any) => ({
      ...item,
      hashtags: item.hashtags ? JSON.parse(item.hashtags) : [],
      mediaUrls: item.mediaUrls ? JSON.parse(item.mediaUrls) : []
    }));

    res.json({ history: formattedHistory });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content history analytics
 */
router.get('/history/analytics', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { startDate, endDate } = req.query;

    let query = `
      SELECT
        platform,
        contentType,
        status,
        COUNT(*) as count,
        AVG(views) as avgViews,
        AVG(likes) as avgLikes,
        AVG(comments) as avgComments,
        AVG(engagementRate) as avgEngagement
      FROM content_history
      WHERE userId = ?
    `;
    const params: any[] = [userId];

    if (startDate) {
      query += ' AND createdAt >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND createdAt <= ?';
      params.push(endDate);
    }

    query += ' GROUP BY platform, contentType, status';

    const analytics = db.prepare(query).all(...params);

    // Get total counts
    const totals = db.prepare(`
      SELECT
        COUNT(*) as totalPosts,
        SUM(views) as totalViews,
        SUM(likes) as totalLikes,
        SUM(comments) as totalComments,
        AVG(engagementRate) as avgEngagementRate
      FROM content_history
      WHERE userId = ?
    `).get(userId);

    res.json({
      analytics,
      totals
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update content
 */
router.put('/history/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const contentId = req.params.id;
    const {
      title,
      content,
      mediaUrls,
      hashtags,
      scheduledAt,
      status,
      views,
      likes,
      comments,
      shares
    } = req.body;

    // Verify ownership
    const existing = db.prepare(`
      SELECT id FROM content_history WHERE id = ? AND userId = ?
    `).get(contentId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Content not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    if (mediaUrls !== undefined) {
      updates.push('mediaUrls = ?');
      values.push(JSON.stringify(mediaUrls));
    }
    if (hashtags !== undefined) {
      updates.push('hashtags = ?');
      values.push(JSON.stringify(hashtags));
    }
    if (scheduledAt !== undefined) {
      updates.push('scheduledAt = ?');
      values.push(scheduledAt);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (views !== undefined) {
      updates.push('views = ?');
      values.push(views);
    }
    if (likes !== undefined) {
      updates.push('likes = ?');
      values.push(likes);
    }
    if (comments !== undefined) {
      updates.push('comments = ?');
      values.push(comments);
    }
    if (shares !== undefined) {
      updates.push('shares = ?');
      values.push(shares);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    // Calculate engagement rate if metrics provided
    if (views !== undefined && (likes !== undefined || comments !== undefined || shares !== undefined)) {
      const totalEngagement = (likes || 0) + (comments || 0) + (shares || 0);
      const engagementRate = views > 0 ? (totalEngagement / views) * 100 : 0;
      updates.push('engagementRate = ?');
      values.push(engagementRate);
    }

    values.push(contentId, userId);

    db.prepare(`
      UPDATE content_history
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare('SELECT * FROM content_history WHERE id = ?').get(contentId);
    res.json({ content: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete content
 */
router.delete('/history/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const contentId = req.params.id;

    const result = db.prepare(`
      DELETE FROM content_history
      WHERE id = ? AND userId = ?
    `).run(contentId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Content not found' });
    }

    res.json({ message: 'Content deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content templates
 */
router.get('/templates', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { platform, contentType } = req.query;

    let query = `
      SELECT * FROM content_templates
      WHERE userId = ? OR isPublic = 1
    `;
    const params: any[] = [userId];

    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }

    if (contentType) {
      query += ' AND contentType = ?';
      params.push(contentType);
    }

    query += ' ORDER BY usageCount DESC, createdAt DESC';

    const templates = db.prepare(query).all(...params);
    res.json({ templates });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create content template
 */
router.post('/templates', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { name, platform, contentType, template, thumbnail, settings, hashtags, isPublic } = req.body;

    if (!name || !platform || !contentType || !template) {
      return res.status(400).json({ error: 'Name, platform, content type, and template are required' });
    }

    const result = db.prepare(`
      INSERT INTO content_templates
      (userId, name, platform, contentType, template, thumbnail, settings, hashtags, isPublic)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      name,
      platform,
      contentType,
      template,
      thumbnail,
      settings ? JSON.stringify(settings) : null,
      hashtags ? JSON.stringify(hashtags) : null,
      isPublic ? 1 : 0
    );

    const newTemplate = db.prepare('SELECT * FROM content_templates WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ template: newTemplate });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Use a template (increment usage count)
 */
router.post('/templates/:id/use', authenticate, (req, res) => {
  try {
    const templateId = req.params.id;

    db.prepare(`
      UPDATE content_templates
      SET usageCount = usageCount + 1
      WHERE id = ?
    `).run(templateId);

    const template = db.prepare('SELECT * FROM content_templates WHERE id = ?').get(templateId);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ template });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
