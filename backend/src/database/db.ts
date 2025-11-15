import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Ensure data directory exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'influencehub.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
export function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      displayName TEXT NOT NULL,
      bio TEXT,
      avatar TEXT,
      coverImage TEXT,
      isCreator INTEGER DEFAULT 0,
      isVerified INTEGER DEFAULT 0,
      isAdmin INTEGER DEFAULT 0,
      subscriptionPrice REAL,
      followersCount INTEGER DEFAULT 0,
      followingCount INTEGER DEFAULT 0,
      postsCount INTEGER DEFAULT 0,
      totalEarnings REAL DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Posts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      content TEXT NOT NULL,
      mediaUrl TEXT,
      mediaType TEXT CHECK(mediaType IN ('image', 'video')),
      isExclusive INTEGER DEFAULT 0,
      price REAL,
      likesCount INTEGER DEFAULT 0,
      commentsCount INTEGER DEFAULT 0,
      viewsCount INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Subscriptions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subscriberId INTEGER NOT NULL,
      creatorId INTEGER NOT NULL,
      tier TEXT CHECK(tier IN ('bronze', 'silver', 'gold')) NOT NULL,
      price REAL NOT NULL,
      startDate TEXT DEFAULT CURRENT_TIMESTAMP,
      endDate TEXT NOT NULL,
      isActive INTEGER DEFAULT 1,
      FOREIGN KEY (subscriberId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (creatorId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(subscriberId, creatorId)
    )
  `);

  // Comments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      postId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Likes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      postId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(postId, userId)
    )
  `);

  // Follows table
  db.exec(`
    CREATE TABLE IF NOT EXISTS follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      followerId INTEGER NOT NULL,
      followingId INTEGER NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (followerId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (followingId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(followerId, followingId),
      CHECK(followerId != followingId)
    )
  `);

  // Tips table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fromUserId INTEGER NOT NULL,
      toUserId INTEGER NOT NULL,
      amount REAL NOT NULL,
      message TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fromUserId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (toUserId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Notifications table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      relatedUserId INTEGER,
      relatedPostId INTEGER,
      isRead INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Social Media Connections table
  db.exec(`
    CREATE TABLE IF NOT EXISTS social_connections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      platform TEXT NOT NULL CHECK(platform IN ('instagram', 'youtube', 'tiktok', 'twitter', 'facebook', 'linkedin', 'twitch')),
      platformUserId TEXT,
      platformUsername TEXT,
      accessToken TEXT,
      refreshToken TEXT,
      tokenExpiry TEXT,
      isActive INTEGER DEFAULT 1,
      followerCount INTEGER DEFAULT 0,
      engagementRate REAL DEFAULT 0,
      lastSyncedAt TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(userId, platform)
    )
  `);

  // Content Templates table
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      platform TEXT NOT NULL CHECK(platform IN ('instagram', 'youtube', 'tiktok', 'twitter', 'facebook', 'linkedin', 'twitch')),
      contentType TEXT NOT NULL CHECK(contentType IN ('post', 'story', 'reel', 'video', 'short', 'tweet', 'article')),
      template TEXT NOT NULL,
      thumbnail TEXT,
      settings TEXT,
      hashtags TEXT,
      isPublic INTEGER DEFAULT 0,
      usageCount INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Content History table
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      platform TEXT NOT NULL,
      contentType TEXT NOT NULL,
      title TEXT,
      content TEXT NOT NULL,
      mediaUrls TEXT,
      hashtags TEXT,
      scheduledAt TEXT,
      publishedAt TEXT,
      status TEXT CHECK(status IN ('draft', 'scheduled', 'published', 'failed')) DEFAULT 'draft',
      platformPostId TEXT,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      engagementRate REAL DEFAULT 0,
      aiGenerated INTEGER DEFAULT 0,
      aiPrompt TEXT,
      templateId INTEGER,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (templateId) REFERENCES content_templates(id) ON DELETE SET NULL
    )
  `);

  // User Analytics table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      personalityType TEXT,
      contentStyle TEXT,
      topTopics TEXT,
      audienceDemographics TEXT,
      bestPostingTimes TEXT,
      engagementPatterns TEXT,
      strengthsWeaknesses TEXT,
      recommendations TEXT,
      analyzedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Content Ideas table
  db.exec(`
    CREATE TABLE IF NOT EXISTS content_ideas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      platform TEXT,
      contentType TEXT,
      aiGenerated INTEGER DEFAULT 0,
      prompt TEXT,
      hashtags TEXT,
      trendingScore REAL DEFAULT 0,
      status TEXT CHECK(status IN ('idea', 'planned', 'in_progress', 'completed', 'archived')) DEFAULT 'idea',
      priority TEXT CHECK(priority IN ('low', 'medium', 'high', 'urgent')) DEFAULT 'medium',
      dueDate TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Reminders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      reminderType TEXT CHECK(reminderType IN ('content', 'posting', 'engagement', 'analytics', 'custom')) DEFAULT 'custom',
      reminderTime TEXT NOT NULL,
      isRecurring INTEGER DEFAULT 0,
      recurringPattern TEXT,
      relatedContentId INTEGER,
      isCompleted INTEGER DEFAULT 0,
      isSent INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (relatedContentId) REFERENCES content_history(id) ON DELETE SET NULL
    )
  `);

  // Sponsorships table
  db.exec(`
    CREATE TABLE IF NOT EXISTS sponsorships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      brandName TEXT NOT NULL,
      brandContact TEXT,
      brandEmail TEXT,
      dealType TEXT CHECK(dealType IN ('sponsored_post', 'brand_deal', 'affiliate', 'product_placement', 'ambassador')) NOT NULL,
      platform TEXT,
      dealAmount REAL,
      currency TEXT DEFAULT 'USD',
      status TEXT CHECK(status IN ('pending', 'negotiating', 'active', 'completed', 'cancelled')) DEFAULT 'pending',
      startDate TEXT,
      endDate TEXT,
      deliverables TEXT,
      notes TEXT,
      contractUrl TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Ad Campaigns table
  db.exec(`
    CREATE TABLE IF NOT EXISTS ad_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      sponsorshipId INTEGER,
      campaignName TEXT NOT NULL,
      platform TEXT NOT NULL,
      adType TEXT NOT NULL,
      budget REAL,
      spent REAL DEFAULT 0,
      impressions INTEGER DEFAULT 0,
      clicks INTEGER DEFAULT 0,
      conversions INTEGER DEFAULT 0,
      startDate TEXT,
      endDate TEXT,
      status TEXT CHECK(status IN ('draft', 'active', 'paused', 'completed')) DEFAULT 'draft',
      targetAudience TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (sponsorshipId) REFERENCES sponsorships(id) ON DELETE SET NULL
    )
  `);

  // Admin Activity Logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      adminId INTEGER NOT NULL,
      action TEXT NOT NULL,
      targetType TEXT,
      targetId INTEGER,
      details TEXT,
      ipAddress TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (adminId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('Database initialized successfully');
}

export default db;
