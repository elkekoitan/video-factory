import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';
import aiService from '../services/aiService';

const router = express.Router();

/**
 * Generate content ideas using AI
 */
router.post('/generate', authenticate, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { platform, topics, currentTrends, userInterests } = req.body;

    // Generate ideas using AI service
    const ideas = await aiService.generateContentIdeas({
      platform,
      topics,
      currentTrends,
      userInterests
    });

    // Save generated ideas to database
    const savedIdeas = [];
    for (const idea of ideas) {
      const result = db.prepare(`
        INSERT INTO content_ideas
        (userId, title, description, platform, contentType, aiGenerated, hashtags, trendingScore, prompt)
        VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
      `).run(
        userId,
        idea.title,
        idea.description,
        idea.platform,
        idea.contentType,
        JSON.stringify(idea.hashtags),
        idea.trendingScore,
        JSON.stringify({ platform, topics, currentTrends })
      );

      savedIdeas.push({
        id: result.lastInsertRowid,
        ...idea
      });
    }

    res.json({ ideas: savedIdeas });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all content ideas
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { status, platform, priority, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT * FROM content_ideas WHERE userId = ?';
    const params: any[] = [userId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }

    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }

    query += ' ORDER BY priority DESC, trendingScore DESC, createdAt DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const ideas = db.prepare(query).all(...params);

    // Parse JSON fields
    const formattedIdeas = ideas.map((idea: any) => ({
      ...idea,
      hashtags: idea.hashtags ? JSON.parse(idea.hashtags) : [],
      prompt: idea.prompt ? JSON.parse(idea.prompt) : null
    }));

    res.json({ ideas: formattedIdeas });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get a single content idea
 */
router.get('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const ideaId = req.params.id;

    const idea = db.prepare(`
      SELECT * FROM content_ideas
      WHERE id = ? AND userId = ?
    `).get(ideaId, userId) as any;

    if (!idea) {
      return res.status(404).json({ error: 'Idea not found' });
    }

    // Parse JSON fields
    idea.hashtags = idea.hashtags ? JSON.parse(idea.hashtags) : [];
    idea.prompt = idea.prompt ? JSON.parse(idea.prompt) : null;

    res.json({ idea });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create a new content idea
 */
router.post('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const {
      title,
      description,
      platform,
      contentType,
      hashtags,
      trendingScore,
      status,
      priority,
      dueDate
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = db.prepare(`
      INSERT INTO content_ideas
      (userId, title, description, platform, contentType, hashtags, trendingScore, status, priority, dueDate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      title,
      description,
      platform,
      contentType,
      hashtags ? JSON.stringify(hashtags) : null,
      trendingScore || 0,
      status || 'idea',
      priority || 'medium',
      dueDate
    );

    const idea = db.prepare('SELECT * FROM content_ideas WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ idea });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Update a content idea
 */
router.put('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const ideaId = req.params.id;
    const {
      title,
      description,
      platform,
      contentType,
      hashtags,
      trendingScore,
      status,
      priority,
      dueDate
    } = req.body;

    // Verify ownership
    const existing = db.prepare(`
      SELECT id FROM content_ideas WHERE id = ? AND userId = ?
    `).get(ideaId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Idea not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (platform !== undefined) {
      updates.push('platform = ?');
      values.push(platform);
    }
    if (contentType !== undefined) {
      updates.push('contentType = ?');
      values.push(contentType);
    }
    if (hashtags !== undefined) {
      updates.push('hashtags = ?');
      values.push(JSON.stringify(hashtags));
    }
    if (trendingScore !== undefined) {
      updates.push('trendingScore = ?');
      values.push(trendingScore);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (priority !== undefined) {
      updates.push('priority = ?');
      values.push(priority);
    }
    if (dueDate !== undefined) {
      updates.push('dueDate = ?');
      values.push(dueDate);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(ideaId, userId);

    db.prepare(`
      UPDATE content_ideas
      SET ${updates.join(', ')}
      WHERE id = ? AND userId = ?
    `).run(...values);

    const updated = db.prepare('SELECT * FROM content_ideas WHERE id = ?').get(ideaId);
    res.json({ idea: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a content idea
 */
router.delete('/:id', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const ideaId = req.params.id;

    const result = db.prepare(`
      DELETE FROM content_ideas
      WHERE id = ? AND userId = ?
    `).run(ideaId, userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Idea not found' });
    }

    res.json({ message: 'Idea deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content ideas statistics
 */
router.get('/stats/overview', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const stats = db.prepare(`
      SELECT
        status,
        priority,
        COUNT(*) as count
      FROM content_ideas
      WHERE userId = ?
      GROUP BY status, priority
    `).all(userId);

    const totalIdeas = db.prepare(`
      SELECT COUNT(*) as total FROM content_ideas WHERE userId = ?
    `).get(userId) as any;

    const aiGeneratedCount = db.prepare(`
      SELECT COUNT(*) as count FROM content_ideas WHERE userId = ? AND aiGenerated = 1
    `).get(userId) as any;

    const avgTrendingScore = db.prepare(`
      SELECT AVG(trendingScore) as avgScore FROM content_ideas WHERE userId = ?
    `).get(userId) as any;

    res.json({
      stats: {
        total: totalIdeas.total,
        aiGenerated: aiGeneratedCount.count,
        averageTrendingScore: avgTrendingScore.avgScore || 0,
        breakdown: stats
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
