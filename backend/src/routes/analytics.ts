import express from 'express';
import { authenticate } from '../middleware/auth';
import db from '../database/db';
import aiService from '../services/aiService';

const router = express.Router();

/**
 * Analyze user profile and generate insights
 */
router.post('/analyze', authenticate, async (req, res) => {
  try {
    const userId = req.user!.userId;

    // Get user's content history
    const contentHistory = db.prepare(`
      SELECT * FROM content_history
      WHERE userId = ?
      ORDER BY createdAt DESC
      LIMIT 100
    `).all(userId);

    // Get engagement data
    const engagementData = db.prepare(`
      SELECT
        platform,
        contentType,
        AVG(views) as avgViews,
        AVG(likes) as avgLikes,
        AVG(comments) as avgComments,
        AVG(shares) as avgShares,
        AVG(engagementRate) as avgEngagement
      FROM content_history
      WHERE userId = ?
      GROUP BY platform, contentType
    `).all(userId);

    // Get audience data from social connections
    const audienceData = db.prepare(`
      SELECT platform, followerCount, engagementRate
      FROM social_connections
      WHERE userId = ? AND isActive = 1
    `).all(userId);

    // Generate AI analysis
    const analysis = await aiService.analyzeUserProfile({
      userId,
      contentHistory,
      engagementData,
      audienceData
    });

    // Save analysis to database
    db.prepare(`
      INSERT INTO user_analytics
      (userId, personalityType, contentStyle, topTopics, audienceDemographics,
       bestPostingTimes, engagementPatterns, strengthsWeaknesses, recommendations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      userId,
      analysis.personalityType,
      analysis.contentStyle,
      JSON.stringify(analysis.topTopics),
      JSON.stringify(analysis.audienceDemographics),
      JSON.stringify(analysis.bestPostingTimes),
      JSON.stringify(analysis.engagementPatterns),
      JSON.stringify(analysis.strengthsWeaknesses),
      JSON.stringify(analysis.recommendations)
    );

    res.json({ analysis });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get latest user analytics
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const analytics = db.prepare(`
      SELECT * FROM user_analytics
      WHERE userId = ?
      ORDER BY analyzedAt DESC
      LIMIT 1
    `).get(userId) as any;

    if (!analytics) {
      return res.status(404).json({ error: 'No analytics found. Run analysis first.' });
    }

    // Parse JSON fields
    const formattedAnalytics = {
      ...analytics,
      topTopics: JSON.parse(analytics.topTopics),
      audienceDemographics: JSON.parse(analytics.audienceDemographics),
      bestPostingTimes: JSON.parse(analytics.bestPostingTimes),
      engagementPatterns: JSON.parse(analytics.engagementPatterns),
      strengthsWeaknesses: JSON.parse(analytics.strengthsWeaknesses),
      recommendations: JSON.parse(analytics.recommendations)
    };

    res.json({ analytics: formattedAnalytics });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content performance analytics
 */
router.get('/content-performance', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { startDate, endDate, platform, contentType } = req.query;

    let query = `
      SELECT
        platform,
        contentType,
        COUNT(*) as totalPosts,
        AVG(views) as avgViews,
        AVG(likes) as avgLikes,
        AVG(comments) as avgComments,
        AVG(shares) as avgShares,
        AVG(engagementRate) as avgEngagement,
        MAX(views) as maxViews,
        MIN(views) as minViews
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

    if (platform) {
      query += ' AND platform = ?';
      params.push(platform);
    }

    if (contentType) {
      query += ' AND contentType = ?';
      params.push(contentType);
    }

    query += ' GROUP BY platform, contentType';

    const performance = db.prepare(query).all(...params);

    // Get top performing content
    const topContent = db.prepare(`
      SELECT *
      FROM content_history
      WHERE userId = ?
      ORDER BY engagementRate DESC
      LIMIT 10
    `).all(userId);

    res.json({
      performance,
      topContent
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get audience growth analytics
 */
router.get('/audience-growth', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    // Get follower counts from social connections
    const currentFollowers = db.prepare(`
      SELECT
        platform,
        followerCount,
        engagementRate,
        lastSyncedAt
      FROM social_connections
      WHERE userId = ? AND isActive = 1
    `).all(userId);

    // Calculate total reach
    const totalFollowers = currentFollowers.reduce(
      (sum: number, conn: any) => sum + (conn.followerCount || 0),
      0
    );

    // Get content published count by platform
    const contentByPlatform = db.prepare(`
      SELECT
        platform,
        COUNT(*) as postCount,
        SUM(views) as totalViews
      FROM content_history
      WHERE userId = ? AND status = 'published'
      GROUP BY platform
    `).all(userId);

    res.json({
      currentFollowers,
      totalFollowers,
      contentByPlatform
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get engagement trends over time
 */
router.get('/engagement-trends', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;
    const { period = '30' } = req.query; // days

    const trends = db.prepare(`
      SELECT
        DATE(createdAt) as date,
        COUNT(*) as posts,
        AVG(views) as avgViews,
        AVG(likes) as avgLikes,
        AVG(comments) as avgComments,
        AVG(engagementRate) as avgEngagement
      FROM content_history
      WHERE userId = ?
        AND createdAt >= datetime('now', '-' || ? || ' days')
      GROUP BY DATE(createdAt)
      ORDER BY date ASC
    `).all(userId, period);

    res.json({ trends });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get platform comparison analytics
 */
router.get('/platform-comparison', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const comparison = db.prepare(`
      SELECT
        ch.platform,
        COUNT(DISTINCT ch.id) as totalPosts,
        AVG(ch.engagementRate) as avgEngagement,
        SUM(ch.views) as totalViews,
        SUM(ch.likes) as totalLikes,
        sc.followerCount,
        sc.engagementRate as platformEngagement
      FROM content_history ch
      LEFT JOIN social_connections sc ON ch.userId = sc.userId AND ch.platform = sc.platform
      WHERE ch.userId = ?
      GROUP BY ch.platform
      ORDER BY avgEngagement DESC
    `).all(userId);

    res.json({ comparison });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get content type performance
 */
router.get('/content-type-performance', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const performance = db.prepare(`
      SELECT
        contentType,
        platform,
        COUNT(*) as count,
        AVG(views) as avgViews,
        AVG(engagementRate) as avgEngagement,
        MAX(engagementRate) as bestEngagement
      FROM content_history
      WHERE userId = ?
      GROUP BY contentType, platform
      ORDER BY avgEngagement DESC
    `).all(userId);

    res.json({ performance });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get posting schedule optimization suggestions
 */
router.get('/posting-schedule', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    // Analyze best performing times
    const scheduleAnalysis = db.prepare(`
      SELECT
        CAST(strftime('%w', publishedAt) AS INTEGER) as dayOfWeek,
        CAST(strftime('%H', publishedAt) AS INTEGER) as hour,
        COUNT(*) as posts,
        AVG(engagementRate) as avgEngagement
      FROM content_history
      WHERE userId = ? AND publishedAt IS NOT NULL
      GROUP BY dayOfWeek, hour
      HAVING posts >= 3
      ORDER BY avgEngagement DESC
      LIMIT 20
    `).all(userId);

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    const formattedSchedule = scheduleAnalysis.map((item: any) => ({
      day: dayNames[item.dayOfWeek],
      hour: item.hour,
      timeRange: `${item.hour}:00 - ${item.hour + 1}:00`,
      avgEngagement: item.avgEngagement,
      postCount: item.posts
    }));

    res.json({ schedule: formattedSchedule });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get hashtag performance analytics
 */
router.get('/hashtag-performance', authenticate, (req, res) => {
  try {
    const userId = req.user!.userId;

    const content = db.prepare(`
      SELECT hashtags, engagementRate, views
      FROM content_history
      WHERE userId = ? AND hashtags IS NOT NULL AND hashtags != '[]'
    `).all(userId) as any[];

    // Analyze hashtag performance
    const hashtagStats: Record<string, { count: number; totalEngagement: number; totalViews: number }> = {};

    content.forEach(item => {
      try {
        const tags = JSON.parse(item.hashtags);
        tags.forEach((tag: string) => {
          if (!hashtagStats[tag]) {
            hashtagStats[tag] = { count: 0, totalEngagement: 0, totalViews: 0 };
          }
          hashtagStats[tag].count++;
          hashtagStats[tag].totalEngagement += item.engagementRate || 0;
          hashtagStats[tag].totalViews += item.views || 0;
        });
      } catch (e) {
        // Skip invalid JSON
      }
    });

    // Calculate averages and sort
    const topHashtags = Object.entries(hashtagStats)
      .map(([tag, stats]) => ({
        tag,
        uses: stats.count,
        avgEngagement: stats.totalEngagement / stats.count,
        avgViews: stats.totalViews / stats.count
      }))
      .sort((a, b) => b.avgEngagement - a.avgEngagement)
      .slice(0, 20);

    res.json({ hashtags: topHashtags });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
